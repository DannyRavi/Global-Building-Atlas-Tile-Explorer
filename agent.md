# SUPER PROMPT: Global Building Atlas Tile Explorer

## 1. Project Overview

Build a complete, production-ready, interactive web application named **Global Building Atlas Tile Explorer**.

The application must provide a global geographic map divided into regular 5° × 5° longitude/latitude tiles. Users must be able to explore the entire Earth, select any tile, and see the availability and direct download links for its corresponding building datasets.

The application is a browser-based dataset discovery and download-link explorer for the Global Building Atlas (GBA).

It must be:
- Fully static, with no backend.
- Deployable to GitHub Pages.
- Runnable locally on any machine with Node.js and npm.
- Responsive and usable on desktop and mobile.
- Designed for potentially thousands of geographic tiles.
- Accurate about dataset availability and download paths.

### Official data sources

**Hugging Face Dataset:**
https://huggingface.co/datasets/zhu-xlab/GBA.LoD1

**GitHub Repository:**
https://github.com/zhu-xlab/GlobalBuildingAtlas/

**Installation and usage documentation:**
https://github.com/zhu-xlab/GlobalBuildingAtlas/tree/main#how-to-use-the-data

**LoD1 dataset directory:**
https://huggingface.co/datasets/zhu-xlab/GBA.LoD1/tree/main/LoD1

**Polygon dataset directory:**
https://huggingface.co/datasets/zhu-xlab/GBA.LoD1/tree/main/Polygon

### Dataset directory structure

The Hugging Face repository contains two independent datasets.

**Dataset A: LoD1**

```text
LoD1/
├── africa/
├── asiaeast/
├── asiawest/
├── europe/
├── northamerica/
├── oceania/
└── southamerica/
```

LoD1 files use the `.json` extension.

**Dataset B: Polygon**

```text
Polygon/
├── africa/
├── asiaeast/
├── asiawest/
├── europe/
├── northamerica/
├── oceania/
└── southamerica/
```

Polygon files use the `.geojson` extension.

Important: LoD1 and Polygon are independent datasets. A geographic tile may exist in one dataset but not the other.

Do not assume that their availability is identical.

---

## 2. Technology Stack

Use the following technologies:

| Component | Technology |
|---|---|
| Framework | React |
| Language | TypeScript |
| Build tool | Vite |
| Map engine | Leaflet |
| React integration | React-Leaflet |
| Map geometry | GeoJSON |
| Styling | CSS Modules or modern CSS |
| Package manager | npm |
| Hosting | GitHub Pages |
| Deployment | GitHub Actions |

Use stable, mutually compatible package versions.

Do not introduce unnecessary dependencies.

Do not use a backend, database, server-side API, or authentication system.

The application must work as a static website.

---

## 3. Global Geographic Grid

The entire Earth must be divided into regular geographic tiles.

### Geographic boundaries

Longitude:

```text
-180° to +180°
```

Latitude:

```text
-90° to +90°
```

Tile dimensions:

```text
5° longitude × 5° latitude
```

Expected grid dimensions:

```text
Longitude intervals: 72
Latitude intervals: 36

Total tiles: 72 × 36 = 2592
```

All 2592 tiles must be represented in the application.

Do not generate tiles only from existing dataset files.

Tiles without data must also appear on the map.

### Coordinate convention

Use the following internal tile representation:

```typescript
interface Tile {
  id: string;
  west: number;
  south: number;
  east: number;
  north: number;
  continent: string | null;
  lod1Available: boolean;
  polygonAvailable: boolean;
}
```

Each tile must have exactly four geographic boundaries.

Use this order for GeoJSON bounding coordinates:

```text
[west, south, east, north]
```

Use WGS84 coordinates (EPSG:4326).

GeoJSON polygon coordinates must follow the standard order:

```text
[longitude, latitude]
```

### Filename convention

Use the naming convention found in the official dataset.

Example:

```text
e110_n50_e115_n45
```

Represents:

```text
West: 110
North: 50
East: 115
South: 45
```

The filename convention is:

```text
{west}_{north}_{east}_{south}
```

Examples:

```text
e110_n50_e115_n45
e110_n55_e115_n50
e110_n60_e115_n55
e115_n10_e120_n05
```

The implementation must correctly handle:
- Eastern longitudes.
- Western longitudes.
- Northern latitudes.
- Southern latitudes.
- Zero-degree boundaries.
- The equator.
- The prime meridian.
- The international date line.
- The geographic poles.

Do not hardcode only the examples above.

Implement a reusable tile naming function and unit-test it.

