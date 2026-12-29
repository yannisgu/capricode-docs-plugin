// The website's editor (doc.json views.editor). It shows the site with the
// same markup site.js serves (render.js), texts written in place; blocks are
// added, moved and set up here. Viewers and the published site never load
// this page: they get site.js's pages (views.viewer: "web").
//
// Writes: a text is saved as it's typed (one update of its page's blocks, a
// moment after the last key); changes by others show once nothing here is
// being written.
import { BLOCKS, bodyHtml, pagesOf, siteOf, slugify } from "./render.js";

const $ = (s) => document.querySelector(s);
const pagesC = lm.db.collection("pages");
const siteC = lm.db.collection("site");
const canvas = $("#canvas"), pageSel = $("#page"), panel = $("#panel"), addMenu = $("#add-menu");

const S = { pages: [], siteRecs: [], current: null, pending: false, refs: {} };
const newId = () => Math.random().toString(36).slice(2, 10);

await lm.ready;
document.documentElement.classList.toggle("can-edit", lm.canEdit);
S.refs = lm.refs || {};
lm.refs.subscribe?.((r) => { S.refs = r || {}; render(); });

// ------------------------------------------------------------ data
pagesC.subscribe((recs) => {
  S.pages = pagesOf(recs);
  if (!S.pages.length && lm.canEdit) return seed();
  if (!S.pages.some((p) => p.id === S.current)) S.current = S.pages[0]?.id || null;
  render();
});
siteC.subscribe((recs) => { S.siteRecs = recs; render(); });

// A new website: a home page to start from (a fixed id, so two editors opening it at once make one).
function seed() {
  pagesC.set("home", {
    title: "Home", slug: "", order: 0,
    blocks: [{ id: newId(), type: "hero", ...BLOCKS.hero.sample, title: lm.doc.title || lm.doc.name || BLOCKS.hero.sample.title }, { id: newId(), type: "text", ...BLOCKS.text.sample }],
  }).catch(fail);
}

const page = () => S.pages.find((p) => p.id === S.current) || null;
const site = () => siteOf(S.siteRecs, lm.doc.title || lm.doc.name);
const fail = (e) => lm.ui.toast(e?.message || String(e));

function saveBlocks(p, blocks) {
  p.blocks = blocks; // shown at once; the record follows
  return pagesC.update(p.id, { blocks }).catch(fail);
}

// ------------------------------------------------------------ the canvas
function render() {
  // Not while a text is being written: its caret would jump. Again on blur.
  if (document.activeElement?.closest?.("[data-f]") && canvas.contains(document.activeElement)) { S.pending = true; return; }
  S.pending = false;
  renderPages();
  const p = page();
  if (!p) { canvas.innerHTML = ""; return; }
  const s = site();
  document.body.style.setProperty("--accent", s.accent);
  canvas.innerHTML = bodyHtml({ site: s, page: p, pages: S.pages, base: "", assets: ".", image: (k) => S.refs[k]?.url || null, edit: true });
  if (!lm.canEdit) return;
  for (const el of canvas.querySelectorAll("[data-f]")) {
    el.contentEditable = "plaintext-only";
    if (el.contentEditable !== "plaintext-only") el.contentEditable = "true";
    const f = BLOCKS[p.blocks.find((b) => b.id === el.dataset.b)?.type]?.fields.find((x) => x.key === el.dataset.f);
    el.dataset.placeholder = f?.label || "";
    el.spellcheck = true;
  }
  const blocks = [...canvas.querySelectorAll("[data-block]")];
  blocks.forEach((el, i) => {
    const tools = document.createElement("div");
    tools.className = "ed-tools";
    tools.innerHTML = `<button class="ed-icon" data-act="up" title="Move up" aria-label="Move up"${i === 0 ? " disabled" : ""}>↑</button>`
      + `<button class="ed-icon" data-act="down" title="Move down" aria-label="Move down"${i === blocks.length - 1 ? " disabled" : ""}>↓</button>`
      + `<button class="ed-icon" data-act="set" title="Block settings" aria-label="Block settings">Settings</button>`
      + `<button class="ed-icon" data-act="del" title="Delete block" aria-label="Delete block">✕</button>`;
    el.append(tools);
    el.after(adder(i + 1, i === blocks.length - 1));
  });
  const main = canvas.querySelector("main");
  if (!blocks.length) main.append(adder(0, true));
  else blocks[0].before(adder(0, false));
}

function adder(at, last) {
  const d = document.createElement("div");
  d.className = `ed-add${last ? " last" : ""}`;
  d.innerHTML = `<button type="button" data-add="${at}">+ Add block</button>`;
  return d;
}

function renderPages() {
  const opts = S.pages.map((p) => `<option value="${p.id}">${p.slug === "" ? "Home" : escText(p.title || "Untitled")}</option>`).join("");
  if (pageSel.innerHTML !== opts) pageSel.innerHTML = opts;
  pageSel.value = S.current || "";
}
const escText = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);

