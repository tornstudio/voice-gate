import { readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { globToRegExp, hasGlobMagic, matchesAny, normalisePath } from './glob.js';

/**
 * Resolves the config's `include` and `exclude` into a sorted list of files,
 * relative to `cwd`.
 *
 * An include entry that names a directory rather than a glob is read as
 * "everything under it", because that is what someone writing `content` means.
 */
export function collectFiles(cwd: string, include: string[], exclude: string[]): string[] {
  const excluded = exclude.map(globToRegExp);
  const roots = new Set<string>();
  const patterns: RegExp[] = [];
  const explicitFiles = new Set<string>();

  for (const entry of include) {
    const normalised = normalisePath(entry);

    if (!hasGlobMagic(normalised)) {
      const absolute = resolve(cwd, normalised);
      const stats = statOrNull(absolute);
      if (stats?.isFile()) {
        explicitFiles.add(normalised);
        continue;
      }
      // A directory, or a path that does not exist yet. Either way, read it as
      // a prefix rather than as a single file.
      roots.add(normalised);
      patterns.push(globToRegExp(`${normalised.replace(/\/+$/, '')}/**`));
      continue;
    }

    patterns.push(globToRegExp(normalised));
    roots.add(rootOf(normalised));
  }

  const found = new Set(explicitFiles);

  for (const root of collapseRoots(roots)) {
    const absolute = resolve(cwd, root);
    for (const file of walk(absolute, excluded, cwd)) {
      if (matchesAny(file, patterns)) found.add(file);
    }
  }

  return [...found].filter((file) => !matchesAny(file, excluded)).sort();
}

/** The longest leading run of a glob that contains no magic, e.g. `src/i18n`. */
function rootOf(glob: string): string {
  const parts = glob.split('/');
  const plain: string[] = [];
  for (const part of parts) {
    if (hasGlobMagic(part)) break;
    plain.push(part);
  }
  return plain.join('/');
}

/** Drops any root already covered by a shorter one, so nothing is walked twice. */
function collapseRoots(roots: Set<string>): string[] {
  const sorted = [...roots].sort((a, b) => a.length - b.length);
  const kept: string[] = [];
  for (const root of sorted) {
    if (kept.some((existing) => existing === '' || root === existing || root.startsWith(`${existing}/`))) {
      continue;
    }
    kept.push(root);
  }
  return kept;
}

function statOrNull(path: string): ReturnType<typeof statSync> | null {
  try {
    return statSync(path);
  } catch {
    return null;
  }
}

function walk(dir: string, excluded: readonly RegExp[], cwd: string, out: string[] = []): string[] {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }

  for (const entry of entries) {
    const absolute = join(dir, entry);
    const relativePath = normalisePath(relative(cwd, absolute));
    if (matchesAny(relativePath, excluded)) continue;

    const stats = statOrNull(absolute);
    if (!stats) continue;

    if (stats.isDirectory()) {
      walk(absolute, excluded, cwd, out);
    } else if (stats.isFile()) {
      out.push(relativePath);
    }
  }

  return out;
}
