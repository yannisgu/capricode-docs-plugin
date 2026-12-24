# Capricode Docs plugin for Claude

[Capricode Docs](https://docs.capricode.ch) keeps live documents and files in
personal and company spaces: run sheets, trackers, dashboards and slide decks
that update for everyone at once. This plugin connects Claude to it:

- **Connector**: the remote MCP server `https://docs.capricode.ch/mcp`
  (sign in with your Capricode Docs account; OAuth, no API key).
- **Skill** `capricode-docs`: how to build docs (code, data, references,
  templates) with the connector's tools.

Claude works as you, with exactly your permissions. Every change is recorded in
the doc's history under your name; disconnect any time in Capricode Docs →
Settings.

## Install

Claude Code:

```
/plugin marketplace add yannisgu/capricode-docs-plugin
/plugin install capricode-docs@capricode-docs
```

Then run `/mcp`, pick `capricode-docs` and sign in.

Claude on the web and Desktop: add the connector from the directory, or as a
custom connector with the URL `https://docs.capricode.ch/mcp`
([how](https://docs.capricode.ch/connect)).

## Privacy and support

- Privacy policy: https://docs.capricode.ch/privacy
- Terms: https://docs.capricode.ch/terms
- Support: support@capricode.ch

The plugin files (skill and configuration) are under the MIT license; the
Capricode Docs service itself is not part of this repository.

This repository is generated from the Capricode Docs service repository
(`distribution/build.sh`); changes made here are overwritten.
