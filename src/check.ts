import { extname } from 'node:path';
import { extractCopy } from './extract.js';
import type { ExtractorMode, ResolvedConfig, Violation } from './types.js';

/** How much of a line a report shows before it stops being readable. */
const EXCERPT_LENGTH = 110;

/** Picks the extractor for a path from its extension. */
export function extractorFor(file: string, config: ResolvedConfig): ExtractorMode {
  return config.extractors[extname(file).toLowerCase()] ?? config.defaultExtractor;
}

/**
 * Checks one file's source. Exported on its own so an editor plugin, a test or
 * a pre-commit hook can check a buffer that is not on disk yet.
 */
export function checkSource(
  file: string,
  source: string,
  config: ResolvedConfig,
  mode: ExtractorMode = 'prose',
): Violation[] {
  const violations: Violation[] = [];
  const lines = source.split('\n');
  const copyLines = extractCopy(source, mode);

  lines.forEach((raw, index) => {
    // The marker may sit on the line itself or on the comment above it, which
    // is where it lands once a formatter has reflowed a long string.
    if (raw.includes(config.exemptMarker)) return;
    if (lines[index - 1]?.includes(config.exemptMarker)) return;
    if (config.ignore.some((pattern) => pattern.test(raw))) return;

    const copy = withoutAllowedPhrases(copyLines[index] ?? '', config.allowPhrases);
    if (!copy.trim()) return;

    const readerVoice = config.readerVoice.some((pattern) => pattern.test(raw));

    for (const rule of config.rules) {
      if (readerVoice && rule.scope === 'author') continue;
      if (!rule.pattern.test(copy)) continue;
      violations.push({
        file,
        line: index + 1,
        text: excerpt(copy),
        rule: rule.name,
        hint: rule.hint,
      });
      // One violation per line. A rewritten line is rewritten once.
      break;
    }
  });

  return violations;
}

function withoutAllowedPhrases(copy: string, phrases: readonly string[]): string {
  let out = copy;
  for (const phrase of phrases) {
    if (!phrase) continue;
    out = replaceAllInsensitive(out, phrase);
  }
  return out;
}

function replaceAllInsensitive(haystack: string, needle: string): string {
  const lowerNeedle = needle.toLowerCase();
  let out = '';
  let rest = haystack;
  for (;;) {
    const at = rest.toLowerCase().indexOf(lowerNeedle);
    if (at === -1) return out + rest;
    out += `${rest.slice(0, at)} `;
    rest = rest.slice(at + needle.length);
  }
}

function excerpt(copy: string): string {
  const trimmed = copy.trim().replace(/\s+/g, ' ');
  return trimmed.length > EXCERPT_LENGTH ? `${trimmed.slice(0, EXCERPT_LENGTH - 1)}…` : trimmed;
}
