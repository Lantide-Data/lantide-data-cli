import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { CliError, fail, isObject, json, object, privateDirectory, readState, writeState, removeState, locked } from './state.mjs';
import { localConnection, openTransport, unpack, exitFor } from './transport.mjs';

const DISCOVERY=new Set(['list_available_workspaces','get_workspace_overview','list_workspace_projects','search_capabilities','get_analysis_context']);
const IMPORT=new Set(['prepare_workspace_import','plan_workspace_import','get_workspace_import','apply_workspace_import','cancel_workspace_import']);
const SKILLS=new Set(['list_skills','load_skill','read_skill_resource']);
const INVOKERS=new Set(['invoke_read_capability','invoke_write_capability']);
const APP_CAPABILITIES=new Set(['export_issue_diagnostics']);
const WORKSPACE_OPTIONS=['work','expect-workspace','in','snapshot','source-workspace-id'];
const FIELDS=['owner_key','expected_workspace_id','target_workspace_id','expected_source'];
const BOOTSTRAP=new Set(['select_workspace','create_workspace_and_select']);
const HASH=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const CLI_OPTIONS=new Set(['work','expect-workspace','in','snapshot','source-workspace-id','timeout','args-file']);
const TOOL=/^[a-z][a-z0-9_]{0,95}$/;
const SEMVER=/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+.*)?$/;
const secretValues=new Set();
let transport;
let reportExit=0;
let requestDispatched=false;

function readSkillVersion() {
  try {
    const manifest=JSON.parse(fs.readFileSync(new URL('./tools/manifest.json',import.meta.url),'utf8'));
    return typeof manifest?.source?.app_version==='string'?manifest.source.app_version:null;
  } catch { return null; }
}
function compareVersion(a,b) {
  const ma=typeof a==='string'?SEMVER.exec(a.trim()):null;
  const mb=typeof b==='string'?SEMVER.exec(b.trim()):null;
  if(!ma||!mb) return null;
  for(let i=1;i<=3;i++) {
    const diff=Number(ma[i])-Number(mb[i]);
    if(diff!==0) return diff>0?1:-1;
  }
  const pa=ma[4], pb=mb[4];
  if(!pa&&!pb) return 0;
  if(!pa) return 1;
  if(!pb) return -1;
  const sa=pa.split('.'), sb=pb.split('.');
  for(let i=0;i<Math.max(sa.length,sb.length);i++) {
    if(i>=sa.length) return -1;
    if(i>=sb.length) return 1;
    const na=/^\d+$/.test(sa[i]), nb=/^\d+$/.test(sb[i]);
    if(na&&nb) { const diff=Number(sa[i])-Number(sb[i]); if(diff!==0) return diff>0?1:-1; }
    else if(na!==nb) return na?-1:1;
    else if(sa[i]!==sb[i]) return sa[i]>sb[i]?1:-1;
  }
  return 0;
}
function versionInfo(appVersion) {
  const skillVersion=readSkillVersion();
  const cmp=compareVersion(skillVersion,appVersion);
  const versionStatus=cmp===null?'unknown':cmp===0?'match':cmp<0?'skill_outdated':'app_outdated';
  return {
    app_version:appVersion??null,
    skill_version:skillVersion,
    version_status:versionStatus,
    ...(versionStatus==='skill_outdated'?{version_action:'Skill is older than running Lantide Data; update lantide-data-cli from https://github.com/Lantide-Data/lantide-data-cli (skills/lantide-data-cli) or your team distribution channel.'}:{}),
    ...(versionStatus==='app_outdated'?{version_action:`Lantide Data (${appVersion}) is older than this Skill (${skillVersion}); ask the user to update Lantide Data desktop app.`}:{}),
  };
}

