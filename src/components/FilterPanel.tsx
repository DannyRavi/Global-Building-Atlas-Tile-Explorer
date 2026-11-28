import {
  CONTINENT_LABELS,
  OFFICIAL_CONTINENTS,
  type AvailabilityFilter,
  type Continent,
  type ContinentFilter,
  type TileFilters,
} from '../types';

interface FilterPanelProps {
  filters: TileFilters;
  visibleCount: number;
  totalCount: number;
  disabled?: boolean;
  onChange: (filters: TileFilters) => void;
  onReset: () => void;
}

const AVAILABILITY_OPTIONS: Array<{ value: AvailabilityFilter; label: string }> = [
  { value: 'all', label: 'All tiles' },
  { value: 'both', label: 'Both datasets' },
  { value: 'lod1', label: 'LoD1 only' },
  { value: 'polygon', label: 'Polygon only' },
  { value: 'none', label: 'No dataset' },
];

const formatNumber = new Intl.NumberFormat('en-US').format;

export function FilterPanel({
  filters,
  visibleCount,
  totalCount,
  disabled = false,
  onChange,
  onReset,
}: FilterPanelProps) {
  return (
    <div className="filter-panel" role="group" aria-label="Tile filters">
      <div className="filter-field">
        <label htmlFor="continent-filter">Continent</label>
        <select
          id="continent-filter"
          value={filters.continent}
          disabled={disabled}
          onChange={(event) =>
            onChange({
              ...filters,
              continent: event.target.value as ContinentFilter,
            })
          }
        >
          <option value="all">All continents</option>
          {OFFICIAL_CONTINENTS.map((continent: Continent) => (
            <option key={continent} value={continent}>
              {CONTINENT_LABELS[continent]}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-field">
        <label htmlFor="availability-filter">Dataset availability</label>
        <select
          id="availability-filter"
          value={filters.availability}
          disabled={disabled}
          onChange={(event) =>
            onChange({
              ...filters,
              availability: event.target.value as AvailabilityFilter,
            })
          }
        >
          {AVAILABILITY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <button type="button" className="button" onClick={onReset} disabled={disabled}>
        Reset filters
      </button>

      <p className="filter-count" data-testid="visible-count">
        Showing <strong>{formatNumber(visibleCount)}</strong> of {formatNumber(totalCount)} grid cells
      </p>
    </div>
  );
}
