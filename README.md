# Global Building Atlas Tile Explorer

A static, browser-based explorer for the [Global Building Atlas (GBA)](https://github.com/zhu-xlab/GlobalBuildingAtlas/) 5° × 5° building datasets. It renders the complete global grid of **2,592 tiles**, independently resolves **LoD1** (`.json`) and **Polygon** (`.geojson`) availability from verified dataset listings, and links directly to the original files hosted on Hugging Face.

The application has no backend, database, API key, or authentication. It can be served from any static host and deploys to GitHub Pages out of the box.

### app
[Global Building Atlas Tile Explorer](https://dannyravi.github.io/Global-Building-Atlas-Tile-Explorer/)


![Explorer overview](docs/explorer-desktop.png)

## Features

- **Complete global grid** — all 72 × 36 = 2,592 tiles, including the 1,670 cells that have no published data.
- **Independent dataset availability** — LoD1 and Polygon are resolved separately; the UI never assumes one implies the other.
- **Canvas map rendering** — every tile is drawn on one Leaflet canvas layer, which stays responsive while panning and zooming.
- **Exact tile identity** — the official GBA filename convention (`e110_n50_e115_n45`) is used as the tile ID.
- **Verified download links** — links are built only from filenames present in `public/data/manifest.json`; unavailable datasets never show a working-looking download button.
- **Search** — accepts tile IDs, published filenames, and coordinates (`50, 110` or `110, 50`); the matching tile is selected and the map flies to it.
- **Filters** — by continent and by dataset availability. Filters change visibility only; the underlying grid is never deleted.
- **Hover inspection** — tile ID, bounds, and both availability flags appear in a map tooltip.
- **Details panel** — tile identity, geographic bounds, continent, source directories, direct download links, and Hugging Face file pages.
- **Manifest error handling** — a missing or malformed manifest produces an actionable message and a Retry action.
- **Responsive and accessible** — keyboard-operable controls, labelled form fields, live-region errors, and a mobile layout.

### Screenshots

| Selected tile and verified downloads | Mobile layout |
| --- | --- |
| ![Selected tile details](docs/explorer-selected-tile.png) | ![Mobile layout](docs/explorer-mobile.png) |

## Verified dataset snapshot

Both supplied listings were checked file-for-file against the live Hugging Face tree API on **2026-11-28**. Every continent directory matched exactly for both datasets.

| Continent directory | LoD1 files | Polygon files |
| --- | ---: | ---: |
| `africa` | 176 | 176 |
| `asiaeast` | 128 | 128 |
| `asiawest` | 130 | 130 |
| `europe` | 94 | 94 |
| `northamerica` | 179 | 179 |
| `oceania` | 114 | 114 |
| `southamerica` | 101 | 101 |
| **Total** | **922** | **922** |

| Metric | Value |
| --- | ---: |
| File entries in the manifest | 1,844 |
| Unique populated tiles | 922 |
| Tiles with both datasets | 922 |
| Tiles with LoD1 only | 0 |
| Tiles with Polygon only | 0 |
| Tiles with no data | 1,670 |
| Grid cells | 2,592 |

> The current published snapshot happens to have identical tile coverage for LoD1 and Polygon. The code does **not** rely on that: availability is computed independently and the tests exercise LoD1-only and Polygon-only cases explicitly.

Published data spans longitudes −170° to 180° and latitudes −60° to 75°.

## Technology stack

| Component | Technology |
| --- | --- |
| UI framework | React 19 |
| Language | TypeScript (strict) |
| Build tool | Vite 8 |
| Map engine | Leaflet 1.9 |
| React map bindings | React Leaflet 5 |
| Styling | Hand-written modern CSS |
| Tests | Vitest + Testing Library + jsdom |
| Scripts | `tsx` |
| Hosting | GitHub Pages |
| CI/CD | GitHub Actions |

No UI component framework, CSS framework, map API key, or analytics dependency is used.

## Data model and tile naming

The world is divided into 72 longitude intervals and 36 latitude intervals of 5° each:

```text
west, east  ∈ [-180, 180]
south, north ∈ [-90, 90]
east - west  = 5
north - south = 5
```

The official identifier order is **west longitude, north latitude, east longitude, south latitude**:

```text
e110_n50_e115_n45
  │    │    │    └── south = 45°N
  │    │    └─────── east  = 115°E
  │    └──────────── north = 50°N
  └───────────────── west  = 110°E
```

Encoding rules, verified against every published filename:

- Longitude: `e` for values ≥ 0 and `w` for negative values, zero-padded to **three** digits (`e005`, `w110`, `e180`).
- Latitude: `n` for values ≥ 0 and `s` for negative values, zero-padded to **two** digits (`n05`, `s45`, `n90`).
- Zero is written with the positive letter: `e000` and `n00`.
- The direction letter describes the sign of the coordinate itself, not its role. A south edge at +5° is therefore written `n05`, as in `e115_n10_e120_n05`.

GeoJSON polygons use `[longitude, latitude]`; Leaflet is supplied `[latitude, longitude]` rings. All coordinates are WGS84 (EPSG:4326).

## Repository structure

```text
.
├── public/
│   ├── data/
│   │   └── manifest.json          # generated, committed, deterministic
│   └── favicon.svg
├── scripts/
│   ├── generate-manifest.ts       # listings → manifest + report
│   ├── validate-manifest.ts       # committed manifest ↔ listings + grid
│   └── lib/files.ts
├── src/
│   ├── components/
│   │   ├── DatasetCard.tsx
│   │   ├── DatasetInfo.tsx
│   │   ├── FilterPanel.tsx
│   │   ├── Footer.tsx
│   │   ├── MapControls.tsx
│   │   ├── MapLegend.tsx
│   │   ├── MapView.tsx
│   │   ├── SearchBar.tsx
│   │   ├── SiteHeader.tsx
│   │   ├── TileDetails.tsx
│   │   └── TileLayer.tsx
│   ├── hooks/
│   │   ├── useSelectedTile.ts
│   │   └── useTiles.ts
│   ├── lib/
│   │   ├── dataset-parser.ts
│   │   ├── download-url.ts
│   │   ├── geo-utils.ts
│   │   ├── manifest-builder.ts
│   │   ├── manifest.ts
│   │   ├── search.ts
│   │   ├── tile-generator.ts
│   │   └── tile-naming.ts
│   ├── styles/global.css
│   ├── types/index.ts
│   ├── App.tsx
│   └── main.tsx
├── tests/
├── docs/
├── reports/
│   └── manifest-report.json
├── .github/workflows/deploy.yml
├── LOD1.md                        # supplied LoD1 listing
├── Polygon.md                     # supplied Polygon listing
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

The listing supplied in this repository is named `LOD1.md`. The generation script accepts `LoD1.md`, `LOD1.md`, or `lod1.md` and can also be given an explicit path.

## Local development

Requirements: Node.js 22.12+ (Node 24 recommended) and npm.

```bash
git clone https://github.com/USERNAME/REPOSITORY.git
cd REPOSITORY
npm install
npm run dev
```

The development server prints its URL, normally <http://localhost:5173/>.

### Production build and preview

```bash
npm run build
npm run preview
```

`build` regenerates the manifest, runs the strict TypeScript check, and emits `dist/`.

### Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Vite development server |
| `npm run build` | Generate manifest, type-check, build `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | `tsc --noEmit` with strict settings |
| `npm test` | Run all Vitest suites once |
| `npm run test:watch` | Watch mode |
| `npm run generate:manifest` | Rebuild `public/data/manifest.json` and `reports/manifest-report.json` |
| `npm run validate:manifest` | Verify the committed manifest against the listings and the 2,592-cell grid |

No Docker or external database is required.

## Dataset manifest

`public/data/manifest.json` is generated at build time and committed so the static site never needs to enumerate the dataset at runtime.

```json
{
  "version": 1,
  "repository": "zhu-xlab/GBA.LoD1",
  "branch": "main",
  "datasets": {
    "LoD1": {
      "extension": ".json",
      "continents": {
        "africa": ["e000_n10_e005_n05.json"],
        "asiaeast": ["e110_n50_e115_n45.json"]
      }
    },
    "Polygon": {
      "extension": ".geojson",
      "continents": {
        "africa": ["e000_n10_e005_n05.geojson"],
        "asiaeast": ["e110_n50_e115_n45.geojson"]
      }
    }
  }
}
```

Key properties:

- All seven official continent directories are always emitted, in a fixed order, even when a directory is empty.
- Filenames are sorted, so repeated runs produce byte-identical output.
- A tile may be listed under more than one continent. Every source path is preserved and the UI reports the ambiguity instead of silently choosing one.
- The browser validates the manifest structure, canonical filenames, repository, and branch before rendering links.
- The manifest contains no timestamps, so commits only change when dataset metadata changes.

### Validation report

`reports/manifest-report.json` records file counts, per-continent counts, unique tiles, availability totals, invalid filenames, duplicate entries, unmatched entries, multi-continent ambiguities, and the grid dimensions. The generator exits non-zero if it encounters invalid or unmatched filenames, duplicate entries, or an unusable directory header.

## Updating the dataset listings

1. Re-export or replace the Markdown directory listings for both datasets.
2. Keep the Hugging Face tree URLs as section headers so each file is attributed to its continent directory.
3. Run:

   ```bash
   npm run generate:manifest
   npm run validate:manifest
   npm test
   ```

4. Commit the updated listings, `public/data/manifest.json`, and `reports/manifest-report.json`.

Explicit paths are supported:

```bash
npx tsx scripts/generate-manifest.ts \
  --lod1 LOD1.md \
  --polygon Polygon.md \
  --out public/data/manifest.json \
  --report reports/manifest-report.json
```

The parser is intentionally strict. A file is accepted only if:

- its extension matches the dataset (`.json` for LoD1, `.geojson` for Polygon),
- it decodes to a valid 5° × 5° cell inside the world,
- its name round-trips to the canonical identifier (correct letter case, padding, and edge order),
- its directory header names an official continent directory.

## GitHub Pages deployment

The workflow in `.github/workflows/deploy.yml` runs on pushes to `main` and on manual dispatch. It installs dependencies, type-checks, runs the tests, builds the site, and deploys `dist/` with the official Pages actions.

Setup:

1. Push the repository to GitHub.
2. Open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Push to `main` (or run the workflow manually).

Vite's `base` path comes from the `BASE_PATH` environment variable. The workflow computes it from the repository name, so the same code works at:

```text
https://USERNAME.github.io/REPOSITORY/
```

For a user or organization page repository named `USERNAME.github.io`, the workflow uses `/` instead. Local development always uses `/`, so there is no hardcoded repository name anywhere in the application.

## Testing

```bash
npm test
```

The suite contains **48 tests** across 7 files:

- **Naming** — documented examples, hemisphere letters, zero lines, the antimeridian, poles, padding, canonical round-trips, rejection of malformed names, point-to-tile mapping.
- **Generation** — exactly 2,592 tiles, 5° × 5° bounds, full grid coverage without gaps or overlaps, unique IDs, deterministic ordering, independent availability.
- **Parsing** — the full supplied listings, per-continent counts, invalid filenames, duplicates, unmatched names, unknown directories, multi-continent ambiguity, deterministic manifest bytes.
- **Manifest** — schema validation, source indexing, rejection of non-canonical filenames, full grid from the committed JSON.
- **URLs** — exact Hugging Face resolve/blob/tree URLs and official project links.
- **Search** — IDs, filenames, coordinate pairs in both orders, boundary points, invalid input.
- **UI** — complete grid and legend, selection and details, selection changes, unavailable datasets without download actions, coordinate search, filters without deleting grid cells, search errors, official links, manifest failure and Retry.

The UI tests mock the Leaflet components and assert that the tile layer always receives all 2,592 features while filters change only styling.

`npm run validate:manifest` additionally checks that a fresh build from the Markdown listings is byte-identical to the committed manifest and that derived availability matches the grid.

## Performance and reliability notes

- The manifest is loaded once; selection and filters never refetch it.
- All 2,592 polygons live in a single Leaflet GeoJSON layer rendered on canvas (`preferCanvas`). Filters restyle the layer rather than rebuilding 2,592 React elements.
- Tile geometry is generated once from constant intervals. Selection state is stored separately, so clicking a tile does not recreate the grid.
- No building dataset file is ever requested at startup, proxied, or mirrored. Only an explicit user click on a download link leaves the application.
- Manifest loading failures are shown with the underlying message and a Retry button.

## Attribution and license

- **Data:** Global Building Atlas (GBA), published by the GBA authors and hosted at [huggingface.co/datasets/zhu-xlab/GBA.LoD1](https://huggingface.co/datasets/zhu-xlab/GBA.LoD1).
- **Project:** [zhu-xlab/GlobalBuildingAtlas](https://github.com/zhu-xlab/GlobalBuildingAtlas/) on GitHub. See the official [How to Use the Data](https://github.com/zhu-xlab/GlobalBuildingAtlas/tree/main#how-to-use-the-data) notes.
- **Dataset license:** the Hugging Face dataset card declares **CC BY-NC 4.0** (Attribution–NonCommercial 4.0 International). Use of the data is subject to that license and the authors' terms.
- **Basemap:** © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, available under the Open Database License. The Leaflet attribution control remains visible on the map.

This repository is a discovery interface only. It does not redistribute dataset files, and it is not affiliated with the dataset authors.

## Known limitations

- The explorer reflects the committed manifest snapshot. Re-run the generation and validation scripts after the upstream listings change.
- The supplied snapshot contains data for 922 of 2,592 cells; 1,670 cells are rendered as empty grid cells by design.
- Dataset file sizes and per-file metadata are not part of the supplied listings, so the UI does not display them. Individual files can be very large (hundreds of megabytes to more than a gigabyte).
- Download URLs are verified structurally against the manifest at build time and were checked against the live Hugging Face tree API for this snapshot. The running application does not issue HEAD requests to re-verify links on every page load.
- The OpenStreetMap basemap requires network access. The tile grid, selection, search, and details remain available from the static manifest even if the basemap fails.
- Coordinate search maps a point on a tile boundary to the cell that starts at that coordinate (for example, latitude 50° selects the 50°–55° cell).
- No preview or inspection of the building data itself is included; this is a dataset discovery and download-link tool.