// Typing: the field into the block, saved a moment after the last key.
let typing = null;
canvas.addEventListener("input", (e) => {
  const el = e.target.closest?.("[data-f]");
  const p = page();
  if (!el || !p) return;
  const text = el.innerText.replace(/\n$/, "");
  clearTimeout(typing?.timer);
  typing = { timer: setTimeout(() => flushTyping(), 500), page: p, block: el.dataset.b, field: el.dataset.f, text };
});
function flushTyping() {
  const t = typing;
  typing = null;
  if (!t) return;
  clearTimeout(t.timer);
  saveBlocks(t.page, t.page.blocks.map((b) => (b.id === t.block ? { ...b, [t.field]: t.text } : b)));
}
canvas.addEventListener("focusout", (e) => {
  if (!e.target.closest?.("[data-f]")) return;
  flushTyping();
  setTimeout(() => { if (S.pending) render(); }, 0);
});
canvas.addEventListener("keydown", (e) => {
  const el = e.target.closest?.("[data-f]");
  if (!el) return;
  const p = page();
  const f = BLOCKS[p?.blocks.find((b) => b.id === el.dataset.b)?.type]?.fields.find((x) => x.key === el.dataset.f);
  if (e.key === "Enter" && !f?.multi) { e.preventDefault(); el.blur(); }
  if (e.key === "Escape") el.blur();
});

canvas.addEventListener("click", (e) => {
  const t = e.target;
  // Links don't go anywhere here; one to a page of the site opens it in the editor.
  const a = t.closest("a");
  if (a) {
    e.preventDefault();
    if (t.closest("[data-f]") && lm.canEdit) return;
    const href = a.getAttribute("href") || "";
    if (href.startsWith("/")) {
      const slug = href.slice(1);
      const to = S.pages.find((p) => (p.slug === "" ? "" : slugify(p.slug || p.title)) === slug);
      if (to) { S.current = to.id; render(); }
    }
    return;
  }
  if (!lm.canEdit) return;
  const add = t.closest("[data-add]");
  if (add) return openAddMenu(add, Number(add.dataset.add));
  const act = t.closest("[data-act]");
  const blockEl = t.closest("[data-block]");
  const p = page();
  if (!p || !blockEl) return;
  const id = blockEl.dataset.block;
  const i = p.blocks.findIndex((b) => b.id === id);
  if (t.closest(".placeholder")) return pickImage(p, id, "image");
  if (!act) return;
  const list = [...p.blocks];
  if (act.dataset.act === "up" && i > 0) [list[i - 1], list[i]] = [list[i], list[i - 1]];
  else if (act.dataset.act === "down" && i < list.length - 1) [list[i + 1], list[i]] = [list[i], list[i + 1]];
  else if (act.dataset.act === "del") list.splice(i, 1);
  else if (act.dataset.act === "set") return blockSettings(p, id);
  else return;
  saveBlocks(p, list);
  render();
});

// ------------------------------------------------------------ adding blocks
function openAddMenu(button, at) {
  addMenu.innerHTML = Object.entries(BLOCKS).map(([type, b]) => `<button role="menuitem" data-type="${type}">${b.label}</button>`).join("");
  const r = button.getBoundingClientRect();
  addMenu.style.left = `${Math.max(8, r.left + scrollX + r.width / 2 - 88)}px`;
  addMenu.style.top = `${r.bottom + scrollY + 6}px`;
  addMenu.hidden = false;
  addMenu.dataset.at = String(at);
  addMenu.querySelector("button")?.focus();
}
addMenu.addEventListener("click", (e) => {
  const b = e.target.closest("[data-type]");
  const p = page();
  if (!b || !p) return;
  addMenu.hidden = true;
  const type = b.dataset.type;
  const block = { id: newId(), type, ...structuredClone(BLOCKS[type].sample || {}) };
  const list = [...p.blocks];
  list.splice(Number(addMenu.dataset.at), 0, block);
  saveBlocks(p, list);
  render();
  if (type === "image") pickImage(p, block.id, "image");
});
document.addEventListener("pointerdown", (e) => { if (!addMenu.hidden && !addMenu.contains(e.target) && !e.target.closest("[data-add]")) addMenu.hidden = true; });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") addMenu.hidden = true; });

async function pickImage(p, id, key) {
  const r = await lm.files.pick({ accept: "image", title: "Image for the website" }).catch(fail);
  if (!r?.key) return;
  saveBlocks(p, p.blocks.map((b) => (b.id === id ? { ...b, [key]: r.key } : b)));
  render();
}

// ------------------------------------------------------------ settings (page, site, block)
function openPanel(title, fields, onSave, extra = {}) {
  $("#panel-title").textContent = title;
  const box = $("#panel-fields");
  box.innerHTML = "";
  for (const f of fields) box.append(fieldInput(f));
  const del = $("#panel-delete");
  del.hidden = !extra.onDelete;
  del.onclick = extra.onDelete ? () => { panel.close(); extra.onDelete(); } : null;
  panel.onclose = () => {
    if (panel.returnValue !== "ok") return;
    const out = {};
    for (const f of fields) {
      const el = box.querySelector(`[name="${f.key}"]`);
      if (el) out[f.key] = f.flag ? el.checked : el.value;
    }
    onSave(out);
  };
  panel.returnValue = "";
  panel.showModal();
}

