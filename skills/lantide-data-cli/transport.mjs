import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fail,isObject } from './state.mjs';
import { loadMcporter } from './dependencies.mjs';
export const server='lantide-data';
export function localConnection() {
  const appHome=process.platform==='win32'
    ? process.env.APPDATA || path.join(os.homedir(),'AppData','Roaming')
    : process.platform==='darwin' ? path.join(os.homedir(),'Library','Application Support')
      : process.env.XDG_CONFIG_HOME || path.join(os.homedir(),'.config');
  const file=process.env.LANTIDE_CLI_LOCAL_CONNECTION_FILE || path.join(appHome,'Lantide Data','LantideData_BE','local-cli-connection.json');
  let payload;
  try {
    const stat=fs.lstatSync(file);
    if (!stat.isFile()||stat.isSymbolicLink()||(process.platform!=='win32'&&(stat.uid!==process.getuid()||(stat.mode&0o077)))) {
      fail('CLI_LOCAL_CONNECTION_INVALID','Local CLI connection data is not a private desktop file.');
    }
    payload=JSON.parse(fs.readFileSync(file,'utf8'));
  } catch (err) {
    if (err.code==='ENOENT') fail('CLI_LOCAL_CONNECTION_MISSING','Start Lantide Data 0.4.2 or newer on this machine, then run status.');
    if (err.code==='CLI_LOCAL_CONNECTION_INVALID'||err.payload) throw err;
    fail('CLI_LOCAL_CONNECTION_INVALID','Could not read the Local CLI connection. Restart Lantide Data.');
  }
  const version=typeof payload?.app_version==='string'?/^(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/.exec(payload.app_version):null;
  if(payload?.schema_version!==1||!version||(+version[1]===0&&(+version[2]<4||(+version[2]===4&&+version[3]<2)))) {
    fail('CLI_LOCAL_CONNECTION_VERSION','This Skill requires Lantide Data 0.4.2 or newer.');
  }
  if(payload.status==='disabled') fail('CLI_LOCAL_CONNECTION_DISABLED','Enable Local CLI in Lantide Agent Integration.');
  if(payload.status!=='ready') fail('CLI_LOCAL_CONNECTION_NOT_READY','Wait for Local CLI to be ready in Lantide Agent Integration, then retry.');
  let url;
  try { url=new URL(payload.url); } catch { fail('CLI_LOCAL_CONNECTION_INVALID','Local CLI connection data has an invalid endpoint.'); }
  if (!['127.0.0.1','localhost','[::1]'].includes(url.hostname)||url.protocol!=='http:'||url.username||url.password||url.search||url.hash||url.pathname!=='/mcp'||typeof payload.profile_id!=='string'||!/^pc_[a-f0-9]{32}$/.test(payload.profile_id)||!isObject(payload.headers)||!/^Bearer [A-Za-z0-9_-]+$/.test(payload.headers.Authorization||'')) {
    fail('CLI_LOCAL_CONNECTION_INVALID','Expected the desktop-owned loopback Local CLI connection.');
  }
  return {profileId:payload.profile_id,appVersion:payload.app_version,connection:{url:url.href,headers:{Authorization:payload.headers.Authorization}}};
}
export async function openTransport(connection,timeout) {
  const {createRuntime} = await loadMcporter();
  const logger=Object.fromEntries(['debug','info','warn','error'].map(k=>[k,()=>{}]));
  const runtime=await createRuntime({servers:[{name:server,protocolVersion:'legacy',command:{kind:'http',url:new URL(connection.url),headers:connection.headers}}],clientInfo:{name:'lantide-data-cli',version:'1.0.0'},logger});
  return {
    tools:()=>runtime.listTools(server,{includeSchema:true,disableOAuth:true,timeoutMs:timeout}),
    call:(name,args)=>runtime.callTool(server,name,{args,disableOAuth:true,timeoutMs:timeout}),
    guide:uri=>runtime.readResource(server,uri,{disableOAuth:true}),
    close:()=>runtime.close(),
  };
}
export function unpack(result) {
  if (isObject(result?.structuredContent)) return result.structuredContent;
  if (result?.content?.length===1&&result.content[0]?.type==='text') {
    try { const data=JSON.parse(result.content[0].text); if(isObject(data)) return data; } catch { /* Keep original MCP response. */ }
  }
  return result;
}
export function exitFor(data,isError=false) {
  const code=data?.code??'';
  const state=data?.status??data?.state??'';
  if (/^pending_approval$|^awaiting_(user|confirmation|approval|review)$|^(confirmation|approval|gui_review)_required$/i.test(state)||/(?:_CONFIRMATION|_APPROVAL|GUI_REVIEW)_REQUIRED$/.test(code)) return 2;
  if (/^(OWNER_|WORKSPACE_BINDING_|CLI_WORK_|WORKSPACE_SELECTION_REQUIRED)/.test(code)) return 3;
  if (/^(CAPABILITY_NOT_FOUND|CAPABILITY_DIRECT_CALL_REQUIRED|CLI_TOOL_UNAVAILABLE|CLI_CROSS_WORKSPACE|CROSS_WORKSPACE|SOURCE_SNAPSHOT_MISMATCH|SOURCE_CHANGED_DURING_READ|PERSISTENT_PROFILE_|MCP_CONNECTION_AUTH_|WORKSPACE_NOT_ALLOWED)|(?:FORBIDDEN|UNAVAILABLE|NOT_ALLOWED)$/.test(code)) return 4;
  if(isError||data?.ok===false||['failed','error','cancelled','canceled'].includes(state)) return 1;
  return 0;
}
