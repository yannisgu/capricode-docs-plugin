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
   Entries with `type` (the built-in ones, and the types of packages
   installed in the folder) make a **doc of a type**: `create {kind: "doc",
   folder, name, type: "<type>", package: "<package>"}` (as the entry's `use`
   says). Such a doc runs its package's code and moves with the package's new
   versions; `get` shows its `type`.
2. Otherwise write the code yourself: a folder of plain files with an
   `index.html` (no build step, no bundler). Keep it to a few files:
   `index.html`, `app.js`, `style.css`.
3. **Preview before you publish**: `preview_doc {files, data}` (or
   `{doc, edits}` for a change) returns a link that works without a login for
   an hour, plus `warnings`. Fix every warning. Then `check_doc {preview_id}`:
   the service loads the page in its browser and returns its console
   `errors` (exceptions, failed loads, blocked scripts) and `warnings`, with
   file and line; fix them and check again until `ok`. Open the link in a
   browser if you have one (screenshots); otherwise give it to the person to
   look at. Change it with `preview_doc {preview_id, edits}`: same link.
4. Create or publish: `create {kind: "doc", folder, name, icon, files, data}`
   for a new doc, `publish_doc_code {doc, preview_id}` to publish exactly what
   was previewed; `check_doc {doc}` once more on the real data. Give the
   person the `web_url`.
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
- Docs that only the company should see, below something shared wider (a
  project's quotes and invoices while the project is shared with
  freelancers): `doc.json` `{"restricted": "members"}`. Each doc made with
  that code starts restricted: the space's members (people added to the
  space itself) and its maker keep access, people shared in only on a
  folder above don't. `"restricted": true` keeps out the members too (only
  people added to the doc, and the space owners). It applies when the doc
  is made; an existing doc is restricted in its Share dialog (or `PUT
  /api/nodes/{id}/restricted {"restricted": true, "members": true}`). Pages
  that list such docs (a ledger) need a grant on the space to reach them.
