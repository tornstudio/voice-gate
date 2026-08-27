import { describe, expect, it } from 'vitest';
import { globToRegExp } from '../src/glob.js';

const matches = (glob: string, path: string): boolean => globToRegExp(glob).test(path);

describe('globToRegExp', () => {
  it('matches a file at the root and one nested deep with the same pattern', () => {
    expect(matches('**/*.md', 'readme.md')).toBe(true);
    expect(matches('**/*.md', 'content/posts/en/one.md')).toBe(true);
  });

  it('keeps a single star inside one path segment', () => {
    expect(matches('content/*.md', 'content/one.md')).toBe(true);
    expect(matches('content/*.md', 'content/posts/one.md')).toBe(false);
  });

  it('expands a brace list', () => {
    expect(matches('content/**/*.{md,mdx}', 'content/a/b.mdx')).toBe(true);
    expect(matches('content/**/*.{md,mdx}', 'content/a/b.txt')).toBe(false);
  });

  it('treats a dot as a literal', () => {
    expect(matches('*.md', 'axmd')).toBe(false);
  });

  it('excludes a directory at any depth', () => {
    expect(matches('**/node_modules/**', 'packages/site/node_modules/pkg/readme.md')).toBe(true);
    expect(matches('**/node_modules/**', 'src/content/readme.md')).toBe(false);
  });
});
