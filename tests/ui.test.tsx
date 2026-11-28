import type { ReactNode } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readProjectFile } from './helpers';
import App from '../src/App';

vi.mock('react-leaflet', async () => {
  const React = await import('react');
  return {
    MapContainer: ({ children }: { children?: ReactNode }) =>
      React.createElement('div', { 'data-testid': 'map' }, children),
    TileLayer: () => null,
    GeoJSON: ({ data }: { data: { features: unknown[] } }) =>
      React.createElement('div', {
        'data-testid': 'tile-layer',
        'data-feature-count': String(data.features.length),
      }),
    Polygon: () => null,
    useMap: () => ({
      flyToBounds: () => undefined,
      setView: () => undefined,
      zoomIn: () => undefined,
      zoomOut: () => undefined,
      getContainer: () => document.createElement('div'),
    }),
    useMapEvents: () => ({}),
  };
});

const manifestJson: unknown = JSON.parse(
  readProjectFile('public/data/manifest.json'),
);

function successResponse() {
  return {
    ok: true,
    status: 200,
    json: async () => manifestJson,
  };
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => successResponse()));
});

async function renderExplorer(): Promise<UserEvent> {
  const user = userEvent.setup();
  render(<App />);
  await screen.findByTestId('map');
  return user;
}

async function search(user: UserEvent, query: string): Promise<void> {
  const input = screen.getByLabelText(/Search by tile ID/i);
  await user.clear(input);
  await user.type(input, query);
  await user.click(screen.getByRole('button', { name: 'Search' }));
}

