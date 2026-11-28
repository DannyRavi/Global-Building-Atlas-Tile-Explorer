import {
  LATITUDE_INTERVALS,
  LONGITUDE_INTERVALS,
  TILE_SIZE_DEGREES,
  type Manifest,
  type Tile,
  type TileDatasetSource,
} from '../types';
import { indexManifest, type TileSourceIndex } from './manifest';
import { tileIdFromBounds } from './tile-naming';

/**
 * Generate every 5° × 5° cell on Earth, independently from dataset availability.
 *
 * Tiles are ordered south-to-north, then west-to-east. Availability is looked up
 * in the verified manifest; cells without data are still returned so the map can
 * display the complete global grid.
 */
export function generateGlobalTiles(manifest?: Manifest | null): Tile[] {
  const index: TileSourceIndex = manifest ? indexManifest(manifest) : new Map();
  const tiles: Tile[] = [];

  for (let latitudeIndex = 0; latitudeIndex < LATITUDE_INTERVALS; latitudeIndex += 1) {
    const south = -90 + latitudeIndex * TILE_SIZE_DEGREES;
    const north = south + TILE_SIZE_DEGREES;

    for (let longitudeIndex = 0; longitudeIndex < LONGITUDE_INTERVALS; longitudeIndex += 1) {
      const west = -180 + longitudeIndex * TILE_SIZE_DEGREES;
      const east = west + TILE_SIZE_DEGREES;
      const id = tileIdFromBounds({ west, south, east, north });
      const sources = index.get(id) ?? { LoD1: [], Polygon: [] };

      const primaryContinent = sources.LoD1[0]?.continent ?? sources.Polygon[0]?.continent ?? null;

      tiles.push({
        id,
        west,
        south,
        east,
        north,
        continent: primaryContinent,
        lod1Available: sources.LoD1.length > 0,
        polygonAvailable: sources.Polygon.length > 0,
        sources: {
          LoD1: sources.LoD1,
          Polygon: sources.Polygon,
        },
      });
    }
  }

  return tiles;
}

export function indexTilesById(tiles: Tile[]): Map<string, Tile> {
  return new Map(tiles.map((tile) => [tile.id, tile]));
}

export function sourcesForTile(tile: Tile): TileDatasetSource[] {
  return [...tile.sources.LoD1, ...tile.sources.Polygon];
}
