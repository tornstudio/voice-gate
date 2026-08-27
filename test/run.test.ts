import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { runVoiceGate } from '../src/index.js';

const here = dirname(fileURLToPath(import.meta.url));
const packageRoot = resolve(here, '..');
const project = resolve(here, 'fixtures/project');
const cli = resolve(packageRoot, 'dist/cli.js');

describe('runVoiceGate over a project', () => {
  it('finds the config beside the content and reports against it', async () => {
    const report = await runVoiceGate({ cwd: project });

    expect(report.configPath).toBe(resolve(project, 'voice-gate.config.json'));
    expect(report.filesScanned).toBe(3);
    expect(report.violations).toEqual([
      { file: 'content/copy.md', line: 3, text: 'We build the site rather than the deck.', rule: 'en/negative-definition', hint: expect.any(String) },
      { file: 'content/data.ts', line: 11, text: 'Jag skickar ett förslag inom tre dagar.', rule: 'sv/first-person-singular', hint: expect.any(String) },
    ]);
  });

  it('honours the exclude glob, so a draft is not a build failure', async () => {
    const report = await runVoiceGate({ cwd: project });
    expect(report.violations.map((violation) => violation.file)).not.toContain(
      'content/drafts/unfinished.md',
    );
  });

  it('takes paths that replace the config’s include', async () => {
    const report = await runVoiceGate({ cwd: project, paths: ['content/clean.md'] });
    expect(report.filesScanned).toBe(1);
    expect(report.violations).toEqual([]);
  });

  it('takes a config object instead of a file', async () => {
    const report = await runVoiceGate({
      cwd: project,
      config: { presets: ['en'], include: ['content/copy.md'] },
    });
    expect(report.configPath).toBeNull();
    expect(report.violations.map((violation) => violation.rule)).toEqual(['negative-definition']);
  });
});

describe('the CLI', () => {
  beforeAll(() => {
    if (!existsSync(cli)) {
      execFileSync('npx', ['tsc', '-p', 'tsconfig.build.json'], { cwd: packageRoot, stdio: 'inherit' });
    }
  });

  const run = (args: string[]): { status: number; stdout: string } => {
    try {
      const stdout = execFileSync(process.execPath, [cli, ...args], {
        cwd: project,
        encoding: 'utf8',
        env: { ...process.env, NO_COLOR: '1' },
      });
      return { status: 0, stdout };
    } catch (error) {
      const failure = error as { status: number; stdout: string };
      return { status: failure.status, stdout: failure.stdout };
    }
  };

  it('exits 1 and prints the violations as JSON', () => {
    const { status, stdout } = run(['--format', 'json']);
    expect(status).toBe(1);
    const report = JSON.parse(stdout) as { violations: unknown[]; filesScanned: number };
    expect(report.violations).toHaveLength(2);
    expect(report.filesScanned).toBe(3);
  });

  it('exits 0 when the copy passes', () => {
    expect(run(['content/clean.md']).status).toBe(0);
  });

  it('writes GitHub annotations a workflow can render', () => {
    const { stdout } = run(['--format', 'github']);
    expect(stdout).toContain('::error file=content/copy.md,line=3,title=voice-gate::');
  });

  it('exits 2 on an option it does not know', () => {
    expect(run(['--nope']).status).toBe(2);
  });
});
