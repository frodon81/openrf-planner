/* Developer utility: verify that every named import exists in the target module.
   Usage: node scripts/check-imports.mjs */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const dir = 'js';
const files = (await readdir(dir)).filter((f) => f.endsWith('.js'));
const exportsByFile = new Map();

await Promise.all(files.map(async (file) => {
  const source = await readFile(join(dir, file), 'utf8');
  const names = new Set();
  for (const match of source.matchAll(/export\s+(?:const|let|var|function|class)\s+([A-Za-z0-9_$]+)/g)) {
    names.add(match[1]);
  }
  for (const match of source.matchAll(/export\s*\{([^}]+)\}/g)) {
    for (const part of match[1].split(',')) {
      const pieces = part.trim().split(/\s+as\s+/);
      if (pieces.length) names.add(pieces[pieces.length - 1].trim());
    }
  }
  exportsByFile.set(`./${file}`, names);
}));

let problems = 0;
await Promise.all(files.map(async (file) => {
  const source = await readFile(join(dir, file), 'utf8');
  for (const match of source.matchAll(/import\s*\{([^}]+)\}\s*from\s*'(\.\/[^']+)'/g)) {
    const target = match[2];
    const available = exportsByFile.get(target);
    if (!available) {
      console.error(`${file}: missing module ${target}`);
      problems++;
      continue;
    }
    for (const part of match[1].split(',')) {
      const name = part.trim().split(/\s+as\s+/)[0].trim();
      if (name && !available.has(name)) {
        console.error(`${file}: '${name}' is not exported by ${target}`);
        problems++;
      }
    }
  }
}));

if (problems) {
  console.error(`\n${problems} import problem(s) found.`);
  process.exit(1);
}
console.log(`All named imports resolve across ${files.length} modules.`);
