import type { Tile } from '../types';
import { tileIdFromPoint, parseTileId } from './tile-naming';
import { indexTilesById } from './tile-generator';

export type SearchResult =
  | { status: 'ok'; tile: Tile }
  | { status: 'empty' }
  | { status: 'invalid'; reason: string }
  | { status: 'not-found'; reason: string };

const TILE_ID_INPUT = /^[ew]\d+_[ns]\d+_[ew]\d+_[ns]\d+$/i;
const COORDINATES_INPUT = /^([+-]?\d+(?:\.\d+)?)\s*[,;\s]\s*([+-]?\d+(?:\.\d+)?)$/;

function findTile(id: string, tiles: Tile[]): Tile | null {
  return indexTilesById(tiles).get(id) ?? null;
}

/**
 * Resolve a search box value to a tile.
 *
 * Accepted forms:
 *  - official tile identifier: e110_n50_e115_n45
 *  - official filename: e110_n50_e115_n45.geojson
 *  - "lat, lon": 50, 110
 *  - "lon, lat": 110, 50 (when the first value cannot be a latitude)
 */
export function searchTiles(query: string, tiles: Tile[]): SearchResult {
  const input = query.trim();
  if (input === '') return { status: 'empty' };

  const asFilenameStem = input.replace(/\.(json|geojson)$/i, '').toLowerCase();
  if (TILE_ID_INPUT.test(asFilenameStem)) {
    if (!parseTileId(asFilenameStem)) {
      return {
        status: 'invalid',
        reason: 'That identifier is not a canonical 5° × 5° tile ID.',
      };
    }
    const tile = findTile(asFilenameStem, tiles);
    return tile
      ? { status: 'ok', tile }
      : { status: 'not-found', reason: 'No tile with that identifier exists in the grid.' };
  }

  const coordinateMatch = COORDINATES_INPUT.exec(input);
  if (coordinateMatch) {
    const first = Number(coordinateMatch[1]);
    const second = Number(coordinateMatch[2]);

    let latitude: number;
    let longitude: number;

    if (Math.abs(first) <= 90 && Math.abs(second) <= 180) {
      latitude = first;
      longitude = second;
    } else if (Math.abs(first) <= 180 && Math.abs(second) <= 90) {
      longitude = first;
      latitude = second;
    } else {
      return {
        status: 'invalid',
        reason: 'Coordinates must be latitude (–90…90) and longitude (–180…180).',
      };
    }

    const tileId = tileIdFromPoint(longitude, latitude);
    if (!tileId) {
      return { status: 'invalid', reason: 'Coordinates are outside the world grid.' };
    }
    const tile = findTile(tileId, tiles);
    return tile
      ? { status: 'ok', tile }
      : { status: 'not-found', reason: 'No tile contains those coordinates.' };
  }

  return {
    status: 'invalid',
    reason:
      'Enter a tile ID (e110_n50_e115_n45), a filename, or coordinates such as "50, 110".',
  };
}
