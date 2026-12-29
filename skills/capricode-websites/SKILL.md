---
name: capricode-websites
description: Build, change and publish websites in Capricode Docs with its MCP tools, from a one-page landing page to a site of several pages that people edit in place, block by block. Use when the user wants a website, a homepage, a landing page, a microsite or an event site made, filled with content, restyled, given new kinds of blocks, or published on the web. Load the capricode-docs skill too; it covers docs, data, code and sharing.
---

# Websites in Capricode Docs

A website is a doc. Its **data** (records) holds the content; its **code**
says how editors change it and how visitors see it. Visitors get plain HTML
pages made on the service; nothing runs in their browser unless you add it.
The capricode-docs skill covers the basics (spaces, `create`, records,
`preview_doc`, `publish_doc_code`, `share`); this skill is what's specific
to websites.

## Pick the way

1. **One page** (an invitation, a launch page, a page with a sign-up
   form): an ordinary doc page (`index.html`) published with
   `share {id, web: true}`. Nothing below is needed; see capricode-docs.
2. **A site of several pages that people edit themselves** (a company,
   an event, a club): start from the **built-in Website template** and fill
   it with content (§ The Website template). This is the usual case.
3. **A site shaped by its own data** (a menu from a list of dishes, a
   catalog, team pages from people's docs, a schedule): your own
   doc code with an editor page and a module that makes the pages
   (§ Your own site). Reuse the template's files where they fit.

Ask who will keep the site up to date. If it's the person and not you,
they need an editor they can use (2, or 3 with an editor page).

## The Website template

`list {templates: true}` shows it (title "Website"); then
`create {kind: "doc", folder, name, title, template: "<its id>", icon}`.
Editors see the site as it will look and write the texts in place
(`editor.html`); viewers, share links and the published site get the pages
from `site.js`. Both draw the HTML with the same `render.js`, so what
editors see is what visitors get. The files are in this skill under
`examples/website/` (read `render.js` before changing anything).

**Content** is records; write them with `write_records`:

- `site/site`: `{name, tagline, accent: "#2f6fed", footer}` (the name is
  in the header and the titles, the tagline is the meta description).
- `pages/<id>`: `{title, slug, order, nav, blocks: [...]}`. The home page
  has `slug: ""` (the template makes one with the id `home`); other slugs
  are lower-case words with dashes and become the address (`/about`).
  `order` sorts the navigation; `nav: false` keeps a page out of it.
- A block: `{id, type, ...fields}`, `id` short and unique in the page:

| type | fields |
|---|---|
| `hero` | `title`, `text`, `button`, `link`, `image` (background) |
| `text` | `heading`, `text` |
| `image` | `image`, `caption`, `wide` (true: full width) |
| `columns` | `title1`, `text1`, `title2`, `text2`, `title3`, `text3` |
| `quote` | `text`, `by` |
| `button` | `label`, `link` |

Texts are plain text (no HTML, `\n` a line break, an empty line a new
paragraph). A `link` is a page's slug (`""` the home page, `"contact"`), an
address (`https://…`, `mailto:…`, `tel:…`) or `#anchor`. An `image` is a
**reference key** of the doc: upload the picture (`create_upload {kind:
"file"}` into the site's doc or a folder), then `add_ref {doc, node, key:
"hero-photo"}`, and put `"image": "hero-photo"` in the block. Images
from other websites don't load on the pages.

```json
{"doc": "<id>", "ops": [
  {"op": "set", "collection": "site", "id": "site", "data": {"name": "Atelier Rhône", "tagline": "Furniture made to measure in Sion", "accent": "#a4472b", "footer": "Atelier Rhône · Rue du Rhône 12 · 1950 Sion"}},
  {"op": "set", "collection": "pages", "id": "home", "data": {"title": "Home", "slug": "", "order": 0, "blocks": [
    {"id": "h1", "type": "hero", "title": "Furniture made to measure", "text": "Tables, shelves and kitchens from local wood.", "button": "Ask for a quote", "link": "contact", "image": "hero-photo"},
    {"id": "c1", "type": "columns", "title1": "Drawn with you", "text1": "…", "title2": "Built here", "text2": "…", "title3": "Delivered and fitted", "text3": "…"}]}},
  {"op": "set", "collection": "pages", "id": "contact", "data": {"title": "Contact", "slug": "contact", "order": 2, "blocks": [
    {"id": "t1", "type": "text", "heading": "Write to us", "text": "We answer within two days."}]}}
]}
```

Write real
content from what the person gave you; ask for what's missing (address,
opening hours, prices) rather than invent it.

**Changing the look**: `site.css` (colours, fonts, spacing; the accent
is `var(--accent)`) is used by the pages and the editor. Google Fonts load
(`@import url("https://fonts.googleapis.com/css2?family=…")` at the top of
`site.css`).

**A new kind of block**: add it to `BLOCKS` in `render.js` (`label`,
`fields` each `{key, label}` plus one of `text: true` (written in place;
`multi: true` for several lines), `image: true`, `link: true`, `flag: true`,
and a `sample` it starts with) and a `case` in `blockHtml` that returns its
HTML. Use `t(key, tag)` for texts (it makes them editable in the editor),
`img(key)` for images, `href(ctx, link)` for links, `esc()` for anything
else from the data. The editor's "+ Add block" menu and its settings panel
read `BLOCKS`, so they need no change. Add its styles to `site.css`.

A doc made from the template follows it: your code changes are merged with
the template's later updates (capricode-docs § templates). For a site that
departs a lot from the template, `update {id, follow: null}` first.

## Your own site

`doc.json`:

```json
{"views": {"editor": "editor.html", "viewer": "web"},
 "outputs": {"web": {"from": "site.js", "label": "Website"}}}
```

- `views.editor`: the page editors see, an ordinary doc page with `lm`
  (it writes the records). Without one, editors get `index.html`.
- `views.viewer: "web"`: viewers, share links and the published site see
  the output `web`. When publishing, that output is rendered on the
  published snapshot and served as plain pages.
- `site.js` is a **module**: it runs on the service (QuickJS), not in a
  browser. No DOM, no `lm`, no `fetch`, no timers; it may import the code's
  own files with relative paths (`import { pageHtml } from "./render.js"`);
  2 s and 64 MB per run.

```js
// site.js
import { pageHtml } from "./render.js";

export default function (doc, options, urls) {
  const dishes = doc.collections.dishes.map((r) => ({ id: r.id, ...r.data }));
  return {
    "/": pageHtml({ title: doc.title, dishes, urls }),
    "/about": pageHtml({ title: "About", about: doc.fields.about, urls }),
    "/404": { data: pageHtml({ title: "Not found", urls }), status: 404 },
    "/robots.txt": "User-agent: *\nAllow: /\n",
  };
}
```

- `doc`: `{id, name, title, fields, collections: {name: [{id, data}]},
  refs: {key: {url, name, type, …}}, children: [{id, name, title, fields}],
  today, now, timezone}`. Children are the docs below the site (one doc per
  item works well for many items: team members, projects); the published
  site keeps them as they were when publishing.
- It returns an object of paths: `"/"`, `"/about"`, `"/team/anna"`
  (letters, digits and `- _ . ~ @ +` in segments). A string at a path
  without an extension is HTML; `/feed.xml`, `/robots.txt` get their type
  from the extension; `{data, type?, status?}` sets them; bytes
  (`Uint8Array`) for binary files. `/404` is shown, with status 404, for
  every address the site doesn't have. At most 500 files, 20 MB.
- Links: `urls.base + "/about"` (the right address in the preview, for
  viewers and once published); the code's own files (CSS, pictures in the
  code, a script): `urls.assets + "/site.css"`. Images from the data:
  `doc.refs[key].url`.
- Escape everything from the data (`esc()` in the template's `render.js`).
  The pages are served with a strict policy: scripts and styles from the
  code, inline or from cdnjs, jsDelivr and unpkg; Google Fonts; images only
  from the code and the doc's references; no requests to other sites
  (`fetch` only for forms, done by the service's script).
- One render module for both sides: let the editor page import
  `render.js` too (`<script type="module" src="editor.js">`,
  `import … from "./render.js"`) and draw the same markup with its texts
  editable (the template's `editor.js` shows how: `contenteditable`, saving
  a moment after typing, not re-rendering the text being written).

## Check it

- `preview_doc {doc, files}` returns `outputs` with a `url` for each
  module output: open it (or fetch it) and look at the pages it makes with
  the doc's data. Errors in `site.js` come back there.
- `check_doc {doc, preview_id}` loads the editor page; fix its console
  errors.
- `export_doc {doc, output: "web"}` gives the site as a zip of its pages.
- Then `publish_doc_code {doc, preview_id, parent}`.

## Publish

`share {id, web: true, address: "atelier-rhone"}` puts the site on the web
for anyone at `/w/<address>/`, its pages at `/w/<address>/about`. **Ask
first**: anyone can see it, and the first time needs owner access. It's a
snapshot: later edits stay private until you (or an editor, in the doc's
Web panel) publish again; `get` shows `published.changed`.

**Forms** work on the site's pages as on any published page (a plain
`<form method="post" action="lm:folder/<name>">`, capricode-docs § Forms on
a published page), including the data protection notice next to the
button. In the template, add a block type whose HTML is the form.

End with the site's `url` from `share` and the doc's `web_url`.
