/**
 * A glob matcher small enough to keep the package at zero runtime dependencies.
 *
 * Supports `**`, `*`, `?` and `{a,b}`. Paths are compared with forward slashes
 * on every platform, so a config file reads the same on Windows and on Linux.
 */

const SPECIAL = /[.+^$()|[\]\\]/g;

/** Turns one glob into an anchored regular expression. */
export function globToRegExp(glob: string): RegExp {
  let out = '';
  let braceDepth = 0;

  for (let i = 0; i < glob.length; i += 1) {
    const char = glob[i] as string;

    if (char === '*') {
      const doubled = glob[i + 1] === '*';
      if (doubled) {
        // `**/` also matches zero directories, so `**/*.md` finds a file at the
        // root as well as one nested six levels down.
        if (glob[i + 2] === '/') {
          out += '(?:.*/)?';
          i += 2;
        } else {
          out += '.*';
          i += 1;
        }
      } else {
        out += '[^/]*';
      }
      continue;
    }

    if (char === '?') {
      out += '[^/]';
      continue;
    }

    if (char === '{') {
      braceDepth += 1;
      out += '(?:';
      continue;
    }

    if (char === '}' && braceDepth > 0) {
      braceDepth -= 1;
      out += ')';
      continue;
    }

    if (char === ',' && braceDepth > 0) {
      out += '|';
      continue;
    }

    out += char.replace(SPECIAL, '\\$&');
  }

  return new RegExp(`^${out}$`);
}

/** True when `path` matches any of `globs`. An empty list matches nothing. */
export function matchesAny(path: string, globs: readonly RegExp[]): boolean {
  return globs.some((pattern) => pattern.test(path));
}

/** Normalises a filesystem path for matching: forward slashes, no `./` prefix. */
export function normalisePath(path: string): string {
  return path.replace(/\\/g, '/').replace(/^\.\//, '');
}

/** True when the string contains a character only a glob would use. */
export function hasGlobMagic(value: string): boolean {
  return /[*?{[]/.test(value);
}