describe('Global Building Atlas Explorer UI', () => {
  it('renders the complete 2,592-cell grid and explains every legend state', async () => {
    await renderExplorer();

    expect(screen.getByTestId('tile-layer')).toHaveAttribute('data-feature-count', '2592');
    expect(screen.getByTestId('visible-count')).toHaveTextContent(
      /Showing 2,592 of 2,592 grid cells/,
    );

    const legend = screen.getByRole('region', { name: 'Map legend' });
    expect(within(legend).getByText('Both datasets')).toBeInTheDocument();
    expect(within(legend).getByText('LoD1 only')).toBeInTheDocument();
    expect(within(legend).getByText('Polygon only')).toBeInTheDocument();
    expect(within(legend).getByText('No dataset')).toBeInTheDocument();
    expect(within(legend).getByText(/All 2,592 grid cells are shown/)).toBeInTheDocument();
  });

  it('selects a tile from search and shows details plus verified download links', async () => {
    const user = await renderExplorer();
    await search(user, 'e110_n50_e115_n45');

    const details = screen.getByRole('region', { name: 'Selected Tile' });
    expect(within(details).getByText('e110_n50_e115_n45')).toBeInTheDocument();
    expect(within(details).getByText('110°E')).toBeInTheDocument();
    expect(within(details).getByText('45°N')).toBeInTheDocument();
    expect(within(details).getByText('115°E')).toBeInTheDocument();
    expect(within(details).getByText('50°N')).toBeInTheDocument();
    expect(within(details).getByText('Asia East')).toBeInTheDocument();
    expect(within(details).getAllByText('Available')).toHaveLength(2);

    const lod1Download = within(details).getByRole('link', { name: 'Download LoD1' });
    expect(lod1Download).toHaveAttribute(
      'href',
      'https://huggingface.co/datasets/zhu-xlab/GBA.LoD1/resolve/main/LoD1/asiaeast/e110_n50_e115_n45.json?download=true',
    );

    const polygonDownload = within(details).getByRole('link', { name: 'Download Polygon' });
    expect(polygonDownload).toHaveAttribute(
      'href',
      'https://huggingface.co/datasets/zhu-xlab/GBA.LoD1/resolve/main/Polygon/asiaeast/e110_n50_e115_n45.geojson?download=true',
    );

    expect(within(details).getAllByRole('link', { name: /Open Hugging Face/i })).toHaveLength(2);
    expect(screen.getByTestId('tile-layer')).toHaveAttribute('data-feature-count', '2592');
  });

  it('updates the details panel when another tile is selected', async () => {
    const user = await renderExplorer();
    await search(user, 'e110_n50_e115_n45');
    expect(screen.getByRole('region', { name: 'Selected Tile' })).toHaveTextContent(
      'e110_n50_e115_n45',
    );

    await search(user, 'e110_n55_e115_n50');
    const details = screen.getByRole('region', { name: 'Selected Tile' });
    expect(within(details).getByText('e110_n55_e115_n50')).toBeInTheDocument();
    expect(within(details).queryByText('e110_n50_e115_n45')).not.toBeInTheDocument();
  });

  it('never exposes download actions for unavailable datasets', async () => {
    const user = await renderExplorer();
    await search(user, 'w180_s85_w175_s90');

    const details = screen.getByRole('region', { name: 'Selected Tile' });
    expect(within(details).getByText('No dataset')).toBeInTheDocument();
    expect(within(details).getAllByText('Not Available')).toHaveLength(2);
    expect(within(details).queryByRole('link', { name: /Download/ })).not.toBeInTheDocument();
    expect(
      within(details).queryByRole('link', { name: /Open Hugging Face/i }),
    ).not.toBeInTheDocument();
  });

  it('accepts coordinate search in both lat,lon and lon,lat order', async () => {
    const user = await renderExplorer();
    await search(user, '50, 110');
    expect(screen.getByRole('region', { name: 'Selected Tile' })).toHaveTextContent(
      'e110_n55_e115_n50',
    );

    await search(user, '110, 50');
    expect(screen.getByRole('region', { name: 'Selected Tile' })).toHaveTextContent(
      'e110_n55_e115_n50',
    );
  });

  it('filters visibility while keeping all 2,592 grid cells in the layer', async () => {
    const user = await renderExplorer();
    const visibleCount = screen.getByTestId('visible-count');
    const tileLayer = screen.getByTestId('tile-layer');

    await user.selectOptions(screen.getByLabelText('Continent'), 'asiaeast');
    expect(visibleCount).toHaveTextContent(/Showing 128 of 2,592/);
    expect(tileLayer).toHaveAttribute('data-feature-count', '2592');

    await user.selectOptions(screen.getByLabelText('Dataset availability'), 'none');
    expect(visibleCount).toHaveTextContent(/Showing 0 of 2,592/);

    await user.click(screen.getByRole('button', { name: 'Reset filters' }));
    expect(visibleCount).toHaveTextContent(/Showing 2,592 of 2,592/);

    await user.selectOptions(screen.getByLabelText('Dataset availability'), 'both');
    expect(visibleCount).toHaveTextContent(/Showing 922 of 2,592/);

    await user.selectOptions(screen.getByLabelText('Dataset availability'), 'none');
    expect(visibleCount).toHaveTextContent(/Showing 1,670 of 2,592/);
  });

  it('explains invalid search input instead of selecting a tile', async () => {
    const user = await renderExplorer();
    await search(user, 'not a tile');

    expect(screen.getByRole('alert')).toHaveTextContent(/Enter a tile ID/);
    expect(screen.getByRole('region', { name: 'Selected Tile' })).toHaveTextContent(
      /Select a tile on the map/,
    );
  });

  it('links to the official dataset, repository and documentation sources', async () => {
    await renderExplorer();

    const info = screen.getByRole('region', { name: 'Dataset Information' });
    expect(within(info).getByRole('link', { name: /Hugging Face Dataset/ })).toHaveAttribute(
      'href',
      'https://huggingface.co/datasets/zhu-xlab/GBA.LoD1',
    );
    expect(within(info).getByRole('link', { name: /GitHub Repository/ })).toHaveAttribute(
      'href',
      'https://github.com/zhu-xlab/GlobalBuildingAtlas/',
    );
    expect(within(info).getByRole('link', { name: /How to Use the Data/ })).toHaveAttribute(
      'href',
      'https://github.com/zhu-xlab/GlobalBuildingAtlas/tree/main#how-to-use-the-data',
    );

    expect(screen.getByRole('contentinfo')).toHaveTextContent(
      /Data source: Global Building Atlas/,
    );
    expect(screen.queryByText(/ODbLPolygon/)).not.toBeInTheDocument();
  });

  it('shows a manifest error and recovers through Retry', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error('network offline'))
      .mockResolvedValue(successResponse());
    vi.stubGlobal('fetch', fetchMock);

    const user = userEvent.setup();
    render(<App />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Dataset manifest unavailable');
    expect(alert).toHaveTextContent('network offline');

    await user.click(within(alert).getByRole('button', { name: 'Retry' }));
    await screen.findByTestId('map');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