function mask(v) {
  if(typeof v==='string') { for(const s of secretValues) if(s) v=v.split(s).join('[redacted]'); return v; }
  if(Array.isArray(v)) return v.map(mask);
  if(isObject(v)) return Object.fromEntries(Object.entries(v).filter(([key])=>!/^(owner_key|resume_token|authorization|connection_token|bearer_token)$/i.test(key)).map(([key,val])=>[key,mask(val)]));
  return v;
}
function remember(headers) {
  for(const [k,v] of Object.entries(headers)) if(/authorization|token|secret/i.test(k)) { secretValues.add(v); secretValues.add(v.replace(/^Bearer\s+/i,'')); }
}
function print(value) { process.stdout.write(`${JSON.stringify(mask(value))}\n`); }
function label(value) {
  if(!/^[a-z0-9][a-z0-9_-]{0,63}$/i.test(value)||/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(value)) fail('CLI_USAGE','Work names must be portable identifiers.');
  return value.toLowerCase();
}
function readArg(file) {
  if(file==='-') return fs.readFileSync(0,'utf8');
  if(process.platform==='win32'&&/^\/[a-z](\/|$)/i.test(file)) file=`${file[1]}:${file.slice(2)||'/'}`;
  return fs.readFileSync(path.resolve(process.env.LANTIDE_CLI_BASH_CWD||process.cwd(),file),'utf8');
}
function argsOf(arg) { return arg===undefined?{}:object(json(arg.startsWith('@')?readArg(arg.slice(1)):arg==='-'?readArg(arg):arg)); }
function argumentsOf(array) {
  const opts={}, rest=[];
  for(let i=0;i<array.length;i++) {
    const a=array[i];
    if(a==='--') { rest.push(...array.slice(i+1)); break; }
    if(!a.startsWith('--')) { rest.push(a); continue; }
    if(a==='--keep-gui'&&!opts['keep-gui']) { opts['keep-gui']=true; continue; }
    const flag=a.slice(2), value=array[++i];
    if(!CLI_OPTIONS.has(flag)||!value||value.startsWith('--')||Object.hasOwn(opts,flag)) fail('CLI_USAGE','Unknown, repeated, or missing option value.');
    opts[flag]=value;
  }
  return {opts,rest};
}
function rejectReserved(args) {
  if(FIELDS.some(k=>Object.hasOwn(args,k)||Object.hasOwn(args.arguments??{},k))) fail('CLI_USAGE','Use CLI work/snapshot flags instead of passing transport identity fields.');
}
function identity(work,schema) {
  if(!work?.key) return {};
  const props=schema?.properties;
  return {...(!props||Object.hasOwn(props,'owner_key')?{owner_key:work.key}:{}),...(!props||Object.hasOwn(props,'expected_workspace_id')?{expected_workspace_id:work.workspace}:{})};
}
async function raw(name,args,write=false) {
  requestDispatched=write;
  const response=await transport.call(name,args);
  requestDispatched=false;
  const data=unpack(response);
  const exit=exitFor(data,response?.isError);
  return {data,exit};
}
function finish(result) { reportExit=result.exit; return result.data; }
function requireSuccess(result) {
  if(!result.exit) return result.data;
  const err=new CliError(result.data?.code||'CLI_MCP_ERROR',result.data?.message||'MCP call did not succeed.');
  err.payload=result.data;
  err.exit=result.exit;
  throw err;
}
function readCachedCatalog(profile,appVersion,url) {
  let cached;
  try { cached=readState(`catalog.${profile}.json`); }
  catch(e) { if(e instanceof CliError&&e.payload?.code==='CLI_PRIVATE_STATE_REQUIRED') throw e; return null; }
  if(!cached||cached.schema_version!==1||cached.app_version!==(appVersion??null)||cached.url!==url||!Array.isArray(cached.tools)) return null;
  const map=new Map();
  for(const item of cached.tools) {
    if(!isObject(item)||typeof item.name!=='string') return null;
    map.set(item.name,item);
  }
  return map;
}
async function fetchCatalog(profile,appVersion,url) {
  const list=await transport.tools();
  writeState(`catalog.${profile}.json`,{schema_version:1,app_version:appVersion??null,url,tools:list});
  return {map:new Map(list.map(x=>[x.name,x])),fresh:true};
}
async function getCatalog(profile,appVersion,url,force=false) {
  if(!force) {
    const cached=readCachedCatalog(profile,appVersion,url);
    if(cached) return {map:cached,fresh:false};
  }
  return fetchCatalog(profile,appVersion,url);
}
async function descriptor(name,work,catalog) {
  if(!catalog.has('search_capabilities')) return null;
  const data=requireSuccess(await raw('search_capabilities',{query:name,limit:10,include_contract:true,...identity(work,catalog.get('search_capabilities')?.inputSchema)}));
  const matches=(data.capabilities||[]).filter(x=>x.tool_name===name);
  if(matches.length>1) fail('CLI_TOOL_UNAVAILABLE','The current catalog returned ambiguous capabilities.');
  return matches[0]??null;
}
async function checkBound(work,catalog) {
  if(!catalog.has('get_analysis_context')) fail('CLI_TOOL_UNAVAILABLE','The current profile does not expose get_analysis_context.');
  return requireSuccess(await raw('get_analysis_context',identity(work,catalog.get('get_analysis_context').inputSchema)));
}
function expected(actual,expect) {
  if(expect!==undefined&&actual!==expect) fail('WORKSPACE_BINDING_MISMATCH','The explicit expected workspace differs from the selected work.',{workspace_id:actual??null,expected_workspace_id:expect});
}
function guardNoOptions(opts,names) {
  for(const key of names) if(opts[key]!==undefined) fail('CLI_USAGE',`--${key} is not supported by this command.`);
}
function adoption(reply,workName,profile,dest,prior) {
  const p=reply?.data;
  if(typeof p?.owner_key==='string') secretValues.add(p.owner_key);
  if(reply.exit) return finish(reply);
  if(p?.status!=='ok'||typeof p.owner_key!=='string'||p.workspace_id!==dest||(prior&&p.owner_key!==prior.key)) fail('CLI_WORK_BINDING_UNCERTAIN','The binding response did not confirm the expected workspace and owner. Run resume before continuing.');
  return {state:{key:p.owner_key,workspace:p.workspace_id},view:{...p,work:workName,profile}};
}

