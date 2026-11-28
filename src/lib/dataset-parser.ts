import {
  DATASET_EXTENSIONS,
  DATASET_NAMES,
  OFFICIAL_CONTINENTS,
  type DatasetName,
  type TileBounds,
} from '../types';
import {
  TILE_FILENAME_PATTERN,
  isValidBounds,
  tileIdFromBounds,
} from './tile-naming';

/** A single verified dataset file discovered in a Markdown listing. */
export interface DatasetEntry extends TileBounds {
  dataset: DatasetName;
  continent: string;
  filename: string;
  tileId: string;
  line: number;
}

export type ParseIssueKind =
  | 'invalid'
  | 'unmatched'
  | 'duplicate'
  | 'ambiguity'
  | 'directory';

export interface ParseIssue {
  kind: ParseIssueKind;
  line: number;
  value: string;
  reason: string;
}

export interface DatasetListingCounts {
  candidateLines: number;
  files: number;
  uniqueTiles: number;
  invalidFilenames: number;
  duplicateEntries: number;
  unmatchedEntries: number;
  multiContinentTiles: number;
}

export interface DatasetParseResult {
  dataset: DatasetName;
  entries: DatasetEntry[];
  issues: ParseIssue[];
  counts: DatasetListingCounts;
  /** Set of continent directories actually present in the listing. */
  continentsSeen: string[];
}

interface DirectoryHeader {
  dataset: string;
  continent: string;
}

/**
 * Extract the dataset/continent directory from a Hugging Face tree URL,
 * or from a bare `LoD1/africa` style path.
 */
function parseDirectoryHeader(line: string): DirectoryHeader | null {
  const url = /\/tree\/(?:main|master)\/([^/\s]+)\/([^/\s]+)\/?$/.exec(line);
  if (url && url[1] !== undefined && url[2] !== undefined) {
    return { dataset: url[1], continent: url[2] };
  }
  const plain = /^([A-Za-z0-9._-]+)\/([A-Za-z0-9._-]+)\/?$/.exec(line);
  if (plain && plain[1] !== undefined && plain[2] !== undefined) {
    return { dataset: plain[1], continent: plain[2] };
  }
  return null;
}

function looksLikeFilename(line: string): boolean {
  return /\.[A-Za-z0-9]+$/.test(line) && !line.includes('://');
}

/**
 * Parse one Markdown directory listing exported from Hugging Face.
 *
 * The parser is deliberately strict: an entry is only accepted when its
 * filename follows the canonical 5° × 5° convention and round-trips exactly.
 * Anything else is reported instead of being silently turned into a link.
 */
