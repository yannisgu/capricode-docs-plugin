---
name: capricode-docs
description: Create, change and share live documents (presentations, dashboards, trackers, run sheets, visual pages) and files in Capricode Docs with its MCP tools. Use when the user wants a doc, deck, page or file made, updated or shared in Capricode Docs, or wants data in one of their docs read or changed.
---

# Capricode Docs

Capricode Docs keeps **files** and **live documents** inside spaces (a
personal one per person, company spaces with members). A live doc is a small
web page (the **code**) with a shared realtime database (the **data**) and
**references** to files. Everyone who opens a doc sees changes by others at
once.

**There are no separate folders: any doc can have children** (files, docs).
A doc without code is a **folder** (the tools say `"kind": "folder"`); a doc
with code is a **page**. A page with children is how a project, a client or
an event is kept: its page is the overview, its children are its tasks,
notes and files, and sharing the page shares everything below it.

Use the connector's tools; they act as the signed-in person, with their access.

## Find where things are

- `list` without arguments shows the person's spaces. `list {in: "/Personal"}`
  (a path or an id) shows a folder. `list {q: "budget"}` searches by name.
  `list {templates: true}` shows the doc templates; `list {shared: true}` what
  others shared with the person.
- `get {id}` reads a file (with a download link, text inline when small) or a
  doc (its code files with links and inline text, its data, its references,
  its children). `list {in}` works on any doc: a folder's or a page's
  children.

Ask which folder to use when it isn't clear; never guess a space.

## Make a doc

1. If a template fits (`list {templates: true}`), start from it:
   `create {kind: "doc", folder, name, template: "<id>"}`. The doc takes the
   template's code, sample data and references, and follows its code updates.
   A template's child docs come along (a "Project" brings its Tasks and
   Meeting notes), each following its counterpart; its files never do.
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

## Pages with children

- Children go into any doc: `create {kind: "doc" | "file" | "folder", folder:
  "<the page's id>", ...}` (`folder` names the parent, folder or page).
- A folder can become a page and back without touching its children:
  `publish_doc_code {doc, files}` (or `{doc, template: "<id>"}`) gives it
  code; `publish_doc_code {doc, remove_code: true}` makes it a folder again.
- The page's code lists and changes its own children with `lm.children`
  (below): a project page that shows its tasks as a board, a meeting-notes
  page that lists its notes, newest first.
- In the sync clients (Finder, Windows drive) docs show as folders. A page
  whose children come and go (a task, a note) shouldn't become an empty
  folder there until it has a child: put a `doc.json` next to `index.html`
  with `{"sync": "with-children"}`. Without it (or with `"always"`) a page
  always shows as a folder. A doc that ever had a child stays a folder.
- A whole structure can be a template: a project page with a Tasks page
  (its code shows its children as a board) and a Meeting notes folder.
  Making a doc from it copies the child docs too (up to 200 docs, 5 levels;
  code, records, references; files stay with the template). Children added
  to the template later don't reach existing copies; code updates do. A
  board that makes children from a template (`lm.children.create({name,
  template})`) can keep that template's id in a record: copies keep it.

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
// The doc's own children (docs and files below it), with the viewer's access:
await lm.children.list({kind: "page", where: {name: {contains: "Q3"}}, order_by: "-updated_at", limit: 50})
// → [{id, name, kind: "doc"|"file"|"link", code (null: a folder), size, content_type, created_at, updated_at, created_by, ...}]
// kind: "doc", "page", "folder", "file", "link" or a list; where/order_by as in query_records, on these fields
lm.children.subscribe((kids) => render(kids), {kind: "file"})   // now and whenever a child is added, renamed, moved or deleted
await lm.children.create({name: "Sound check", template: "<doc id>"})   // a child doc (a folder without template); editors
await lm.children.upload({accept: "image"})   // the person chooses files; they are uploaded into this doc
lm.children.open(id)                // the host opens the child (a page, a folder, or a file in the viewer)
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
- `create {kind: "folder" | "space", ...}`; a folder is a doc without code
  and can be given a page later (`publish_doc_code`).

Always end with the link (`web_url`) to what you made or changed.
