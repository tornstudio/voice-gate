import type { RuleDefinition } from './types.js';

export type Preset = {
  rules: RuleDefinition[];
  bannedWords: string[];
};

/**
 * English. Two families of rule, and both catch the same underlying habit:
 * copy that manufactures drama instead of stating value.
 */
const en: Preset = {
  rules: [
    {
      name: 'negative-definition',
      pattern: String.raw`\b(?:rather than|instead of|in place of)\b`,
      flags: 'i',
      hint: 'state the positive claim and let the reader supply the contrast',
    },
    {
      name: 'without-construction',
      pattern: String.raw`\bwithout\s+[a-zA-Z]`,
      hint: 'name what the reader gets',
    },
    {
      name: 'comma-not',
      pattern: String.raw`,\s+not\s+[a-z]`,
      flags: 'i',
      hint: '"X, not Y" manufactures drama — make the positive claim alone',
    },
    {
      name: 'and-not',
      pattern: String.raw`\band not\s+[a-z]`,
      flags: 'i',
      hint: 'drop the negated half; the positive half is the claim',
    },
    {
      name: 'sentence-opening-not',
      pattern: String.raw`(?:^|[.!?]\s+)Not\s+[a-z]`,
      hint: 'a sentence opening with a negation is the same rhetorical trick',
    },
    {
      name: 'first-person-singular',
      // A bare `I` would collide with "Phase I" and with an initial, so this
      // asks for a verb or a contraction after it.
      pattern: String.raw`(?:^|[^\w'’])(?:I\s+(?:am|have|had|will|would|can|could|do|did|think|believe|build|built|write|wrote|make|made|help|work|run|design|offer|started)\b|I['’](?:m|ve|ll|d)\b)`,
      scope: 'author',
      hint: 'the studio speaks as "we" — never as one person',
    },
    {
      name: 'first-person-possessive',
      pattern: String.raw`(?:^|[^\w'’])(?:my|mine|myself)\b`,
      flags: 'i',
      scope: 'author',
      hint: 'the studio speaks as "we" — never as one person',
    },
  ],
  bannedWords: [
    'unlock',
    'leverage',
    'seamless',
    'seamlessly',
    'cutting-edge',
    'best-in-class',
    'world-class',
    'revolutionise',
    'revolutionize',
    'game-changer',
    'game-changing',
    'supercharge',
    'unleash',
    'synergy',
    'paradigm shift',
    "we're passionate about",
    'we are passionate about',
    "in today's fast-paced world",
    'in the ever-evolving landscape',
    'take it to the next level',
  ],
};

/**
 * Swedish. The address form and the compound words differ enough that this is
 * written for the language, never carried across from the English.
 */
const sv: Preset = {
  rules: [
    {
      name: 'negative-definition',
      pattern: String.raw`\b(?:snarare än|i stället för|istället för|hellre än)\b`,
      flags: 'i',
      hint: 'skriv det positiva påståendet och låt läsaren se kontrasten själv',
    },
    {
      name: 'without-construction',
      pattern: String.raw`\butan\s+[a-zåäöA-ZÅÄÖ]`,
      hint: 'säg vad läsaren får',
    },
    {
      name: 'comma-not',
      pattern: String.raw`,\s+(?:inte|aldrig)\s+[a-zåäö]`,
      flags: 'i',
      hint: '"X, inte Y" skapar drama — låt det positiva påståendet stå ensamt',
    },
    {
      name: 'and-not',
      pattern: String.raw`\boch inte\s+[a-zåäö]`,
      flags: 'i',
      hint: 'stryk den negerade halvan; den positiva halvan är påståendet',
    },
    {
      name: 'sentence-opening-not',
      pattern: String.raw`(?:^|[.!?]\s+)Inte\s+[a-zåäö]`,
      hint: 'en mening som öppnar med en negation är samma retoriska grepp',
    },
    {
      name: 'first-person-singular',
      // "min" is left out on purpose: it collides with the abbreviation in
      // "30 min", which is ordinary Swedish copy.
      pattern: String.raw`(?:^|[^\wåäöÅÄÖ'’])(?:jag|mig|mitt|mina)\b`,
      flags: 'i',
      scope: 'author',
      hint: 'studion talar som "vi" — aldrig som en person',
    },
  ],
  bannedWords: [
    'sömlös',
    'sömlöst',
    'banbrytande',
    'revolutionera',
    'revolutionerande',
    'spjutspetsteknik',
    'i världsklass',
    'vi brinner för',
    'i dagens snabbrörliga värld',
    'ta det till nästa nivå',
  ],
};

export const PRESETS: Record<string, Preset> = { en, sv };

export const PRESET_NAMES = Object.keys(PRESETS);