export function parseDatasetListing(markdown: string, dataset: DatasetName): DatasetParseResult {
  const issues: ParseIssue[] = [];
  const entries: DatasetEntry[] = [];
  const seenFiles = new Set<string>();
  const tileContinents = new Map<string, Set<string>>();
  const continentsSeen = new Set<string>();

  let currentContinent: string | null = null;
  let candidateLines = 0;

  const lines = markdown.split(/\r?\n/);

  lines.forEach((rawLine, index) => {
    const lineNumber = index + 1;
    const line = rawLine.trim();
    if (line === '') return;

    const header = parseDirectoryHeader(line);
    if (header) {
      if (header.dataset !== dataset) {
        issues.push({
          kind: 'directory',
          line: lineNumber,
          value: line,
          reason: `Expected a ${dataset} directory but found ${header.dataset}`,
        });
        currentContinent = null;
        return;
      }
      if (!(OFFICIAL_CONTINENTS as readonly string[]).includes(header.continent)) {
        issues.push({
          kind: 'directory',
          line: lineNumber,
          value: line,
          reason: `Unknown continent directory "${header.continent}"`,
        });
        currentContinent = null;
        return;
      }
      currentContinent = header.continent;
      continentsSeen.add(header.continent);
      return;
    }

    if (!looksLikeFilename(line)) return;
    candidateLines += 1;

    if (currentContinent === null) {
      issues.push({
        kind: 'invalid',
        line: lineNumber,
        value: line,
        reason: 'File appears before a recognized dataset directory header',
      });
      return;
    }

    const extensionMatch = /\.([A-Za-z0-9]+)$/.exec(line);
    const extension = extensionMatch?.[1]?.toLowerCase();
    if (!extension || `.${extension}` !== DATASET_EXTENSIONS[dataset]) {
      issues.push({
        kind: 'invalid',
        line: lineNumber,
        value: line,
        reason: `Expected "${DATASET_EXTENSIONS[dataset]}" but found ".${extension ?? ''}"`,
      });
      return;
    }

    const tileId = line.slice(0, -extension.length - 1).toLowerCase();
    const match = TILE_FILENAME_PATTERN.exec(tileId);
    if (!match) {
      issues.push({
        kind: 'invalid',
        line: lineNumber,
        value: line,
        reason: 'Filename does not follow the e###_n##_e###_n## convention',
      });
      return;
    }

    const [, westDir, westDigits, northDir, northDigits, eastDir, eastDigits, southDir, southDigits] =
      match;
    if (
      westDir === undefined ||
      westDigits === undefined ||
      northDir === undefined ||
      northDigits === undefined ||
      eastDir === undefined ||
      eastDigits === undefined ||
      southDir === undefined ||
      southDigits === undefined
    ) {
      issues.push({
        kind: 'invalid',
        line: lineNumber,
        value: line,
        reason: 'Filename coordinate tokens could not be decoded',
      });
      return;
    }

    const bounds: TileBounds = {
      west: (westDir === 'e' ? 1 : -1) * Number(westDigits),
      north: (northDir === 'n' ? 1 : -1) * Number(northDigits),
      east: (eastDir === 'e' ? 1 : -1) * Number(eastDigits),
      south: (southDir === 'n' ? 1 : -1) * Number(southDigits),
    };

    if (!isValidBounds(bounds)) {
      issues.push({
        kind: 'invalid',
        line: lineNumber,
        value: line,
        reason: 'Decoded bounds are not a valid 5° × 5° cell inside the world grid',
      });
      return;
    }

    const canonicalId = tileIdFromBounds(bounds);
    if (canonicalId !== tileId) {
      issues.push({
        kind: 'unmatched',
        line: lineNumber,
        value: line,
        reason: `Filename does not round-trip to its canonical identifier (${canonicalId})`,
      });
      return;
    }

    const dedupeKey = `${currentContinent}/${line.toLowerCase()}`;
    if (seenFiles.has(dedupeKey)) {
      issues.push({
        kind: 'duplicate',
        line: lineNumber,
        value: line,
        reason: `Duplicate entry in ${currentContinent}/`,
      });
      return;
    }
    seenFiles.add(dedupeKey);

    const continentsForTile = tileContinents.get(canonicalId) ?? new Set<string>();
    continentsForTile.add(currentContinent);
    tileContinents.set(canonicalId, continentsForTile);

    entries.push({
      dataset,
      continent: currentContinent,
      filename: line,
      tileId: canonicalId,
      line: lineNumber,
      ...bounds,
    });
  });

  const multiContinentTiles = [...tileContinents.entries()].filter(
    ([, continents]) => continents.size > 1,
  );
  for (const [tileId, continents] of multiContinentTiles) {
    issues.push({
      kind: 'ambiguity',
      line: 0,
      value: tileId,
      reason: `Tile appears in multiple continent directories: ${[...continents].sort().join(', ')}`,
    });
  }

  const issueCount = (kind: ParseIssueKind) =>
    issues.filter((issue) => issue.kind === kind).length;

  return {
    dataset,
    entries,
    issues,
    continentsSeen: [...continentsSeen],
    counts: {
      candidateLines,
      files: entries.length,
      uniqueTiles: new Set(entries.map((entry) => entry.tileId)).size,
      invalidFilenames: issueCount('invalid') + issueCount('directory'),
      duplicateEntries: issueCount('duplicate'),
      unmatchedEntries: issueCount('unmatched'),
      multiContinentTiles: multiContinentTiles.length,
    },
  };
}

export type ListingParseResults = Record<DatasetName, DatasetParseResult>;

export function parseAllListings(input: {
  LoD1: string;
  Polygon: string;
}): ListingParseResults {
  return {
    LoD1: parseDatasetListing(input.LoD1, 'LoD1'),
    Polygon: parseDatasetListing(input.Polygon, 'Polygon'),
  };
}

export const PARSED_DATASETS = DATASET_NAMES;
