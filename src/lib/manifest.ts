import {
  DATASET_EXTENSIONS,
  DATASET_NAMES,
  DATASET_REPOSITORY,
  DATASET_BRANCH,
  OFFICIAL_CONTINENTS,
  type DatasetManifest,
  type DatasetName,
  type Manifest,
  type TileDatasetSource,
} from '../types';
import { parseTileId, tileIdFromFilename } from './tile-naming';

export type TileSourceIndex = Map<string, Record<DatasetName, TileDatasetSource[]>>;

function emptySources(): Record<DatasetName, TileDatasetSource[]> {
  return { LoD1: [], Polygon: [] };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Validate the JSON document loaded from public/data/manifest.json.
 * Throws an actionable Error so the UI can explain what is wrong instead of
 * rendering links that might not exist.
 */
export function validateManifest(input: unknown): Manifest {
  if (!isRecord(input)) throw new Error('Manifest must be a JSON object.');
  if (input.version !== 1) throw new Error('Unsupported manifest version (expected 1).');
  if (typeof input.repository !== 'string' || input.repository === '') {
    throw new Error('Manifest is missing its repository name.');
  }
  if (typeof input.branch !== 'string' || input.branch === '') {
    throw new Error('Manifest is missing its branch name.');
  }
  if (!isRecord(input.datasets)) throw new Error('Manifest is missing the datasets object.');

  const datasets = {} as Manifest['datasets'];

  for (const dataset of DATASET_NAMES) {
    const raw = input.datasets[dataset];
    if (!isRecord(raw)) throw new Error(`Manifest section "${dataset}" is missing.`);
    if (typeof raw.extension !== 'string' || !raw.extension.startsWith('.')) {
      throw new Error(`Manifest section "${dataset}" has an invalid extension.`);
    }
    if (!isRecord(raw.continents)) {
      throw new Error(`Manifest section "${dataset}" is missing its continents.`);
    }

    const continents: Record<string, string[]> = {};
    for (const [continent, filenames] of Object.entries(raw.continents)) {
      if (!Array.isArray(filenames) || filenames.some((name) => typeof name !== 'string')) {
        throw new Error(`Manifest section "${dataset}/${continent}" must be an array of filenames.`);
      }
      if (!(OFFICIAL_CONTINENTS as readonly string[]).includes(continent)) {
        throw new Error(`Manifest contains an unknown continent directory "${continent}".`);
      }
      continents[continent] = filenames as string[];
    }

    datasets[dataset] = {
      extension: DATASET_EXTENSIONS[dataset],
      continents,
    } satisfies DatasetManifest;
  }

  return {
    version: 1,
    repository: input.repository,
    branch: input.branch,
    datasets,
  };
}

/**
 * Map every published filename to its tile identifier and keep all source
 * directories. The same tile may legitimately be listed under more than one
 * continent, so nothing is collapsed to a single path.
 */
export function indexManifest(manifest: Manifest): TileSourceIndex {
  const index: TileSourceIndex = new Map();

  for (const dataset of DATASET_NAMES) {
    const section = manifest.datasets[dataset];
    for (const [continent, filenames] of Object.entries(section.continents)) {
      for (const filename of filenames) {
        const tileId = tileIdFromFilename(filename);
        if (!tileId || !parseTileId(tileId)) {
          throw new Error(
            `Manifest entry "${dataset}/${continent}/${filename}" is not a canonical tile filename.`,
          );
        }
        if (!filename.toLowerCase().endsWith(section.extension.toLowerCase())) {
          throw new Error(
            `Manifest entry "${dataset}/${continent}/${filename}" does not match extension "${section.extension}".`,
          );
        }

        const sources = index.get(tileId) ?? emptySources();
        sources[dataset].push({ dataset, continent, filename });
        index.set(tileId, sources);
      }
    }
  }

  return index;
}

/** Fetch and validate the static manifest once at application start-up. */
export async function loadManifest(signal?: AbortSignal): Promise<Manifest> {
  const url = `${import.meta.env.BASE_URL}data/manifest.json`;
  const response = await fetch(url, { signal, cache: 'no-cache' });
  if (!response.ok) {
    throw new Error(`Could not load ${url} (HTTP ${response.status}).`);
  }

  let json: unknown;
  try {
    json = await response.json();
  } catch {
    throw new Error(`The manifest at ${url} is not valid JSON.`);
  }

  const manifest = validateManifest(json);
  if (manifest.repository !== DATASET_REPOSITORY || manifest.branch !== DATASET_BRANCH) {
    throw new Error(
      `Manifest points at ${manifest.repository}@${manifest.branch}; expected ${DATASET_REPOSITORY}@${DATASET_BRANCH}.`,
    );
  }
  return manifest;
}
