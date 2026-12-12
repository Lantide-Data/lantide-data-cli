import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { fail, home } from './state.mjs';

const skill = fileURLToPath(new URL('.', import.meta.url));
const packageFiles = ['package.json', 'package-lock.json'];
const loader = 'mcporter-loader.mjs';
const loaderContent = "export {createRuntime} from 'mcporter';\n";

function directory(target) {
  try { fs.mkdirSync(target, {mode: 0o700}); }
  catch (err) { if (err.code !== 'EEXIST') throw err; }
  const stat = fs.lstatSync(target);
  if (!stat.isDirectory() || stat.isSymbolicLink() || (process.platform !== 'win32' && (stat.uid !== process.getuid() || stat.mode & 0o077))) {
    fail('CLI_DEPENDENCY_CACHE_INVALID', 'The dependency cache must be a private, user-owned directory.');
  }
}

function published(dir) {
  try { return fs.lstatSync(dir).isDirectory() && fs.readFileSync(path.join(dir, loader), 'utf8') === loaderContent; }
  catch (err) { if (err.code === 'ENOENT') return false; throw err; }
}

export async function loadMcporter() {
  const manifests = packageFiles.map(name => fs.readFileSync(path.join(skill, name)));
  const pin = JSON.parse(manifests[0]).dependencies.mcporter;
  // Keep an existing pinned development install usable without npm or a cache.
  let localVersion;
  try { localVersion = JSON.parse(fs.readFileSync(path.join(skill, 'node_modules', 'mcporter', 'package.json'), 'utf8')).version; }
  catch (err) { if (err.code !== 'ENOENT') throw err; }
  if (localVersion === pin) {
    try { return await import('mcporter'); }
    catch (err) { if (err.code !== 'ERR_MODULE_NOT_FOUND') throw err; }
  }

  // CLI validated the private state directory before opening the transport.
  const base = path.join(home, 'dependencies');
  directory(base);
  const key = createHash('sha256').update(JSON.stringify([2, process.platform, process.arch, process.versions.node.split('.')[0]])).update(manifests[0]).update('\0').update(manifests[1]).digest('hex');
  const final = path.join(base, key);
  const load = () => import(pathToFileURL(path.join(final, loader)).href);
  if (fs.existsSync(final)) {
    if (published(final)) return load();
    fail('CLI_DEPENDENCY_CACHE_INVALID', 'The dependency cache entry is incomplete. Remove that entry before retrying, or use a different private CLI home.');
  }

  const stage = fs.mkdtempSync(path.join(base, '.install-'));
  try {
    for (const [i, name] of packageFiles.entries()) fs.writeFileSync(path.join(stage, name), manifests[i]);
    process.stderr.write(`Lantide CLI: preparing mcporter ${pin} for first use.\n`);
    // Git Bash handles npm.cmd and paths with spaces on Windows. No user input
    // or connection data is interpolated into the shell command.
    const install = spawnSync('bash', ['-c', 'command -v npm >/dev/null 2>&1 || exit 127; exec npm ci --ignore-scripts --omit=dev --no-audit --no-fund --no-progress'], {
      cwd: stage, stdio: 'ignore', timeout: 120_000, windowsHide: true,
    });
    if (install.status === 127) fail('CLI_NPM_REQUIRED', 'Install Node.js 24+ with npm, then retry.');
    if (install.error || install.status !== 0) fail('CLI_DEPENDENCY_INSTALL_FAILED', 'Could not install the locked dependencies. Check npm registry connectivity and retry.');
    fs.writeFileSync(path.join(stage, loader), loaderContent);
    const probe = spawnSync(process.execPath, ['--input-type=module', '-e', `import {createRuntime} from './${loader}'; if (typeof createRuntime !== 'function') process.exit(1);`], {
      cwd: stage, stdio: 'ignore', timeout: 30_000, windowsHide: true,
    });
    if (probe.error || probe.status !== 0) fail('CLI_DEPENDENCY_INSTALL_FAILED', 'The installed mcporter library could not load. Verify Node.js 24+ and retry.');
    try { fs.renameSync(stage, final); }
    catch (err) { if (!published(final)) throw err; }
    return await load();
  } finally {
    fs.rmSync(stage, {recursive: true, force: true});
  }
}
