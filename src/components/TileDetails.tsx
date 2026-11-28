import {
  CONTINENT_LABELS,
  type Continent,
  type Tile,
} from '../types';
import { formatCoordinate, getTileState } from '../lib/geo-utils';
import { DatasetCard } from './DatasetCard';

interface TileDetailsProps {
  tile: Tile | null;
  onClear: () => void;
}

const STATE_LABELS = {
  both: 'LoD1 + Polygon',
  lod1: 'LoD1 only',
  polygon: 'Polygon only',
  none: 'No dataset',
} as const;

function continentLabel(continent: string | null): string {
  if (!continent) return 'Not assigned (no dataset file)';
  return CONTINENT_LABELS[continent as Continent] ?? continent;
}

export function TileDetails({ tile, onClear }: TileDetailsProps) {
  return (
    <section className="panel details-panel" aria-labelledby="selected-tile-heading">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Selection</p>
          <h2 id="selected-tile-heading">Selected Tile</h2>
        </div>
        {tile ? (
          <button type="button" className="button button-quiet" onClick={onClear}>
            Clear selection
          </button>
        ) : null}
      </div>

      {tile === null ? (
        <div className="empty-state">
          <p>
            Select a tile on the map, or search by tile ID or coordinates, to inspect its dataset
            availability and verified download links.
          </p>
          <p className="empty-state-hint">
            Example: <code>e110_n50_e115_n45</code> or <code>50, 110</code>
          </p>
        </div>
      ) : (
        <div className="details-body">
          <div className="tile-summary">
            <div className="tile-id-block">
              <p className="field-label">Tile ID</p>
              <code className="tile-id">{tile.id}</code>
            </div>
            <div className="tile-summary-meta">
              <span className={`status state-${getTileState(tile)}`}>
                {STATE_LABELS[getTileState(tile)]}
              </span>
              <span className="continent-pill">{continentLabel(tile.continent)}</span>
            </div>
          </div>

          <dl className="bounds-grid" aria-label="Geographic boundaries">
            <div>
              <dt>West</dt>
              <dd>{formatCoordinate(tile.west, 'lon')}</dd>
            </div>
            <div>
              <dt>South</dt>
              <dd>{formatCoordinate(tile.south, 'lat')}</dd>
            </div>
            <div>
              <dt>East</dt>
              <dd>{formatCoordinate(tile.east, 'lon')}</dd>
            </div>
            <div>
              <dt>North</dt>
              <dd>{formatCoordinate(tile.north, 'lat')}</dd>
            </div>
          </dl>

          <div className="dataset-grid">
            <DatasetCard dataset="LoD1" tile={tile} />
            <DatasetCard dataset="Polygon" tile={tile} />
          </div>

          <p className="download-note">
            Downloads open the original file on Hugging Face. Nothing is downloaded until you
            activate a download link, and this explorer never mirrors dataset files.
          </p>
        </div>
      )}
    </section>
  );
}
