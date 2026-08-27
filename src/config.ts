import { existsSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PRESET_NAMES, PRESETS } from './presets.js';
import type { ExtractorMode, ResolvedConfig, Rule, RuleDefinition, UserConfig } from './types.js';

/** Thrown for a config a person can fix, so the CLI can report it without a stack. */
export class ConfigError extends Error {
  override name = 'ConfigError';
}

export const DEFAULT_INCLUDE = ['**/*.md', '**/*.mdx'];

export const DEFAULT_EXCLUDE = [
  '**/node_modules/**',
  '**/.git/**',
  '**/dist/**',
  '**/build/**',
  '**/out/**',
  '**/coverage/**',
  '**/.next/**',
  '**/.svelte-kit/**',
  '**/vendor/**',
];

export const DEFAULT_EXTRACTORS: Record<string, ExtractorMode> = {
  '.md': 'prose',
  '.mdx': 'prose',
  '.markdown': 'prose',
  '.txt': 'prose',
  '.yml': 'prose',
  '.yaml': 'prose',
  '.html': 'prose',
  '.ts': 'strings',
  '.tsx': 'strings',
  '.js': 'strings',
  '.jsx': 'strings',
  '.mjs': 'strings',
  '.cjs': 'strings',
  '.mts': 'strings',
  '.cts': 'strings',
  '.vue': 'strings',
  '.svelte': 'strings',
  '.astro': 'strings',
  '.json': 'json',
  '.jsonc': 'json',
};

export const DEFAULT_EXEMPT_MARKER = 'voice-exempt:';

const CONFIG_FILENAMES = [
  'voice-gate.config.js',
  'voice-gate.config.mjs',
  'voice-gate.config.cjs',
  'voice-gate.config.json',
  '.voice-gaterc.json',
  '.voice-gaterc',
];

/**
 * Reads the config nearest to `cwd`, walking up until one is found. Returns the
 * defaults and a null path when the project has no config at all.
 */
export async function loadConfig(
  cwd: string,
  explicitPath?: string,
): Promise<{ config: UserConfig; path: string | null }> {
  if (explicitPath) {
    const absolute = isAbsolute(explicitPath) ? explicitPath : resolve(cwd, explicitPath);
    if (!existsSync(absolute)) throw new ConfigError(`No config file at ${explicitPath}`);
    return { config: await readConfigFile(absolute), path: absolute };
  }

  let directory = resolve(cwd);
  for (;;) {
    for (const filename of CONFIG_FILENAMES) {
      const candidate = resolve(directory, filename);
      if (existsSync(candidate)) return { config: await readConfigFile(candidate), path: candidate };
    }

    const packagePath = resolve(directory, 'package.json');
    if (existsSync(packagePath)) {
      const parsed = parseJson(packagePath);
      const embedded = (parsed as Record<string, unknown>)['voiceGate'];
      if (embedded !== undefined) {
        return { config: asUserConfig(embedded, packagePath), path: packagePath };
      }
    }

    const parent = dirname(directory);
    if (parent === directory) return { config: {}, path: null };
    directory = parent;
  }
}

async function readConfigFile(path: string): Promise<UserConfig> {
  if (/\.(?:js|mjs|cjs)$/.test(path)) {
    const module = (await import(pathToFileURL(path).href)) as { default?: unknown };
    return asUserConfig(module.default ?? module, path);
  }
  return asUserConfig(parseJson(path), path);
}

function parseJson(path: string): unknown {
  const raw = readFileSync(path, 'utf8');
  try {
    return JSON.parse(stripJsonComments(raw));
  } catch (error) {
    throw new ConfigError(`${path} is not valid JSON: ${(error as Error).message}`);
  }
}

/** Enough comment handling for a hand-edited config, without a dependency. */
function stripJsonComments(raw: string): string {
  return raw.replace(/("(?:[^"\\]|\\.)*")|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (_match, string: string | undefined) => string ?? '');
}