- Entries people make for themselves but others mustn't see (time logged by
  a freelancer): a template with `{"listed": false, "restricted": "members"}`
  and a doc function with `runAs: "doc"` that makes the entry from it
  (`lm.create`; the doc reaches the template, the person needn't). The
  caller is the new doc's maker and keeps it: members see every entry, each
  freelancer only their own. `ctx.caller` (`{id, name}`) says who called.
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

The page runs in a sandboxed frame: its own opaque origin, **no cookies, no
storage, and no network but the media URLs it is given** (`fetch` of the URLs
`lm.files` gives: a file's text or JSON, a rendition's data; never the API). Everything goes through `window.lm`, injected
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
await lm.db.batch([{op: "delete", collection: "lines", id}, {op: "update", collection: "groups", id: g, data: {n: 2}}])
                                    // several writes, any collections: one change, all or none, one undo step (1–500)
await lm.rename("Sony FX6")          // this doc's name and title (tree, search, links); no / or \, free in its folder
// record: {id, collection, data: {...}, createdAt, updatedAt, createdBy: {name}, updatedBy: {name}}
lm.refs.logo.url                    // references: {key: {url, thumbnail_url, preview_url, download_url, name, kind, content_type, missing, children}}
lm.refs.subscribe((refs) => …)      // now and when a reference or the file behind it changes
// <img data-lm-ref="logo">            the runtime sets src (also video, audio, source), live
// <video data-lm-ref="clip" data-lm-ref-thumbnail="clip">   poster from the thumbnail
// .hero { background-image: var(--ref-logo) }               CSS: --ref-<key>, --ref-<key>-thumbnail
await lm.files.url("logo")          // the same permanent URL; {what: "thumbnail" | "preview" | "download", child}
await lm.files.list("photos")       // files in a referenced folder, each with url, thumbnail_url
await lm.files.rendition("clip", "preview", {wait: true})   // → {status: "ready"|"making"|"none"|"failed", url, meta, data, stale, remaking}; wait: until made or remade
                                    // well-known: "media" (data: duration, width, height, codecs), "thumbnail",
                                    // "preview" (H.264 ≤720p, a key frame every second: seek to frames), "peaks" (audio);
                                    // another name: this doc's own job output with to: "rendition" (other keys: its options)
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
await lm.children.upload({accept: "video/*", into: folderId, files})   // into a folder below the doc; files the person dropped,
                                               // pasted or chose on the page: no dialog. Call it in that drop/paste/change
                                               // handler (within 10 s; made-up Files are refused); accept applies to them
await lm.files.add(folderId, {key: "assets"})   // a reference to a node below the doc (a folder it made), for lm.files.list/rendition;
                                               // nothing restricted from the doc down to it (everyone who sees the doc sees it)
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
// A part with its own Comment (your selection bar, a block menu): data-lm-comment-ui="badges" on it
// keeps only the badges there, so there's one Comment button, not two (<cdoc-text> does this itself)
lm.comments.available                          // false where the viewer can't comment (view link, published page)
// Comments on a file the doc references (a render to review, a clip), as the viewer ∩ the doc:
const c = lm.comments.of("render")             // also lm.comments.of("stills", {child: fileId}) for a file in a referenced folder
c.subscribe((threads) => …)                    // [{id, body, by, anchor: {kind: "time", t, t_end?} | …, resolved, replies: […]}]
await c.add({body: "Logo too late", t: 12.5})  // at a time of a video or audio file (t_end for a range)
await c.reply(threadId, "Fixed in v4"); await c.resolve(threadId)
// Writes are the person's, shown "<Name> via <this doc>": only in the handler of their own click or key
// press (a Post button, Enter), else refused; one person mentioned at most, no groups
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
// Outputs (what the doc makes of itself): declare them in doc.json, see "Outputs and views" below.
// The doc's ⋯ menu offers "Export as …" (download, or a new file next to the doc). Don't add buttons of your own.
lm.export.on("csv", async () => new Blob([csvText], {type: "text/csv"}))   // made by the page: Blob, string or {data, name?, type?}
lm.export.on("pdf", () => { buildPages(); return () => removePages(); })  // a PDF of the page: optional; pages for
                                               // @media print (@page size, one element per page); <html
                                               // data-lm-render="print"> and the light theme while it prints
```

Rules (`warnings` point them out):

- No `fetch`, `XMLHttpRequest`, `WebSocket`, `localStorage`,
  `sessionStorage`, `indexedDB`, cookies. State that matters goes into
  `lm.db`; view state (current slide, filters) stays in memory.
- Scripts and styles only from the doc's own files, the service's `/ui/`
  (cdoc, below) or cdnjs.cloudflare.com, cdn.jsdelivr.net, unpkg.com (exact
  versions), fonts from Google Fonts.
  ES modules: `import x from "https://cdn.jsdelivr.net/npm/x@1.2.3/+esm"`.
- Code shared between docs lives in packages (`<owner>/<name>`, owner a
  space's handle or `capricode`): `import { x } from
  "pkg:acme/kit/lib/kit.js"` (`@main` implied; `pkg:acme/kit@beta/…` a
  branch, `pkg:acme/kit@1a2b3c4/…` a commit), also in `src`/`href` and CSS
  `url()`. Publishing pins each import in the code's `code.lock` (don't edit
  it); a later publish keeps the pinned commits, `publish_doc_code
  {update_imports: true}` moves branch imports to the newest commit. An
  import that names no package you can read, or no file, refuses the publish
  (`import_unresolved`): fix the address, don't copy the package's code in.
- A package can declare **doc types**: `package.json` `{"name", "title",
  "types": {"<type>": {"title", "description", "icon", "menu"}}}` and a folder
  `types/<type>/` per type (a doc's code, plus an optional `seed.json` with its
  first records); shared files elsewhere in the package (`lib/kit.js`) are
  imported by relative paths (`../../lib/kit.js`). `packages {in: folder}`
  lists what is installed in a folder (nearest first; `capricode/docs`
  everywhere), `packages {in, install: "<owner>/<name>"}` installs one (its
  types appear in the New menu there). Docs of a type move with each new
  commit of the package (another space's package: after `packages
  {installation, approve: true}`); `packages {doc, keep: true}` holds one at
  its version, `{doc, commit}` rolls it back. Changing a doc of a type with
  `publish_doc_code` gives it changes of its own (merged with the type's
  later versions); to change the type for every doc, publish the package.
  A type's docs reach what a **type grant** gives them (instead of a grant
  per doc): `share {id: node, type: "<type>", role}` (the nearest
  installation applying at the node, or `installation`), e.g. a website's
  pages reading the site doc above them. They have it while they run the
  type's code unchanged and whoever published that version sees the node
  too: a doc with code of its own, or a version published by someone
  without that access, reaches nothing through it. A type's page makes
  docs of a type with `lm.create({parent, name, type: "<type>", fields,
  data})` (the nearest installation applying at `parent` that has it).
- A package can also hold **file handlers** (what makes the thumbnails,
  previews, media info and peaks of files): `package.json` `"handlers":
  {"<name>": "handlers/<name>"}`, each folder with a `handler.json`
  (`match` types/extensions, `renditions` → job outputs, `on_upload`,
  `settings.schema`; see API.md § Renditions). Installed in a folder, a
  handler applies to the files below (the nearest wins; the built-in Media
  handler of `capricode/docs` everywhere else). Change how previews are made
  for a folder with `packages {installation, settings: {handlers: {media:
  {height: 1080}}}}` (or `packages {in, install: "capricode/docs",
  settings}` there); `packages {in, remake: true}` remakes them all below.
- A handler can **show** files too: `"viewer": "viewer.html"` in its
  `handler.json`, a page of its folder that runs in the doc sandbox inside
  the file viewer for the files it matches (the nearest handler with a
  viewer opens them; "Open with" lists the others and the built-in viewer).
  It gets the file as `lm.file` (`name`, `type`, `size`, `url` for
  `<video>`/`<img>`, `media`, `await lm.file.read(start, end)` bytes,
  `await lm.file.text()`, `lm.file.rendition("preview")`), nothing else and
  no writes. A handler may be a viewer alone (no `renditions`). Example: the
  built-in Subtitles viewer (`.srt`, `.vtt`) in
  `packages/capricode-docs/handlers/subtitles/`.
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
  (check `document.getSelection().isCollapsed`). Where the viewer can't
  comment (view link, published page) the runtime draws none of this; show
  your own comment buttons only when `lm.comments.available`.
  Comments on referenced files (`lm.comments.of(key)`) are the files' own
  threads (the file viewer shows them too); on video and audio they take a
  time (`t`, `t_end` in seconds): show them as marks on your timeline.
- Make it work at phone width and in dark mode
  (`document.documentElement.dataset.theme` is "light" or "dark").

**Outputs and views** (`doc.json`). One rule for names: `x.html` is a page
of the code (a browser, `window.lm`), `x.js` a module (runs on the service:
no DOM, relative imports of the code's own files only; an output module may
read with `lm.query(q)` and `lm.doc(id)`, synchronous, as the viewer ∩ the
doc, like functions), a name without an extension an output.

```json
{"outputs": {"csv": {"from": "csv.js", "label": "CSV"},
             "pdf": {"label": "PDF", "type": "application/pdf"},
             "web": {"from": "site.js", "label": "Website"}},
 "views": {"editor": "editor.html", "viewer": "web"}}
```

- An output `from` a module: `export default function (doc, options, urls)`
  returns a string, bytes, `{data, type?, name?}`, or an object of
  `/`-paths to those (a site: `"/"`, `"/about"`, `"/404"`). `doc` is
  `{id, name, title, fields, collections: {name: [{id, data}]}, refs: {key:
  {url, name, type, …}}, children: [{id, name, title, fields}], today, now,
  timezone}` (the same as formulas and functions get). With
  `"children": "tree"` on the output (`{"from": "site.js", "children":
  "tree"}`) every doc below comes with its records, references and own
  `children` (at most 500 docs, 8 levels): a site whose pages are docs
  (each page its own doc with its own editor, nested like the addresses),
  published together with everything below (afterwards each page can be
  published alone from its Web panel, the others staying as they are on
  the web; a new page is a draft until published); link pages with
  `urls.base + "/about"`, the code's files (CSS, images) with `urls.assets +
  "/site.css"`. Made on the service, the same for everyone; check it with
  `preview_doc` (each module output comes with a `url`).
- An output with `type` application/pdf or image/png and no `from` is the
  page rendered (`lm.export.on` optional); without `from` and another type,
  the page's `lm.export.on(name, …)` makes it.
- `views`: what editors and viewers (also share links and the published
  page) see; a page or an output's name; default `index.html`. Use it when
  editing and showing differ: an editor page that writes records (a
  WYSIWYG of blocks, a form) and a module that renders the result. A doc
  whose viewers see an output is published as that output: plain pages at
  `/w/<address>/`, `/w/<address>/about`, its `/404`.
- Websites of several pages: load the **capricode-websites** skill (the
  built-in Website template, its records and blocks, your own site from a
  module, publishing).
- `export_doc {doc, output, save_to?}` makes one on the service.
- **Feed links** (a calendar to subscribe to, an RSS feed): a module output
  (`{"ics": {"from": "ics.js", "type": "text/calendar", "ext": "ics"}}`)
  that reads what it shows with `lm.query` (only for a person's own view,
  export or feed link; published pages, previews and share links get the
  doc input only: `lm.query` throws there) and takes its filters as
  `options`. A button on the page gets the viewer's lasting link with
  `await lm.feeds.link("ics", {options, label})` (only in the click's
  handler) → `{url, webcal, …}`: show it with Copy and, for calendars, an
  `<a href=webcal>` "Open in calendar app"; list and revoke with
  `lm.feeds.list()` / `lm.feeds.revoke(id)`. Every fetch makes the output
  again (kept a minute) as that person ∩ the doc. iCal: CRLF, lines folded
  at 75 octets, `,` `;` `\` and newlines escaped, all-day
  `DTSTART;VALUE=DATE` with `DTEND` the day after, a stable `UID` per
  event, `DTSTAMP` in UTC.
- **Job outputs** (long work: video, transcription, big files) run in a
  container on a worker, minutes to hours, and their results become **new
  files** (never replacing one; a name that exists gets " (1)"):
  `{"outputs": {"proxy": {"label": "Proxy", "prepare": "jobs/proxy.js",
  "run": "jobs/proxy.sh", "runtime": "2027.1"}}}`. `runtime` is the general
  image (Debian, ffmpeg, Node, Python 3; `run` by extension .js/.py/.sh), or
  `"image": "repo@sha256:…"` (pinned by digest, tags refused). `prepare`
  (a module, 2 s, on the service) gets `(doc, options)` and returns the
  request: `{size: "small"|"medium"|"large"|"xlarge", timeout: "2h",
  estimate: {seconds}, inputs: {name: {ref: "<reference key or file id>",
  read: "stream"|"copy"}}, outputs: {name: {to: "files"|"doc", name:
  "clip.mp4", folder?: "<folder id>"|"parent"|"self", write:
  "copy"|"stream", max: "2GB"}}, args}` (args ≤ 16 MB). Inputs must be
  viewable by whoever starts it through the doc; result folders need editor
  access of that person ∩ the doc (default folder: the doc's, which needs a
  grant to the doc: `share` the folder with the doc as editor; `to: "doc"`
  or folder `"self"` never does). The container has no network
  but `$LM_IO` (`http://io`): it reads `/job/job.json` (args, inputs,
  outputs with their `url`/`path`), `/in/<name>` (copy) or `GET
  $LM_IO/in/<name>` with Range (stream), writes `/out/<name>` (copy) or
  `PUT $LM_IO/out/<name>` (stream), may `POST $LM_IO/out/<name>/done` to
  have a file made at once and `POST $LM_IO/progress {"done": 0.4,
  "message"}`; `/work` is scratch, the rest read-only. Exit 0: done; else
  failed with the end of stderr. Start it with `export_doc`, the ⋯ menu,
  `lm.jobs.start(output, options)` (a page or `functions.js`); follow with
  `lm.jobs.subscribe(cb)` / `lm.jobs.list()`, stop with `lm.jobs.cancel(id)`;
  whoever started it gets a notification when it ends.
