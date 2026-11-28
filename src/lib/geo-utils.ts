import type { Tile, TileBounds, AvailabilityStats } from '../types';
import { TOTAL_TILES } from '../types';

export type TileState = 'both' | 'lod1' | 'polygon' | 'none';

export function getTileState(tile: Tile): TileState {
  if (tile.lod1Available && tile.polygonAvailable) return 'both';
  if (tile.lod1Available) return 'lod1';
  if (tile.polygonAvailable) return 'polygon';
  return 'none';
}

/** Leaflet ring order is [latitude, longitude], closed on the first vertex. */
export function tileRing(tile: TileBounds): [number, number][] {
  return [
    [tile.south, tile.west],
    [tile.south, tile.east],
    [tile.north, tile.east],
    [tile.north, tile.west],
    [tile.south, tile.west],
  ];
}

/** GeoJSON ring order is [longitude, latitude], closed on the first vertex. */
export function tileGeoJsonRing(tile: TileBounds): [number, number][] {
  return [
    [tile.west, tile.south],
    [tile.east, tile.south],
    [tile.east, tile.north],
    [tile.west, tile.north],
    [tile.west, tile.south],
  ];
}

export function tileCenter(tile: TileBounds): [number, number] {
  return [(tile.south + tile.north) / 2, (tile.west + tile.east) / 2];
}

export function pointInTile(longitude: number, latitude: number, tile: TileBounds): boolean {
  return (
    longitude >= tile.west &&
    longitude <= tile.east &&
    latitude >= tile.south &&
    latitude <= tile.north
  );
}

/** Human readable coordinate, e.g. 110°E, 45°N, 0°. */
export function formatCoordinate(value: number, axis: 'lon' | 'lat'): string {
  const rounded = Math.round(value * 1e6) / 1e6;
  const magnitude = Math.abs(rounded);
  if (magnitude === 0) return '0°';
  const suffix =
    axis === 'lon' ? (rounded > 0 ? 'E' : 'W') : rounded > 0 ? 'N' : 'S';
  return `${magnitude}°${suffix}`;
}

export function formatBounds(bounds: TileBounds): string {
  return `${formatCoordinate(bounds.west, 'lon')} – ${formatCoordinate(bounds.east, 'lon')}, ${formatCoordinate(bounds.south, 'lat')} – ${formatCoordinate(bounds.north, 'lat')}`;
}

export function computeAvailabilityStats(tiles: Tile[]): AvailabilityStats {
  let withBoth = 0;
  let onlyLod1 = 0;
  let onlyPolygon = 0;
  let withNeither = 0;

  for (const tile of tiles) {
    if (tile.lod1Available && tile.polygonAvailable) withBoth += 1;
    else if (tile.lod1Available) onlyLod1 += 1;
    else if (tile.polygonAvailable) onlyPolygon += 1;
    else withNeither += 1;
  }

  return {
    totalTiles: tiles.length,
    withBoth,
    onlyLod1,
    onlyPolygon,
    withNeither,
    withAnyData: withBoth + onlyLod1 + onlyPolygon,
  };
}

export const EMPTY_STATS: AvailabilityStats = {
  totalTiles: TOTAL_TILES,
  withBoth: 0,
  onlyLod1: 0,
  onlyPolygon: 0,
  withNeither: TOTAL_TILES,
  withAnyData: 0,
};
