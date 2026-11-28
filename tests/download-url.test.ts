import { describe, expect, it } from 'vitest';
import {
  buildDownloadUrl,
  buildFilePageUrl,
  buildTreeUrl,
  OFFICIAL_LINKS,
} from '../src/lib/download-url';

describe('Hugging Face URLs', () => {
  it('builds direct resolve URLs with the download flag', () => {
    expect(buildDownloadUrl('LoD1', 'asiaeast', 'e110_n50_e115_n45.json')).toBe(
      'https://huggingface.co/datasets/zhu-xlab/GBA.LoD1/resolve/main/LoD1/asiaeast/e110_n50_e115_n45.json?download=true',
    );
    expect(buildDownloadUrl('Polygon', 'africa', 'e000_n10_e005_n05.geojson')).toBe(
      'https://huggingface.co/datasets/zhu-xlab/GBA.LoD1/resolve/main/Polygon/africa/e000_n10_e005_n05.geojson?download=true',
    );
  });

  it('builds file and directory pages', () => {
    expect(buildFilePageUrl('LoD1', 'europe', 'w005_n55_e000_n50.json')).toBe(
      'https://huggingface.co/datasets/zhu-xlab/GBA.LoD1/blob/main/LoD1/europe/w005_n55_e000_n50.json',
    );
    expect(buildTreeUrl('Polygon', 'oceania')).toBe(
      'https://huggingface.co/datasets/zhu-xlab/GBA.LoD1/tree/main/Polygon/oceania',
    );
  });

  it('keeps the official project links', () => {
    expect(OFFICIAL_LINKS.huggingFace).toBe('https://huggingface.co/datasets/zhu-xlab/GBA.LoD1');
    expect(OFFICIAL_LINKS.github).toBe('https://github.com/zhu-xlab/GlobalBuildingAtlas/');
    expect(OFFICIAL_LINKS.documentation).toBe(
      'https://github.com/zhu-xlab/GlobalBuildingAtlas/tree/main#how-to-use-the-data',
    );
    expect(OFFICIAL_LINKS.lod1Tree).toBe(
      'https://huggingface.co/datasets/zhu-xlab/GBA.LoD1/tree/main/LoD1',
    );
    expect(OFFICIAL_LINKS.polygonTree).toBe(
      'https://huggingface.co/datasets/zhu-xlab/GBA.LoD1/tree/main/Polygon',
    );
  });
});
