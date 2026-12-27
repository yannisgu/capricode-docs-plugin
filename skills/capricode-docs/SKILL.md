---
name: capricode-docs
description: Create, change and share live documents (presentations, dashboards, trackers, run sheets, visual one-pagers) and files in Capricode Docs with its MCP tools. Use when the user wants a doc, deck or file made, updated or shared in Capricode Docs, or wants data in one of their docs read or changed.
---

# Capricode Docs

Capricode Docs keeps **files** and **live documents** inside spaces (a
personal one per person, company spaces with members). A live doc is a small
web page (the **code**) with a shared realtime database (the **data**) and
**references** to files. Everyone who opens a doc sees changes by others at
once.

**There are no separate folders: any doc can have children** (files, docs).
A doc without code is a **folder** (the tools say `"kind": "folder"`); a doc
with code is simply a **doc** (in filters `"kind": "page"`; people only see
docs and folders, so say "doc", never "page"). A doc with children is how a
project, a client or an event is kept: the doc is the overview, its children
are its tasks, notes and files, and sharing the doc shares everything below
it. The web app has no editor: people make docs from templates or ask you.

Use the connector's tools; they act as the signed-in person, with their access.

## Find where things are

- `list` without arguments shows the person's spaces. `list {in: "/Personal"}`
  (a path or an id) shows a folder. `list {q: "budget"}` searches by name.
  `list {templates: true}` shows the doc templates; `list {shared: true}` what
  others shared with the person.
- `get {id}` reads a file (with a download link, text inline when small) or a
  doc (its code files with links and inline text, its data, its references,
  its children). `list {in}` works on any doc: a folder's or a doc's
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
4. Create or publish: `create {kind: "doc", folder, name, icon, files, data}`
   for a new doc, `publish_doc_code {doc, preview_id}` to publish exactly what
   was previewed. Give the person the `web_url`.
