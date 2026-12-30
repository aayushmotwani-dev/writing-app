// Shrinks the model and puts it into the app: node pack.mjs
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const TO = process.argv[2] ?? '../public/desk/';
// The app looks parts up by name, so nothing may be merged
execFileSync(process.execPath, ['node_modules/@gltf-transform/cli/bin/cli.js', 'optimize', 'out/typewriter.glb', `${TO}typewriter.glb`, '--compress', 'meshopt',
  '--flatten', 'false', '--join', 'false', '--instance', 'false', '--palette', 'false', '--simplify', 'false', '--prune-attributes', 'false'], { stdio: 'ignore' });
await createRequire(import.meta.url)('sharp')('out/typewriter-ao.png').webp({ quality: 80 }).toFile(`${TO}typewriter-ao.webp`);
