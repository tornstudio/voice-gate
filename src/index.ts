export { checkSource, extractorFor } from './check.js';
export {
  ConfigError,
  DEFAULT_EXCLUDE,
  DEFAULT_EXEMPT_MARKER,
  DEFAULT_EXTRACTORS,
  DEFAULT_INCLUDE,
  loadConfig,
  resolveConfig,
} from './config.js';
export { extractCopy } from './extract.js';
export { PRESET_NAMES, PRESETS } from './presets.js';
export type { Preset } from './presets.js';
export { collectFiles } from './scan.js';
export { runVoiceGate } from './run.js';
export type { RunOptions } from './run.js';
export type {
  ExtractorMode,
  Report,
  ResolvedConfig,
  Rule,
  RuleDefinition,
  RuleScope,
  UserConfig,
  Violation,
} from './types.js';
