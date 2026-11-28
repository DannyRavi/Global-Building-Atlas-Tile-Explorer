import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';

/** Zoom and world-view controls rendered as an overlay inside the Leaflet map. */
export function MapControls() {
  const map = useMap();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    L.DomEvent.disableClickPropagation(container);
    L.DomEvent.disableScrollPropagation(container);
  }, []);

  return (
    <div className="map-controls" ref={containerRef} role="group" aria-label="Map controls">
      <button
        type="button"
        className="map-control-button"
        onClick={() => map.zoomIn()}
        aria-label="Zoom in"
        title="Zoom in"
      >
        +
      </button>
      <button
        type="button"
        className="map-control-button"
        onClick={() => map.zoomOut()}
        aria-label="Zoom out"
        title="Zoom out"
      >
        −
      </button>
      <button
        type="button"
        className="map-control-button map-control-wide"
        onClick={() => map.setView([20, 0], 2)}
        aria-label="Reset map view"
        title="Reset map view"
      >
        World
      </button>
    </div>
  );
}