function fieldInput(f) {
  const label = document.createElement("label");
  if (f.flag) {
    label.className = "check";
    label.innerHTML = `<input type="checkbox" name="${f.key}"> ${escText(f.label)}`;
    label.querySelector("input").checked = !!f.value;
    return label;
  }
  label.innerHTML = `<span>${escText(f.label)}</span>`;
  let input;
  if (f.image) {
    const row = document.createElement("div");
    row.className = "ed-image";
    const url = f.value && S.refs[f.value]?.url;
    row.innerHTML = `${url ? `<img src="${url}" alt="">` : ""}<button type="button" class="ed-btn">${f.value ? "Change…" : "Choose…"}</button>${f.value ? '<button type="button" class="ed-btn" data-clear>Remove</button>' : ""}<input type="hidden" name="${f.key}">`;
    row.querySelector("input").value = f.value || "";
    row.querySelector("button").onclick = async () => {
      const r = await lm.files.pick({ accept: "image", title: f.label }).catch(fail);
      if (r?.key) { row.querySelector("input").value = r.key; row.querySelector("button").textContent = "Change…"; }
    };
    const clear = row.querySelector("[data-clear]");
    if (clear) clear.onclick = () => { row.querySelector("input").value = ""; row.querySelector("img")?.remove(); clear.remove(); };
    label.append(row);
    return label;
  }
  if (f.link) {
    input = document.createElement("input");
    input.setAttribute("list", "ed-links");
    input.placeholder = "A page, or https://…";
    let dl = document.getElementById("ed-links");
    if (!dl) { dl = document.createElement("datalist"); dl.id = "ed-links"; document.body.append(dl); }
    dl.innerHTML = S.pages.map((p) => `<option value="${p.slug === "" ? "" : escText(slugify(p.slug || p.title))}">${escText(p.title || "")}</option>`).join("");
  } else if (f.multi) {
    input = document.createElement("textarea");
    input.rows = 4;
  } else {
    input = document.createElement("input");
    if (f.color) input.type = "color";
  }
  input.name = f.key;
  input.value = f.value ?? "";
  label.append(input);
  if (f.hint) label.insertAdjacentHTML("beforeend", `<span class="hint">${escText(f.hint)}</span>`);
  return label;
}

function blockSettings(p, id) {
  const b = p.blocks.find((x) => x.id === id);
  const def = BLOCKS[b?.type];
  if (!def) return;
  openPanel(def.label, def.fields.map((f) => ({ ...f, value: b[f.key] })), (vals) => {
    saveBlocks(p, p.blocks.map((x) => (x.id === id ? { ...x, ...vals } : x)));
    render();
  });
}

$("#page-settings").onclick = () => {
  const p = page();
  if (!p) return;
  const home = p.slug === "";
  const fields = [
    { key: "title", label: "Title", value: p.title || "" },
    ...(home ? [] : [{ key: "slug", label: "Address", value: p.slug || slugify(p.title), hint: "The last part of the page's address: letters, digits and dashes." }]),
    ...(home ? [] : [{ key: "nav", label: "Show in the navigation", flag: true, value: p.nav !== false }]),
  ];
  openPanel(home ? "Home page" : "Page settings", fields, (v) => {
    const patch = { title: v.title.trim() || p.title };
    if (!home) { patch.slug = slugify(v.slug || v.title) || p.slug; patch.nav = v.nav; }
    pagesC.update(p.id, patch).catch(fail);
  }, home ? {} : { onDelete: () => pagesC.delete(p.id).catch(fail) });
};

$("#site-settings").onclick = () => {
  const s = site();
  openPanel("Site settings", [
    { key: "name", label: "Name", value: s.name },
    { key: "tagline", label: "Description", value: s.tagline, hint: "For search engines and links shared elsewhere." },
    { key: "accent", label: "Accent colour", value: s.accent, color: true },
    { key: "footer", label: "Footer", value: s.footer },
  ], (v) => siteC.set("site", v).catch(fail));
};

$("#add-page").onclick = async () => {
  const title = (prompt("Title of the new page") || "").trim();
  if (!title) return;
  let slug = slugify(title) || "page";
  const taken = new Set(S.pages.map((p) => p.slug));
  for (let n = 2; taken.has(slug); n++) slug = `${slugify(title) || "page"}-${n}`;
  const order = Math.max(0, ...S.pages.map((p) => p.order ?? 0)) + 1;
  const id = await pagesC.add({ title, slug, order, blocks: [{ id: newId(), type: "text", heading: title, text: "" }] }).catch(fail);
  if (id) { S.current = id; render(); }
};

pageSel.onchange = () => { flushTyping(); S.current = pageSel.value; render(); };
