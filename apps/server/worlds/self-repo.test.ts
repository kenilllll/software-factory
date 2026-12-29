/** The factory's own lint and type commands must reject what its full check rejects. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { tempDir } from '#packages/test-kit/repo.ts';
import { selfRepo } from './self-repo.ts';

const SOURCE_DIR = path.resolve(import.meta.dirname, '../../..');

test('its commands reject an unused type import that the runner would accept', async () => {
  const repo = selfRepo(SOURCE_DIR, '/nowhere/remote.git');
  const room = await tempDir();
  const run = ([program = '', ...args]: string[]) => {
    const done = spawnSync(program, args, { cwd: room, encoding: 'utf8' });
    return { status: done.status, output: `${done.stdout}${done.stderr}` };
  };
  for (const file of ['package.json', 'biome.json', 'tsconfig.json']) {
    await copyFile(path.join(SOURCE_DIR, file), path.join(room, file));
  }
  assert.equal(run(repo.setup).status, 0);
  const unused = "import type { Stats } from 'node:fs';\nexport const one = 1;\n";
  await writeFile(path.join(room, 'unused.test.ts'), unused);

  const lint = run([...repo.lintFiles, 'unused.test.ts']);
  assert.notEqual(lint.status, 0);
  assert.match(lint.output, /noUnusedImports/);
  const types = run(repo.typeCheck);
  assert.notEqual(types.status, 0);
  assert.match(types.output, /TS6(133|196)/);
});

test('its lint command refuses copied code in a test, but not in a hidden one', async () => {
  const repo = selfRepo(SOURCE_DIR, '/nowhere/remote.git');
  const room = await tempDir();
  const inRoom = ([program = '', ...args]: string[]) =>
    spawnSync(program, args, { cwd: room, encoding: 'utf8' });
  await mkdir(path.join(room, 'config'));
  for (const file of ['package.json', 'biome.json', 'config/jscpd.json']) {
    await copyFile(path.join(SOURCE_DIR, file), path.join(room, file));
  }
  assert.equal(inRoom(repo.setup).status, 0);
  const lines = Array.from(
    { length: 12 },
    (_, i) => `export const n${i} = [${i}, 'a', { b: ${i} }];`,
  );
  await writeFile(path.join(room, 'old.test.ts'), `${lines.join('\n')}\n`);
  assert.equal(inRoom([...repo.lintFiles, 'old.test.ts']).status, 0);
  await writeFile(path.join(room, 'new-hidden.test.ts'), `${lines.join('\n')}\n`);
  assert.equal(inRoom([...repo.lintFiles, 'new-hidden.test.ts']).status, 0);
  await rename(path.join(room, 'new-hidden.test.ts'), path.join(room, 'new.test.ts'));
  const refused = inRoom([...repo.lintFiles, 'new.test.ts']);
  assert.equal(refused.status, 1, refused.stderr);
  assert.match(refused.stdout, /new\.test\.ts[\s\S]*shorter way/);
});

test('a room gets the packages of the web app too, when it has one', async () => {
  const [home, room, older] = [await tempDir(), await tempDir(), await tempDir()];
  const source = path.join(home, "it's here");
  for (const folder of ['.', 'apps/web']) {
    await mkdir(path.join(source, folder, 'node_modules/one'), { recursive: true });
  }
  await mkdir(path.join(room, 'apps/web'), { recursive: true });
  const [program = '', ...args] = selfRepo(source, '/nowhere/remote.git').setup;
  for (const cwd of [room, older]) assert.equal(spawnSync(program, args, { cwd }).status, 0);
  assert.ok(existsSync(path.join(room, 'node_modules/one')));
  assert.ok(existsSync(path.join(room, 'apps/web/node_modules/one')));
  assert.ok(!existsSync(path.join(older, 'apps')));
});
