import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';

/** Parse `--key value` pairs from process arguments. */
export function parseArgs(argv: string[]): Map<string, string> {
  const args = new Map<string, string>();
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token || !token.startsWith('--')) continue;
    const key = token.slice(2);
    const value = argv[index + 1];
    if (value !== undefined && !value.startsWith('--')) {
      args.set(key, value);
      index += 1;
    } else {
      args.set(key, '');
    }
  }
  return args;
}

/**
 * Resolve a listing input path. The documented filename is `LoD1.md`, but the
 * supplied file in this repository is `LOD1.md`, so both spellings are accepted.
 */
export function resolveInput(
  explicit: string | undefined,
  candidates: string[],
  label: string,
): string {
  if (explicit !== undefined && explicit !== '') {
    const path = resolve(explicit);
    if (!existsSync(path)) throw new Error(`${label} not found at ${path}`);
    return path;
  }
  for (const candidate of candidates) {
    const path = resolve(candidate);
    if (existsSync(path)) return path;
  }
  throw new Error(
    `${label} not found. Looked for: ${candidates.join(', ')}. Pass an explicit path with a CLI flag.`,
  );
}

export function readTextFile(path: string): string {
  return readFileSync(path, 'utf8');
}

export function writeJsonFile(path: string, value: unknown): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

export function writeTextFile(path: string, value: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, value, 'utf8');
}

export function displayPath(path: string): string {
  const relativePath = relative(process.cwd(), path);
  return (relativePath === '' ? path : relativePath).split(sep).join('/');
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}
