import type { TileBounds } from '../types';

/**
 * Official GBA filename convention, verified against all 1,844 published files:
 *
 *   {lonDir}{west:03d}_{latDir}{north:02d}_{lonDir}{east:03d}_{latDir}{south:02d}
 *
 * - Longitude direction letters are `e` / `w`, zero-padded to three digits.
 * - Latitude direction letters are `n` / `s`, zero-padded to two digits.
 * - The direction letter describes the sign of the value itself, not its role
 *   in the tile. A south edge at +5° is therefore written `n05`.
 * - Zero is encoded with the "positive" letters: `e000` and `n00`.
 *
 * Examples observed in the published dataset:
 *   e110_n50_e115_n45   west=110  north=50  east=115  south=45
 *   e005_n00_e010_s05   west=5    north=0   east=10   south=-5
 *   w005_n10_e000_n05   west=-5   north=10  east=0    south=5
 */

const FILENAME_PATTERN = /^([ew])(\d{3})_([ns])(\d{2})_([ew])(\d{3})_([ns])(\d{2})$/;

const LONGITUDE_PADDING = 3;
const LATITUDE_PADDING = 2;

function pad(value: number, width: number): string {
  return String(value).padStart(width, '0');
}

/** Encode one longitude value as `e###` or `w###`. */
export function formatLongitude(value: number): string {
  const direction = value >= 0 ? 'e' : 'w';
  return `${direction}${pad(Math.abs(value), LONGITUDE_PADDING)}`;
}

/** Encode one latitude value as `n##` or `s##`. */
export function formatLatitude(value: number): string {
  const direction = value >= 0 ? 'n' : 's';
  return `${direction}${pad(Math.abs(value), LATITUDE_PADDING)}`;
}

function decodeLongitude(direction: string, digits: string): number {
  const magnitude = Number(digits);
  return direction === 'e' ? magnitude : -magnitude;
}

function decodeLatitude(direction: string, digits: string): number {
  const magnitude = Number(digits);
  return direction === 'n' ? magnitude : -magnitude;
}

export function isValidBounds(bounds: TileBounds): boolean {
  const { west, south, east, north } = bounds;
  const finite = [west, south, east, north].every(Number.isFinite);
  if (!finite) return false;
  if (west >= east || south >= north) return false;
  if (east - west !== 5 || north - south !== 5) return false;
  if (west < -180 || east > 180) return false;
  if (south < -90 || north > 90) return false;
  if ([west, south, east, north].some((value) => value % 5 !== 0)) return false;
  return true;
}

/**
 * Build the official tile identifier for a set of bounds.
 *
 * Token order is: west longitude, north latitude, east longitude, south latitude.
 */
export function tileIdFromBounds(bounds: TileBounds): string {
  const { west, south, east, north } = bounds;
  return [
    formatLongitude(west),
    formatLatitude(north),
    formatLongitude(east),
    formatLatitude(south),
  ].join('_');
}

/**
 * Parse an official tile identifier into bounds.
 * Returns null for syntactically valid names that do not describe a canonical
 * 5° × 5° cell (for example wrong padding or swapped edges).
 */
export function parseTileId(id: string): TileBounds | null {
  const match = FILENAME_PATTERN.exec(id.trim().toLowerCase());
  if (!match) return null;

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
    return null;
  }

  const bounds: TileBounds = {
    west: decodeLongitude(westDir, westDigits),
    north: decodeLatitude(northDir, northDigits),
    east: decodeLongitude(eastDir, eastDigits),
    south: decodeLatitude(southDir, southDigits),
  };

  if (!isValidBounds(bounds)) return null;
  if (tileIdFromBounds(bounds) !== id.trim().toLowerCase()) return null;
  return bounds;
}

/** Strip a supported dataset extension from a published filename. */
export function tileIdFromFilename(filename: string): string | null {
  const match = /^(.*)\.(json|geojson)$/i.exec(filename.trim());
  if (!match || match[1] === undefined) return null;
  return match[1].toLowerCase();
}

/** Official filename for one tile and extension (`.json` or `.geojson`). */
export function filenameForTile(tileId: string, extension: string): string {
  const normalizedExtension = extension.startsWith('.') ? extension : `.${extension}`;
  return `${tileId}${normalizedExtension}`;
}

/**
 * Return the canonical tile identifier that contains a geographic point.
 * Longitude 180° and latitude 90° belong to the last interval.
 */
export function tileIdFromPoint(longitude: number, latitude: number): string | null {
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return null;
  if (longitude < -180 || longitude > 180) return null;
  if (latitude < -90 || latitude > 90) return null;

  const west = Math.min(175, Math.floor((longitude + 180) / 5) * 5 - 180);
  const south = Math.min(85, Math.floor((latitude + 90) / 5) * 5 - 90);

  return tileIdFromBounds({ west, south, east: west + 5, north: south + 5 });
}

export const TILE_FILENAME_PATTERN = FILENAME_PATTERN;
