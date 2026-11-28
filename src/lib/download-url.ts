import {
  DATASET_BRANCH,
  DATASET_REPOSITORY,
  type DatasetName,
} from '../types';

const DATASET_BASE_URL = `https://huggingface.co/datasets/${DATASET_REPOSITORY}`;

function encodeSegment(segment: string): string {
  return encodeURIComponent(segment);
}

/** Direct Hugging Face download URL for a single verified dataset file. */
export function buildDownloadUrl(
  dataset: DatasetName,
  continent: string,
  filename: string,
): string {
  return `${DATASET_BASE_URL}/resolve/${DATASET_BRANCH}/${dataset}/${encodeSegment(
    continent,
  )}/${encodeSegment(filename)}?download=true`;
}

/** Hugging Face file page (blob view) for a single verified dataset file. */
export function buildFilePageUrl(
  dataset: DatasetName,
  continent: string,
  filename: string,
): string {
  return `${DATASET_BASE_URL}/blob/${DATASET_BRANCH}/${dataset}/${encodeSegment(
    continent,
  )}/${encodeSegment(filename)}`;
}

/** Hugging Face directory listing for one dataset and continent. */
export function buildTreeUrl(dataset: DatasetName, continent: string): string {
  return `${DATASET_BASE_URL}/tree/${DATASET_BRANCH}/${dataset}/${encodeSegment(continent)}`;
}

export const OFFICIAL_LINKS = {
  huggingFace: DATASET_BASE_URL,
  github: 'https://github.com/zhu-xlab/GlobalBuildingAtlas/',
  documentation:
    'https://github.com/zhu-xlab/GlobalBuildingAtlas/tree/main#how-to-use-the-data',
  lod1Tree: `${DATASET_BASE_URL}/tree/main/LoD1`,
  polygonTree: `${DATASET_BASE_URL}/tree/main/Polygon`,
} as const;
