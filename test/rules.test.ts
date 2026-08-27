import { describe, expect, it } from 'vitest';
import { checkSource, resolveConfig } from '../src/index.js';

function rulesFor(source: string, presets: string[] = ['en']): string[] {
  const config = resolveConfig({ presets });
  return checkSource('copy.md', source, config, 'prose').map((violation) => violation.rule);
}

describe('the English preset', () => {
  it.each([
    ['We ship code rather than slides.', 'negative-definition'],
    ['Content at volume without the filler.', 'without-construction'],
    ['Product management that decides, not meets.', 'comma-not'],
    ['We build the thing and not the deck.', 'and-not'],
    ['Not a deck. A working site.', 'sentence-opening-not'],
    ['I build websites for founders.', 'first-person-singular'],
    ['My studio ships in three weeks.', 'first-person-possessive'],
    ['Unlock your growth today.', 'banned-word'],
  ])('flags %j as %s', (line, rule) => {
    expect(rulesFor(line)).toEqual([rule]);
  });

  it('stays quiet on copy that states the positive claim', () => {
    expect(rulesFor('We ship a working site in three weeks, at a fixed price.')).toEqual([]);
  });
});

describe('the Swedish preset', () => {
  it.each([
    ['Vi bygger snarare än pratar.', 'negative-definition'],
    ['Innehåll i volym utan fyllnad.', 'without-construction'],
    ['Produktledning som beslutar, inte möter.', 'comma-not'],
    ['Inte en deck. En fungerande sajt.', 'sentence-opening-not'],
    ['Jag bygger webbplatser åt grundare.', 'first-person-singular'],
    ['Sömlös integration mot ert system.', 'banned-word'],
  ])('flags %j as %s', (line, rule) => {
    expect(rulesFor(line, ['sv'])).toEqual([rule]);
  });

  it('stays quiet on copy that states the positive claim', () => {
    expect(rulesFor('Vi levererar en fungerande sajt på tre veckor, till fast pris.', ['sv'])).toEqual([]);
  });

  it('leaves "min" alone, because "30 min" is ordinary copy', () => {
    expect(rulesFor('Ett samtal på 30 min där vi går igenom bygget.', ['sv'])).toEqual([]);
  });
});

describe('two presets at once', () => {
  it('names the rules after their preset so neither shadows the other', () => {
    expect(rulesFor('Jag bygger webbplatser.', ['en', 'sv'])).toEqual(['sv/first-person-singular']);
    expect(rulesFor('I build websites.', ['en', 'sv'])).toEqual(['en/first-person-singular']);
  });
});

describe('one violation per line', () => {
  it('reports the first rule that fires and stops', () => {
    const violations = checkSource(
      'copy.md',
      'I build seamless products rather than decks.',
      resolveConfig({ presets: ['en'] }),
      'prose',
    );
    expect(violations).toHaveLength(1);
  });
});