If the official naming convention has special formatting rules for zero, negative coordinates, or padding, verify those rules against the actual dataset filenames before generating download paths.

---

## 4. Tile Generation

Generate all 2592 tile geometries programmatically.

Do not manually write thousands of GeoJSON polygons.

Create a reusable function:

```typescript
generateGlobalTiles(): Tile[]
```

Requirements:

1. Generate all longitude and latitude intervals.
2. Generate a unique identifier for each tile.
3. Generate the tile polygon geometry.
4. Calculate the correct filename.
5. Associate dataset availability from the manifest.
6. Keep geographic geometry independent from dataset availability.

The map must never hide a tile simply because its data is unavailable.

Use an appropriate rendering strategy for 2592 polygons. Prefer Leaflet Canvas rendering if it provides better performance than creating thousands of individual SVG elements.

Avoid rendering unnecessary labels or markers at low zoom levels.

---

## 5. Dataset Availability and Manifest

Dataset availability must be based on actual dataset metadata, not assumptions.

Create a static manifest:

```text
public/data/manifest.json
```

Suggested structure:

```json
{
  "version": 1,
  "repository": "zhu-xlab/GBA.LoD1",
  "branch": "main",
  "datasets": {
    "LoD1": {
      "extension": ".json",
      "continents": {
        "asiaeast": []
      }
    },
    "Polygon": {
      "extension": ".geojson",
      "continents": {
        "asiaeast": []
      }
    }
  }
}
```

The example is illustrative. The actual manifest must contain all seven continents and the verified filenames.

### Source of truth

Use the supplied files:

```text
LoD1.md
Polygon.md
```

These files contain the dataset directory listings and should be treated as primary input metadata when available.

The implementation must:

1. Parse the LoD1 listing.
2. Parse the Polygon listing.
3. Extract filenames and continent directories.
4. Normalize filename extensions.
5. Match filenames to geographic tile identifiers.
6. Determine availability independently for each dataset.
7. Detect duplicate filenames.
8. Detect invalid filenames.
9. Report filenames that cannot be mapped to a valid 5° × 5° tile.
10. Generate the static manifest.

Do not fabricate dataset entries.

Do not assume a tile exists just because its coordinates are geographically valid.

Do not assume a tile is missing merely because it is absent from an incomplete input listing.

If the Markdown files are unavailable, ask for them or provide a clearly documented input format and report that dataset availability is not yet verified.

### Manifest generation

Implement a build-time script:

```text
scripts/generate-manifest.ts
```

It should accept the Markdown listings as input and generate:

```text
public/data/manifest.json
```

The script should also produce a validation report containing:

- Number of LoD1 files.
- Number of Polygon files.
- Number of unique tiles.
- Number of tiles containing both datasets.
- Number of tiles containing only LoD1.
- Number of tiles containing only Polygon.
- Number of tiles containing neither dataset.
- Number of invalid filenames.
- Number of duplicate entries.
- Number of unmatched entries.

The generated manifest must be deterministic.

Do not require this script to execute in the browser.

---

## 6. Continent Mapping

The official continent directories are:

```text
africa
asiaeast
asiawest
europe
northamerica
oceania
southamerica
```

Preserve these directory names exactly when generating URLs.

Do not invent or silently change continent assignments.

A tile's continent must be derived from the actual dataset listing.

If the same geographic tile appears in different continent directories, preserve its independent dataset paths and report the ambiguity.

A tile may have different source paths for LoD1 and Polygon.

The UI should display the actual source directory for each dataset.

---

## 7. Interactive World Map

Create a professional interactive world map.

The map must:

- Show the entire Earth.
- Display all 2592 geographic tiles.
- Support zooming.
- Support panning.
- Support tile selection.
- Support hover highlighting.
- Work with mouse and touch input.
- Provide a clear visual distinction between available and unavailable datasets.

Use a suitable world basemap with proper attribution.

OpenStreetMap may be used as the default basemap, provided its tile usage policy and attribution requirements are respected.

Do not depend on a paid map API or require an API key.

### Tile visualization

Use these visual states:

| Tile state | Suggested appearance |
|---|---|
| Both datasets available | Green |
| LoD1 only | Blue |
| Polygon only | Purple |
| Neither dataset available | Light gray |
| Selected tile | Strong outline and highlight |
| Hovered tile | Temporary highlight |

The visual state must reflect the actual manifest.

Use a legend that explains every state.

The map must remain usable when all 2592 polygons are displayed.

### Hover behavior

When hovering over a tile, display a small tooltip containing:

