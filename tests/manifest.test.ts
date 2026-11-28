import { describe, expect, it } from 'vitest';
import { readProjectFile } from './helpers';
import { parseAllListings } from '../src/lib/dataset-parser';
import { buildManifest } from '../src/lib/manifest-builder';
import {
  indexManifest,
  validateManifest,
} from '../src/lib/manifest';
import { generateGlobalTiles } from '../src/lib/tile-generator';

const lod1Text = readProjectFile('LOD1.md');
const polygonText = readProjectFile('Polygon.md');
const manifest = buildManifest(parseAllListings({ LoD1: lod1Text, Polygon: polygonText }));

describe('manifest validation and indexing', () => {
  it('accepts the generated manifest', () => {
    const json: unknown = JSON.parse(JSON.stringify(manifest));
    expect(validateManifest(json)).toEqual(manifest);
  });

  it('rejects malformed manifests with actionable errors', () => {
    expect(() => validateManifest(null)).toThrow(/JSON object/);
    expect(() => validateManifest({ version: 2 })).toThrow(/version/);
    expect(() =>
      validateManifest({ version: 1, repository: 'x', branch: 'main' }),
    ).toThrow(/datasets/);
    expect(() =>
      validateManifest({
        version: 1,
        repository: 'x',
        branch: 'main',
        datasets: { LoD1: { extension: '.json' } },
      }),
    ).toThrow(/continents/);
  });

  it('indexes every published file and keeps independent sources', () => {
    const index = indexManifest(manifest);
    expect(index.size).toBe(922);

    const lod1File = index.get('e110_n50_e115_n45')?.LoD1[0];
    const polygonFile = index.get('e110_n50_e115_n45')?.Polygon[0];
    expect(lod1File).toMatchObject({
      dataset: 'LoD1',
      continent: 'asiaeast',
      filename: 'e110_n50_e115_n45.json',
    });
    expect(polygonFile).toMatchObject({
      dataset: 'Polygon',
      continent: 'asiaeast',
      filename: 'e110_n50_e115_n45.geojson',
    });

    const totalEntries = [...index.values()].reduce(
      (total, sources) => total + sources.LoD1.length + sources.Polygon.length,
      0,
    );
    expect(totalEntries).toBe(1844);
  });

  it('refuses non-canonical filenames instead of producing broken links', () => {
    const broken = structuredClone(manifest);
    broken.datasets.LoD1.continents.africa = ['e40_n50_e45_n45.json'];
    expect(() => indexManifest(broken)).toThrow(/canonical/);
  });

  it('supports building the full grid from the committed manifest JSON', () => {
    const committed: unknown = JSON.parse(
      readProjectFile('public/data/manifest.json'),
    );
    const validated = validateManifest(committed);
    const tiles = generateGlobalTiles(validated);
    expect(tiles).toHaveLength(2592);
    expect(tiles.filter((tile) => tile.lod1Available)).toHaveLength(922);
    expect(tiles.filter((tile) => tile.polygonAvailable)).toHaveLength(922);
  });
});
