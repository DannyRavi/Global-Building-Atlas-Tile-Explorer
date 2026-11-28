import { describe, expect, it } from 'vitest';
import {
  filenameForTile,
  formatLatitude,
  formatLongitude,
  isValidBounds,
  parseTileId,
  tileIdFromBounds,
  tileIdFromFilename,
  tileIdFromPoint,
} from '../src/lib/tile-naming';

describe('tile naming', () => {
  it('matches the documented examples', () => {
    expect(
      tileIdFromBounds({ west: 110, south: 45, east: 115, north: 50 }),
    ).toBe('e110_n50_e115_n45');
    expect(
      tileIdFromBounds({ west: 110, south: 50, east: 115, north: 55 }),
    ).toBe('e110_n55_e115_n50');
    expect(
      tileIdFromBounds({ west: 115, south: 5, east: 120, north: 10 }),
    ).toBe('e115_n10_e120_n05');
  });

  it('pads longitudes to three digits and latitudes to two', () => {
    expect(formatLongitude(5)).toBe('e005');
    expect(formatLongitude(0)).toBe('e000');
    expect(formatLongitude(-5)).toBe('w005');
    expect(formatLongitude(180)).toBe('e180');
    expect(formatLongitude(-180)).toBe('w180');
    expect(formatLatitude(5)).toBe('n05');
    expect(formatLatitude(0)).toBe('n00');
    expect(formatLatitude(-5)).toBe('s05');
    expect(formatLatitude(90)).toBe('n90');
    expect(formatLatitude(-90)).toBe('s90');
  });

  it('handles all hemispheres and the zero lines', () => {
    expect(
      tileIdFromBounds({ west: -110, south: 45, east: -105, north: 50 }),
    ).toBe('w110_n50_w105_n45');
    expect(tileIdFromBounds({ west: 10, south: -10, east: 15, north: -5 })).toBe(
      'e010_s05_e015_s10',
    );
    expect(tileIdFromBounds({ west: 0, south: 0, east: 5, north: 5 })).toBe(
      'e000_n05_e005_n00',
    );
    expect(tileIdFromBounds({ west: -5, south: 0, east: 0, north: 5 })).toBe(
      'w005_n05_e000_n00',
    );
  });

  it('handles the antimeridian and the poles', () => {
    expect(tileIdFromBounds({ west: 175, south: 0, east: 180, north: 5 })).toBe(
      'e175_n05_e180_n00',
    );
    expect(
      tileIdFromBounds({ west: -180, south: 85, east: -175, north: 90 }),
    ).toBe('w180_n90_w175_n85');
    expect(
      tileIdFromBounds({ west: -180, south: -90, east: -175, north: -85 }),
    ).toBe('w180_s85_w175_s90');
  });

  it('round-trips every canonical id it produces', () => {
    const bounds = { west: -65, south: -20, east: -60, north: -15 };
    const id = tileIdFromBounds(bounds);
    expect(parseTileId(id)).toEqual(bounds);
  });

  it('rejects non-canonical identifiers', () => {
    expect(parseTileId('e40_n50_e45_n45')).toBeNull();
    expect(parseTileId('e110_n50_e115_n45.json')).toBeNull();
    expect(parseTileId('w000_n05_e005_n00')).toBeNull();
    expect(parseTileId('e115_n50_e110_n45')).toBeNull();
    expect(parseTileId('e110_n50_e115_n40')).toBeNull();
    expect(parseTileId('nonsense')).toBeNull();
  });

  it('validates that bounds are exactly 5 by 5 degrees inside the world', () => {
    expect(isValidBounds({ west: 0, south: 0, east: 5, north: 5 })).toBe(true);
    expect(isValidBounds({ west: 0, south: 0, east: 6, north: 5 })).toBe(false);
    expect(isValidBounds({ west: 175, south: 0, east: 180, north: 5 })).toBe(true);
    expect(isValidBounds({ west: -180, south: -90, east: -175, north: -85 })).toBe(true);
    expect(isValidBounds({ west: 180, south: 0, east: 185, north: 5 })).toBe(false);
    expect(isValidBounds({ west: 0, south: 85, east: 5, north: 90 })).toBe(true);
  });

  it('maps points to the containing tile, including edges', () => {
    expect(tileIdFromPoint(0, 0)).toBe('e000_n05_e005_n00');
    expect(tileIdFromPoint(180, 90)).toBe('e175_n90_e180_n85');
    expect(tileIdFromPoint(-180, -90)).toBe('w180_s85_w175_s90');
    expect(tileIdFromPoint(110, 45)).toBe('e110_n50_e115_n45');
    expect(tileIdFromPoint(114.999, 49.999)).toBe('e110_n50_e115_n45');
    expect(tileIdFromPoint(115, 50)).toBe('e115_n55_e120_n50');
    expect(tileIdFromPoint(181, 0)).toBeNull();
    expect(tileIdFromPoint(0, 91)).toBeNull();
  });

  it('derives filenames and tiles from published filenames', () => {
    expect(filenameForTile('e110_n50_e115_n45', '.json')).toBe('e110_n50_e115_n45.json');
    expect(filenameForTile('e110_n50_e115_n45', 'geojson')).toBe(
      'e110_n50_e115_n45.geojson',
    );
    expect(tileIdFromFilename('e110_n50_e115_n45.geojson')).toBe('e110_n50_e115_n45');
    expect(tileIdFromFilename('not-a-tile')).toBeNull();
  });
});
