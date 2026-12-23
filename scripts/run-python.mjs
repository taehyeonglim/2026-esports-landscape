// Run an operations command with an interpreter that has its dependencies.
// A system upgrade can move `python3` to a release without them; the suite must
// then use another installed interpreter or stop, never run a partial set.
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const CANDIDATES = ['python3', 'python3.14', 'python3.13', 'python3.12', 'python3.11'];
const PROBE = 'import sys, jsonschema; sys.exit(sys.version_info < (3, 11))';

const hasDependencies = command => spawnSync(command, ['-c', PROBE], { stdio: 'ignore' }).status === 0;

export function pickPython(candidates = CANDIDATES, usable = hasDependencies) {
  const command = candidates.find(usable);
  if (!command) throw new Error(`No Python 3.11+ with jsonschema among ${candidates.join(', ')}. Install it with: python3.11 -m pip install '.[operations]'`);
  return command;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const command = pickPython();
  console.log(`Running with ${command}.`);
  const { status, error } = spawnSync(command, process.argv.slice(2), { stdio: 'inherit' });
  if (error) throw error;
  process.exitCode = status ?? 1;
}
