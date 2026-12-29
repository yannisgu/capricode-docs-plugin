# Data and records

A doc's data is one Automerge document: collections of records. Concurrent
edits merge; the full history is kept (Details → Data history in the web app).

- Collection names: 1–64 of `A-Za-z0-9_-`. Record ids and reference keys:
  1–128 of `A-Za-z0-9_.:-`.
- A record's `data` is a JSON object. `update` merges top-level fields;
  `set` replaces the whole object.
- `query_records` `where`: `{field: value}` for equality, or
  `{field: {eq, ne, gt, gte, lt, lte, in, contains, exists}}`. Fields are
  paths into `data` (`"venue.city"`) or `id`, `createdAt`, `updatedAt`,
  `createdBy`, `updatedBy`. `order_by`: `"order"` or `"-updatedAt"`,
  several comma-separated. `fields` limits what `data` returns.
- `write_records` applies up to 500 writes as one change: all or none.

# References

`add_ref {doc, node, key}` makes a file or folder available to the doc's page
under `key`:

- live (default): follows the file; replacing it updates the doc;
- `pin: true`: that exact version, kept as long as the doc references it;
- a folder: `lm.refs[key].children` (or `lm.files.list(key)`) lists its
  files, each with its `url` and `thumbnail_url`.

In the page every reference has permanent media URLs (`url`,
`thumbnail_url`, `preview_url`, `download_url`): use them directly
(`<img data-lm-ref="key">`, `var(--ref-key)` in CSS, `lm.refs.key.url`).
A pinned reference keeps its URL; a live one gets a new URL when the file
gets a new version, and the page updates by itself.

The doc grants its viewers exactly its references, nothing else of the
folder. A reference to a file in the trash shows as `missing`.

# Templates

A template is a doc that others follow. `create {template}` copies its code,
records and references; the new doc follows it. Publishing code to the
template updates every follower (their data stays theirs). `update {follow:
null}` forks. Templates belong to a space: owners of the space register a doc
in it as a template (`update {template: {title, description}}`); it shows in
the New menu of that space's folders, for everyone who can see it, and in
`list {templates: true}` (with `in`, only that folder's space's).

A template with children brings them: `create {template}` (and
`publish_doc_code {doc, template}` on an existing doc) copies the template's
child docs recursively, each with its code, records and references and
following its counterpart in the template; folders come as folders. Files and
links are never copied (a copied reference still points at the template's
file). At most 200 docs per copy, 5 levels deep (400 otherwise). Publishing
code to a template's child updates the copies that follow it, also through a
chain (a task in a project template that follows a Task template). The
template's structure isn't synced: a child added to it later doesn't appear in
existing copies. Plan a board's children with a `doc.json` of
`{"sync": "with-children"}` (a task) and keep the board itself `always`.

# Fields: what other docs read

Records are the doc's own. What other docs should find and show (a
project's status and customer, an invoice's total and due date, a task's
assignee) goes into the doc's **fields**: flat top-level values, indexed by
the service.

```js
lm.fields.get()                                   // {type: "invoice", status: "sent", total: 4200.5}
await lm.fields.set({status: "paid", paid_on: "2026-12-24"})   // null removes one
await lm.fields.set({status: "done"}, {doc: taskId})           // another doc's
lm.fields.subscribe((f) => …)
const invoices = await lm.query({where: {"fields.type": "invoice", "fields.status": {ne: "paid"}}, order_by: "fields.due"})
// each: {id, title, fields, parent: {id, title}, depth, …}; in: "space" (default) | "parent" | "self" | id
lm.query.subscribe({where: {"fields.type": "task"}}, (tasks) => render(tasks))   // live
await lm.query({where: {"fields.type": "equipment"}, search: "sony fx", search_in: ["title", "fields.number"]})   // every word, accents ignored, best first
const node = await lm.create({parent: projectId, name: "R-{number}", template, fields: {...}, data: {lines: {...}}})
// node.fields.number: "118", given by the service (doc.json "sequences", below)
await lm.trash(node.id)   // to the trash (editor as viewer ∩ doc; never this doc or above it; restorable)
```

- Give each kind of doc a `type` field (`project`, `invoice`, `task`) and
  query by it; keep fields small (64 fields, 16 KB).