async function main(argv) {
  if(Number(process.versions.node.split('.')[0])<24) fail('CLI_NODE_REQUIRED','Install Node.js 24 or newer.');
  if(argv.length===0||['-h','--help','help'].includes(argv[0])) return {status:'ok',usage:['status','bind WORKSPACE [--keep-gui]','resume [--expect-workspace WORKSPACE]','switch WORKSPACE [--keep-gui]','guide [read] URI','tools','describe TOOL','call TOOL [JSON|@FILE|-] [--in TARGET] [--snapshot ID]','call export_issue_diagnostics [JSON]  (application capability: no work, no workspace flags)'],shared_options:['--work NAME','--expect-workspace ID','--timeout MILLISECONDS'],documentation:'SKILL.md'};
  const {opts,rest}=argumentsOf(argv);
  let [cmd,...params]=rest;
  if(!cmd) fail('CLI_USAGE','Use --help.');
  if(cmd==='setup') fail('CLI_USAGE','Local CLI connects automatically. Start Lantide 0.4.2+ and run status.');
  if(opts['keep-gui']&&!['bind','switch'].includes(cmd)) fail('CLI_USAGE','--keep-gui is only for bind or switch.');
  if(opts['args-file']&&['status','resume','describe','tools','guide','bind','switch'].includes(cmd)) fail('CLI_USAGE','--args-file is only for tool calls.');
  const requested=cmd==='call'||cmd==='describe'?params[0]:cmd;
  const appTool=APP_CAPABILITIES.has(requested)?requested:null;
  if(appTool) for(const key of WORKSPACE_OPTIONS) if(opts[key]!==undefined) fail('CLI_USAGE',`--${key} is not supported by ${appTool}; it is an application capability that needs no work or workspace.`);
  const workName=label(opts.work??'default');
  const config=localConnection(), profile=config.profileId;
  const workFile=`work.${profile}.${workName}.json`;
  const transitionFile=`pending.${profile}.${workName}.json`;
  const timeout=opts.timeout===undefined?120000:Number(opts.timeout);
  if(!Number.isSafeInteger(timeout)||timeout<100||timeout>3600000) fail('CLI_USAGE','--timeout requires milliseconds between 100 and 3600000.');
  // Application capability arguments are validated before the transport opens, so a usage error sends nothing.
  let appArgs=null;
  if(appTool) {
    if(cmd==='describe') {
      if(params.length!==1) fail('CLI_USAGE','describe TOOL');
    } else {
      if(cmd!=='call') params=[cmd,...params];
      if(params.length<1||params.length>2||(opts['args-file']&&params.length>1)) fail('CLI_USAGE','call TOOL [JSON|@FILE|-|--args-file FILE]');
    }
    appArgs=cmd==='describe'?{}:argsOf(opts['args-file']?`@${opts['args-file']}`:params[1]);
    rejectReserved(appArgs);
  }
  privateDirectory(true);
  remember(config.connection.headers);
  // Application capabilities are dispatched before any saved work or unfinished binding is read.
  let work=null, pending=null;
  if(!appTool) {
    work=readState(workFile);
    if(work?.key) secretValues.add(work.key);
    pending=readState(transitionFile);
  }
  if(cmd==='guide') {
    guardNoOptions(opts,['work','in','expect-workspace','snapshot','source-workspace-id']);
    if(params[0]==='read') params=params.slice(1);
    if(params.length!==1||!/^lantide:\/\//.test(params[0])) fail('CLI_USAGE','guide [read] lantide://URI');
    transport=await openTransport(config.connection,timeout);
    return finish({data:await transport.guide(params[0]),exit:0});
  }
  transport=await openTransport(config.connection,timeout);
  let catalogState=await getCatalog(profile,config.appVersion,config.connection.url,cmd==='tools');
  let catalog=catalogState.map;
  const refreshCatalog=async()=>{
    if(catalogState.fresh) return false;
    catalogState=await fetchCatalog(profile,config.appVersion,config.connection.url);
    catalog=catalogState.map;
    return true;
  };
  if(appTool) {
    // A null work attaches no saved identity: this route must work before any workspace selection.
    let cap=await descriptor(appTool,null,catalog);
    if(!cap&&await refreshCatalog()) cap=await descriptor(appTool,null,catalog);
    if(!cap) fail('CLI_TOOL_UNAVAILABLE',`${appTool} is not available on this Lantide Data desktop app. Update Lantide Data to a version that offers the Agent diagnostics export, then retry.`,versionInfo(config.appVersion));
    if(cmd==='describe') return {status:'ok',tool_name:appTool,...(catalog.get(appTool)?{direct:catalog.get(appTool)}:{}),capability:cap};
    if(cap.capability_id!==`lantide.tool.${appTool}`||cap.invocation!=='write'||cap.binding_state!=='available_before_selection') fail('CLI_TOOL_UNAVAILABLE',`The connection does not offer ${appTool} as a write capability available before workspace selection. The CLI will not select a workspace or send work identity to obtain it.`);
    if(!catalog.has('invoke_write_capability')) await refreshCatalog();
    if(!catalog.has('invoke_write_capability')) fail('CLI_TOOL_UNAVAILABLE','The selected tool or invocation route is not exposed.');
    return finish(await raw('invoke_write_capability',{capability_id:cap.capability_id,arguments:appArgs},true));
  }
  if(cmd==='tools') {
    if(params.length) fail('CLI_USAGE','tools accepts no positional arguments.');
    guardNoOptions(opts,['in','snapshot','source-workspace-id']); expected(work?.workspace,opts['expect-workspace']);
    return {status:'ok',tools:[...catalog.values()]};
  }
  const contextView=(data,saved,transition)=>({...data,profile,work:saved?.key||transition?workName:null,
    workspace_id:data?.context_identity?.bound_workspace??null,...versionInfo(config.appVersion),
    ...(transition?{local_transition:{kind:transition.kind,target:transition.target,
      recovery:transition.kind==='resume'?'Repeat resume with the same work and expected workspace.':'Check resume or repeat the exact original bind if no owner was returned.'}}:{})});
  const staleOwner=err=>err instanceof CliError&&err.payload?.code==='OWNER_KEY_INVALID';
  const recoverable=(saved,transition)=>Boolean(saved?.key&&typeof saved.workspace==='string'&&saved.workspace.trim()&&(!transition||transition.kind==='resume'));
  if(cmd==='status'||cmd==='resume') {
    if(params.length) fail('CLI_USAGE',`${cmd} accepts no positional arguments.`);
    guardNoOptions(opts,['in','snapshot','source-workspace-id']);
    if(cmd==='status') {
      let data;
      try { data=await checkBound(work,catalog); }
      catch(err) {
        if(!staleOwner(err)||!recoverable(work,pending)) throw err;
        expected(work.workspace,opts['expect-workspace']);
        return finish({exit:err.exit,data:{...err.payload,work:workName,workspace_id:work.workspace,
          message:'Saved work credential is invalid. Run resume to rebind the same workspace.',
          next_action:{command:'resume',work:workName,expected_workspace_id:work.workspace}}});
      }
      const actual=data?.context_identity?.bound_workspace;
      if(work?.key&&!pending) expected(actual,work.workspace);
      expected(actual,opts['expect-workspace']);
      return contextView(data,work,pending);
    }
    // A clean resume just confirms an existing binding. Do not contend with other readers.
    if(work?.key&&!pending) {
      let data;
      try { data=await checkBound(work,catalog); }
      catch(err) { if(!staleOwner(err)||!recoverable(work,pending)) throw err; }
      if(data) {
        // A concurrent switch/recovery may have started or finished during the check.
        const transition=readState(transitionFile), saved=readState(workFile);
        if(!transition&&saved?.key===work.key&&saved.workspace===work.workspace) {
          const actual=data?.context_identity?.bound_workspace;
          expected(actual,work.workspace); expected(actual,opts['expect-workspace']);
          return contextView(data,work);
        }
      }
    }
    const statusWorkspace=opts['expect-workspace']??work?.workspace;
    return locked(`mutation.${profile}.${workName}`,async()=>{
      const saved=readState(workFile), current=readState(transitionFile);
      if(!saved?.key) fail('CLI_WORK_MISSING',current?'Initial binding result is unknown; only the exact original command can recover it.':'No saved owner for this work. Do not bind to resume an old work.');
      secretValues.add(saved.key);
      const fingerprint=HASH(['resume',saved.workspace,saved.key]);
      let data;
      try { data=await checkBound(saved,catalog); }
      catch(err) {
        if(!staleOwner(err)||!recoverable(saved,current)) throw err;
        expected(saved.workspace,opts['expect-workspace']);
        if(current&&(current.target!==saved.workspace||current.fingerprint!==fingerprint)) {
          fail('CLI_WORK_BINDING_UNCERTAIN','The saved work changed during recovery. Inspect status before continuing.');
        }
        if(!catalog.has('select_workspace')) await refreshCatalog();
        if(!catalog.has('select_workspace')) fail('CLI_TOOL_UNAVAILABLE','The current profile does not expose select_workspace.');
        const intent=current??{kind:'resume',target:saved.workspace,fingerprint,idempotency:randomUUID()};
        if(!current) writeState(transitionFile,intent);
        const reply=await raw('select_workspace',{workspace_id:saved.workspace,activate_gui:false,idempotency_key:intent.idempotency},true);
        if(reply.exit) {
          if(reply.exit!==2&&reply.data?.status==='error'&&!reply.data?.operation_id) removeState(transitionFile);
          return finish(reply);
        }
        const accepted=adoption(reply,workName,profile,saved.workspace,null);
        writeState(workFile,accepted.state); removeState(transitionFile);
        const context=accepted.view.analysis_context;
        return {...(isObject(context)&&context.status!=='error'?context:{}),...accepted.view,
          binding:'recreated',...versionInfo(config.appVersion)};
      }
      const actual=data?.context_identity?.bound_workspace;
      if(current?.kind==='switch'&&actual===current.target) {
        expected(actual,opts['expect-workspace']);
        writeState(workFile,{...saved,workspace:actual}); removeState(transitionFile);
      } else {
        expected(actual,saved.workspace); expected(actual,opts['expect-workspace']);
        if(current?.kind==='switch') fail('CLI_WORK_SWITCH_UNCERTAIN','The old workspace is still selected. Wait for any in-flight switch, then explicitly retry the same switch.');
        if(current?.kind==='resume') {
          // A previous resume may have persisted the new key before removing its intent.
          if(current.target!==actual||current.fingerprint===fingerprint) fail('CLI_WORK_BINDING_UNCERTAIN','An earlier resume is still awaiting recovery.');
          removeState(transitionFile);
          return {...contextView(data,saved),binding:'recreated'};
        }
      }
      return contextView(data,saved,current?.kind==='switch'?undefined:current);
    },{
      busyMessage:'Another work operation is in progress. Wait for it to finish, then run status with the same --work and --expect-workspace. Do not bind again or remove an active lock.',
      busyFields:{next_action:{command:'status',work:workName,...(statusWorkspace?{expected_workspace_id:statusWorkspace}:{})}},
    });
  }
  if(cmd==='describe') {
    guardNoOptions(opts,['in','snapshot','source-workspace-id']); expected(work?.workspace,opts['expect-workspace']);
    if(params.length!==1||!TOOL.test(params[0])) fail('CLI_USAGE','describe TOOL');
    const name=params[0];
    let direct=catalog.get(name), cap=await descriptor(name,work,catalog);
    if(!direct&&!cap&&await refreshCatalog()) {
      direct=catalog.get(name);
      cap=await descriptor(name,work,catalog);
    }
    if(!direct&&!cap) fail('CLI_TOOL_UNAVAILABLE','The tool is not available on this connection.');
    return {status:'ok',tool_name:name,...(direct?{direct}:{}),...(cap?{capability:cap}:{})};
  }
  if(cmd==='bind'||cmd==='switch') {
    if(params.length!==1) fail('CLI_USAGE',`${cmd} WORKSPACE_ID`);
    params=['select_workspace',JSON.stringify({workspace_id:params[0],...(opts['keep-gui']?{activate_gui:false}:{})})];
  } else if(cmd!=='call') { params=[cmd,...params]; cmd='call'; }
  if(params.length<1||params.length>2||!TOOL.test(params[0])||(opts['args-file']&&params.length>1)) fail('CLI_USAGE','call TOOL [JSON|@FILE|-|--args-file FILE]');
  const name=params[0], args=argsOf(opts['args-file']?`@${opts['args-file']}`:params[1]);
  rejectReserved(args);
  if(INVOKERS.has(name)) fail('CLI_USAGE','Call the canonical target tool by name; the CLI chooses the invoker.');
  if(BOOTSTRAP.has(name)) {
    guardNoOptions(opts,['in','snapshot','source-workspace-id']);
    if(!catalog.has(name)) await refreshCatalog();
    if(!catalog.has(name)) fail('CLI_TOOL_UNAVAILABLE','The bootstrap tool is not available on this profile.');
    if(Object.hasOwn(args,'evict_session_ids')||Object.hasOwn(args,'idempotency_key')) fail('CLI_USAGE','Binding idempotency is managed locally; perform explicit writer eviction in the Lantide GUI.');
    const dest=name==='select_workspace'?args.workspace_id:args.workspace_name?.trim();
    if(typeof dest!=='string'||!dest.trim()||dest!==dest.trim()) fail('CLI_USAGE','Supply an explicit workspace identity.');
    return locked(`mutation.${profile}.${workName}`,async()=>{
      const old=readState(workFile), before=readState(transitionFile);
      if(old?.key) secretValues.add(old.key);
      expected(old?.workspace,opts['expect-workspace']);
      const switching=cmd==='switch';
      if(switching&&!old?.key) fail('CLI_WORK_MISSING','Switch requires the original work; bind is only for a new work.');
      if(!switching&&old?.key) fail('CLI_WORK_EXISTS','This work is already bound. Use resume or switch, or specify a new work name.');
      const kind=switching?'switch':'bind', fingerprint=HASH([kind,name,args,old?.workspace]);
      if(before&&(before.kind!==kind||before.fingerprint!==fingerprint)) fail('CLI_WORK_BINDING_UNCERTAIN','Another binding operation is awaiting recovery. Inspect status before changing it.');
      if(switching) {
        const data=await checkBound(old,catalog);
        const actual=data?.context_identity?.bound_workspace;
        if(before&&actual===dest) {
          writeState(workFile,{...old,workspace:dest}); removeState(transitionFile);
          return {status:'ok',profile,work:workName,workspace_id:dest,recovered:true,analysis_context:data};
        }
        expected(actual,old.workspace);
      }
      const intent=before??{kind,target:dest,fingerprint,idempotency:randomUUID()};
      if(!before) writeState(transitionFile,intent);
      const reply=await raw(name,{...args,...identity(old,catalog.get(name).inputSchema),...(!switching?{idempotency_key:intent.idempotency}:{})},true);
      if(reply.exit) {
        if(reply.exit!==2&&reply.data?.status==='error'&&!reply.data?.operation_id) removeState(transitionFile);
        return finish(reply);
      }
      const accepted=adoption(reply,workName,profile,dest,old);
      writeState(workFile,accepted.state); removeState(transitionFile);
      return accepted.view;
    });
  }
  if(pending&&!DISCOVERY.has(name)) fail('CLI_WORK_BINDING_UNCERTAIN','Resolve the unfinished binding operation before calling work tools.');
  expected(work?.workspace,opts['expect-workspace']);
  const target=opts.in;
  if(!target&&(opts.snapshot||opts['source-workspace-id'])) fail('CLI_USAGE','Snapshot identity flags require --in.');
  if(target&&!work?.key) fail('CLI_WORK_MISSING','Cross-workspace snapshot reads require saved bound work.');
  let direct=catalog.get(name);
  let cap=target||!direct?await descriptor(name,work,catalog):null;
  if(!direct&&!cap&&await refreshCatalog()) {
    direct=catalog.get(name);
    cap=target||!direct?await descriptor(name,work,catalog):null;
  }
  if(target&&(target===work.workspace||cap?.workspace_read_scope!=='cross_workspace_snapshot'||cap?.direct_only||!catalog.has('invoke_read_capability'))) fail('CLI_CROSS_WORKSPACE_UNAVAILABLE','Use --in for a different workspace on a capability advertised for snapshot reads; do not switch automatically.');
  if(!direct&&!cap) fail('CLI_TOOL_UNAVAILABLE','The exact tool name is not available on this connection.');
  const route=target?'invoke_read_capability':direct?name:cap.invocation==='read'?'invoke_read_capability':cap.invocation==='write'?'invoke_write_capability':name;
  if(!catalog.has(route)) await refreshCatalog();
  if(!catalog.has(route)) fail('CLI_TOOL_UNAVAILABLE','The selected tool or invocation route is not exposed.');
  if(!work?.key&&!DISCOVERY.has(name)&&!IMPORT.has(name)&&!SKILLS.has(name)) fail('CLI_WORK_MISSING','Specify the original work to resume, or bind a new work explicitly.');
  const bootImport=!work?.key&&IMPORT.has(name);
  if(bootImport&&name==='prepare_workspace_import'&&(args.action!=='import_new'||typeof args.idempotency_key!=='string'||!args.idempotency_key.trim())) fail('CLI_USAGE','Unbound import_new requires the explicit action and a stable idempotency_key in the request.');
  if(bootImport&&name!=='prepare_workspace_import'&&!args.import_id) fail('CLI_USAGE','Pass the import_id from the original import receipt.');
  const outer=identity(work,catalog.get(route).inputSchema);
  const source={...(opts.snapshot?{snapshot_id:opts.snapshot}:{}),...(opts['source-workspace-id']?{workspace_id:opts['source-workspace-id']}:{})};
  const invoke=async()=>{
    const readOnly=target||DISCOVERY.has(name)||route==='invoke_read_capability'||/\bSide effect: read_only\./.test(direct?.description??'');
    const result=await raw(route,route===name?{...args,...outer}:{capability_id:cap.capability_id,arguments:args,...outer,...(target?{target_workspace_id:target,...(Object.keys(source).length?{expected_source:source}:{})}:{})},!readOnly);
    if(typeof result.data?.owner_key==='string') secretValues.add(result.data.owner_key);
    if(bootImport&&result.exit===0&&typeof result.data?.owner_key==='string'&&typeof result.data?.workspace_id==='string') {
      writeState(workFile,{key:result.data.owner_key,workspace:result.data.workspace_id});
    }
    return finish(result);
  };
  if(!bootImport) return invoke();
  return locked(`mutation.${profile}.${workName}`,()=>{
    if(readState(workFile)||readState(transitionFile)) fail('CLI_WORK_EXISTS','The import work name is already in use. Inspect status before continuing.');
    return invoke();
  });
}

try { print(await main(process.argv.slice(2))); }
catch(e) {
  const data=e instanceof CliError?e.payload:{status:'error',code:requestDispatched?'CLI_RESULT_UNKNOWN':'CLI_CALL_FAILED',message:requestDispatched?'A request was dispatched but no verified receipt was received. Check the relevant status or operation before retrying.':(e.code==='ENOENT'?'A required file does not exist.':'Transport or local I/O failed.'),...(e.status&&Number.isInteger(e.status)?{http_status:e.status}:{})};
  if(!(e instanceof CliError)&&!requestDispatched) {
    const text=typeof e.message==='string'?e.message:'';
    const serverCode=text.match(/\b(?:PERSISTENT_PROFILE_[A-Z_]+|MCP_CONNECTION_AUTH_[A-Z_]+|MCP_RUNTIME_DESCRIPTOR_STALE|PERSISTENT_LISTENER_NOT_READY)\b/)?.[0];
    if(serverCode) data.code=serverCode;
  }
  print(data); reportExit=e instanceof CliError?(e.exit??exitFor(data)):exitFor(data);
} finally { if(transport) { try { await transport.close(); } catch { /* No retry. */ } } }
process.exitCode=reportExit;
