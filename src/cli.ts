#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ConfigError } from './config.js';
import { PRESET_NAMES } from './presets.js';
import { runVoiceGate } from './run.js';
import type { Violation } from './types.js';

type Format = 'pretty' | 'json' | 'github';

type Options = {
  paths: string[];
  configPath?: string;
  format: Format;
  colour: boolean;
  quiet: boolean;
};

const HELP = `voice-gate - lints copy for the patterns that read as machine-written

Usage
  voice-gate [paths...] [options]

Options
  -c, --config <path>   Config file to use, overriding the search
  -f, --format <name>   pretty (default), json, or github
      --init            Write a starter voice-gate.config.json and exit
      --no-color        Plain output, no escape codes
  -q, --quiet           Print nothing when the copy passes
  -v, --version         Print the version
  -h, --help            Print this

Paths given on the command line replace the config's "include".
Presets available: ${PRESET_NAMES.join(', ')}

Exit codes
  0  the copy follows the rules
  1  at least one violation
  2  the config or the arguments could not be read

Docs: https://github.com/tornstudio/voice-gate
`;

const STARTER_CONFIG = `{
  "presets": ["en"],
  "include": ["content/**/*.md", "content/**/*.mdx"],
  "readerVoice": [],
  "allowPhrases": [],
  "bannedWords": [],
  "allowWords": []
}
`;

const CSI = `${String.fromCharCode(27)}[`;

function parseArgs(argv: string[]): Options | { init: true } | { help: true } | { version: true } {
  const options: Options = { paths: [], format: 'pretty', colour: supportsColour(), quiet: false };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i] as string;

    if (arg === '--help' || arg === '-h') return { help: true };
    if (arg === '--version' || arg === '-v') return { version: true };
    if (arg === '--init') return { init: true };

    if (arg === '--config' || arg === '-c') {
      const value = argv[i + 1];
      if (!value) throw new ConfigError('--config needs a path');
      options.configPath = value;
      i += 1;
      continue;
    }
    if (arg.startsWith('--config=')) {
      options.configPath = arg.slice('--config='.length);
      continue;
    }

    if (arg === '--format' || arg === '-f') {
      options.format = asFormat(argv[i + 1]);
      i += 1;
      continue;
    }
    if (arg.startsWith('--format=')) {
      options.format = asFormat(arg.slice('--format='.length));
      continue;
    }

    if (arg === '--no-color' || arg === '--no-colour') {
      options.colour = false;
      continue;
    }
    if (arg === '--quiet' || arg === '-q') {
      options.quiet = true;
      continue;
    }
    if (arg.startsWith('-')) throw new ConfigError(`Unknown option: ${arg}`);

    options.paths.push(arg);
  }

  return options;
}

function asFormat(value: string | undefined): Format {
  if (value === 'pretty' || value === 'json' || value === 'github') return value;
  throw new ConfigError(`--format takes pretty, json or github (given: ${value ?? 'nothing'})`);
}

function supportsColour(): boolean {
  if (process.env['NO_COLOR']) return false;
  if (process.env['FORCE_COLOR']) return true;
  return process.stdout.isTTY === true;
}

function version(): string {
  try {
    const path = new URL('../package.json', import.meta.url);
    return (JSON.parse(readFileSync(path, 'utf8')) as { version?: string }).version ?? '0.0.0';
  } catch {
    return '0.0.0';
  }
}

function paint(colour: boolean, code: string, text: string): string {
  return colour ? `${CSI}${code}m${text}${CSI}0m` : text;
}

function reportPretty(violations: Violation[], filesScanned: number, options: Options): void {
  if (violations.length === 0) {
    if (!options.quiet) {
      const files = `${filesScanned} file${filesScanned === 1 ? '' : 's'}`;
      const verb = filesScanned === 1 ? 'follows' : 'follow';
      console.log(paint(options.colour, '32', `voice-gate - ${files} ${verb} the voice rules`));
    }
    return;
  }

  const count = `${violations.length} violation${violations.length === 1 ? '' : 's'}`;
  console.error(`\n${paint(options.colour, '31;1', `voice-gate - ${count}`)}\n`);

  for (const violation of violations) {
    const rule = `${violation.rule}${violation.hint ? ` - ${violation.hint}` : ''}`;
    console.error(`  ${paint(options.colour, '36', `${violation.file}:${violation.line}`)}`);
    console.error(`    ${violation.text}`);
    console.error(`    ${paint(options.colour, '2', `-> ${rule}`)}\n`);
  }
}

function reportGithub(violations: Violation[]): void {
  for (const violation of violations) {
    const message = escapeAnnotation(`${violation.rule}${violation.hint ? `: ${violation.hint}` : ''}`);
    console.log(`::error file=${violation.file},line=${violation.line},title=voice-gate::${message}`);
  }
}

function escapeAnnotation(value: string): string {
  return value.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
}

async function main(): Promise<number> {
  const parsed = parseArgs(process.argv.slice(2));

  if ('help' in parsed) {
    console.log(HELP);
    return 0;
  }
  if ('version' in parsed) {
    console.log(version());
    return 0;
  }
  if ('init' in parsed) {
    const target = resolve(process.cwd(), 'voice-gate.config.json');
    if (existsSync(target)) {
      console.error('voice-gate.config.json already exists - nothing written');
      return 2;
    }
    writeFileSync(target, STARTER_CONFIG, 'utf8');
    console.log('Wrote voice-gate.config.json');
    return 0;
  }

  const options = parsed;
  const run = await runVoiceGate({
    paths: options.paths,
    ...(options.configPath === undefined ? {} : { configPath: options.configPath }),
  });

  if (options.format === 'json') {
    console.log(JSON.stringify({ violations: run.violations, filesScanned: run.filesScanned }, null, 2));
  } else if (options.format === 'github') {
    reportGithub(run.violations);
  } else {
    reportPretty(run.violations, run.filesScanned, options);
    if (run.violations.length > 0) {
      console.error(
        `Rewrite the line, or put "${run.exemptMarker} <reason>" in a comment on it or above it\n` +
          `when the contrast is genuinely load-bearing.\n`,
      );
    }
  }

  return run.violations.length > 0 ? 1 : 0;
}

main()
  .then((code) => {
    process.exitCode = code;
  })
  .catch((error: unknown) => {
    if (error instanceof ConfigError) console.error(`voice-gate: ${error.message}`);
    else console.error(error);
    process.exitCode = 2;
  });
