/**
 * Shared domain types for the Global Building Atlas Tile Explorer.
 * These types are used by both the browser application and the build scripts.
 */

export const DATASET_NAMES = ['LoD1', 'Polygon'] as const;
export type DatasetName = (typeof DATASET_NAMES)[number];

export const DATASET_EXTENSIONS: Record<DatasetName, string> = {
  LoD1: '.json',
  Polygon: '.geojson',
};

/**
 * Official continent directory names, in the order published by the dataset.
 * The order is fixed so generated manifests are byte-for-byte deterministic.
 */
export const OFFICIAL_CONTINENTS = [
  'africa',
  'asiaeast',
  'asiawest',
  'europe',
  'northamerica',
  'oceania',
  'southamerica',
] as const;
export type Continent = (typeof OFFICIAL_CONTINENTS)[number];

export const CONTINENT_LABELS: Record<Continent, string> = {
  africa: 'Africa',
  asiaeast: 'Asia East',
  asiawest: 'Asia West',
  europe: 'Europe',
  northamerica: 'North America',
  oceania: 'Oceania',
  southamerica: 'South America',
};

export const DATASET_REPOSITORY = 'zhu-xlab/GBA.LoD1';
export const DATASET_BRANCH = 'main';

export const TILE_SIZE_DEGREES = 5;
export const LONGITUDE_INTERVALS = 72;
export const LATITUDE_INTERVALS = 36;
export const TOTAL_TILES = LONGITUDE_INTERVALS * LATITUDE_INTERVALS;

/** Bounds of one 5° × 5° geographic tile. All values are WGS84 degrees. */
export interface TileBounds {
  west: number;
  south: number;
  east: number;
  north: number;
}

/** One verified dataset file and the continent directory that contains it. */
export interface TileDatasetSource {
  dataset: DatasetName;
  continent: string;
  filename: string;
}

/** A single grid cell with its independently derived dataset availability. */
export interface Tile extends TileBounds {
  id: string;
  /** Primary continent inferred from the verified sources, or null when no data exists. */
  continent: string | null;
  lod1Available: boolean;
  polygonAvailable: boolean;
  /** Every verified source path for the tile, per dataset. */
  sources: Record<DatasetName, TileDatasetSource[]>;
}

/** One dataset section of the static manifest written to public/data/manifest.json. */
export interface DatasetManifest {
  extension: string;
  continents: Record<string, string[]>;
}

/** Static, build-time manifest describing the verified dataset inventory. */
export interface Manifest {
  version: number;
  repository: string;
  branch: string;
  datasets: Record<DatasetName, DatasetManifest>;
}

/** Summary counters shared by the validation report, the scripts and the UI. */
export interface AvailabilityStats {
  totalTiles: number;
  withBoth: number;
  onlyLod1: number;
  onlyPolygon: number;
  withNeither: number;
  withAnyData: number;
}

export type AvailabilityFilter = 'all' | 'both' | 'lod1' | 'polygon' | 'none';
export type ContinentFilter = 'all' | Continent;

export interface TileFilters {
  continent: ContinentFilter;
  availability: AvailabilityFilter;
}
