import { describe, expect, it } from 'vitest';
import { readProjectFile } from './helpers';
import { parseAllListings } from '../src/lib/dataset-parser';
import { buildManifest } from '../src/lib/manifest-builder';
import { generateGlobalTiles } from '../src/lib/tile-generator';
import { searchTiles } from '../src/lib/search';

const manifest = buildManifest(
  parseAllListings({
    LoD1: readProjectFile('LOD1.md'),
    Polygon: readProjectFile('Polygon.md'),
  }),
);
const tiles = generateGlobalTiles(manifest);

function resolve(query: string) {
  const result = searchTiles(query, tiles);
  if (result.status !== 'ok') {
    throw new Error(`Expected a tile for "${query}" but got ${result.status}`);
  }
  return result.tile.id;
}

describe('tile search', () => {
  it('resolves official tile identifiers case-insensitively', () => {
    expect(resolve('e110_n50_e115_n45')).toBe('e110_n50_e115_n45');
    expect(resolve('E110_N50_E115_N45')).toBe('e110_n50_e115_n45');
    expect(resolve('  e110_n55_e115_n50  ')).toBe('e110_n55_e115_n50');
  });

  it('accepts published filenames', () => {
    expect(resolve('e115_n10_e120_n05.geojson')).toBe('e115_n10_e120_n05');
    expect(resolve('e115_n10_e120_n05.json')).toBe('e115_n10_e120_n05');
  });

  it('resolves lat,lon and lon,lat coordinate pairs', () => {
    expect(resolve('50, 110')).toBe('e110_n55_e115_n50');
    expect(resolve('110, 50')).toBe('e110_n55_e115_n50');
    expect(resolve('50 110')).toBe('e110_n55_e115_n50');
    expect(resolve('-20, -65')).toBe('w065_s15_w060_s20');
    expect(resolve('0, 0')).toBe('e000_n05_e005_n00');
  });

  it('handles points on the antimeridian and the pole', () => {
    expect(resolve('90, 180')).toBe('e175_n90_e180_n85');
    expect(resolve('180, 90')).toBe('e175_n90_e180_n85');
    expect(resolve('-90, -180')).toBe('w180_s85_w175_s90');
  });

  it('rejects empty, malformed and out-of-range input', () => {
    expect(searchTiles('', tiles).status).toBe('empty');
    expect(searchTiles('   ', tiles).status).toBe('empty');

    const garbage = searchTiles('not a tile', tiles);
    expect(garbage.status).toBe('invalid');
    if (garbage.status === 'invalid') {
      expect(garbage.reason).toContain('tile ID');
    }

    const nonCanonical = searchTiles('e40_n50_e45_n45', tiles);
    expect(nonCanonical.status).toBe('invalid');
    if (nonCanonical.status === 'invalid') {
      expect(nonCanonical.reason).toContain('canonical');
    }

    expect(searchTiles('200, 0', tiles).status).toBe('invalid');
    expect(searchTiles('0, 200', tiles).status).toBe('invalid');
    expect(searchTiles('95, 100', tiles).status).toBe('invalid');
  });
});
