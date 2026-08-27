# Changelog

## 0.1.0

First public release, extracted from the gate that runs on the Torn Studio site.

- Rule presets for English and Swedish, selected with `presets`.
- Rules, banned words, allowed words and allowed phrases are all configurable,
  and any preset rule can be switched off by name.
- Reader-voice lines are named by pattern in `readerVoice`, so the half of a
  Q&A written by the reader keeps its own voice.
- Three copy extractors: `prose` for Markdown, `strings` for code, `json` for
  data. Mapped by extension and overridable per project.
- A CLI: `npx @tornstudio/voice-gate`, installing a `voice-gate` command, with `--format` pretty, json or github, `--config`,
  `--init` and `--quiet`.
- A typed API: `runVoiceGate`, `checkSource`, `extractCopy`, `collectFiles`,
  `resolveConfig`, `loadConfig`.
- Zero runtime dependencies. Node 18.17 and newer.
