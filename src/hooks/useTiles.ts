import { useCallback, useEffect, useState } from 'react';
import type { Manifest, Tile } from '../types';
import { generateGlobalTiles } from '../lib/tile-generator';
import { loadManifest } from '../lib/manifest';

export type TilesState =
  | { status: 'loading' }
  | { status: 'error'; error: string }
  | { status: 'ready'; manifest: Manifest; tiles: Tile[] };

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

/**
 * Load the static manifest exactly once and derive the complete 2,592-cell grid.
 * Selection and filter state stay outside this hook so changing them never
 * regenerates tile geometry.
 */
export function useTiles(): { state: TilesState; reload: () => void } {
  const [state, setState] = useState<TilesState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setState({ status: 'loading' });

    loadManifest(controller.signal)
      .then((manifest) => {
        if (!active) return;
        setState({
          status: 'ready',
          manifest,
          tiles: generateGlobalTiles(manifest),
        });
      })
      .catch((error: unknown) => {
        if (!active || isAbortError(error)) return;
        setState({
          status: 'error',
          error: error instanceof Error ? error.message : String(error),
        });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  return { state, reload };
}
