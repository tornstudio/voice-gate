/**
 * A rule that applies only to the writer's own voice. The reader's half of a
 * Q&A is exempt from it — see `readerVoice` in the config.
 */
export type RuleScope = 'all' | 'author';

/** A rule as the checker uses it, with its pattern already compiled. */
export type Rule = {
  name: string;
  pattern: RegExp;
  hint: string;
  scope: RuleScope;
};

/** A rule as it is written in a config file, where a regex is a string. */
export type RuleDefinition = {
  name: string;
  /** Regular expression source, as understood by `new RegExp`. */
  pattern: string;
  /** Regular expression flags. Defaults to none, so matching is case-sensitive. */
  flags?: string;
  /** One line telling the writer what to do instead. */
  hint: string;
  /** Defaults to `all`. */
  scope?: RuleScope;
};

/**
 * How a file's copy is separated from its code.
 *
 * - `prose` — every line is copy. Fenced code, HTML comments, tags and link
 *   targets are removed first. This is what a `.md` file wants.
 * - `strings` — only quoted string literals are copy. A rule name, an import
 *   path or a code comment is not something a reader ever sees. This is what a
 *   `.ts` file wants.
 * - `json` — quoted values are copy; the keys around them are not.
 */
export type ExtractorMode = 'prose' | 'strings' | 'json';

/** The shape of `voice-gate.config.json`. Every field is optional. */
export type UserConfig = {
  /** Globs, directories or files to read. Defaults to `**\/*.md` and `**\/*.mdx`. */
  include?: string[];
  /** Globs never read. Added to the defaults rather than replacing them. */
  exclude?: string[];
  /** Built-in rule sets to start from. Defaults to `['en']`. */
  presets?: string[];
  /** Extra rules, appended after the presets. */
  rules?: RuleDefinition[];
  /** Rule names switched off, whether they come from a preset or from `rules`. */
  disable?: string[];
  /** Words added to the banned-word rule. */
  bannedWords?: string[];
  /** Words removed from the banned-word rule, whichever preset supplied them. */
  allowWords?: string[];
  /** Literal phrases removed from a line before any rule sees it. */
  allowPhrases?: string[];
  /** Regexes matched against the raw line. A match skips the whole line. */
  ignore?: string[];
  /** Regexes matched against the raw line. A match skips the `author` rules. */
  readerVoice?: string[];
  /** The inline marker that exempts a line. Defaults to `voice-exempt:`. */
  exemptMarker?: string;
  /** Extension to extractor, e.g. `{ ".vue": "prose" }`. Merged over the defaults. */
  extractors?: Record<string, ExtractorMode>;
  /** Extractor for an extension with no mapping. Defaults to `prose`. */
  defaultExtractor?: ExtractorMode;
};

/** A `UserConfig` with every default filled in and every regex compiled. */
export type ResolvedConfig = {
  include: string[];
  exclude: string[];
  rules: Rule[];
  allowPhrases: string[];
  ignore: RegExp[];
  readerVoice: RegExp[];
  exemptMarker: string;
  extractors: Record<string, ExtractorMode>;
  defaultExtractor: ExtractorMode;
};

export type Violation = {
  /** Path relative to the directory the check ran in. */
  file: string;
  /** 1-based. */
  line: number;
  /** The extracted copy, trimmed and capped for display. */
  text: string;
  /** The name of the rule that fired. */
  rule: string;
  /** What to do instead. */
  hint: string;
};

export type Report = {
  violations: Violation[];
  filesScanned: number;
};
