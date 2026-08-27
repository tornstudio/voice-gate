import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { checkSource, extractorFor } from './check.js';
import { loadConfig, resolveConfig } from './config.js';
import { collectFiles } from './scan.js';
import type { Report, ResolvedConfig, UserConfig, Violation } from './types.js';

export type RunOptions = {
  /** Directory the check runs in. Defaults to `process.cwd()`. */
  cwd?: string;
  /** A config object, used as-is. When given, no config file is read. */
  config?: UserConfig;
  /** Path to a config file, overriding the search. */
  configPath?: string;
  /** Globs, directories or files that replace the config's `include`. */
  paths?: string[];
};

/**
 * Runs the gate over a project and returns everything it found. Nothing is
 * printed and nothing exits — that is the CLI's job.
 */
export async function runVoiceGate(
  options: RunOptions = {},
): Promise<Report & { configPath: string | null; exemptMarker: string }> {
  const cwd = resolve(options.cwd ?? process.cwd());
  const loaded = options.config
    ? { config: options.config, path: null }
    : await loadConfig(cwd, options.configPath);

  const config = resolveConfig(loaded.config);
  const include = options.paths?.length ? options.paths : config.include;
  const report = checkFiles(cwd, { ...config, include }, collectFiles(cwd, include, config.exclude));

  return { ...report, configPath: loaded.path, exemptMarker: config.exemptMarker };
}

function checkFiles(cwd: string, config: ResolvedConfig, files: string[]): Report {
  const violations: Violation[] = [];

  for (const file of files) {
    let source: string;
    try {
      source = readFileSync(resolve(cwd, file), 'utf8');
    } catch {
      continue;
    }
    violations.push(...checkSource(file, source, config, extractorFor(file, config)));
  }

  return { violations, filesScanned: files.length };
}
