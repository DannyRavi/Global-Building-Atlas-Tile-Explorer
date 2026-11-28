import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MapContainer,
  TileLayer as LeafletTileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import type { AvailabilityStats, Tile, TileBounds } from '../types';
import { formatBounds, formatCoordinate } from '../lib/geo-utils';
import { TileLayer } from './TileLayer';
import { MapControls } from './MapControls';
import { MapLegend } from './MapLegend';

export interface MapFocus {
  bounds: TileBounds;
  token: number;
}

interface PointerInfo {
  x: number;
  y: number;
  lat: number;
  lng: number;
}

interface MapViewProps {
  tiles: Tile[];
  visibleIds: Set<string>;
  selectedTile: Tile | null;
  hoveredTile: Tile | null;
  stats: AvailabilityStats;
  focus: MapFocus | null;
  onHoverTile: (id: string | null) => void;
  onSelectTile: (id: string) => void;
}

function FocusController({ focus }: { focus: MapFocus | null }) {
  const map = useMap();

  useEffect(() => {
    if (!focus) return;
    const bounds = L.latLngBounds(
      [focus.bounds.south, focus.bounds.west],
      [focus.bounds.north, focus.bounds.east],
    );
    map.flyToBounds(bounds, { padding: [48, 48], maxZoom: 5, duration: 0.9 });
  }, [focus, map]);

  return null;
}

function PointerTracker({ onPointer }: { onPointer: (info: PointerInfo | null) => void }) {
  const map = useMap();

  useMapEvents({
    mousemove(event) {
      onPointer({
        x: event.containerPoint.x,
        y: event.containerPoint.y,
        lat: event.latlng.lat,
        lng: event.latlng.lng,
      });
    },
    zoom() {
      onPointer(null);
    },
  });

  useEffect(() => {
    const container = map.getContainer();
    const handleLeave = () => onPointer(null);
    container.addEventListener('mouseleave', handleLeave);
    return () => container.removeEventListener('mouseleave', handleLeave);
  }, [map, onPointer]);

  return null;
}

export function MapView({
  tiles,
  visibleIds,
  selectedTile,
  hoveredTile,
  stats,
  focus,
  onHoverTile,
  onSelectTile,
}: MapViewProps) {
  const [pointer, setPointer] = useState<PointerInfo | null>(null);
  const shellRef = useRef<HTMLDivElement>(null);

  const handlePointer = useCallback((info: PointerInfo | null) => setPointer(info), []);

  const shellWidth = shellRef.current?.clientWidth ?? 0;
  const shellHeight = shellRef.current?.clientHeight ?? 0;
  const flipX = pointer !== null && shellWidth > 0 && pointer.x > shellWidth - 310;
  const flipY = pointer !== null && shellHeight > 0 && pointer.y > shellHeight - 190;
  const showTooltip = hoveredTile !== null && pointer !== null;

  const tooltipClass = [
    'map-tooltip',
    flipX ? 'flip-x' : '',
    flipY ? 'flip-y' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="map-shell" ref={shellRef}>
      <MapContainer
        className="map-canvas"
        center={[20, 0]}
        zoom={2}
        minZoom={2}
        maxZoom={12}
        worldCopyJump
        zoomControl={false}
        preferCanvas
        attributionControl
      >
        <LeafletTileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          maxZoom={19}
        />
        <TileLayer
          tiles={tiles}
          visibleIds={visibleIds}
          selectedTile={selectedTile}
          hoveredTile={hoveredTile}
          onHoverTile={onHoverTile}
          onSelectTile={onSelectTile}
        />
        <MapControls />
        <PointerTracker onPointer={handlePointer} />
        <FocusController focus={focus} />
      </MapContainer>

      <MapLegend stats={stats} />

      <div className="map-coordinates" aria-live="off">
        {pointer
          ? `${formatCoordinate(pointer.lat, 'lat')}, ${formatCoordinate(pointer.lng, 'lon')}`
          : 'Hover the map to inspect coordinates'}
      </div>

      {showTooltip ? (
        <div
          className={tooltipClass}
          style={{ left: pointer.x, top: pointer.y }}
          role="status"
          aria-live="polite"
        >
          <div className="map-tooltip-title">
            <code>{hoveredTile.id}</code>
          </div>
          <div className="map-tooltip-bounds">{formatBounds(hoveredTile)}</div>
          <div className="map-tooltip-badges">
            <span className={hoveredTile.lod1Available ? 'chip chip-on' : 'chip chip-off'}>
              LoD1 {hoveredTile.lod1Available ? 'available' : 'none'}
            </span>
            <span className={hoveredTile.polygonAvailable ? 'chip chip-on' : 'chip chip-off'}>
              Polygon {hoveredTile.polygonAvailable ? 'available' : 'none'}
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
