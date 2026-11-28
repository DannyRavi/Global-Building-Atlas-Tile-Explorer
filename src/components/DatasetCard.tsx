import type { DatasetName, Tile } from '../types';
import { buildDownloadUrl, buildFilePageUrl } from '../lib/download-url';

interface DatasetCardProps {
  dataset: DatasetName;
  tile: Tile;
}

export function DatasetCard({ dataset, tile }: DatasetCardProps) {
  const available = dataset === 'LoD1' ? tile.lod1Available : tile.polygonAvailable;
  const sources = tile.sources[dataset];
  const multipleSources = sources.length > 1;

  return (
    <section
      className={`dataset-card ${available ? 'is-available' : 'is-unavailable'}`}
      aria-label={`${dataset} dataset`}
    >
      <header className="dataset-card-header">
        <h3>{dataset}</h3>
        <span className={available ? 'status status-available' : 'status status-unavailable'}>
          {available ? 'Available' : 'Not Available'}
        </span>
      </header>

      {available ? (
        <div className="dataset-sources">
          {multipleSources ? (
            <p className="notice notice-warning">
              This tile is listed in more than one continent directory. Every verified source is
              shown because dataset paths are preserved exactly as published.
            </p>
          ) : null}

          {sources.map((source) => {
            const suffix = multipleSources ? ` from ${source.continent}` : '';
            return (
              <div className="dataset-source" key={`${source.continent}/${source.filename}`}>
                <dl className="meta-list">
                  <div>
                    <dt>File</dt>
                    <dd>
                      <code>{source.filename}</code>
                    </dd>
                  </div>
                  <div>
                    <dt>Source</dt>
                    <dd>
                      <code>
                        {dataset}/{source.continent}/
                      </code>
                    </dd>
                  </div>
                </dl>
                <div className="dataset-actions">
                  <a
                    className="button button-primary"
                    href={buildDownloadUrl(dataset, source.continent, source.filename)}
                    aria-label={`Download ${dataset}${suffix}`}
                    rel="noopener noreferrer"
                  >
                    Download {dataset}
                  </a>
                  <a
                    className="button"
                    href={buildFilePageUrl(dataset, source.continent, source.filename)}
                    aria-label={`Open Hugging Face file for ${dataset}${suffix}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open Hugging Face File
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="dataset-empty">
          No verified {dataset} file exists for this tile in the published dataset listing.
        </p>
      )}
    </section>
  );
}
