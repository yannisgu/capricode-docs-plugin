# Functions: server-side actions

Formulas say what is true; **functions** react when it becomes true, later,
at a time, when fields change, or when someone presses a button. They live
in the doc's code as `functions.js` (an ES module, like `formulas.js`: no
network, files, timers or imports; 2 s per run). Each export is one
function:

```js
// functions.js of an invoice (overdue is a formula field)
export const remindOverdue = {
  on: { when: (doc) => doc.fields.overdue },     // runs when it turns true
  run(doc) {
    lm.notify({ to: "editors", title: `Invoice ${doc.fields.number} is overdue`,
                body: `${doc.fields.customer}, due ${doc.fields.due}` });
    lm.later("remindAgain", { in: "7d" });
  },
};
export const remindAgain = {
  on: { later: true },
  run(doc) {
    if (!doc.fields.overdue) return;               // paid meanwhile
    lm.notify({ to: "editors", title: `Still overdue: ${doc.fields.number}` });
    lm.later("remindAgain", { in: "7d" });
  },
};
export const assignNumber = {
  on: { call: { role: "editor" } },               // a button in the page
  run(doc) {
    if (doc.fields.number) return { number: doc.fields.number };
    const year = doc.today.slice(0, 4);
    const number = `R-${year}-${String(lm.counter(`invoice-${year}`)).padStart(3, "0")}`;
    lm.setFields({ number });
    return { number };
  },
};
```

In the page: `const { number } = await lm.functions.call("assignNumber")`.

## Triggers (`on`)

- `when: (doc) => bool`: runs when the condition goes from false to true
  (after the formula fields are computed), again only after it was false.
  Base it on formula fields (`overdue`, `total`). A new doc whose condition
  is already true runs; publishing new code doesn't fire conditions that are
  already true.
- `later: true`: runs queued with `lm.later(name, {in: "30m" | "2h" | "7d"})`
  or `{at: iso}`; `key` (default the name) keeps one pending run per key:
  queuing again moves it; `args` are passed to `run`.
- `schedule: "daily 08:00"`, `"weekdays 07:30"`, `"mon 08:00"`,
  `"1st 09:00"` (days 1–28): local time of the space.
- `change: { fields: ["status"] }`: when one of those fields changed.
- `call: { role: "viewer" | "editor" | "owner" }`: from the page
  (`lm.functions.call`), the API or `call_doc_function`.
- `call: { public: true }`: takes the entries of a form
  `<form method="post" action="lm:<name>">` on the published page, from
  visitors without a login (SKILL.md, Forms). `args` are the form's checked
  fields; it runs as the doc; return `{ message }` (shown to the visitor) or
  `{ error }` (refuses the entry, e.g. "Fully booked"). Store the entry
  with `lm.entry(fields)`: a doc in the form's folder (`data-lm-folder`),
  like a `lm:folder/` form's entries; count earlier ones with
  `lm.query({in: "self", where: {"fields.seats": {exists: true}}})`. Only the
  fields the form has ever arrive. `lm.add` is refused in form runs (records
  of the page would be published with it).

`run(doc, ctx, args)`: `doc` as for formulas (fields include formula fields,
`today`, `now`); `ctx.trigger`, `ctx.actor` (`{kind: "doc"}`, the caller,
or `{kind: "visitor"}` for a form entry);
the return value is what a call answers.

## As whom

Background runs act **as the doc**: they see the doc, what is below it, its
references and what was shared with the doc. A digest over all invoices of a
folder needs the folder shared with the doc (or the doc placed above them).
Calls act as the caller ∩ the doc; `runAs: "doc"` (calls only) lets a viewer's
button write what the viewer couldn't, so check in `run` what is allowed.

## lm in a function

- Read: `lm.query({in: "space" | "parent" | "self" | id, kind, where,
  order_by, limit})` (like `query_records` on fields, an array with
  `.total`), `lm.query({collection: "bookings"})` (this doc's records of a
  collection: `[{id, data, createdAt}]` with `.total`), `lm.doc(id)`,
  `lm.counter(name)` (next number of the space's counter, never twice).
- Write (applied together only when `run` finishes without throwing):
  `lm.notify({to, title, body?, link?}, {once?})` (`to`: `"viewers"`,
  `"editors"` (default), `"owners"`, the email of someone who can see the
  doc, or a list; `once: "key"` never sends that key twice),
  `lm.setFields({...})`, `lm.add(collection, data)` (a new record of this
  doc), `lm.entry(fields)` (form runs only: an entry doc),
  `lm.later(name, opts)`. At most 20 writes per run.
- Don't use `Date.now()` or `new Date()` without an argument: use
  `doc.today` / `doc.now`.

## Try before publishing

`doc_functions {doc}` lists the functions, the next runs and the last runs
(with errors). `doc_functions {doc, dry_run: "name", args?, at?}` runs one
without committing anything and shows what it would write; `at` (ISO)
pretends it's that time. After publishing, check the last runs for errors.
Runs stop after 8 functions trigger each other in a row; per day at most 500
runs and 50 notifications per doc (form entries have their own: 5000 runs and
500 notifications).
