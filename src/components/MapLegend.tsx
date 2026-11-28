import type { AvailabilityStats } from '../types';

interface MapLegendProps {
  stats: AvailabilityStats;
}

const formatNumber = new Intl.NumberFormat('en-US').format;

const LEGEND_ITEMS = [
  { state: 'both', label: 'Both datasets', color: '#22c55e' },
  { state: 'lod1', label: 'LoD1 only', color: '#3b82f6' },
  { state: 'polygon', label: 'Polygon only', color: '#8b5cf6' },
  { state: 'none', label: 'No dataset', color: '#cbd5e1' },
] as const;

export function MapLegend({ stats }: MapLegendProps) {
  const counts: Record<(typeof LEGEND_ITEMS)[number]['state'], number> = {
    both: stats.withBoth,
    lod1: stats.onlyLod1,
    polygon: stats.onlyPolygon,
    none: stats.withNeither,
  };

  return (
    <div className="map-legend" role="region" aria-label="Map legend">
      <p className="map-legend-title">Dataset availability</p>
      <ul>
        {LEGEND_ITEMS.map((item) => (
          <li key={item.state}>
            <span
              className="legend-swatch"
              style={{ backgroundColor: item.color }}
              aria-hidden="true"
            />
            <span className="legend-label">{item.label}</span>
            <span className="legend-count">{formatNumber(counts[item.state])}</span>
          </li>
        ))}
      </ul>
      <p className="map-legend-note">
        All {formatNumber(stats.totalTiles)} grid cells are shown, including cells without data.
      </p>
    </div>
  );
}