```text
Tile ID
Geographic bounds
LoD1 availability
Polygon availability
```

### Click behavior

When a user clicks a tile:

1. Select the tile.
2. Highlight it on the map.
3. Display its details in a panel below the map.
4. Show the tile identifier.
5. Show its geographic boundaries.
6. Show its continent, if known.
7. Show LoD1 availability.
8. Show Polygon availability.
9. Provide download links for available datasets.
10. Provide clear unavailable indicators for missing datasets.

Do not automatically download any dataset when a tile is selected.

Only start a download when the user explicitly clicks a download link.

---

## 8. Selected Tile Details Panel

Create a responsive details section immediately below the map.

Example:

### Selected Tile

```text
e110_n50_e115_n45
```

Geographic boundaries:

```text
West: 110°
South: 45°
East: 115°
North: 50°
```

Continent:

```text
Asia East
```

### Dataset Downloads

**LoD1**

```text
Status: Available

File:
e110_n50_e115_n45.json

Source:
LoD1/asiaeast/

[Download LoD1]
[Open Hugging Face File]
```

**Polygon**

```text
Status: Available

File:
e110_n50_e115_n45.geojson

Source:
Polygon/asiaeast/

[Download Polygon]
[Open Hugging Face File]
```

If a dataset is unavailable:

```text
Status: Not Available
```

Do not show a working-looking download button for unavailable files.

Do not construct download URLs for files that have not been verified in the manifest.

### Download URL format

Use the Hugging Face repository and branch `main`.

Construct direct file URLs using the appropriate Hugging Face resolve endpoint:

```text
https://huggingface.co/datasets/zhu-xlab/GBA.LoD1/resolve/main/LoD1/{continent}/{filename}?download=true
```

For Polygon:

```text
https://huggingface.co/datasets/zhu-xlab/GBA.LoD1/resolve/main/Polygon/{continent}/{filename}?download=true
```

The application must use the actual verified filename and continent directory.

If necessary, provide an additional link to the corresponding Hugging Face tree page.

Use safe URL encoding where appropriate.

The application must not download or proxy the actual dataset files.

---

## 9. User Interface and Design

Create a clean, modern, professional scientific data explorer interface.

The design should be appropriate for geospatial, GIS, remote sensing, and scientific data applications.

### Main layout

```text
------------------------------------------------
Global Building Atlas Explorer
------------------------------------------------

Explore global building datasets

[World Map]

[Map Legend]

------------------------------------------------
Selected Tile Information
------------------------------------------------

Tile ID
Geographic Bounds
Continent

LoD1 Dataset
Availability
Download Link

Polygon Dataset
Availability
Download Link

------------------------------------------------
Dataset Information
------------------------------------------------

Hugging Face Dataset
GitHub Repository
Documentation
------------------------------------------------

Footer
------------------------------------------------
```

### Header

Display:

```text
Global Building Atlas Explorer
```

Subtitle:

```text
Explore and download global building datasets
```

Include a link to the official GitHub repository.

### Map controls

Provide:

- Zoom in.
- Zoom out.
- Reset map view.
- Fit world.
- Optional coordinate display.

### Additional useful controls

Provide:

- Tile ID search.
- Search by geographic coordinates.
- Filter by continent.
- Filter by dataset availability.
- Reset filters.

Search should select and highlight the matching tile.

Filters must not delete tiles from the underlying global grid; they should only affect visibility.

### Dataset information section

Below the selected tile panel, provide the following official links:

1. Hugging Face Dataset:
   https://huggingface.co/datasets/zhu-xlab/GBA.LoD1

2. GitHub Repository:
   https://github.com/zhu-xlab/GlobalBuildingAtlas/

3. How to Use the Data:
   https://github.com/zhu-xlab/GlobalBuildingAtlas/tree/main#how-to-use-the-data

Do not include installation instructions, commands, or references for ODbLPolygon.

The Polygon dataset download links are still required.

The application must distinguish between downloading the Polygon dataset and installing or using ODbLPolygon.

Do not confuse these two concepts.

### Footer

Include a concise attribution:

```text
Data source: Global Building Atlas
Dataset hosting: Hugging Face
Project: GlobalBuildingAtlas
```

Link to the original sources.

---

## 10. Static Architecture

The application must not require a backend.

Recommended structure:

