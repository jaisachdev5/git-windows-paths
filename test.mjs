import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';

test('checks real trees without checking out invalid paths', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'git-windows-paths-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (args, input) => execFileSync('git', args, { cwd, input, encoding: 'utf8' }).trim();
  git(['init', '--bare', '--quiet']);
  const blob = git(['hash-object', '-w', '--stdin'], 'sample');
  const tree = entries => git(['mktree', '-z'], entries.join('\0') + '\0');
  const file = name => '100644 blob ' + blob + '\t' + name;
  const child = tree([file('ok.txt')]);
  const check = ref => spawnSync(process.execPath, [fileURLToPath(new URL('./check.mjs', import.meta.url)), ref], { cwd, encoding: 'utf8' });
  assert.equal(check(child).status, 0);
  const bad = tree([file('NUL.txt'), file('end.'), file('a?b'), file('tab\there'),
    '040000 tree ' + child + '\tSrc', '040000 tree ' + child + '\tsrc']);
  const result = check(bad);
  assert.equal(result.status, 1);
  for (const reason of ['reserved device name', 'trailing dot or space', 'invalid Windows character', 'case collision with "Src"']) {
    assert.ok(result.stdout.includes(reason), result.stdout);
  }
  assert.ok(result.stdout.includes('"tab\\there"'));
  assert.equal(check('missing-ref').status, 2);
});