- **Renditions** (a file made of one file, kept with it, not a new file in
  a folder: a proxy, a waveform, a transcript): a job output whose prepare
  returns `outputs: {proxy: {to: "rendition", of: "src", name:
  "proxy.mp4"}}` with `inputs: {src: {ref: options.source.ref}}`; ask with
  `lm.files.rendition("clip", "proxy", {height: 540})` (the options reach
  prepare; `source` is added). One per file version and doc, readable only
  through the doc; asked again with the same options it is kept, with other
  options remade (the old one is served meanwhile); export `stale(r, now)`
  from the prepare module to decide yourself (`false`, `"on_use"`,
  `"now"`). The job may report metadata: `POST $LM_IO/out/<name>/meta
  {"height": 540}` (in `r.meta`). Prefer the well-known `preview`,
  `thumbnail`, `media` and `peaks` of every video and audio file when they
  fit.

**UI: use cdoc before writing your own widgets.** The service serves a
UI package for doc pages at `/ui/<version>/` (root-relative, exact version;
the current one is 1.4.0). It looks like the app (Schibsted Grotesk, the
app's colours, light and dark, 44px targets on phones):

```html
<link rel="stylesheet" href="/ui/1.4.0/cdoc.css">
<script type="module" src="/ui/1.4.0/cdoc.js"></script>
<body class="cdoc">   <!-- base styles; without it only the cdoc- classes apply -->
```

- CSS first, all classes prefixed `cdoc-`: `cdoc-btn` (`primary`, `ghost`,
  `small`), `cdoc-field` (label + native input/select/textarea), checkbox,
  radio, `cdoc-switch`, `cdoc-seg`, `cdoc-tabs`, `cdoc-table` in
  `cdoc-table-wrap` (`.num` for amounts), `cdoc-pill` (ok, warn, bad),
  `cdoc-chip`, `cdoc-avatar`, `cdoc-kpis`, `cdoc-card`, `cdoc-facts`,
  `cdoc-stack`/`cdoc-inline`/`cdoc-cols`, `cdoc-board`, `cdoc-notice`,
  `cdoc-empty`; native `<dialog class="cdoc-dialog">` (a bottom sheet on
  phones), `popover` menus, `<details>`.
- Three components, only where CSS can't do it:
  `<cdoc-combobox multiple creatable placeholder="…">` (`el.options = [{value,
  label, hint?, group?}]`, set again when the data changes; or `el.search =
  async (q, {signal}) => options` for big lists; `el.value`; event
  `cdoc-change` with `detail.value`). Picking from docs (people, items,
  projects: big collections are a doc per item, not one list in records)
  is `import { bindQuery } from "/ui/1.4.0/lm.js"; bindQuery(el, {query:
  {where: {"fields.type": "equipment"}}, searchIn: ["title",
  "fields.number"], option: (d) => ({value: d.id, label: d.title, hint:
  d.fields.number})})`: it searches `lm.query` as the viewer types (every
  word, case and accents ignored, best first), pages, and labels values
  chosen before; `<cdoc-date-range>` (`value {start,
  end}` ISO dates, `single`), and `<cdoc-text>`: rich text in blocks (lists, to-dos, pictures, tables) like a
  Note, one record per block in a collection of your doc:
  `import { bindText } from "/ui/1.4.0/lm.js"; bindText(el, "notes",
  {editable: () => lm.canEdit})`. It shows other people's carets and
  selections (through `lm.presence`, under the key `cdocText`); a page that
  also puts its own things in presence uses `setPresence(key, value)` from
  the same `lm.js` instead of `lm.presence.set`, so neither overwrites the
  other.
- A bar of your own by selected text (formatting, actions): `import {
  selectionBar } from "/ui/1.4.0/cdoc.js"; selectionBar(el, {show: (range) =>
  …})` places it like `<cdoc-text>`'s bubble (once the selection is made,
  above it, steady; `show` returns false to hide it). Don't position one by
  hand on every selectionchange.
- From a classic (non-module) script, import with an absolute URL:
  `import(new URL("/ui/1.4.0/lm.js", document.baseURI).href)` (the frame's
  base is opaque).
- Types: `// @ts-check` and `/// <reference types="/ui/1.4.0/cdoc.d.ts" />`;
  the runtime's are at `/ui/lm.d.ts`. Components warn in the console about
  unknown attributes and wrong values: run `check_doc` after publishing.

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
Serif 4, IBM Plex Mono, JetBrains Mono. The deck is a doc of the built-in
type, so it gets its improvements.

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
