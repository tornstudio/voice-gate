import { describe, expect, it } from 'vitest';
import { checkSource, ConfigError, resolveConfig } from '../src/index.js';
import type { UserConfig } from '../src/index.js';

const rulesFor = (source: string, user: UserConfig, mode: 'prose' | 'strings' = 'prose'): string[] =>
  checkSource('copy.md', source, resolveConfig(user), mode).map((violation) => violation.rule);

describe('rules are the project’s to set', () => {
  it('switches a preset rule off by name', () => {
    const line = 'Content at volume without the filler.';
    expect(rulesFor(line, { presets: ['en'] })).toEqual(['without-construction']);
    expect(rulesFor(line, { presets: ['en'], disable: ['without-construction'] })).toEqual([]);
  });

  it('adds a rule of the project’s own', () => {
    const config: UserConfig = {
      presets: [],
      rules: [{ name: 'no-hedging', pattern: '\\b(?:basically|essentially)\\b', flags: 'i', hint: 'cut it' }],
    };
    expect(rulesFor('This is basically a website.', config)).toEqual(['no-hedging']);
  });

  it('adds and removes banned words', () => {
    expect(rulesFor('Full of synergy today.', { presets: ['en'] })).toEqual(['banned-word']);
    expect(rulesFor('Full of synergy today.', { presets: ['en'], allowWords: ['synergy'] })).toEqual([]);
    expect(rulesFor('A bespoke build.', { presets: [], bannedWords: ['bespoke'] })).toEqual(['banned-word']);
  });

  it('matches a banned word whole, never inside a longer one', () => {
    expect(rulesFor('We unlocked the door.', { presets: [], bannedWords: ['unlock'] })).toEqual([]);
  });

  it('refuses a preset it does not have, and says which it does', () => {
    expect(() => resolveConfig({ presets: ['klingon'] })).toThrow(ConfigError);
    expect(() => resolveConfig({ presets: ['klingon'] })).toThrow(/Available: en, sv/);
  });

  it('refuses a pattern that will not compile, naming the rule', () => {
    expect(() => resolveConfig({ rules: [{ name: 'broken', pattern: '([', hint: '' }] })).toThrow(
      /rule "broken"/,
    );
  });
});

describe('the lines to skip are the project’s to set', () => {
  const first = 'Jag bygger webbplatser.';

  it('exempts the reader’s half of a Q&A from the author-voice rules only', () => {
    const config: UserConfig = { presets: ['sv'], readerVoice: ['^\\s*question:'] };
    expect(rulesFor(`  question: '${first}'`, config, 'strings')).toEqual([]);
    expect(rulesFor(`  answer: '${first}'`, config, 'strings')).toEqual(['first-person-singular']);
  });

  it('holds the reader-voice line to every other rule', () => {
    const config: UserConfig = { presets: ['en'], readerVoice: ['^\\s*question:'] };
    expect(rulesFor("  question: 'Can we ship without a designer?'", config, 'strings')).toEqual([
      'without-construction',
    ]);
  });

  it('skips a line matching an ignore pattern outright', () => {
    const line = '<!-- generated --> We ship without the meetings.';
    expect(rulesFor(line, { presets: ['en'] })).toEqual(['without-construction']);
    expect(rulesFor(line, { presets: ['en'], ignore: ['<!-- generated -->'] })).toEqual([]);
  });

  it('lets a phrase through wherever it appears', () => {
    const line = 'The site is readable without JavaScript.';
    expect(rulesFor(line, { presets: ['en'] })).toEqual(['without-construction']);
    expect(rulesFor(line, { presets: ['en'], allowPhrases: ['without JavaScript'] })).toEqual([]);
  });

  it('takes the exempt marker on the line or on the line above', () => {
    const source = [
      '<!-- voice-exempt: a technical predicate -->',
      'The site is readable without JavaScript.',
      'We ship without the meetings. <!-- voice-exempt: quoting the brief -->',
    ].join('\n');
    expect(rulesFor(source, { presets: ['en'] })).toEqual([]);
  });

  it('takes a marker the project renamed', () => {
    const source = ['# allow-voice: quoting a client', 'We ship without the meetings.'].join('\n');
    expect(rulesFor(source, { presets: ['en'] })).toEqual(['without-construction']);
    expect(rulesFor(source, { presets: ['en'], exemptMarker: 'allow-voice:' })).toEqual([]);
  });
});

describe('the extractor is the project’s to set', () => {
  it('lets a project map an extension to another mode', () => {
    const config = resolveConfig({ extractors: { '.svelte': 'prose' } });
    expect(config.extractors['.svelte']).toBe('prose');
    expect(config.extractors['.ts']).toBe('strings');
  });

  it('falls back to prose for an extension it has never seen', () => {
    expect(resolveConfig({}).defaultExtractor).toBe('prose');
    expect(resolveConfig({ defaultExtractor: 'strings' }).defaultExtractor).toBe('strings');
  });
});

describe('defaults', () => {
  it('starts from English Markdown, which is what most projects have', () => {
    const config = resolveConfig({});
    expect(config.include).toEqual(['**/*.md', '**/*.mdx']);
    expect(config.exclude).toContain('**/node_modules/**');
    expect(config.rules.map((rule) => rule.name)).toContain('first-person-singular');
  });
});
