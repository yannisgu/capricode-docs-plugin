---
name: capricode-docs
description: Create, change and share live documents (presentations, dashboards, trackers, run sheets, visual pages) and files in Capricode Docs with its MCP tools. Use when the user wants a doc, deck, page or file made, updated or shared in Capricode Docs, or wants data in one of their docs read or changed.
---

# Capricode Docs

Capricode Docs keeps **files** and **live documents** in folders, inside
spaces (a personal one per person, company spaces with members). A live doc is
a small web page (the **code**) with a shared realtime database (the
**data**) and **references** to files. Everyone who opens a doc sees changes
by others at once.

Use the connector's tools; they act as the signed-in person, with their access.

## Find where things are

- `list` without arguments shows the person's spaces. `list {in: "/Personal"}`
  (a path or an id) shows a folder. `list {q: "budget"}` searches by name.
  `list {templates: true}` shows the doc templates; `list {shared: true}` what
  others shared with the person.
- `get {id}` reads a file (with a download link, text inline when small) or a
  doc (its code files with links and inline text, its data, its references).

Ask which folder to use when it isn't clear; never guess a space.

## Make a doc

1. If a template fits (`list {templates: true}`), start from it:
   `create {kind: "doc", folder, name, template: "<id>"}`. The doc takes the
   template's code, sample data and references, and follows its code updates.
2. Otherwise write the code yourself: a folder of plain files with an
   `index.html` (no build step, no bundler). Keep it to a few files:
   `index.html`, `app.js`, `style.css`.
3. **Preview before you publish**: `preview_doc {files, data}` (or
   `{doc, edits}` for a change) returns a link that works without a login for
   an hour, plus `warnings`. Fix every warning. Open the link in a browser if
   you have one (screenshots, console); otherwise give it to the person to
   look at. Change it with `preview_doc {preview_id, edits}`: same link.
4. Create or publish: `create {kind: "doc", folder, name, files, data}` for a
   new doc, `publish_doc_code {doc, preview_id}` to publish exactly what was
   previewed. Give the person the `web_url`.

Big code from a sandbox (Claude's code execution): `create_upload {kind:
"code"}` gives a one-time URL; zip the folder and send it with
`curl -fsS -T doc.zip '<url>'`, then pass the `upload_id` to `create`,
`preview_doc` or `publish_doc_code`. If the sandbox can't reach the service,
send the files inline instead.

## Change a doc

- Small code changes: `get {id}` for the current files, then
  `publish_doc_code {doc, edits: [{path, old_str, new_str}]}` (each `old_str`
  copied exactly, occurring once) or preview first with the same edits.
  `mode: "patch"` with `files` replaces only those files.
- A doc that other docs follow is a **template**: publishing its code updates
  all of them. The tools ask for `confirm: true` then; say so to the person
  first.
- Data: `query_records {doc, collection, where, order_by}` to read,
  `write_records {doc, ops: [{op: "add"|"set"|"update"|"delete", collection, id, data}]}`
  to change (all or none). Open viewers see writes at once. Prefer data
  changes over code changes for content (a new slide, a new row).

## Writing the code

The page runs in a sandboxed frame: its own opaque origin, **no network, no
cookies, no storage**. Everything goes through `window.lm`, injected
before your scripts run:

```js
await lm.ready                      // then lm.user {name, email}, lm.doc {id, title, name}, lm.canEdit
const items = lm.db.collection("items")
items.subscribe((recs) => render(recs))   // now and after every change, also by others
await items.add({title: "Line check"})     // → id
await items.set(id, {...}); await items.update(id, {done: true}); await items.delete(id)
await items.list(); await items.get(id)
// record: {id, collection, data: {...}, createdAt, updatedAt, createdBy: {name}, updatedBy: {name}}
lm.files.refs()                     // {key: {name, kind, content_type, missing, ...}}
await lm.files.url("logo")          // presigned link (1 h); {what: "thumbnail" | "preview" | "download"}
await lm.files.list("photos")       // files in a referenced folder
await lm.files.pick({accept: "image"})   // the person chooses a file → {key, ref} or null
lm.ui.toast("Saved")
```

Rules (`warnings` point them out):

- No `fetch`, `XMLHttpRequest`, `WebSocket`, `localStorage`,
  `sessionStorage`, `indexedDB`, cookies. State that matters goes into
  `lm.db`; view state (current slide, filters) stays in memory.
- Scripts and styles only from the doc's own files or cdnjs.cloudflare.com,
  cdn.jsdelivr.net, unpkg.com (exact versions), fonts from Google Fonts.
  ES modules: `import x from "https://cdn.jsdelivr.net/npm/x@1.2.3/+esm"`.
- Images and media: put the file in Capricode Docs, reference it
  (`add_ref {doc, node, key: "logo"}`), show it with `lm.files.url("logo")`.
  Images from other websites are blocked.
- Render from `subscribe` callbacks, not once at start: data changes while
  the page is open. Respect `lm.canEdit` (viewers can't write).
- Data design: one collection per kind of thing ("slides", "cues",
  "tasks"), one record per item, an `order` field for ordering. Small
  records; no big blobs in data.
- Make it work at phone width and in dark mode
  (`document.documentElement.dataset.theme` is "light" or "dark").

`examples/presentation/` in this skill is a complete doc (slides as records,
present mode, images through references): copy its patterns.

## Files

- `create {kind: "file", folder, name, content}` for a text file (Markdown,
  CSV, HTML, SVG…), `base64` for a small binary.
- `edit {id, edits}` changes a text file (the old contents stay as a version).
- Larger or binary files from a sandbox: `create_upload {kind: "file",
  folder, name}`, then `curl -fsS -T <file> '<url>'`; the answer is the new
  file.

## Share and organize

- `share {id, email, role: "viewer"|"editor"}` invites a person by email
  (they get a mail). Confirm with the person before you share.
- `update {id, name | move_to | title | follow}`; `follow: null` stops
  following a template (a fork keeps its code). `delete {id}` moves to the
  trash (restorable for 30 days).
- `create {kind: "folder" | "space", ...}`.

Always end with the link (`web_url`) to what you made or changed.
