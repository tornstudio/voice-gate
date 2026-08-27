import type { ExtractorMode } from './types.js';

/**
 * Separates a file's copy from its code, one entry per source line so a
 * violation still reports the line the writer has to open.
 *
 * The split matters more than it looks. In a TypeScript file a rule name, an
 * import path and a code comment all read like prose and none of them is copy,
 * so only quoted strings count. In a Markdown file the whole line is copy and
 * the quotes are just punctuation. Applying either mode to the other kind of
 * file gives an empty run or a flood of false positives.
 */
export function extractCopy(source: string, mode: ExtractorMode): string[] {
  const lines = source.split('\n');
  if (mode === 'prose') return extractProse(lines);
  if (mode === 'json') return extractJson(lines);
  return extractStrings(lines);
}

/* -------------------------------------------------------------------------- */
/* prose                                                                       */
/* -------------------------------------------------------------------------- */

const FENCE = /^\s{0,3}(```+|~~~+)/;
const FRONTMATTER = /^---\s*$/;
const MDX_STATEMENT = /^\s*(?:import|export)\s/;
const REFERENCE_DEFINITION = /^\s{0,3}\[[^\]]+\]:\s*\S+/;

function extractProse(lines: string[]): string[] {
  const out: string[] = [];
  let fence: string | null = null;
  let inComment = false;
  let frontmatter = FRONTMATTER.test(lines[0] ?? '') ? 'open' : 'none';

  lines.forEach((line, index) => {
    if (frontmatter === 'open') {
      if (index > 0 && FRONTMATTER.test(line)) frontmatter = 'closed';
      // A frontmatter value is copy; the key in front of it is not.
      out.push(index === 0 || FRONTMATTER.test(line) ? '' : stripInline(line.replace(/^\s*[\w-]+\s*:\s*/, '')));
      return;
    }

    const fenceMatch = FENCE.exec(line);
    if (fenceMatch) {
      const marker = fenceMatch[1] as string;
      if (fence === null) fence = marker[0] as string;
      else if (marker[0] === fence) fence = null;
      out.push('');
      return;
    }

    if (fence !== null) {
      out.push('');
      return;
    }

    if (MDX_STATEMENT.test(line) || REFERENCE_DEFINITION.test(line)) {
      out.push('');
      return;
    }

    // An indented code block. Four spaces of indent inside a list is ordinary
    // continuation, so this only fires on a line with no list marker above it.
    if (/^ {4,}\S/.test(line) && !/^\s*[-*+]|^\s*\d+\./.test(line)) {
      out.push('');
      return;
    }

    let working = line;
    if (inComment) {
      const close = working.indexOf('-->');
      if (close === -1) {
        out.push('');
        return;
      }
      working = working.slice(close + 3);
      inComment = false;
    }

    working = working.replace(/<!--[\s\S]*?-->/g, ' ');
    const open = working.indexOf('<!--');
    if (open !== -1) {
      inComment = true;
      working = working.slice(0, open);
    }

    out.push(stripInline(working));
  });

  return out;
}

/** Removes the things inside a prose line that a reader does not read as words. */
function stripInline(line: string): string {
  return (
    line
      // Code spans, longest fence first so ``a `b` c`` survives.
      .replace(/``[^`]*``/g, ' ')
      .replace(/`[^`]*`/g, ' ')
      // Link and image destinations. The text stays, the URL goes.
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
      // HTML and JSX tags, including their attributes.
      .replace(/<[^>]*>/g, ' ')
      // A bare URL is not a sentence.
      .replace(/\bhttps?:\/\/\S+/g, ' ')
      // Leading block markers.
      .replace(/^\s{0,3}(?:#{1,6}\s+|>\s?|[-*+]\s+|\d+\.\s+)/, '')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

/* -------------------------------------------------------------------------- */
/* strings                                                                     */
/* -------------------------------------------------------------------------- */

type ScanState = { inBlockComment: boolean; inTemplate: boolean; template: string };

/**
 * A module specifier is a path, never copy. Without this an import of
 * `./rather-than.js` reads as a negative definition, which is the false
 * positive that makes a writer stop trusting the gate.
 */
const MODULE_SPECIFIER = /^\s*import\s|^\s*export\s[^=]*\sfrom\s|^\s*\}\s*from\s|\brequire\s*\(/;

/**
 * Collects quoted string literals, skipping comments and template
 * interpolations. A block comment and a template literal both span lines, so
 * the state carries across them.
 */
function extractStrings(lines: string[]): string[] {
  const state: ScanState = { inBlockComment: false, inTemplate: false, template: '' };
  return lines.map((line) => {
    const copy = scanLine(line, state);
    return MODULE_SPECIFIER.test(line) ? '' : copy;
  });
}

function scanLine(line: string, state: ScanState): string {
  const found: string[] = [];
  let index = 0;

  if (state.inTemplate) {
    const closed = consumeTemplate(line, 0, state);
    if (!closed.done) return joinFound(found);
    found.push(state.template);
    state.template = '';
    state.inTemplate = false;
    index = closed.index;
  }

  while (index < line.length) {
    if (state.inBlockComment) {
      const close = line.indexOf('*/', index);
      if (close === -1) return joinFound(found);
      state.inBlockComment = false;
      index = close + 2;
      continue;
    }

    const char = line[index] as string;
    const next = line[index + 1];

    if (char === '/' && next === '/') break;

    if (char === '/' && next === '*') {
      state.inBlockComment = true;
      index += 2;
      continue;
    }

    if (char === '`') {
      state.inTemplate = true;
      state.template = '';
      const closed = consumeTemplate(line, index + 1, state);
      if (!closed.done) return joinFound(found);
      found.push(state.template);
      state.template = '';
      state.inTemplate = false;
      index = closed.index;
      continue;
    }

    if (char === "'" || char === '"') {
      const closed = consumeQuoted(line, index + 1, char);
      // An unpaired quote is an apostrophe in something that is not a string.
      if (closed === null) {
        index += 1;
        continue;
      }
      found.push(closed.value);
      index = closed.index;
      continue;
    }

    index += 1;
  }

  return joinFound(found);
}