5. **Give it an icon**: every doc and folder you create gets an `icon` that
   fits what it is, so people find it at a glance in lists and the path. One
   emoji (🧾 invoice, 📋 tasks, 🗓️ schedule, 📊 dashboard, 🎬 production,
   📝 notes) or one of the app's symbols (`doc`, `presentation`, `table`,
   `list`, `clock`, `users` …). Pass it to `create`, or set it later with
   `update {id, icon}` (`null`: back to the template's icon).

Big code from a sandbox (Claude's code execution): `create_upload {kind:
"code"}` gives a one-time URL; zip the folder and send it with
`curl -fsS -T doc.zip '<url>'`, then pass the `upload_id` to `create`,
`preview_doc` or `publish_doc_code`. If the sandbox can't reach the service,
send the files inline instead.

## Docs with children

- Children go into any doc: `create {kind: "doc" | "file" | "folder", folder:
  "<the doc's id>", ...}` (`folder` names the parent, folder or doc).
- A folder can become a doc and back without touching its children:
  `publish_doc_code {doc, files}` (or `{doc, template: "<id>"}`) gives it
  code; `publish_doc_code {doc, remove_code: true}` makes it a folder again.
- The doc's code lists and changes its own children with `lm.children`
  (below): a project doc that shows its tasks as a board, a meeting-notes
  doc that lists its notes, newest first.
- In the sync clients (Finder, Windows drive) docs show as folders. A doc
  whose children come and go (a task, a note) shouldn't become an empty
  folder there until it has a child: put a `doc.json` next to `index.html`
  with `{"sync": "with-children"}`. Without it (or with `"always"`) a doc
  always shows as a folder. A doc that ever had a child stays a folder.
- Docs that only make sense on their parent's page (one per person booked
  on a project, one per line of a list) can stay out of the tree and the
  file systems: `doc.json` `{"listed": false}`. The parent's code still
  finds them (`lm.children`, `lm.query`), they open by link and search finds
  them (`"searchable": false` hides them there too). `list` shows them
  marked `listed: false`. Add `"copy": false` so a project made from another
  one doesn't take them along (bookings, entries, anything tied to the
  original). Prefer one such doc per thing over a big array in a formula
  field when other docs need to look it up across the space.
- A whole structure can be a template: a project doc with a Tasks doc
  (its code shows its children as a board) and a Meeting notes folder.
  Making a doc from it copies the child docs too (up to 200 docs, 5 levels;
  code, records, references; files stay with the template). Children added
  to the template later don't reach existing copies; code updates do. A
  board that makes children from a template (`lm.children.create({name,
  template})`) can keep that template's id in a record: copies keep it.

- Docs read each other through **fields** (top-level values of a doc,
  indexed): a project list shows each project's status and customer, a
  dashboard sums every invoice in the space. Values that follow from the
  doc's data (totals, counts) are formula fields: functions in the code's
  `formulas.js`, run by the service after changes. `lm.fields`, `lm.query`,
  formulas: reference/data-and-records.md (Fields).

- Things that should happen by themselves (a reminder when an invoice is
  overdue, a weekly digest, a number given on a button press) are
  **functions** in the code's `functions.js`: triggers `when` a condition
  becomes true, `later`, `schedule`, `change`, `call`; they run on the
  server as the doc, can notify people and set fields. Try them with
  `doc_functions {doc, dry_run}`; call them with `call_doc_function`:
  reference/functions.md.

## Change a doc

- Small code changes: `get {id}` for the current files, then
  `publish_doc_code {doc, edits: [{path, old_str, new_str}], parent: code_head}`
  (each `old_str` copied exactly, occurring once) or preview first with the
  same edits (`preview_doc` answers its `parent`). `mode: "patch"` with
  `files` replaces only those files.
- Always pass `parent` (`code_head` from `get`): if someone published in
  between, the call fails with a 409 and the new head instead of overwriting
  their change. Then `get` again, redo your change on the new code, publish
  with the new parent. Replacing the whole code (`files` without `mode:
  "patch"`, an upload, a preview made without the doc) is refused without
  `parent`; a failed publish changes nothing.
- Every publish is a commit with your note: `doc_code_log {doc}` lists them,
  `doc_code_diff {doc, from, to}` shows what changed, `revert_doc_code {doc,
  to, parent}` brings earlier code back as a new commit (nothing is lost).
- A doc that other docs follow is a **template**: publishing its code updates
  all of them. The tools ask for `confirm: true` then; say so to the person
  first. Followers without changes of their own simply take the new code; a
  follower's own changes are kept: its files are merged with the new
  template code, file by file. `publish_doc_code {..., dry_run: true}` shows
  which followers would conflict (the same lines changed on both sides, or
  a file deleted on one side and changed on the other).
- A follower with conflicts keeps running its code; the update waits (one
  per doc: a newer template update replaces it). `get` shows it as
  `template_update`; `update_from_template {doc}` shows the state
  (`up_to_date`, `behind`, `conflict`, `failed`) and takes the template's
  current code now. To resolve: `resolve_doc_code_conflict {doc}` returns the
  conflicted files with markers (`<<<<<<<` the doc's side, `|||||||` the old
  template, `=======`, the new template `>>>>>>>`); write each file as it
  should be, without markers, and send it: `resolve_doc_code_conflict {doc,
  files, mode: "patch"}` (it publishes on the doc's head with the template's
  update recorded; markers left in a file are refused).
  Ask the person when it isn't clear which side should win.
- A change made in a follower that the template should have:
  `give_back_doc_code {doc}` makes a preview of the template with it; whoever
  can edit the template publishes that preview (`publish_doc_code {doc:
  template, preview_id, parent}`).
- Data: `query_records {doc, collection, where, order_by}` to read,
  `write_records {doc, ops: [{op: "add"|"set"|"update"|"delete", collection, id, data}]}`
  to change (all or none). Open viewers see writes at once. Prefer data
  changes over code changes for content (a new slide, a new row).

## Writing the code

The page runs in a sandboxed frame: its own opaque origin, **no network, no
cookies, no storage**. Everything goes through `window.lm`, injected
before your scripts run. **A doc's code reaches only its own doc, the docs
below it and what it references**, whoever opens it; `lm.query` over the
space or the parent, `lm.fields.set({doc})` and `lm.create({parent})`
elsewhere need the doc to be given access (share the space or folder with the
doc: `POST /api/nodes/{id}/access {"doc", "role"}`), else they fail with
404/403. Give access to a template, not to each doc made from it: docs that
follow it reach the same while they run its code unchanged. Changing a doc's code needs at least the access the doc has: when
`publish_doc_code` says the code reaches places you can't see, propose it
instead (`propose_doc_code {doc, preview_id, note}`); someone who sees them
reviews it (`doc_proposals`) and accepts or declines it
(`decide_doc_proposal`). A preview reads real docs as you ∩ the doc
(`lm.query`, `lm.children`); its writes stay in the copy. Starting docs from
a registered template works from any doc's code.

```js
await lm.ready                      // then lm.user {name, email}, lm.doc {id, title, name}, lm.canEdit
const items = lm.db.collection("items")
items.subscribe((recs) => render(recs))   // now and after every change, also by others
await items.add({title: "Line check"})     // → id
await items.set(id, {...}); await items.update(id, {done: true}); await items.delete(id)
await items.list(); await items.get(id)
// record: {id, collection, data: {...}, createdAt, updatedAt, createdBy: {name}, updatedBy: {name}}
lm.refs.logo.url                    // references: {key: {url, thumbnail_url, preview_url, download_url, name, kind, content_type, missing, children}}
lm.refs.subscribe((refs) => …)      // now and when a reference or the file behind it changes
// <img data-lm-ref="logo">            the runtime sets src (also video, audio, source), live
// <video data-lm-ref="clip" data-lm-ref-thumbnail="clip">   poster from the thumbnail
// .hero { background-image: var(--ref-logo) }               CSS: --ref-<key>, --ref-<key>-thumbnail
await lm.files.url("logo")          // the same permanent URL; {what: "thumbnail" | "preview" | "download", child}
await lm.files.list("photos")       // files in a referenced folder, each with url, thumbnail_url
await lm.files.pick({accept: "image"})   // the person chooses a file → {key, ref} or null
lm.ui.toast("Saved")
// Phones: while the person types, lm.ui.writing(true) hides the host's top bar (false: back);
// a toolbar while writing: position: fixed; top: var(--lm-viewport-top, 0px) (iOS covers the area above the keyboard)
// (lm.ui.viewport {top, bottom}, lm.ui.onViewport(cb)); with a ✓ that ends write mode
// The doc's own children (docs and files below it), with the viewer's access:
await lm.children.list({kind: "page", where: {name: {contains: "Q3"}}, order_by: "-updated_at", limit: 50})
// → [{id, name, kind: "doc"|"file"|"link", code (null: a folder), size, content_type, created_at, updated_at, created_by, ...}]
// kind: "doc", "page", "folder", "file", "link" or a list; where/order_by as in query_records, on these fields
lm.children.subscribe((kids) => render(kids), {kind: "file"})   // now and whenever a child is added, renamed, moved or deleted
await lm.children.create({name: "Sound check", template: "<doc id>"})   // a child doc (a folder without template); editors
await lm.children.upload({accept: "image"})   // the person chooses files; they are uploaded into this doc
lm.children.open(id)                // the host opens the child (a doc, a folder, or a file in the viewer)
// Comments: the host page shows and writes them (a side panel); the doc marks what its elements show.
<h2 data-lm-comment="slides/${id}/title">      // this element shows field "title" of record slides/<id>
<section data-lm-comment="#intro">             // or a key of your own
lm.comments.attach(el, {record: ["slides", id, "title"]})   // the same from code
lm.comments.onAnchor(({record, anchor}) => goTo(record))   // a thread's place was clicked: show it
lm.comments.count({record: ["slides", id]})    // open threads on that record (any field)
lm.comments.open({record: ["slides", id], quote: title})   // the panel at that place
lm.comments.subscribe((threads) => …)          // [{id, anchor, quote, resolved, by, excerpt, replies}]
lm.comments.ui({badges: false})                // parts off: badges, hover, select
// Presence: who else has the doc open (the host's bar shows their faces) and what each is on.
// The doc decides what "on" means and shows it (e.g. a frame in their colour round a cell).
lm.presence.set({cell: "B3"})                  // what this viewer is on (any JSON, max 2 KB); null: nothing
lm.presence.subscribe((people) => draw(people)) // others, one per tab: [{id, name, color, state, user, mine}]
lm.presence.list(), lm.presence.me            // me: {id, name, color}; mine: the viewer's own other tabs
lm.presence.onFollow((person) => show(person)) // the viewer follows someone (their face in the bar): bring their
                                               // state into view, now and as they move; null: stopped. Faces can
                                               // be followed only in docs that call this.
// Undo: the host takes back the viewer's own writes (records, lm.fields.set), never others'. Ctrl+Z,
// Ctrl+Shift+Z, Ctrl+Y and the bar's buttons work without code; writes made in one go are one step.
// Don't build your own undo stack; preventDefault on the key only if the doc must handle it itself.
await lm.undo.group(async () => { … }, {label: "deleting a slide"})   // its writes (also after awaits): one step
lm.undo.onApply(({redo, label, places}) => show(places[0]))   // after an undo/redo: places [{collection, id} | {fields}]
lm.undo.subscribe(({canUndo, canRedo, undo, redo}) => …)      // for buttons of the doc's own; lm.undo(), lm.redo()
// Exports: declare them in doc.json {"exports": [{"id": "pdf", "label": "PDF", "kind": "print"},
// {"id": "csv", "label": "CSV", "kind": "file", "type": "text/csv", "ext": "csv"}]}; the doc's ⋯ menu
// offers "Export as PDF"/"Export as CSV…" (download, or a new file next to the doc). Don't add buttons of your own.
// The tool export_doc {doc, export, save_to?} renders one on the service (the same handlers, read-only data).
lm.export.on("csv", async () => new Blob([csvText], {type: "text/csv"}))   // "file": Blob, string or {data, name?, type?}
lm.export.on("pdf", () => { buildPages(); return () => removePages(); })  // "print": optional; pages for @media print
                                               // (@page size, one element per page); <html data-lm-render="print">
                                               // and the light theme while it prints
```

Rules (`warnings` point them out):

- No `fetch`, `XMLHttpRequest`, `WebSocket`, `localStorage`,
  `sessionStorage`, `indexedDB`, cookies. State that matters goes into
  `lm.db`; view state (current slide, filters) stays in memory.
- Scripts and styles only from the doc's own files or cdnjs.cloudflare.com,
  cdn.jsdelivr.net, unpkg.com (exact versions), fonts from Google Fonts.
  ES modules: `import x from "https://cdn.jsdelivr.net/npm/x@1.2.3/+esm"`.
- Images and media: put the file in Capricode Docs, reference it
  (`add_ref {doc, node, key: "logo"}`), then use `<img data-lm-ref="logo">`,
  `background-image: var(--ref-logo)` or `lm.refs.logo.url`: permanent URLs,
  ready right after `lm.ready`, no awaiting, updated live when the file gets a
  new version. Keys in CSS names: characters other than letters, digits, `_`
  and `-` become `-` (`team.photo` → `var(--ref-team-photo)`). Assets that
  belong to the code (icons, fonts, a background texture) go in the bundle
  instead. Images from other websites are blocked.
- Render from `subscribe` callbacks, not once at start: data changes while
  the page is open. Respect `lm.canEdit` (viewers can't write).
- Data design: one collection per kind of thing ("slides", "cues",
  "tasks"), one record per item, an `order` field for ordering. Small
  records; no big blobs in data.
- Comments: people can comment on the doc as a whole from the host's bar,
  and on what your code marks, nothing else. Put
  `data-lm-comment="<collection>/<id>/<field>"` on every element that shows
  a field of a record (titles, paragraphs, lists, notes, images; not on
  thumbnails or copies). Marked elements get a badge with their open
  threads, a comment button on hover, and "Comment" next to text selected in
  them (the selection becomes the thread's quote). Comments stay with the
  record and field through re-rendering and edits. Handle
  `lm.comments.onAnchor` to bring the record into view (go to its slide,
  open its tab or row); the runtime then scrolls to the element and flashes
  it. A click that ends a text selection shouldn't trigger navigation
  (check `document.getSelection().isCollapsed`).
- Make it work at phone width and in dark mode
  (`document.documentElement.dataset.theme` is "light" or "dark").

`examples/presentation/` in this skill is a complete doc (slides as records,
present mode, images through references): copy its patterns.

**Tables and calculations: the built-in Sheet template** (`"builtin": true`,
title "Sheet") is a spreadsheet with Excel-like formulas. Cells are records:
`cells/<sheet>.<A1>` (e.g. `cells/s1.B4`) with `v`, the input as typed
(`"12"`, `"=SUM(B2:B9)"`, `"=VLOOKUP(A2,Rates!A:B,2,FALSE)"`), and optional
`b`, `i`, `al` (left | center | right), `fmt` (number | integer | percent |
chf | eur | usd | date | datetime | text); tabs are `sheets/<id>` (`name`,
`order`, `rows`, `cols`). Values are computed in the doc, not stored: write
inputs with `write_records`, check results with `preview_doc` or the doc.

**Decks: start from the built-in Presentation template** (in every space:
`list {templates: true}`, `"builtin": true`), `create {kind: "doc", folder,
name, template: <its id>}`, then replace its sample slides with records
(`slides/<id>`: `order`, `layout` title | statement | bullets | split |
image, `kicker`, `title`, `subtitle`, `bullets` ["**bold** rest", …],
`image` (a reference key), `note`). Every element of a slide can be placed
and styled, no code needed: on a slide `boxes: {<item>: {x, y, w, h}}` (in %
of the slide) and `style: {<item>: {size, weight, font, color, background,
align, valign, italic, uppercase, shadow, tracking, leading, spacing,
bullet, padding, radius, opacity, fit, z, hidden}}` (sizes in % of the
slide's width; colors "text" | "muted" | "accent" | "background" |
"surface" | "scrim" or CSS); items `slide` (background, `image`: a
reference key), `kicker`, `title`, `subtitle`, `bullets`, `image`,
`number`. For the whole deck: `theme/main` `{colors: {background, text,
muted, accent, surface}, fonts: {heading, body}, items: {<item>: style},
boxes: {<layout>: {<item>: box}}}`. Fonts: System, Inter, DM Sans, Manrope,
Space Grotesk, IBM Plex Sans, Archivo, Fraunces, Playfair Display, Source
Serif 4, IBM Plex Mono, JetBrains Mono. The deck keeps following the
template, so it gets its improvements.

**Notes, minutes and other pages of text: start from the built-in Note
template** (`list {templates: true}`, `"builtin": true`, title "Note"), then
write its blocks as records: one per block in `blocks`, `{type, text, order,
indent?, checked?}`; `type` p | h1 | h2 | h3 | bullet | numbered | todo |
quote | callout | code | divider; `text` is inline HTML with b, i, u, s,
code, a, br (plain text for code); `indent` 0–6 nests list items; `order`
sorts. People edit it like a Notion page (`/` menu, Markdown shortcuts).

**Brainstorms, flows, maps and other boards: start from the built-in
Whiteboard template** (`list {templates: true}`, `"builtin": true`, title
"Whiteboard"), then write one record per thing in `items` (board units,
y down, everything in view is fitted at open): `{type: "note", x, y, w: 200,
h: 200, text, color}` sticky notes; `{type: "shape", shape: "rect" |
"ellipse" | "diamond", x, y, w, h, text, color}`; `{type: "text", x, y, w,
h: 40, text, size: 24}`; `{type: "arrow", from: "<item id>", to: "<item
id>", x1, y1, x2, y2, head: "end" | "both" | "none"}` (attached ends follow
their items; give the coordinates too); `z` orders (higher on top). Colors:
yellow, orange, pink, violet, blue, green, gray, ink. Text is plain text.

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
- `share {id, web: true, address?}` publishes a page (a doc with code) on
  the web for anyone, without a login, at `/w/<address>`: a landing page. It's
  a snapshot of the page, its data and referenced files (no child pages);
  later changes stay private until you call it again. `get` shows
  `published` (`url`, `changed`, `forms`, `held_as_spam`, `taken_down`). `share {id, web: false}` unpublishes.
  Publishing the first time needs owner access. Ask before publishing:
  anyone on the internet can see it.
- **Forms on a published page** (sign-ups, contact, bookings): write a
  plain HTML form, no script needed:
  `<form method="post" action="lm:folder/signups" data-lm-folder="Sign-ups">`
  with named inputs (names like `first_name`: letters, digits, `_`;
  `required`, `maxlength`, `type="email" | "number" | "date"`, `min`/`max`,
  `<select>`, radios, checkboxes, `<textarea>`) and `<p data-lm-sent
  hidden>Thanks!</p><p data-lm-error hidden></p>` inside it. Each entry
  becomes a doc (its fields the entry) in the folder Sign-ups below the
  page, made with the first entry; the folder shows a table of entries
  with a CSV download, and the editors are notified of new entries. Entries
  are never published with the page. For checks or answers
  ("fully booked") use `action="lm:<function>"` with a function
  `on: {call: {public: true}}` (reference/functions.md). Optional
  `data-lm-confirm="email"` (an email field) and `data-lm-confirm-text`
  mail the visitor a confirmation. Spam checks and limits are built in;
  suspicious entries wait until an editor releases them (`get {id, held:
  true}` lists them, `update {id, release_entries}` lets them through).
  Forms work on the published page only
  (`share {id, web: true}`): publish again after changing a form. No password
  or file fields (publishing refuses them). Only ask for what the purpose
  needs.
- **Data protection notice**: a page with a form collects personal data, so
  put a short notice next to the form's button, in the page's language: who
  collects it (the person or company the page is for: ask if you don't know),
  what for, how long it's kept, and how to have it deleted (a contact
  address). Ask the person for these facts; don't invent a company, address
  or legal text. If they have a privacy policy, link it.
- `update {id, name | move_to | title | icon | follow}`; `follow: null` stops
  following a template (a fork keeps its code). `delete {id}` moves to the
  trash (restorable for 30 days).
- `create {kind: "folder" | "space", ...}` (a folder with an `icon` too); a folder is a doc without code
  and can be given code later (`publish_doc_code`), which makes it a doc.

Always end with the link (`web_url`) to what you made or changed.
