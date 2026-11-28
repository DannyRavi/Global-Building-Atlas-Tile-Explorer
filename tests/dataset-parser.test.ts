import { describe, expect, it } from 'vitest';
import { readProjectFile } from './helpers';
import {
  parseDatasetListing,
  parseAllListings,
} from '../src/lib/dataset-parser';
import {
  buildManifest,
  buildManifestReport,
  computeAvailability,
} from '../src/lib/manifest-builder';
import { generateGlobalTiles } from '../src/lib/tile-generator';
import { OFFICIAL_CONTINENTS } from '../src/types';

const lod1Text = readProjectFile('LOD1.md');
const polygonText = readProjectFile('Polygon.md');

describe('dataset listing parser', () => {
  it('parses the complete supplied LoD1 listing', () => {
    const result = parseDatasetListing(lod1Text, 'LoD1');
    expect(result.entries).toHaveLength(922);
    expect(result.counts.uniqueTiles).toBe(922);
    expect(result.counts.invalidFilenames).toBe(0);
    expect(result.counts.duplicateEntries).toBe(0);
    expect(result.counts.unmatchedEntries).toBe(0);
    expect(result.issues).toEqual([]);
    expect(result.continentsSeen.sort()).toEqual([...OFFICIAL_CONTINENTS].sort());
  });

  it('parses the complete supplied Polygon listing', () => {
    const result = parseDatasetListing(polygonText, 'Polygon');
    expect(result.entries).toHaveLength(922);
    expect(result.counts.uniqueTiles).toBe(922);
    expect(result.entries.every((entry) => entry.filename.endsWith('.geojson'))).toBe(true);
    expect(result.issues).toEqual([]);
  });

  it('preserves the per-continent file counts from the published listing', () => {
    const result = parseDatasetListing(lod1Text, 'LoD1');
    const counts = Object.fromEntries(
      OFFICIAL_CONTINENTS.map((continent) => [
        continent,
        result.entries.filter((entry) => entry.continent === continent).length,
      ]),
    );
    expect(counts).toEqual({
      africa: 176,
      asiaeast: 128,
      asiawest: 130,
      europe: 94,
      northamerica: 179,
      oceania: 114,
      southamerica: 101,
    });
  });

  it('keeps LoD1 and Polygon availability independent', () => {
    const results = parseAllListings({
      LoD1: [
        'https://huggingface.co/datasets/zhu-xlab/GBA.LoD1/tree/main/LoD1/asiaeast',
        'e110_n50_e115_n45.json',
      ].join('\n'),
      Polygon: [
        'https://huggingface.co/datasets/zhu-xlab/GBA.LoD1/tree/main/Polygon/europe',
        'e110_n55_e115_n50.geojson',
      ].join('\n'),
    });

    const manifest = buildManifest(results);
    const tiles = generateGlobalTiles(manifest);
    const lod1Only = tiles.find((tile) => tile.id === 'e110_n50_e115_n45');
    const polygonOnly = tiles.find((tile) => tile.id === 'e110_n55_e115_n50');

    expect(lod1Only).toMatchObject({
      lod1Available: true,
      polygonAvailable: false,
      continent: 'asiaeast',
    });
    expect(polygonOnly).toMatchObject({
      lod1Available: false,
      polygonAvailable: true,
      continent: 'europe',
    });
    expect(computeAvailability(results)).toMatchObject({
      withBoth: 0,
      onlyLod1: 1,
      onlyPolygon: 1,
      withNeither: 2590,
    });
  });

  it('detects invalid filenames, duplicate entries and directory problems', () => {
    const result = parseDatasetListing(
      [
        'https://huggingface.co/datasets/zhu-xlab/GBA.LoD1/tree/main/LoD1/asiaeast',
        'bad-name.json',
        'e40_n50_e45_n45.json',
        'e110_n50_e115_n45.geojson',
        'e110_n50_e115_n45.json',
        'e110_n50_e115_n45.json',
        'https://huggingface.co/datasets/zhu-xlab/GBA.LoD1/tree/main/Polygon/europe',
        'e110_n55_e115_n50.geojson',
      ].join('\n'),
      'LoD1',
    );

    expect(result.entries).toHaveLength(1);
    expect(result.counts.invalidFilenames).toBeGreaterThanOrEqual(4);
    expect(result.counts.duplicateEntries).toBe(1);
    expect(result.issues.some((issue) => issue.kind === 'duplicate')).toBe(true);
    expect(result.issues.some((issue) => issue.kind === 'directory')).toBe(true);
  });

  it('reports filenames that do not round-trip to a canonical identifier', () => {
    const result = parseDatasetListing(
      [
        'LoD1/africa',
        'w000_n05_e005_n00.json',
      ].join('\n'),
      'LoD1',
    );

    expect(result.entries).toHaveLength(0);
    expect(result.counts.unmatchedEntries).toBe(1);
    expect(result.issues[0]?.reason).toContain('canonical');
  });

  it('rejects unknown continent directories and files outside a directory', () => {
    const result = parseDatasetListing(
      ['e000_n05_e005_n00.json', 'LoD1/atlantis', 'e005_n05_e010_n00.json'].join('\n'),
      'LoD1',
    );

    expect(result.entries).toHaveLength(0);
    expect(result.issues.some((issue) => issue.reason.includes('before a recognized'))).toBe(
      true,
    );
    expect(result.issues.some((issue) => issue.reason.includes('Unknown continent'))).toBe(
      true,
    );
  });

  it('preserves tiles that appear in more than one continent directory', () => {
    const result = parseDatasetListing(
      [
        'LoD1/africa',
        'e110_n50_e115_n45.json',
        'LoD1/europe',
        'e110_n50_e115_n45.json',
      ].join('\n'),
      'LoD1',
    );

    expect(result.entries).toHaveLength(2);
    expect(result.entries.map((entry) => entry.continent).sort()).toEqual(['africa', 'europe']);
    expect(result.counts.multiContinentTiles).toBe(1);
    expect(result.issues.some((issue) => issue.kind === 'ambiguity')).toBe(true);

    const manifest = buildManifest({
      LoD1: result,
      Polygon: parseDatasetListing('', 'Polygon'),
    });
    expect(manifest.datasets.LoD1.continents.africa).toEqual(['e110_n50_e115_n45.json']);
    expect(manifest.datasets.LoD1.continents.europe).toEqual(['e110_n50_e115_n45.json']);
  });

  it('produces a deterministic manifest with sorted continents and filenames', () => {
    const results = parseAllListings({ LoD1: lod1Text, Polygon: polygonText });
    const first = JSON.stringify(buildManifest(results), null, 2);
    const second = JSON.stringify(buildManifest(results), null, 2);

    expect(first).toBe(second);
    expect(Object.keys(buildManifest(results).datasets.LoD1.continents)).toEqual([
      ...OFFICIAL_CONTINENTS,
    ]);
    expect(first).toBe(
      readProjectFile('public/data/manifest.json').trimEnd(),
    );
  });

  it('summarises availability across the complete grid', () => {
    const results = parseAllListings({ LoD1: lod1Text, Polygon: polygonText });
    const report = buildManifestReport(results, { LoD1: 'LOD1.md', Polygon: 'Polygon.md' });

    expect(report.grid.totalTiles).toBe(2592);
    expect(report.availability).toEqual({
      totalTiles: 2592,
      withBoth: 922,
      onlyLod1: 0,
      onlyPolygon: 0,
      withNeither: 1670,
      withAnyData: 922,
    });
    expect(report.datasets.LoD1.files).toBe(922);
    expect(report.datasets.Polygon.files).toBe(922);
    expect(report.issues).toEqual([]);
  });
});
