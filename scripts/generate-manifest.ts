/**
 * Build the static dataset manifest from the published Markdown listings.
 *
 * Usage:
 *   npm run generate:manifest
 *   npx tsx scripts/generate-manifest.ts --lod1 LOD1.md --polygon Polygon.md \
 *     --out public/data/manifest.json --report reports/manifest-report.json
 *
 * The script is deterministic: identical inputs always produce identical bytes.
 */
import { resolve } from 'node:path';
import {
  DATASET_NAMES,
  type DatasetName,
} from '../src/types/index.js';
import { parseAllListings } from '../src/lib/dataset-parser.js';
import {
  buildManifest,
  buildManifestReport,
} from '../src/lib/manifest-builder.js';
import {
  displayPath,
  formatNumber,
  parseArgs,
  readTextFile,
  resolveInput,
  writeJsonFile,
} from './lib/files.js';

function main(): void {
  const args = parseArgs(process.argv.slice(2));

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

  const outPath = resolve(args.get('out') ?? 'public/data/manifest.json');
  const reportPath = resolve(args.get('report') ?? 'reports/manifest-report.json');

  const results = parseAllListings({
    LoD1: readTextFile(lod1Path),
    Polygon: readTextFile(polygonPath),
  });

  const manifest = buildManifest(results);
  const report = buildManifestReport(results, {
    LoD1: displayPath(lod1Path),
    Polygon: displayPath(polygonPath),
  });

  writeJsonFile(outPath, manifest);
  writeJsonFile(reportPath, report);

  const availability = report.availability;
  const totalFiles = DATASET_NAMES.reduce(
    (total: number, dataset: DatasetName) => total + report.datasets[dataset].files,
    0,
  );

  console.log('Global Building Atlas manifest generated');
  console.log(`  LoD1 listing     : ${displayPath(lod1Path)}`);
  console.log(`  Polygon listing  : ${displayPath(polygonPath)}`);
  for (const dataset of DATASET_NAMES) {
    const section = report.datasets[dataset];
    console.log(
      `  ${dataset.padEnd(17)}: ${formatNumber(section.files)} files / ${formatNumber(section.uniqueTiles)} unique tiles`,
    );
  }
  console.log(`  Total file entries: ${formatNumber(totalFiles)}`);
  console.log(`  Both datasets    : ${formatNumber(availability.withBoth)}`);
  console.log(`  LoD1 only        : ${formatNumber(availability.onlyLod1)}`);
  console.log(`  Polygon only     : ${formatNumber(availability.onlyPolygon)}`);
  console.log(`  Neither dataset  : ${formatNumber(availability.withNeither)}`);
  console.log(`  Grid cells        : ${formatNumber(availability.totalTiles)}`);
  console.log(`  Manifest          : ${displayPath(outPath)}`);
  console.log(`  Validation report : ${displayPath(reportPath)}`);

  const fatalIssues = report.issues.filter(
    (issue) =>
      issue.kind === 'invalid' ||
      issue.kind === 'unmatched' ||
      issue.kind === 'duplicate' ||
      issue.kind === 'directory',
  );

  if (report.issues.length > 0) {
    console.log(`\nReported issues (${report.issues.length}):`);
    for (const issue of report.issues.slice(0, 20)) {
      console.log(
        `  [${issue.dataset}/${issue.kind}] line ${issue.line}: ${issue.value} — ${issue.reason}`,
      );
    }
    if (report.issues.length > 20) {
      console.log(`  … ${report.issues.length - 20} more, see the report file.`);
    }
  }

  if (fatalIssues.length > 0) {
    console.error(
      `\nManifest generation failed validation with ${fatalIssues.length} fatal issue(s).`,
    );
    process.exitCode = 1;
  }
}

main();
