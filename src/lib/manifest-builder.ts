import {
  DATASET_EXTENSIONS,
  DATASET_NAMES,
  DATASET_REPOSITORY,
  DATASET_BRANCH,
  LATITUDE_INTERVALS,
  LONGITUDE_INTERVALS,
  OFFICIAL_CONTINENTS,
  TILE_SIZE_DEGREES,
  TOTAL_TILES,
  type AvailabilityStats,
  type DatasetName,
  type Manifest,
} from '../types';
import type {
  DatasetEntry,
  DatasetParseResult,
  ListingParseResults,
  ParseIssue,
} from './dataset-parser';

/**
 * Build the deterministic static manifest from parsed listings.
 *
 * Continent keys are emitted in the official order and filenames are sorted,
 * so repeated runs over the same inputs produce identical bytes.
 */
export function buildManifest(results: ListingParseResults): Manifest {
  const datasets = {} as Manifest['datasets'];

  for (const dataset of DATASET_NAMES) {
    const continents: Record<string, string[]> = {};
    const entries = results[dataset].entries;

    for (const continent of OFFICIAL_CONTINENTS) {
      const filenames = entries
        .filter((entry) => entry.continent === continent)
        .map((entry) => entry.filename)
        .sort((left, right) => left.localeCompare(right, 'en'));
      continents[continent] = filenames;
    }

    datasets[dataset] = {
      extension: DATASET_EXTENSIONS[dataset],
      continents,
    };
  }

  return {
    version: 1,
    repository: DATASET_REPOSITORY,
    branch: DATASET_BRANCH,
    datasets,
  };
}

export function computeAvailability(results: ListingParseResults): AvailabilityStats {
  const lod1 = new Set(results.LoD1.entries.map((entry) => entry.tileId));
  const polygon = new Set(results.Polygon.entries.map((entry) => entry.tileId));

  let withBoth = 0;
  let onlyLod1 = 0;
  let onlyPolygon = 0;

  for (const tileId of lod1) {
    if (polygon.has(tileId)) withBoth += 1;
    else onlyLod1 += 1;
  }
  for (const tileId of polygon) {
    if (!lod1.has(tileId)) onlyPolygon += 1;
  }

  const withAnyData = withBoth + onlyLod1 + onlyPolygon;

  return {
    totalTiles: TOTAL_TILES,
    withBoth,
    onlyLod1,
    onlyPolygon,
    withNeither: TOTAL_TILES - withAnyData,
    withAnyData,
  };
}

export interface DatasetReportSection {
  files: number;
  uniqueTiles: number;
  continents: Record<string, number>;
  invalidFilenames: number;
  duplicateEntries: number;
  unmatchedEntries: number;
  multiContinentTiles: number;
}

export interface ManifestReport {
  schemaVersion: number;
  repository: string;
  branch: string;
  tileSizeDegrees: number;
  grid: {
    longitudeIntervals: number;
    latitudeIntervals: number;
    totalTiles: number;
  };
  inputFiles: Record<DatasetName, string>;
  datasets: Record<DatasetName, DatasetReportSection>;
  availability: AvailabilityStats;
  issues: Array<ParseIssue & { dataset: DatasetName }>;
}

function datasetSection(result: DatasetParseResult): DatasetReportSection {
  const continents: Record<string, number> = {};
  for (const continent of OFFICIAL_CONTINENTS) {
    continents[continent] = result.entries.filter(
      (entry) => entry.continent === continent,
    ).length;
  }

  return {
    files: result.entries.length,
    uniqueTiles: result.counts.uniqueTiles,
    continents,
    invalidFilenames: result.counts.invalidFilenames,
    duplicateEntries: result.counts.duplicateEntries,
    unmatchedEntries: result.counts.unmatchedEntries,
    multiContinentTiles: result.counts.multiContinentTiles,
  };
}

export function buildManifestReport(
  results: ListingParseResults,
  inputFiles: Record<DatasetName, string>,
): ManifestReport {
  const issues: ManifestReport['issues'] = [];
  for (const dataset of DATASET_NAMES) {
    for (const issue of results[dataset].issues) {
      issues.push({ ...issue, dataset });
    }
  }

  return {
    schemaVersion: 1,
    repository: DATASET_REPOSITORY,
    branch: DATASET_BRANCH,
    tileSizeDegrees: TILE_SIZE_DEGREES,
    grid: {
      longitudeIntervals: LONGITUDE_INTERVALS,
      latitudeIntervals: LATITUDE_INTERVALS,
      totalTiles: TOTAL_TILES,
    },
    inputFiles,
    datasets: {
      LoD1: datasetSection(results.LoD1),
      Polygon: datasetSection(results.Polygon),
    },
    availability: computeAvailability(results),
    issues,
  };
}

/** Count expected distinct tiles for one dataset section of a manifest. */
export function countManifestTiles(manifest: Manifest, dataset: DatasetName): number {
  const tiles = new Set<string>();
  for (const filenames of Object.values(manifest.datasets[dataset].continents)) {
    for (const filename of filenames) {
      tiles.add(filename.replace(/\.(json|geojson)$/i, ''));
    }
  }
  return tiles.size;
}

/** Total number of file entries across both datasets. */
export function countManifestEntries(manifest: Manifest): number {
  return DATASET_NAMES.reduce(
    (total, dataset) =>
      total +
      Object.values(manifest.datasets[dataset].continents).reduce(
        (sum, filenames) => sum + filenames.length,
        0,
      ),
    0,
  );
}

export function entriesByContinent(
  entries: DatasetEntry[],
): Record<string, DatasetEntry[]> {
  const grouped: Record<string, DatasetEntry[]> = {};
  for (const continent of OFFICIAL_CONTINENTS) {
    grouped[continent] = entries.filter((entry) => entry.continent === continent);
  }
  return grouped;
}