```text
global-building-atlas-explorer/
│
├── public/
│   ├── data/
│   │   └── manifest.json
│   │
│   └── favicon.svg
│
├── scripts/
│   ├── generate-manifest.ts
│   └── validate-manifest.ts
│
├── src/
│   ├── components/
│   │   ├── MapView.tsx
│   │   ├── TileLayer.tsx
│   │   ├── MapLegend.tsx
│   │   ├── MapControls.tsx
│   │   ├── TileDetails.tsx
│   │   ├── DatasetCard.tsx
│   │   ├── SearchBar.tsx
│   │   ├── FilterPanel.tsx
│   │   └── Footer.tsx
│   │
│   ├── hooks/
│   │   ├── useTiles.ts
│   │   └── useSelectedTile.ts
│   │
│   ├── lib/
│   │   ├── tile-generator.ts
│   │   ├── tile-naming.ts
│   │   ├── dataset-parser.ts
│   │   ├── download-url.ts
│   │   └── geo-utils.ts
│   │
│   ├── types/
│   │   └── index.ts
│   │
│   ├── styles/
│   │   └── global.css
│   │
│   ├── App.tsx
│   └── main.tsx
│
├── LoD1.md
├── Polygon.md
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── .gitignore
├── README.md
└── .github/
    └── workflows/
        └── deploy.yml
```

You may adjust the structure when technically justified, but maintain clear separation between:

- Geographic calculations.
- Dataset metadata.
- Map rendering.
- UI components.
- Download URL generation.
- Deployment configuration.

---

## 11. GitHub Pages Deployment

The project must be deployable using GitHub Pages.

Implement a GitHub Actions workflow:

```text
.github/workflows/deploy.yml
```

Requirements:

1. Trigger on pushes to the main branch.
2. Install npm dependencies.
3. Run TypeScript checks.
4. Run tests.
5. Build the application.
6. Deploy the `dist` directory to GitHub Pages.

Configure Vite's `base` path correctly.

Do not hardcode the repository name into components.

Use an environment-aware configuration so the application works under:

```text
https://USERNAME.github.io/REPOSITORY/
```

Also ensure that local development works under:

```text
http://localhost:5173/
```

The application must not depend on absolute root paths for local assets.

Include the required GitHub Pages permissions and deployment configuration.

---

## 12. Local Development

The project must be easy to run locally.

Document these commands in README.md:

```bash
git clone https://github.com/USERNAME/REPOSITORY.git

cd REPOSITORY

npm install

npm run dev
```

Production build:

```bash
npm run build
```

Preview production build:

```bash
npm run preview
```

Generate the manifest:

```bash
npm run generate:manifest
```

Validate dataset metadata:

```bash
npm run validate:manifest
```

The project should not require Docker.

---

## 13. Performance and Reliability

The application must handle 2592 polygons efficiently.

Requirements:

- Avoid unnecessary React re-renders.
- Avoid recreating all geometries on every state change.
- Use memoization where appropriate.
- Use Leaflet Canvas rendering if beneficial.
- Load the manifest once.
- Keep selection state separate from map geometry.
- Do not load original LoD1 or Polygon datasets into memory.
- Do not request every Hugging Face file individually during normal startup.
- Handle manifest loading errors gracefully.
- Display a useful error if the manifest is missing or invalid.
- Handle unavailable external download links gracefully.
- Keep the UI responsive on average desktop hardware.

Do not use a global `fetch` operation to download the contents of large building datasets.

---

## 14. Testing Requirements

Implement automated tests for the core functionality.

### Geographic tests

Verify:

- Exactly 2592 tiles are generated.
- Each tile is exactly 5° × 5°.
- No tile extends beyond the geographic boundaries.
- No duplicate tile IDs exist.
- No gaps or overlaps exist in the regular grid.
- Northern and southern hemisphere names are correct.
- Eastern and western longitude names are correct.
- Equator and prime meridian boundaries are handled correctly.

### Naming tests

Test at least these examples:

```text
e110_n50_e115_n45
e110_n55_e115_n50
e115_n10_e120_n05
```

Also test western and southern hemisphere examples after verifying the official naming convention.

### Dataset tests

Verify:

- LoD1 and Polygon availability are independent.
- Missing datasets are not treated as available.
- Correct continent paths are preserved.
- Correct file extensions are used.
- Duplicate entries are detected.
- Invalid filenames are reported.
- Download URLs match the verified dataset entries.

### UI tests

Verify:

- Selecting a tile updates the details panel.
- Selecting another tile updates the previous selection.
- Unavailable datasets do not expose download actions.
- Search selects the correct tile.
- Filters work correctly.
- Reset controls restore the global map.
- Links point to the correct external destinations.

---

## 15. Documentation

Write a complete README.md containing:

