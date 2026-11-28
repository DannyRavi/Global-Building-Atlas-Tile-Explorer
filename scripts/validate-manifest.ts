/**
 * Validate the committed manifest against the source listings and the global grid.
 *
 * Usage:
 *   npm run validate:manifest
 */
import { resolve } from 'node:path';
import { DATASET_NAMES, type DatasetName } from '../src/types/index.js';
import { parseAllListings } from '../src/lib/dataset-parser.js';
import {
  buildManifest,
  buildManifestReport,
  computeAvailability,
} from '../src/lib/manifest-builder.js';
import { generateGlobalTiles } from '../src/lib/tile-generator.js';
import { indexManifest, validateManifest } from '../src/lib/manifest.js';
import { computeAvailabilityStats } from '../src/lib/geo-utils.js';
import {
  displayPath,
  formatNumber,
  parseArgs,
  readTextFile,
  resolveInput,
} from './lib/files.js';

const DEFAULT_MANIFEST = 'public/data/manifest.json';

function fail(messages: string[]): void {
  console.error('\nManifest validation FAILED:');
  for (const message of messages) console.error(`  - ${message}`);
  process.exitCode = 1;
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));
  const manifestPath = resolve(args.get('manifest') ?? DEFAULT_MANIFEST);

  const lod1Path = resolveInput(
    args.get('lod1'),
    ['LoD1.md', 'LOD1.md', 'lod1.md'],
    'LoD1 Markdown listing',
  );
  const polygonPath = resolveInput(
    args.get('polygon'),
    ['Polygon.md', 'polygon.md'],
    'Polygon Markdown listing',
  );

  const results = parseAllListings({
    LoD1: readTextFile(lod1Path),
    Polygon: readTextFile(polygonPath),
  });
  const expected = buildManifest(results);
  const expectedReport = buildManifestReport(results, {
    LoD1: displayPath(lod1Path),
    Polygon: displayPath(polygonPath),
  });

  const errors: string[] = [];

  let manifest;
  try {
    const parsed: unknown = JSON.parse(readTextFile(manifestPath));
    manifest = validateManifest(parsed);
  } catch (error) {
    fail([`Cannot read or validate ${displayPath(manifestPath)}: ${(error as Error).message}`]);
    return;
  }

  if (JSON.stringify(manifest) !== JSON.stringify(expected)) {
    errors.push('Committed manifest does not match a fresh build from the Markdown listings.');
  }

  for (const dataset of DATASET_NAMES) {
    if (manifest.datasets[dataset].extension !== expected.datasets[dataset].extension) {
      errors.push(`${dataset} extension mismatch.`);
    }
  }

  try {
    indexManifest(manifest);
  } catch (error) {
    errors.push(`Manifest indexing failed: ${(error as Error).message}`);
  }

  const tiles = generateGlobalTiles(manifest);
  if (tiles.length !== 2592) {
    errors.push(`Expected 2592 grid cells but generated ${tiles.length}.`);
  }

  const actualAvailability = computeAvailability(results);
  const tileAvailability = computeAvailabilityStats(tiles);
  if (
    actualAvailability.withBoth !== tileAvailability.withBoth ||
    actualAvailability.onlyLod1 !== tileAvailability.onlyLod1 ||
    actualAvailability.onlyPolygon !== tileAvailability.onlyPolygon ||
    actualAvailability.withNeither !== tileAvailability.withNeither
  ) {
    errors.push('Tile availability derived from the manifest disagrees with the listings.');
  }

  const fatalIssues = expectedReport.issues.filter(
    (issue) =>
      issue.kind === 'invalid' ||
      issue.kind === 'unmatched' ||
      issue.kind === 'duplicate' ||
      issue.kind === 'directory',
  );
  if (fatalIssues.length > 0) {
    errors.push(`Listings contain ${fatalIssues.length} fatal parsing issue(s).`);
  }

  if (errors.length > 0) {
    fail(errors);
    return;
  }

  const totalFiles = DATASET_NAMES.reduce(
    (total: number, dataset: DatasetName) =>
      total +
      Object.values(manifest.datasets[dataset].continents).reduce(
        (sum, filenames) => sum + filenames.length,
        0,
      ),
    0,
  );

  console.log('Manifest validation PASSED');
  console.log(`  Manifest          : ${displayPath(manifestPath)}`);
  console.log(`  Repository        : ${manifest.repository}@${manifest.branch}`);
  console.log(`  Grid cells        : ${formatNumber(tiles.length)}`);
  console.log(`  File entries      : ${formatNumber(totalFiles)}`);
  for (const dataset of DATASET_NAMES) {
    console.log(
      `  ${dataset.padEnd(17)}: ${formatNumber(expectedReport.datasets[dataset].files)} files / ${formatNumber(expectedReport.datasets[dataset].uniqueTiles)} tiles`,
    );
  }
  console.log(
    `  Availability      : both ${formatNumber(tileAvailability.withBoth)}, LoD1 only ${formatNumber(tileAvailability.onlyLod1)}, Polygon only ${formatNumber(tileAvailability.onlyPolygon)}, neither ${formatNumber(tileAvailability.withNeither)}`,
  );
  console.log('  Checks            : byte-identical rebuild, canonical filenames, 2592 cells, availability equality');
}

main();