- **Numbers** (invoice, quote, project, item numbers) come from the
  service, never from the page (max + 1 over a query hands out the same
  number twice and only counts what the person sees). Declare them in the
  type's `doc.json`; every doc made with that code gets the next number of
  the space's counter in the field when it is empty:

  ```json
  {"sequences": {"number": [
    {"when": {"type": "invoice"}, "counter": "invoice", "format": "R-{yyyy}-{n:3}"},
    {"when": {"type": "quote"}, "counter": "quote"}
  ]}}
  ```

  `counter` may use `{yyyy}`, `{yy}` and fields (`"{type}"`; a counter per
  year: `"invoice-{yyyy}"`); `format` (default `"{n}"`) `{n}`, `{n:4}`
  (zero-padded), `{yyyy}`, `{yy}`. `{number}` in the name (and title) of
  `lm.create` is filled in; `lm.create` returns the fields. A number given
  at creation is kept and the counter counts on after it (a quote's new
  version passes its number; imports keep theirs); copies of a template
  get their own, templates none. Owners set the next number with `PUT
  /api/spaces/{id}/counters/{name} {"next"}`. Doc functions share the
  counters (`lm.counter(name)`).
- Big collections (hundreds of people, products, items of equipment, each
  with its own details) are **a doc per item** with its facts in fields,
  not one long list in records or fields: queries find them, each has its
  page, and a picker searches them with `search` (cdoc's `bindQuery` hooks a
  `<cdoc-combobox>` to it). Records stay for what belongs to one doc
  (a project's lines, an item's serial numbers).
- Values that follow from the records (totals, counts, sums) are **formula
  fields**, not something the page writes (see below).
- Registered templates (and docs below them) are left out of queries;
  `lm.query({where: {"fields.type": "task"}, templates: "only"})` finds the
  template to `lm.create` from. A copy takes the template's fields.
- MCP: `create`/`update` take `fields`; `list {in, where, order_by}` finds
  docs below a space or doc by them.
- A whole example (a company space with projects, quotes, invoices, tasks
  and planning): `examples/docs/electrician/` in the repository.

## Formula fields

A `formulas.js` in the doc's code exports one function per computed field.
The service runs them (QuickJS: plain JavaScript, no network, files,
imports or DOM; 250 ms and 32 MB each) after every change of the doc or of
the fields of a doc it references, debounced (about a second), and stores
the results with the fields: queries find and sort by them, `lm.fields`
shows them, and nobody can set them (400).

```js
// formulas.js
const r05 = (n) => Math.round(n * 20) / 20;                 // helpers are fine
export function net(doc) {
  return r05((doc.collections.lines ?? []).reduce((s, l) => s + l.data.qty * l.data.price, 0));
}
export function vat(doc) { return r05(net(doc) * (doc.refs.rates?.fields?.vat ?? 0.081)); }
export function total(doc) { return r05(net(doc) + vat(doc)); }
```

- `doc`: `{id, title, fields, collections, refs, today, now}`. `fields`: the stored
  ones (without formula fields: call the other function, as `total` calls
  `net`); `collections`: `{name: [{id, data, …}]}` as `lm.db` gives them;
  `refs`: `{key: {id, name, kind, title, fields}}` (`title` and `fields`
  only for docs in the same space).
- Results: JSON (undefined becomes null, at most 8 KB). A formula that
  throws gives null; `get {id}` and `GET /api/docs/{id}` show `formulas:
  {names, errors}`, the page `lm.fields.formulas()`.
- Time: `doc.today` (the local date, `"2026-12-26"`, in the space's
  timezone) and `doc.now` (UTC, ISO). A formula that reads `doc.today` is
  computed again just after local midnight, one that reads `doc.now`
  hourly, so "overdue" can be a formula field (and a query):
  `export function overdue(doc) { return doc.fields.status === "sent" && doc.today > doc.fields.due; }`.
  Use these, never `Date.now()` or `new Date()` (those run only after a
  change). The page calling the same function passes its own `today`.
- No other docs than refs.
- `preview_doc` computes the formulas on the preview's data and returns
  `formulas: {names, values, errors}`: check them before publishing. Writes
  in the preview recompute them like in the doc.
- The page can import the same file to show results while someone types
  (`import { total } from "./formulas.js"`); the stored value follows.
- Formulas are code: they come with a template and its updates.

# Children

Any doc can have children (files, docs, links); a doc without code is a
folder. `lm.children.list({kind, where, order_by, limit, offset})` filters on
the child's own fields: `name`, `kind`, `code` (null for a folder), `size`,
`content_type`, `created_at`, `updated_at`, `created_by`, `updated_by`,
`media.duration`, … (`kind` also takes `"page"`, a doc with code, and `"folder"`). Default order:
docs and links first, then files, by name; at most 1000 per call (default
200). Writes (`create`, `upload`) need edit access on the doc. A `doc.json`
of `{"sync": "with-children"}` keeps a doc out of the sync clients until it
gets its first child. `{"listed": false}` keeps it out of the tree and the
sync clients for good, while `lm.children.list` and `lm.query` still return
it (a booking, an entry: shown by its parent's page); `"searchable": false`
keeps it out of search, `"copy": false` out of copies of a template.
