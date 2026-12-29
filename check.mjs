import { spawn } from 'node:child_process';
import { StringDecoder } from 'node:string_decoder';

const args = process.argv.slice(2);
if (args.length > 1 || args[0]?.startsWith('-')) {
  console.error('Usage: node check.mjs [commit-or-tree]');
  process.exit(2);
}

// Include directory entries so that Src/a and src/b expose the conflict once.
const git = spawn('git', ['ls-tree', '-r', '-t', '-z', '--name-only', '--full-tree', args[0] ?? 'HEAD'],
  { stdio: ['ignore', 'pipe', 'inherit'] });
const seen = new Map();
let failed = false;
function inspect(path) {
  const name = path.slice(path.lastIndexOf('/') + 1);
  const reasons = [];
  if (/[<>:"\\|?*\x00-\x1f]/u.test(name)) reasons.push('invalid Windows character');
  if (/[. ]$/u.test(name)) reasons.push('trailing dot or space');
  if (/^(?:con|prn|aux|nul|(?:com|lpt)[1-9¹²³]) *(?:\.|$)/iu.test(name)) reasons.push('reserved device name');
  const key = path.toLowerCase();
  if (seen.has(key)) reasons.push('case collision with ' + JSON.stringify(seen.get(key)));
  else seen.set(key, path);
  if (reasons.length) {
    failed = true;
    console.log(JSON.stringify(path) + ' — ' + reasons.join(', '));
  }
}
const decoder = new StringDecoder('utf8');
let pending = '';
git.stdout.on('data', chunk => {
  const entries = (pending + decoder.write(chunk)).split('\0');
  pending = entries.pop();
  for (const path of entries) inspect(path);
});
git.on('error', error => console.error(error.message));
git.on('close', code => { process.exitCode = code === 0 ? Number(failed) : 2; });