1. Project overview.
2. Main features.
3. Technology stack.
4. Screenshots section.
5. Local installation.
6. Development commands.
7. Production build.
8. GitHub Pages deployment.
9. Dataset manifest format.
10. How to update dataset listings.
11. How to generate and validate the manifest.
12. Explanation of tile naming conventions.
13. Official data attribution.
14. Known limitations.

Do not document ODbLPolygon installation or usage.

---

## 16. Important Constraints

These requirements are mandatory:

1. Do not create a backend.
2. Do not require a database.
3. Do not require API keys.
4. Do not download original building datasets automatically.
5. Do not copy or mirror the original dataset files.
6. Do not fabricate tile availability.
7. Do not hardcode only a subset of global tiles.
8. Do not assume LoD1 and Polygon have identical availability.
9. Do not include ODbLPolygon installation instructions.
10. Do not replace the official dataset naming convention with a different convention.
11. Do not expose broken or unverified download links as valid.
12. Do not make GitHub Pages deployment depend on a backend service.
13. Preserve the official source attribution and dataset license information.
14. Respect the dataset's published license and usage restrictions.

If a technical assumption cannot be verified, document it rather than silently inventing a solution.

---

## 17. Implementation Workflow

Work through the following phases.

### Phase 1: Repository and data inspection

- Inspect the official GitHub repository.
- Inspect the Hugging Face directory structure.
- Inspect the supplied LoD1.md and Polygon.md files.
- Verify file extensions.
- Verify actual filename patterns.
- Verify continent assignments.
- Identify naming inconsistencies.
- Document findings.

Do not start by assuming that all filenames follow the same pattern.

### Phase 2: Core geographic engine

- Implement geographic tile generation.
- Implement filename generation and parsing.
- Test all hemispheres.
- Verify the complete global grid.

### Phase 3: Dataset manifest

- Implement Markdown parsing.
- Generate the static manifest.
- Validate availability.
- Generate a validation report.

### Phase 4: Interactive map

- Implement Leaflet integration.
- Render all 2592 tiles.
- Implement tile states.
- Implement hover and selection.
- Implement map controls.

### Phase 5: User interface

- Implement selected tile information.
- Implement LoD1 and Polygon download cards.
- Implement search and filtering.
- Implement official source links.
- Implement responsive styling.

### Phase 6: Testing

- Run all automated tests.
- Validate geographic coverage.
- Validate download paths.
- Check browser console errors.
- Check mobile responsiveness.

### Phase 7: Deployment and documentation

- Configure GitHub Actions.
- Configure GitHub Pages.
- Test production build.
- Verify deployment paths.
- Write README.md.

---

## 18. Definition of Done

The task is complete only when all the following conditions are satisfied:

- [ ] The entire Earth is displayed.
- [ ] Exactly 2592 tiles are generated.
- [ ] All tiles are visible, including tiles without datasets.
- [ ] Tile boundaries are geographically correct.
- [ ] Tile identifiers follow the official naming convention.
- [ ] LoD1 availability is independently determined.
- [ ] Polygon availability is independently determined.
- [ ] Clicking a tile displays its details below the map.
- [ ] Correct direct download links are displayed for available files.
- [ ] Missing files are clearly identified.
- [ ] Search and filters work.
- [ ] The application does not download large datasets automatically.
- [ ] Official Hugging Face and GitHub links are present.
- [ ] No ODbLPolygon installation instructions are present.
- [ ] The application builds successfully.
- [ ] Automated tests pass.
- [ ] The application runs locally.
- [ ] GitHub Pages deployment is configured.
- [ ] README.md is complete.

## 19. Final Agent Instructions

Do not stop after creating a mockup or a visual prototype.

Implement the actual working application.

Do not replace real functionality with placeholder buttons.

Do not fabricate dataset metadata.

If the input Markdown files are available, inspect and use them.

If they are not available, create the required parser and manifest generation workflow, clearly identify the missing inputs, and do not claim that dataset availability has been verified.

Before finishing, provide a concise implementation report containing:

1. Implemented features.
2. Project architecture.
3. Number of generated tiles.
4. LoD1 dataset statistics.
5. Polygon dataset statistics.
6. Validation results.
7. Test results.
8. Local execution instructions.
9. GitHub Pages deployment instructions.
10. Any remaining limitations.

Prioritize correctness, maintainability, performance, and reproducibility over unnecessary visual complexity.

The final deliverable must be a complete, working, maintainable, static web application: **Global Building Atlas Tile Explorer**.



is each level done it. so git commit it with meaningful commit message.