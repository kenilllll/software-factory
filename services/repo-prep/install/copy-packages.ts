/** The command that fills a room with packages installed elsewhere: a room has no network. */
import path from 'node:path';

/** It shares the disk blocks where the disk can, which is quick. The flag for that differs. */
export function copyPackages(
  from: string,
  platform: string = process.platform,
  to = 'node_modules',
): string[] {
  const flags = platform === 'darwin' ? ['-Rc'] : ['-R', '--reflink=auto'];
  return ['cp', ...flags, path.join(from, 'node_modules'), to];
}
