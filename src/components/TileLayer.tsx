import { useCallback, useMemo, useRef } from 'react';
import { GeoJSON } from 'react-leaflet';
import type { GeoJSONOptions, PathOptions } from 'leaflet';
import type { Feature, FeatureCollection, Geometry, Polygon as GeoJsonPolygon } from 'geojson';
import type { Tile } from '../types';
import { getTileState, tileGeoJsonRing, type TileState } from '../lib/geo-utils';

interface TileFeatureProperties {
  id: string;
  state: TileState;
}

interface TileLayerProps {
  /** The complete global grid. Filtering is applied through styling only. */
  tiles: Tile[];
  visibleIds: Set<string>;
  selectedTile: Tile | null;
  hoveredTile: Tile | null;
  onHoverTile: (id: string | null) => void;
  onSelectTile: (id: string) => void;
}

const BASE_STYLES: Record<TileState, PathOptions> = {
  both: {
    stroke: true,
    fill: true,
    interactive: true,
    color: '#15803d',
    fillColor: '#22c55e',
    weight: 0.8,
    opacity: 0.82,
    fillOpacity: 0.38,
  },
  lod1: {
    stroke: true,
    fill: true,
    interactive: true,
    color: '#1d4ed8',
    fillColor: '#3b82f6',
    weight: 0.8,
    opacity: 0.82,
    fillOpacity: 0.38,
  },
  polygon: {
    stroke: true,
    fill: true,
    interactive: true,
    color: '#6d28d9',
    fillColor: '#8b5cf6',
    weight: 0.8,
    opacity: 0.82,
    fillOpacity: 0.38,
  },
  none: {
    stroke: true,
    fill: true,
    interactive: true,
    color: '#64748b',
    fillColor: '#cbd5e1',
    weight: 0.55,
    opacity: 0.55,
    fillOpacity: 0.12,
  },
};

const HIDDEN_STYLE: PathOptions = {
  stroke: false,
  fill: false,
  opacity: 0,
  fillOpacity: 0,
  interactive: false,
};

/**
 * Draws all 2,592 grid cells on a single Leaflet canvas renderer
 * (the map is configured with `preferCanvas`), which is substantially cheaper
 * than 2,592 SVG elements.
 *
 * Filters never remove features from the layer: hidden cells are styled as
 * non-drawn, so the underlying global grid always stays complete. Hover and
 * selection are also style states, which keeps the layer instance stable.
 */
export function TileLayer({
  tiles,
  visibleIds,
  selectedTile,
  hoveredTile,
  onHoverTile,
  onSelectTile,
}: TileLayerProps) {
  const handlersRef = useRef({ onHoverTile, onSelectTile, visibleIds });
  handlersRef.current = { onHoverTile, onSelectTile, visibleIds };

  const data = useMemo<FeatureCollection<GeoJsonPolygon, TileFeatureProperties>>(
    () => ({
      type: 'FeatureCollection',
      features: tiles.map((tile) => ({
        type: 'Feature',
        properties: { id: tile.id, state: getTileState(tile) },
        geometry: {
          type: 'Polygon',
          coordinates: [tileGeoJsonRing(tile)],
        },
      })),
    }),
    [tiles],
  );

  const selectedId = selectedTile?.id ?? null;
  const hoveredId = hoveredTile?.id ?? null;

  const tileStyle = useCallback(
    (feature?: Feature<Geometry, TileFeatureProperties>): PathOptions => {
      const properties = feature?.properties;
      if (!properties) return HIDDEN_STYLE;
      if (!visibleIds.has(properties.id)) return HIDDEN_STYLE;

      const palette = BASE_STYLES[properties.state];
      if (properties.id === selectedId) {
        return {
          ...palette,
          color: '#ea580c',
          weight: 3,
          opacity: 1,
          fillOpacity: 0.52,
        };
      }
      if (properties.id === hoveredId) {
        return {
          ...palette,
          color: '#0f172a',
          weight: 2.4,
          opacity: 1,
          fillOpacity: 0.55,
        };
      }
      return palette;
    },
    [hoveredId, selectedId, visibleIds],
  );

  const bindEvents = useCallback<NonNullable<GeoJSONOptions['onEachFeature']>>(
    (feature, layer) => {
      const properties = feature.properties as TileFeatureProperties | null;
      if (!properties) return;

      layer.on({
        click: () => {
          if (handlersRef.current.visibleIds.has(properties.id)) {
            handlersRef.current.onSelectTile(properties.id);
          }
        },
        mouseover: () => {
          if (handlersRef.current.visibleIds.has(properties.id)) {
            handlersRef.current.onHoverTile(properties.id);
          }
        },
        mouseout: () => handlersRef.current.onHoverTile(null),
      });
    },
    [],
  );

  return <GeoJSON data={data} style={tileStyle} onEachFeature={bindEvents} />;
}
