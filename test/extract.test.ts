import { describe, expect, it } from 'vitest';
import { checkSource, extractCopy, resolveConfig } from '../src/index.js';

const config = resolveConfig({ presets: ['en'] });

const rulesIn = (source: string, mode: 'prose' | 'strings' | 'json'): string[] =>
  checkSource('file', source, config, mode).map((violation) => violation.rule);

/**
 * The split the whole tool rests on: in a TypeScript file a rule name, an
 * import path and a code comment all read like prose and none of them is copy.
 * In a Markdown file the whole line is copy.
 */
describe('strings mode, for a code file', () => {
  const source = [
    "import { withoutFilter } from './rather-than.js';",
    '',
    '// I built this without a framework.',
    '/** My notes on the approach. */',
    'const withoutConstruction = 1;',
    '',
    "export const tagline = 'We ship without the meetings.';",
  ].join('\n');

  it('reads only the quoted copy', () => {
    const violations = checkSource('copy.ts', source, config, 'strings');
    expect(violations).toEqual([
      expect.objectContaining({ line: 7, rule: 'without-construction' }),
    ]);
  });

  it('leaves an identifier, an import path and a comment alone', () => {
    const copy = extractCopy(source, 'strings');
    expect(copy[0]).toBe('');
    expect(copy[2]).toBe('');
    expect(copy[3]).toBe('');
    expect(copy[4]).toBe('');
  });

  it('reads a template literal and drops its interpolations', () => {
    expect(rulesIn('const t = `We ship without ${meetings} here`;', 'strings')).toEqual([
      'without-construction',
    ]);
    expect(rulesIn('const t = `Fine copy ${without.filler} here`;', 'strings')).toEqual([]);
  });

  it('treats an apostrophe outside a string as punctuation, not a quote', () => {
    expect(rulesIn("// don't read this as a string, not at all", 'strings')).toEqual([]);
  });

  it('carries a block comment across lines', () => {
    const block = ['/*', ' * I build this.', ' */', "const a = 'We ship.';"].join('\n');
    expect(rulesIn(block, 'strings')).toEqual([]);
  });
});

describe('prose mode, for a Markdown file', () => {
  const source = [
    '# Not a deck',
    '',
    'We ship without the meetings.',
    '',
    '```ts',
    "const t = 'I build this rather than that';",
    '```',
    '',
    'See [our approach](https://torn.studio/rather-than) for the detail.',
    '',
    'Use `withoutFilter` to drop it.',
  ].join('\n');

  it('reads the whole line, so a heading and a sentence both count', () => {
    expect(checkSource('copy.md', source, config, 'prose')).toEqual([
      expect.objectContaining({ line: 1, rule: 'sentence-opening-not' }),
      expect.objectContaining({ line: 3, rule: 'without-construction' }),
    ]);
  });

  it('skips a fenced code block', () => {
    expect(extractCopy(source, 'prose')[5]).toBe('');
  });

  it('keeps link text and drops the URL', () => {
    expect(extractCopy(source, 'prose')[8]).toBe('See our approach for the detail.');
  });

  it('drops an inline code span', () => {
    expect(extractCopy(source, 'prose')[10]).toBe('Use to drop it.');
  });

  it('reads a frontmatter value and not its key', () => {
    const front = ['---', 'description: We ship without the meetings.', '---', 'Body.'].join('\n');
    expect(rulesIn(front, 'prose')).toEqual(['without-construction']);
  });

  it('misses the prose entirely when a Markdown file is read in strings mode', () => {
    const prose = ['# Not a deck', '', 'We ship without the meetings.'].join('\n');
    expect(rulesIn(prose, 'prose')).toEqual(['sentence-opening-not', 'without-construction']);
    expect(rulesIn(prose, 'strings')).toEqual([]);
  });
});

describe('json mode', () => {
  it('reads values and not keys', () => {
    const source = ['{', '  "without-filler": "We ship without the meetings."', '}'].join('\n');
    expect(rulesIn(source, 'json')).toEqual(['without-construction']);
    expect(extractCopy(source, 'json')[1]).toBe('We ship without the meetings.');
  });
});
