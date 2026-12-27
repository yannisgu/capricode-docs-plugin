# Capricode Docs plugin for Claude

[Capricode Docs](https://docs.capricode.ch) holds documents and files in a
personal space and in company spaces you share with your team. A doc can be
rich text, a slide deck, a spreadsheet, a whiteboard, or a small web page with
its own data, such as a run sheet or a task tracker.

The plugin has two parts:

- The connector to the remote MCP server `https://docs.capricode.ch/mcp`. You
  sign in with your Capricode Docs account through OAuth. There is no API key.
- The skill `capricode-docs`, which tells Claude how to build docs (code, data,
  references, templates) with the connector's tools.

Claude works as you and can do only what your account can do. Every change
appears in the doc's history under your name. To disconnect Claude, revoke its
app token in Capricode Docs under Settings.

## Install

In Claude Code:

```
/plugin marketplace add yannisgu/capricode-docs-plugin
/plugin install capricode-docs@capricode-docs
```

Then run `/mcp`, pick `capricode-docs` and sign in.

In Claude on the web and in Claude Desktop, add the connector from the
directory, or add a custom connector with the URL
`https://docs.capricode.ch/mcp` ([how](https://docs.capricode.ch/connect)).

## Privacy and support

- Privacy policy: https://docs.capricode.ch/privacy
- Terms of use: https://docs.capricode.ch/terms
- Support: contact@capricode.ch

The plugin files (the skill and the configuration) are under the MIT license.
The Capricode Docs service is not part of this repository.

`distribution/build.sh` in the Capricode Docs service repository generates this
repository and overwrites any change made here.
