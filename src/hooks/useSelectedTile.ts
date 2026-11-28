import { useCallback, useMemo, useState } from 'react';
import type { Tile } from '../types';

/**
 * Selection state is intentionally independent from the tile array: selecting a
 * tile never recreates geometry, and filters never clear the active selection.
 */
export function useSelectedTile(tiles: Tile[]) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const tileById = useMemo(() => new Map(tiles.map((tile) => [tile.id, tile])), [tiles]);
  const selectedTile = selectedId ? (tileById.get(selectedId) ?? null) : null;

  const selectTile = useCallback((id: string | null) => setSelectedId(id), []);
  const clearSelection = useCallback(() => setSelectedId(null), []);

  return { selectedId, selectedTile, selectTile, clearSelection };
}
