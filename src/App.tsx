import { useCallback, useMemo, useRef, useState } from 'react';
import {
  TOTAL_TILES,
  type Tile,
  type TileFilters,
} from './types';
import { useTiles } from './hooks/useTiles';
import { useSelectedTile } from './hooks/useSelectedTile';
import { computeAvailabilityStats, EMPTY_STATS } from './lib/geo-utils';
import { searchTiles } from './lib/search';
import { SiteHeader } from './components/SiteHeader';
import { SearchBar } from './components/SearchBar';
import { FilterPanel } from './components/FilterPanel';
import { MapView, type MapFocus } from './components/MapView';
import { TileDetails } from './components/TileDetails';
import { DatasetInfo } from './components/DatasetInfo';
import { Footer } from './components/Footer';

const DEFAULT_FILTERS: TileFilters = { continent: 'all', availability: 'all' };
const EMPTY_TILES: Tile[] = [];
const formatNumber = new Intl.NumberFormat('en-US').format;

function tileMatchesFilters(tile: Tile, filters: TileFilters): boolean {
  if (filters.continent !== 'all') {
    const continents = new Set([
      ...tile.sources.LoD1.map((source) => source.continent),
      ...tile.sources.Polygon.map((source) => source.continent),
    ]);
    if (!continents.has(filters.continent)) return false;
  }

  switch (filters.availability) {
    case 'all':
      return true;
    case 'both':
      return tile.lod1Available && tile.polygonAvailable;
    case 'lod1':
      return tile.lod1Available && !tile.polygonAvailable;
    case 'polygon':
      return !tile.lod1Available && tile.polygonAvailable;
    case 'none':
      return !tile.lod1Available && !tile.polygonAvailable;
    default:
      return true;
  }
}

export default function App() {
  const { state, reload } = useTiles();
  const tiles = state.status === 'ready' ? state.tiles : EMPTY_TILES;

  const [filters, setFilters] = useState<TileFilters>(DEFAULT_FILTERS);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const focusSequence = useRef(0);

  const { selectedTile, selectTile, clearSelection } = useSelectedTile(tiles);

  const tileById = useMemo(() => new Map(tiles.map((tile) => [tile.id, tile])), [tiles]);
  const hoveredTile = hoveredId ? (tileById.get(hoveredId) ?? null) : null;

  const stats = useMemo(
    () => (tiles.length > 0 ? computeAvailabilityStats(tiles) : EMPTY_STATS),
    [tiles],
  );

  const visibleTiles = useMemo(
    () => tiles.filter((tile) => tileMatchesFilters(tile, filters)),
    [tiles, filters],
  );
  const visibleIds = useMemo(
    () => new Set(visibleTiles.map((tile) => tile.id)),
    [visibleTiles],
  );

  const handleHoverTile = useCallback((id: string | null) => setHoveredId(id), []);

  const handleFiltersChange = useCallback((next: TileFilters) => {
    setFilters(next);
    setHoveredId(null);
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setHoveredId(null);
  }, []);

  const handleSearch = useCallback(
    (query: string) => {
      if (tiles.length === TOTAL_TILES) {
        const result = searchTiles(query, tiles);
        if (result.status === 'ok') {
          setSearchError(null);
          setFilters(DEFAULT_FILTERS);
          setHoveredId(null);
          selectTile(result.tile.id);
          focusSequence.current += 1;
          setFocus({
            bounds: {
              west: result.tile.west,
              south: result.tile.south,
              east: result.tile.east,
              north: result.tile.north,
            },
            token: focusSequence.current,
          });
          return;
        }
        if (result.status === 'empty') {
          setSearchError('Enter a tile ID or coordinates.');
          return;
        }
        setSearchError(result.reason);
        return;
      }

      setSearchError('The verified dataset manifest is still loading.');
    },
    [selectTile, tiles],
  );

  const handleClearSelection = useCallback(() => {
    clearSelection();
    setSearchError(null);
  }, [clearSelection]);

  const ready = state.status === 'ready';

  return (
    <div className="app-shell">
      <SiteHeader />

      <main className="page">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow">Global Building Atlas · LoD1 &amp; Polygon</p>
            <h2 id="hero-title">Browse the complete global grid</h2>
            <p>
              The Earth is divided into {formatNumber(TOTAL_TILES)} regular 5° × 5° tiles. Every
              tile is shown — including tiles without published data. Selecting a tile reveals
              independently verified LoD1 and Polygon availability with direct Hugging Face links.
            </p>
          </div>

          <dl className="hero-stats">
            <div>
              <dt>Grid cells</dt>
              <dd>{formatNumber(TOTAL_TILES)}</dd>
              <span>72 × 36 intervals</span>
            </div>
            <div>
              <dt>Cells with data</dt>
              <dd>{ready ? formatNumber(stats.withAnyData) : '—'}</dd>
              <span>verified listings</span>
            </div>
            <div>
              <dt>Both datasets</dt>
              <dd>{ready ? formatNumber(stats.withBoth) : '—'}</dd>
              <span>LoD1 + Polygon</span>
            </div>
            <div>
              <dt>Dataset families</dt>
              <dd>2</dd>
              <span>independent inventories</span>
            </div>
          </dl>
        </section>

        <section className="panel explorer-panel" aria-label="Global tile explorer">
          <div className="toolbar">
            <SearchBar onSearch={handleSearch} error={searchError} disabled={!ready} />
            <FilterPanel
              filters={filters}
              visibleCount={visibleTiles.length}
              totalCount={TOTAL_TILES}
              disabled={!ready}
              onChange={handleFiltersChange}
              onReset={handleResetFilters}
            />
          </div>

          {state.status === 'loading' ? (
            <div className="state-card" role="status" aria-live="polite">
              <span className="spinner" aria-hidden="true" />
              <div>
                <h3>Loading the verified dataset manifest</h3>
                <p>Reading public/data/manifest.json and generating the global tile grid…</p>
              </div>
            </div>
          ) : null}

          {state.status === 'error' ? (
            <div className="state-card state-error" role="alert">
              <div>
                <h3>Dataset manifest unavailable</h3>
                <p>{state.error}</p>
                <p>
                  Run <code>npm run generate:manifest</code> to rebuild the manifest from the
                  Markdown listings, then reload.
                </p>
                <button type="button" className="button button-primary" onClick={reload}>
                  Retry
                </button>
              </div>
            </div>
          ) : null}

          {ready ? (
            <>
              <MapView
                tiles={tiles}
                visibleIds={visibleIds}
                selectedTile={selectedTile}
                hoveredTile={hoveredTile}
                stats={stats}
                focus={focus}
                onHoverTile={handleHoverTile}
                onSelectTile={selectTile}
              />
              <p className="map-note">
                Filters change which tiles are drawn, never the underlying {formatNumber(TOTAL_TILES)}
                -cell grid. Click a tile or use search to inspect it. Base map © OpenStreetMap
                contributors.
              </p>
              <TileDetails tile={selectedTile} onClear={handleClearSelection} />
            </>
          ) : null}
        </section>

        <DatasetInfo />
      </main>

      <Footer />
    </div>
  );
}
