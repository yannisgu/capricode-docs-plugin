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
- a folder: `lm.files.list(key)` lists its files, and
  `lm.files.url(key, {child})` links to one of them.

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

# Children

Any doc can have children (files, docs, links); a doc without code is a
folder. `lm.children.list({kind, where, order_by, limit, offset})` filters on
the child's own fields: `name`, `kind`, `code` (null for a folder), `size`,
`content_type`, `created_at`, `updated_at`, `created_by`, `updated_by`,
`media.duration`, … (`kind` also takes `"page"` and `"folder"`). Default order:
docs and links first, then files, by name; at most 1000 per call (default
200). Writes (`create`, `upload`) need edit access on the doc. A `doc.json`
of `{"sync": "with-children"}` keeps a page out of the sync clients until it
gets its first child.
