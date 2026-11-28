import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** Vitest runs with the project root as its working directory. */
export function readProjectFile(relativePath: string): string {
  return readFileSync(resolve(process.cwd(), relativePath), 'utf8');
}
