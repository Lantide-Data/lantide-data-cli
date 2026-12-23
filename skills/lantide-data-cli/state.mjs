import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';

export class CliError extends Error {
  constructor(code,message,fields={}) { super(message); this.payload={status:'error',code,message,...fields}; }
}
export function fail(code,message,fields) { throw new CliError(code,message,fields); }
export const isObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
export function json(text) { try { return JSON.parse(text.replace(/^\uFEFF/,'')); } catch { fail('CLI_INVALID_JSON','Invalid JSON.'); } }
export function object(v) { if (!isObject(v)) fail('CLI_INVALID_JSON','Expected a JSON object.'); return v; }
const win=process.platform==='win32';
export const home=process.env.LANTIDE_CLI_HOME || (win?path.join(process.env.LOCALAPPDATA||os.homedir(),'Lantide CLI'):path.join(os.homedir(),'.lantide-cli'));

export function privateDirectory(create) {
  let fresh=false;
  try {
    if (!fs.existsSync(home)) {
      if (!create) fail('CLI_WORK_MISSING','No local CLI work is stored yet.');
      fs.mkdirSync(home,{mode:0o700}); fresh=true;
    }
    const stat=fs.lstatSync(home);
    if (!stat.isDirectory() || stat.isSymbolicLink()) throw Error();
    if (!win) { if (stat.uid!==process.getuid() || (stat.mode&0o077)) throw Error(); return; }
    execFileSync(path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe'),['-NoProfile','-NonInteractive','-Command',`
      $ErrorActionPreference='Stop'; $p=$env:LANTIDE_PRIVATE_DIRECTORY
      $id=[System.Security.Principal.WindowsIdentity]::GetCurrent().User
      $acl=Get-Acl -LiteralPath $p
      if ($acl.GetOwner([System.Security.Principal.SecurityIdentifier]) -ne $id) { throw 'Wrong state owner' }
      $rules=@($acl.GetAccessRules($true,$true,[System.Security.Principal.SecurityIdentifier]))
      $flags=[System.Security.AccessControl.InheritanceFlags]'ContainerInherit,ObjectInherit'
      if ($acl.AreAccessRulesProtected -and $rules.Count -eq 1 -and $rules[0].IdentityReference -eq $id -and $rules[0].FileSystemRights -eq 'FullControl' -and $rules[0].InheritanceFlags -eq $flags -and $rules[0].AccessControlType -eq 'Allow' -and $rules[0].PropagationFlags -eq 'None') { exit 0 }
      if ($env:LANTIDE_PRIVATE_NEW -ne '1') { throw 'State directory is not private' }
      $acl.SetAccessRuleProtection($true,$false)
      foreach($r in $acl.GetAccessRules($true,$false,[System.Security.Principal.SecurityIdentifier])) { $acl.RemoveAccessRuleAll($r) }
      $acl.AddAccessRule([System.Security.AccessControl.FileSystemAccessRule]::new($id,'FullControl',$flags,'None','Allow'))
      Set-Acl -LiteralPath $p -AclObject $acl
    `],{stdio:'ignore',windowsHide:true,env:{...process.env,LANTIDE_PRIVATE_DIRECTORY:home,LANTIDE_PRIVATE_NEW:fresh?'1':'0'}});
  } catch (e) { if (e instanceof CliError) throw e; fail('CLI_PRIVATE_STATE_REQUIRED','The state directory must belong to the current user and deny access to other users.'); }
}
export function readState(name) {
  const target=path.join(home,name);
  let stat;
  try { stat=fs.lstatSync(target); } catch(e) { if(e.code==='ENOENT') return null; throw e; }
  if (!stat.isFile()||stat.isSymbolicLink()||(!win&&(stat.uid!==process.getuid()||(stat.mode&0o077)))) fail('CLI_PRIVATE_STATE_REQUIRED','A state file is not private.');
  // A process can finish a binding transition and remove its intent after lstat.
  try { return object(json(fs.readFileSync(target,'utf8'))); }
  catch(e) { if(e.code==='ENOENT') return null; throw e; }
}
export function writeState(name,value) {
  const temp=path.join(home,`.${randomUUID()}.tmp`);
  try {
    const fd=fs.openSync(temp,'wx',0o600);
    try { fs.writeFileSync(fd,JSON.stringify(value),'utf8'); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    fs.renameSync(temp,path.join(home,name));
  } finally { fs.rmSync(temp,{force:true}); }
}
export function removeState(name) { fs.rmSync(path.join(home,name),{force:true}); }
export async function locked(name,fn,{busyMessage='A work operation holds the lock. Do not clear it until its process is verified stopped.',busyFields}={}) {
  const target=path.join(home,`${name}.lock`);
  try { fs.mkdirSync(target,{mode:0o700}); } catch(e) { if(e.code==='EEXIST') fail('CLI_WORK_BUSY',busyMessage,busyFields); throw e; }
  try { fs.writeFileSync(path.join(target,'pid'),`${process.pid}\n`,{mode:0o600}); return await fn(); }
  finally { fs.rmSync(target,{recursive:true,force:true}); }
}
