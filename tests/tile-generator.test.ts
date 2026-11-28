import { describe, expect, it } from 'vitest';
import { readProjectFile } from './helpers';
import { parseAllListings } from '../src/lib/dataset-parser';
import { buildManifest } from '../src/lib/manifest-builder';
import { generateGlobalTiles, indexTilesById } from '../src/lib/tile-generator';
import { computeAvailabilityStats } from '../src/lib/geo-utils';
import { isValidBounds, parseTileId } from '../src/lib/tile-naming';
import { TOTAL_TILES } from '../src/types';

const lod1Text = readProjectFile('LOD1.md');
const polygonText = readProjectFile('Polygon.md');
const manifest = buildManifest(parseAllListings({ LoD1: lod1Text, Polygon: polygonText }));

describe('global tile generation', () => {
  it('generates exactly 2,592 tiles without a manifest', () => {
    const tiles = generateGlobalTiles();
    expect(tiles).toHaveLength(TOTAL_TILES);
    expect(new Set(tiles.map((tile) => tile.id)).size).toBe(TOTAL_TILES);
    expect(tiles.every((tile) => tile.lod1Available === false)).toBe(true);
    expect(tiles.every((tile) => tile.polygonAvailable === false)).toBe(true);
    expect(tiles.every((tile) => tile.continent === null)).toBe(true);
  });

  it('generates only valid 5° × 5° cells inside the world bounds', () => {
    const tiles = generateGlobalTiles(manifest);
    for (const tile of tiles) {
      expect(isValidBounds(tile)).toBe(true);
      expect(tile.north - tile.south).toBe(5);
      expect(tile.east - tile.west).toBe(5);
      expect(tile.west).toBeGreaterThanOrEqual(-180);
      expect(tile.east).toBeLessThanOrEqual(180);
      expect(tile.south).toBeGreaterThanOrEqual(-90);
      expect(tile.north).toBeLessThanOrEqual(90);
    }
  });

  it('covers every longitude/latitude interval exactly once with no gaps or overlaps', () => {
    const tiles = generateGlobalTiles(manifest);
    const cells = new Set<string>();
    for (const tile of tiles) {
      cells.add(`${tile.west},${tile.south}`);
    }
    expect(cells.size).toBe(72 * 36);
    for (let west = -180; west < 180; west += 5) {
      for (let south = -90; south < 90; south += 5) {
        expect(cells.has(`${west},${south}`)).toBe(true);
      }
    }
  });

  it('uses canonical IDs that parse back to the same bounds', () => {
    const tiles = generateGlobalTiles(manifest);
    for (const tile of tiles) {
      expect(parseTileId(tile.id)).toEqual({
        west: tile.west,
        south: tile.south,
        east: tile.east,
        north: tile.north,
      });
    }
  });

  it('derives availability independently for LoD1 and Polygon', () => {
    const tiles = generateGlobalTiles(manifest);
    const stats = computeAvailabilityStats(tiles);

    expect(stats).toEqual({
      totalTiles: 2592,
      withBoth: 922,
      onlyLod1: 0,
      onlyPolygon: 0,
      withNeither: 1670,
      withAnyData: 922,
    });

    const tile = tiles.find((candidate) => candidate.id === 'e110_n50_e115_n45');
    expect(tile).toBeDefined();
    expect(tile?.lod1Available).toBe(true);
    expect(tile?.polygonAvailable).toBe(true);
    expect(tile?.continent).toBe('asiaeast');
    expect(tile?.sources.LoD1).toEqual([
      {
        dataset: 'LoD1',
        continent: 'asiaeast',
        filename: 'e110_n50_e115_n45.json',
      },
    ]);
    expect(tile?.sources.Polygon).toEqual([
      {
        dataset: 'Polygon',
        continent: 'asiaeast',
        filename: 'e110_n50_e115_n45.geojson',
      },
    ]);
  });

  it('keeps unavailable cells visible in the grid', () => {
    const tiles = generateGlobalTiles(manifest);
    const empty = tiles.find((tile) => tile.id === 'w180_s85_w175_s90');
    expect(empty).toBeDefined();
    expect(empty?.lod1Available).toBe(false);
    expect(empty?.polygonAvailable).toBe(false);
    expect(empty?.sources.LoD1).toEqual([]);
    expect(empty?.sources.Polygon).toEqual([]);
  });

  it('orders tiles deterministically from south to north, west to east', () => {
    const tiles = generateGlobalTiles(manifest);
    expect(tiles[0]).toMatchObject({ west: -180, south: -90, north: -85, east: -175 });
    expect(tiles.at(-1)).toMatchObject({ west: 175, south: 85, north: 90, east: 180 });
    expect(indexTilesById(tiles).get('e000_n05_e005_n00')).toBeDefined();
  });
});
