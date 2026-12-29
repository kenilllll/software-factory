/** How the factory works on its own repo. */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import { traps } from '#packages/test-kit/traps.ts';
import { copyPackages } from '#services/repo-prep/install/copy-packages.ts';

/** The full check refuses copied code. A new test must hear that while its writer can still change it.
 * A hidden test always has `hidden` in its name and never enters the repo, so it may repeat set-up. */
const LINT_AND_COPIES = `pnpm exec biome lint --error-on-warnings "$@" || exit 1
case "$*" in *hidden*) exit 0 ;; esac
found=$(pnpm --silent copies) && exit 0
echo "$found" | grep -A 2 'Clone found'
echo 'These lines are copied from another file. Write the set-up in another, shorter way.'
exit 1`;

export function selfRepo(sourceDir: string, remotePath: string): RepoProfile {
  return {
    name: 'factory',
    remoteUrl: pathToFileURL(remotePath).href,
    parentBranch: 'main',
    setup: copyBothPackages(sourceDir),
    tidy: ['pnpm', '--silent', 'format'],
    lintFiles: ['sh', '-c', LINT_AND_COPIES, 'lint'],
    typeCheck: ['pnpm', '--silent', 'types'],
    testFiles: ['node', '--test', '--test-reporter=tap'],
    passedLine: 'ok \\d+ - {name}',
    failedLine: 'not ok \\d+ - {name}',
    assertedLine: "code: 'ERR_ASSERTION'",
    traps,
    fullCheck: ['pnpm', '--silent', 'gate', '--room'],
    protectedPaths: [
      'contracts',
      'tools',
      'tickets',
      'package.json',
      'pnpm-lock.yaml',
      'docs/working-rules.md',
      'config',
    ],
  };
}

/** The web app has packages of its own. A branch from before the web app has no such folder. */
function copyBothPackages(sourceDir: string): string[] {
  const web = path.join(sourceDir, 'apps/web');
  const root = inShell(copyPackages(sourceDir));
  const own = inShell(copyPackages(web, process.platform, 'apps/web/node_modules'));
  return ['sh', '-c', `${root} && { [ ! -d apps/web ] || ${own}; }`];
}

function inShell(command: string[]): string {
  return command.map((word) => `'${word.replaceAll("'", `'\\''`)}'`).join(' ');
}

/** The `owner/name` of the checkout's GitHub remote, so local runs file under the same folder. */
export function githubName(sourceDir: string, fallback: string): string {
  try {
    const args = ['-C', sourceDir, 'remote', 'get-url', 'origin'];
    const url = execFileSync('git', args, { encoding: 'utf8', stdio: 'pipe' }).trim();
    return /github\.com[/:]([\w.-]+\/[\w.-]+?)(\.git)?$/.exec(url)?.[1] ?? fallback;
  } catch {
    return fallback;
  }
}
