const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const manifestPath = path.join(dist, 'mf-manifest.json');

const read = filePath => fs.readFileSync(filePath, 'utf8');
const exists = filePath => fs.existsSync(filePath);

const assert = (condition, message) => {
  if (!condition) {
    throw new Error(message);
  }
};

const walk = directory => {
  if (!exists(directory)) {
    return [];
  }

  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const entryPath = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(entryPath) : [entryPath];
  });
};

assert(exists(manifestPath), 'Run `pnpm build:nanoid` first');

const manifest = JSON.parse(read(manifestPath));
const nanoidEntry = manifest.shared?.find(shared => shared.name === 'nanoid');

assert(nanoidEntry, 'Expected mf-manifest.json to contain shared nanoid');

const emittedFallbacks = walk(path.join(dist, 'independent-packages', 'nanoid'))
  .filter(filePath => filePath.endsWith('share-entry.js'))
  .map(filePath => path.relative(dist, filePath));
const emittedVersions = emittedFallbacks.map(filePath => filePath.split(path.sep)[2]);

assert(
  emittedFallbacks.length > 0,
  'Expected at least one emitted nanoid fallback share-entry.js',
);
assert(
  nanoidEntry.version !== emittedVersions[0],
  [
    'Expected nanoid manifest/fallback version desync.',
    `Manifest shared version: ${nanoidEntry.version}`,
    `Emitted fallback versions: ${emittedVersions.join(', ')}`,
  ].join('\n'),
);

console.log('Verified nanoid manifest/fallback version desync:');
console.log(
  JSON.stringify(
    {
      manifestVersion: nanoidEntry.version,
      manifestRequiredVersion: nanoidEntry.requiredVersion,
      emittedFallbacks,
    },
    null,
    2,
  ),
);