function asUserConfig(value: unknown, path: string): UserConfig {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new ConfigError(`${path} should export an object`);
  }
  return value as UserConfig;
}

/** Fills in every default and compiles every pattern. Throws `ConfigError` on bad input. */
export function resolveConfig(user: UserConfig = {}): ResolvedConfig {
  const presetNames = user.presets ?? ['en'];
  const unknown = presetNames.filter((name) => !(name in PRESETS));
  if (unknown.length > 0) {
    throw new ConfigError(
      `Unknown preset${unknown.length > 1 ? 's' : ''}: ${unknown.join(', ')}. Available: ${PRESET_NAMES.join(', ')}`,
    );
  }

  const definitions: RuleDefinition[] = [];
  const bannedWords: string[] = [];
  for (const name of presetNames) {
    const preset = PRESETS[name];
    if (!preset) continue;
    definitions.push(...preset.rules.map((rule) => ({ ...rule, name: prefixed(name, rule.name, presetNames) })));
    bannedWords.push(...preset.bannedWords);
  }
  definitions.push(...(user.rules ?? []));
  bannedWords.push(...(user.bannedWords ?? []));

  const allowed = new Set((user.allowWords ?? []).map((word) => word.toLowerCase()));
  const words = dedupe(bannedWords.filter((word) => !allowed.has(word.toLowerCase())));
  if (words.length > 0) {
    definitions.push({
      name: 'banned-word',
      pattern: `(?<![\\p{L}\\p{N}_])(?:${words.map(escapeRegExp).join('|')})(?![\\p{L}\\p{N}_])`,
      flags: 'iu',
      hint: 'a word the reader has read a thousand times carries no information',
    });
  }

  const disabled = new Set(user.disable ?? []);
  const rules: Rule[] = definitions
    .filter((definition) => !disabled.has(definition.name))
    .map((definition) => compileRule(definition));

  return {
    include: user.include ?? DEFAULT_INCLUDE,
    exclude: [...DEFAULT_EXCLUDE, ...(user.exclude ?? [])],
    rules,
    allowPhrases: user.allowPhrases ?? [],
    ignore: (user.ignore ?? []).map((source) => compilePattern(source, undefined, 'ignore')),
    readerVoice: (user.readerVoice ?? []).map((source) => compilePattern(source, undefined, 'readerVoice')),
    exemptMarker: user.exemptMarker ?? DEFAULT_EXEMPT_MARKER,
    extractors: { ...DEFAULT_EXTRACTORS, ...(user.extractors ?? {}) },
    defaultExtractor: user.defaultExtractor ?? 'prose',
  };
}

/**
 * A rule name is how a person disables a rule, so it stays bare while only one
 * preset is loaded. Loading two languages at once would collide, so there the
 * names carry their preset: `sv/comma-not`.
 */
function prefixed(preset: string, rule: string, presets: string[]): string {
  return presets.length > 1 ? `${preset}/${rule}` : rule;
}

function compileRule(definition: RuleDefinition): Rule {
  if (!definition.name) throw new ConfigError('Every rule needs a name');
  if (typeof definition.pattern !== 'string') {
    throw new ConfigError(`Rule "${definition.name}" needs a pattern, written as a string`);
  }
  return {
    name: definition.name,
    pattern: compilePattern(definition.pattern, definition.flags, `rule "${definition.name}"`),
    hint: definition.hint ?? '',
    scope: definition.scope ?? 'all',
  };
}

/**
 * `g` and `y` are dropped: both make `RegExp.test` stateful, which would let one
 * line's match change the next line's answer.
 */
function compilePattern(source: string, flags: string | undefined, label: string): RegExp {
  try {
    return new RegExp(source, (flags ?? '').replace(/[gy]/g, ''));
  } catch (error) {
    throw new ConfigError(`Invalid regular expression in ${label}: ${(error as Error).message}`);
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function dedupe(values: string[]): string[] {
  const seen = new Set<string>();
  return values.filter((value) => {
    const key = value.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