function joinFound(found: string[]): string {
  return found.join(' ').trim();
}

function consumeQuoted(line: string, start: number, quote: string): { value: string; index: number } | null {
  let value = '';
  for (let i = start; i < line.length; i += 1) {
    const char = line[i] as string;
    if (char === '\\') {
      value += line[i + 1] ?? '';
      i += 1;
      continue;
    }
    if (char === quote) return { value, index: i + 1 };
    value += char;
  }
  return null;
}

/** Reads a template literal, dropping `${…}` interpolations. */
function consumeTemplate(line: string, start: number, state: ScanState): { done: boolean; index: number } {
  for (let i = start; i < line.length; i += 1) {
    const char = line[i] as string;
    if (char === '\\') {
      state.template += line[i + 1] ?? '';
      i += 1;
      continue;
    }
    if (char === '`') return { done: true, index: i + 1 };
    if (char === '$' && line[i + 1] === '{') {
      let depth = 1;
      i += 2;
      while (i < line.length && depth > 0) {
        if (line[i] === '{') depth += 1;
        else if (line[i] === '}') depth -= 1;
        i += 1;
      }
      i -= 1;
      state.template += ' ';
      continue;
    }
    state.template += char;
  }
  state.template += ' ';
  return { done: false, index: line.length };
}

/* -------------------------------------------------------------------------- */
/* json                                                                        */
/* -------------------------------------------------------------------------- */

/** Collects string values. A string followed by `:` is a key, so it is dropped. */
function extractJson(lines: string[]): string[] {
  return lines.map((line) => {
    const found: string[] = [];
    let index = 0;

    while (index < line.length) {
      if (line[index] !== '"') {
        index += 1;
        continue;
      }
      const closed = consumeQuoted(line, index + 1, '"');
      if (closed === null) break;
      const after = line.slice(closed.index).trimStart();
      if (!after.startsWith(':')) found.push(closed.value);
      index = closed.index;
    }

    return found.join(' ').trim();
  });
}
