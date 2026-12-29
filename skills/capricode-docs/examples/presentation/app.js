// Presentation (a built-in template of Capricode Docs).
//
// Every element of a slide is a box you can move, resize and style, on one
// slide or for all slides (the deck's theme). Records:
//
//   slides/<id>   {order, layout, kicker, title, subtitle, bullets: [..], image, note,
//                  boxes?: {<item>: {x, y, w, h}}, style?: {<item>: Style}}
//   theme/main    {colors?: {background, text, muted, accent, surface},
//                  fonts?: {heading, body},
//                  items?: {<item>: Style},              (every slide)
//                  boxes?: {<layout>: {<item>: Box}}}    (every slide with that layout)
//   state/presenter {active, who, name, slide}
//
// Items: slide (the background), kicker, title, subtitle, bullets, image,
// number. Boxes are in % of the slide: x and w of its width, y and h of its
// height. Style (all optional): size (font size in % of the slide's width),
// weight, font ("heading" | "body" | a family from FONTS), color and
// background ("text" | "muted" | "accent" | "background" | "surface" |
// "scrim" | a CSS color), align (left | center | right), valign (top |
// middle | bottom), italic, uppercase, shadow, tracking (em), leading,
// spacing (between bullets, % of width), bullet (dot | dash | number |
// none), padding and radius (% of width), opacity (0–1), fit (cover |
// contain, images), z (layer), hidden; for the slide also image (a
// reference key: background picture).
// What wins: the layout's default < theme/main < the slide's own.
//
// Images are references of the doc (lm.files.pick); a slide's `image` is
// the key. Keys: ← → space, Home/End, P present, E edit, N notes, O all
// slides, F full screen, Esc. While editing: click an element to select it,
// drag ⠿ to move, the handles to resize, arrows nudge (Shift: more), Delete
// hides it on this slide. Phones: a tap in a text starts write mode (the
// slide zooms to it, its style at the top, ✓ to finish).
//
// The bar: where you are (‹ 2 / 6 ›, the count opens all slides), what the
// mode is for (watching: who presents and Follow; editing: + Slide with a
// layout, Image), the mode switches (Edit, Present; Done). Rare actions are
// in ⋯. Phones and narrow frames: icons only, Edit and Image in ⋯, swipe between slides, touch
// moves and resizes, the design panel is a sheet above the bar (Design).
// The doc's "…" menu has Export as PDF (one slide per page; see the end).

const $ = (s) => document.querySelector(s);
// A line in the interaction log (admins only; lm.debug.log does nothing for others).
const dbg = (ev, data) => lm.debug?.log(ev, data);
const slidesC = lm.db.collection("slides");
const stateC = lm.db.collection("state");
const themeC = lm.db.collection("theme");

const ITEMS = ["kicker", "title", "subtitle", "bullets", "image", "number"];
const ITEM_NAMES = { slide: "Slide", kicker: "Kicker", title: "Title", subtitle: "Subtitle", bullets: "Bullets", image: "Image", number: "Slide number" };
const TEXT_ITEMS = ["kicker", "title", "subtitle", "bullets", "number"];
const LAYOUT_NAMES = { title: "Title", statement: "Statement", bullets: "Bullets", split: "Text and image", image: "Image" };
const LAYOUTS = Object.keys(LAYOUT_NAMES);

// Where each layout puts its items: [x, y, w, h] in %.
const NUMBER = [80, 91, 17, 6];
const BOXES = {
  title: { kicker: [8, 4, 60, 5], title: [8, 20, 80, 40], subtitle: [8, 62, 70, 22], number: NUMBER },
  statement: { kicker: [8, 4, 60, 5], title: [8, 16, 84, 48], subtitle: [8, 66, 80, 20], number: NUMBER },
  bullets: { kicker: [8, 4, 60, 5], title: [8, 10, 84, 16], bullets: [8, 30, 84, 62], number: NUMBER },
  split: { kicker: [8, 4, 40, 5], title: [8, 10, 42, 24], bullets: [8, 37, 42, 56], image: [54, 0, 46, 100], number: NUMBER },
  image: { image: [0, 0, 100, 100], title: [0, 68, 100, 32], number: NUMBER },
};
// An item the layout doesn't have, shown on a slide anyway.
const FALLBACK = { kicker: [8, 4, 60, 5], title: [8, 10, 84, 16], subtitle: [8, 28, 84, 10], bullets: [8, 30, 84, 62], image: [56, 20, 36, 60], number: NUMBER };

const BASE_STYLE = {
  slide: { background: "background" },
  kicker: { font: "body", size: 1.3, weight: 500, color: "muted", valign: "top" },
  title: { font: "heading", size: 3.8, weight: 720, tracking: -0.025, leading: 1.1, valign: "bottom" },
  subtitle: { font: "body", size: 2.2, color: "muted", leading: 1.35, valign: "top" },
  bullets: { font: "body", size: 2.3, leading: 1.3, spacing: 2.1, bullet: "dot", valign: "top" },
  image: { fit: "cover", background: "surface" },
  number: { font: "body", size: 1.3, color: "muted", align: "right", valign: "bottom" },
};
const LAYOUT_STYLE = {
  title: { title: { size: 6, weight: 750, leading: 1.04, tracking: -0.035 }, subtitle: { size: 2.3 } },
  statement: { title: { size: 5, weight: 700, tracking: -0.03 }, subtitle: { size: 2.1 } },
  bullets: {},
  split: { title: { size: 3.6 }, bullets: { size: 2.2, spacing: 1.8 } },
  image: { title: { size: 2.6, weight: 650, color: "#ffffff", background: "scrim", padding: 4, shadow: true }, number: { color: "#ffffffcc", shadow: true } },
};

// Fonts: the system font or a family from Google Fonts (loaded when used).
const FONTS = ["System", "Inter", "DM Sans", "Manrope", "Space Grotesk", "IBM Plex Sans", "Archivo", "Fraunces", "Playfair Display", "Source Serif 4", "IBM Plex Mono", "JetBrains Mono"];
const SYSTEM_FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';
const COLOR_TOKENS = { text: "var(--ink)", muted: "var(--muted)", accent: "var(--accent)", background: "var(--slide)", surface: "var(--btn)", scrim: "linear-gradient(transparent, rgb(0 0 0 / .62))" };
const THEME_COLORS = { background: "--slide", text: "--ink", muted: "--muted", accent: "--accent", surface: "--btn" };

const S = {
  slides: [], i: 0, follow: true, editing: false, notes: false, overview: false, presenter: null, theme: {},
  sheet: false, // narrow frames: the design panel is open
  sel: null, // the selected item while editing ("slide" for the background)
  scope: "slide", // where the inspector writes: "slide" or "all"
  drag: null,
};
// Write mode (phones): on while a text of the slide has the caret; item: which.
const W = { on: false, item: null, view: null };
const PHONE = matchMedia("(pointer: coarse) and (max-width: 640px), (pointer: coarse) and (max-height: 500px)");
const me = () => lm.user?.email || lm.user?.name;
const cur = () => S.slides[S.i];
const amPresenter = () => S.presenter?.active && S.presenter.who === me();
const canEdit = () => lm.canEdit !== false;
const clone = (v) => JSON.parse(JSON.stringify(v ?? {}));
const round = (n) => Math.round(n * 2) / 2;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
// Narrow frames (phones): the design panel and the notes become sheets above the bar.
const NARROW = window.matchMedia("(max-width: 720px)");
const narrow = () => NARROW.matches;

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...kids.flat().filter((k) => k != null && k !== false));
  return e;
}

// "**bold** rest" → <b>bold</b> rest (plain text otherwise)
function rich(text) {
  const out = [];
  String(text || "").split(/(\*\*[^*]+\*\*)/).forEach((p) => out.push(p.startsWith("**") && p.endsWith("**") ? el("b", {}, p.slice(2, -2)) : p));
  return out;
}

// Icons (24×24, stroked), by name: <span data-icon="…"> in the HTML, icon() in code.
const ICON_PATHS = {
  prev: "m15 18-6-6 6-6", next: "m9 18 6-6-6-6", down: "m6 9 6 6 6-6",
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM14 14h6v6h-6zM4 14h6v6H4z",
  notes: "M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 13h8M8 17h5",
  expand: "M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  edit: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z",
  play: "M7 4.5v15l12.5-7.5z", stop: "M6.5 6.5h11v11h-11z",
  plus: "M12 5v14M5 12h14",
  image: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM21 15l-5-5L5 21M9 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  sliders: "M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6",
  trash: "M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5",
  copy: "M9 9h11v11H9zM5 15H4V4h11v1", close: "M18 6 6 18M6 6l12 12", check: "M20 6 9 17l-5-5",
  left: "M19 12H5M11 6l-6 6 6 6", right: "M5 12h14M13 6l6 6-6 6",
  // Layouts (a slide's frame with its parts).
  "l-title": "M3 5h18v14H3zM6 11h10M6 14h7", "l-statement": "M3 5h18v14H3zM6 9h12M6 12h12M6 15h7",
  "l-bullets": "M3 5h18v14H3zM6 8.5h9M6 12h.01M9 12h7M6 15h.01M9 15h6", "l-split": "M3 5h18v14H3zM6 9h5M6 12h5M6 15h4M14 5v14",
  "l-image": "M3 5h18v14H3zM3 15l5-4 4 3 3-2 6 4M15 9h.01",
};
const FILLED = new Set(["play", "stop"]);
function setIcon(span, name) {
  span.dataset.icon = name;
  span.classList.add("icon");
  span.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" ${FILLED.has(name) ? 'fill="currentColor" stroke="none"' : 'fill="none" stroke="currentColor"'}><path d="${ICON_PATHS[name]}"/></svg>`;
  return span;
}
const icon = (name) => setIcon(el("span"), name);
document.querySelectorAll("[data-icon]").forEach((e) => setIcon(e, e.dataset.icon));

// A menu above its button: items {label, icon, key, danger, disabled, action}, "-" or {header}.
let openMenu = null;
function closeMenu(refocus = false) {
  if (!openMenu) return;
  const { box, anchor } = openMenu;
  openMenu = null;
  box.remove();
  anchor.setAttribute("aria-expanded", "false");
  if (refocus) anchor.focus();
}
function menu(anchor, items) {
  if (openMenu?.anchor === anchor) return closeMenu();
  closeMenu();
  const box = el("div", { class: "menu", role: "menu" }, ...items.filter(Boolean).map((it) =>
    it === "-" ? el("hr") : it.header ? el("p", { class: "menu-h" }, it.header)
      : el("button", { role: "menuitem", class: it.danger ? "danger" : null, disabled: !!it.disabled, onclick: () => { closeMenu(); it.action(); } },
        it.icon ? icon(it.icon) : el("span", { class: "icon" }), el("span", { class: "t" }, it.label), it.key ? el("kbd", {}, it.key) : null)));
  document.body.append(box);
  const r = anchor.getBoundingClientRect();
  box.style.bottom = `${Math.max(8, innerHeight - r.top + 6)}px`;
  box.style.left = `${clamp(r.left, 8, innerWidth - box.offsetWidth - 8)}px`;
  anchor.setAttribute("aria-expanded", "true");
  openMenu = { box, anchor };
  box.querySelector("button:not([disabled])")?.focus();
}
document.addEventListener("pointerdown", (e) => {
  if (openMenu && !e.target.closest(".menu") && !openMenu.anchor.contains(e.target)) closeMenu();
}, true);
window.addEventListener("resize", () => closeMenu());

// ------------------------------------------------------------ design resolution

const layoutOf = (s) => (LAYOUTS.includes(s?.data?.layout) ? s.data.layout : "bullets");

function boxOf(s, item) {
  const layout = layoutOf(s);
  const own = s?.data?.boxes?.[item];
  const theme = S.theme.boxes?.[layout]?.[item];
  const [x, y, w, h] = BOXES[layout][item] || FALLBACK[item];
  return { x, y, w, h, ...theme, ...own };
}

// The style an item gets: layout default < theme < slide. `upTo` "all"
// leaves out the slide's own (what the inspector shows for "All slides").
function styleOf(s, item, upTo = "slide") {
  const layout = layoutOf(s);
  return {
    ...BASE_STYLE[item], ...LAYOUT_STYLE[layout]?.[item],
    ...S.theme.items?.[item],
    ...(upTo === "slide" ? s?.data?.style?.[item] : {}),
  };
}

function shown(s, item) {
  const st = styleOf(s, item);
  if (st.hidden) return false;
  if (item === "number") return true;
  const inLayout = !!BOXES[layoutOf(s)][item];
  const d = s?.data || {};
  const has = item === "bullets" ? d.bullets?.length : item === "image" ? !!d.image : !!d[item];
  // Shown on purpose (hidden: false), or the layout has it and it has content (or we edit).
  return s?.data?.style?.[item]?.hidden === false || S.theme.items?.[item]?.hidden === false || (inLayout && (has || S.editing));
}

const color = (v) => (v == null || v === "" ? "" : COLOR_TOKENS[v] || String(v));
const loaded = new Set();
function font(name) {
  const fam = name === "heading" ? S.theme.fonts?.heading : name === "body" ? S.theme.fonts?.body : name;
  if (!fam || fam === "System") return SYSTEM_FONT;
  if (!loaded.has(fam) && FONTS.includes(fam)) {
    loaded.add(fam);
    document.head.append(el("link", { rel: "stylesheet", href: `https://fonts.googleapis.com/css2?family=${encodeURIComponent(fam).replace(/%20/g, "+")}:ital,wght@0,300..800;1,300..800&display=swap` }));
  }
  return `"${String(fam).replace(/"/g, "")}", ${/Serif|Fraunces|Playfair/.test(fam) ? "Georgia, serif" : /Mono/.test(fam) ? "ui-monospace, monospace" : SYSTEM_FONT}`;
}

function applyStyle(box, st, item) {
  const css = box.style;
  if (st.size != null) css.fontSize = `${st.size}cqw`;
  if (st.weight != null) css.fontWeight = st.weight;
  if (st.font) css.fontFamily = font(st.font);
  if (st.color) css.color = color(st.color);
  if (st.background) css.background = color(st.background);
  if (st.align) { css.textAlign = st.align; css.alignItems = { left: "flex-start", center: "center", right: "flex-end" }[st.align] || ""; }
  css.justifyContent = { top: "flex-start", middle: "center", bottom: "flex-end" }[st.valign] || "flex-start";
  if (st.italic) css.fontStyle = "italic";
  if (st.uppercase) css.textTransform = "uppercase";
  if (st.shadow) css.textShadow = "0 .08em .2em rgb(0 0 0 / .45)";
  if (st.tracking != null) css.letterSpacing = `${st.tracking}em`;
  if (st.leading != null) css.lineHeight = st.leading;
  if (st.spacing != null) css.setProperty("--gap", `${st.spacing}cqw`);
  if (st.padding != null) css.padding = `${st.padding}cqw`;
  if (st.radius != null) css.borderRadius = `${st.radius}cqw`;
  if (st.opacity != null) css.opacity = st.opacity;
  if (st.z != null) css.zIndex = st.z;
  if (st.fit) css.setProperty("--fit", st.fit);
  if (item === "bullets") box.dataset.bullet = st.bullet || "dot";
}

function themeVars(target) {
  const c = S.theme.colors || {};
  for (const [k, v] of Object.entries(THEME_COLORS)) {
    if (c[k]) target.style.setProperty(v, c[k]);
    else target.style.removeProperty(v);
  }
}

// ------------------------------------------------------------ rendering

// References carry permanent media URLs (lm.refs[key].url, thumbnail_url):
// no awaiting, and a new version of the file comes with a new URL (refs subscription below).
const BROWSER_IMAGE = /^image\/(jpeg|png|gif|webp|avif|bmp)$/;
function imageUrl(ref, small) {
  if (small && ref.thumbnail_url) return ref.thumbnail_url;
  return BROWSER_IMAGE.test(ref.content_type || "") ? ref.url : ref.thumbnail_url || ref.url;
}

function imageEl(key, small) {
  const ref = key && lm.refs[key];
  if (!ref) return el("div", { class: "img empty-img" }, key ? "Image missing" : S.editing && !small ? "No image yet: Image in the bar" : "");
  if (ref.missing) return el("div", { class: "img empty-img" }, "The image was deleted or moved to the trash");
  const img = el("img", { alt: ref.name || "", draggable: "false", src: imageUrl(ref, small) });
  img.addEventListener("error", () => img.replaceWith(el("div", { class: "img empty-img" }, "Can't load the image")), { once: true });
  return el("div", { class: "img" }, img);
}

function itemEl(s, item, n, editable, small) {
  const d = s.data || {};
  const b = boxOf(s, item);
  const st = styleOf(s, item);
  const box = el("div", { class: `item it-${item}`, "data-item": item });
  Object.assign(box.style, { left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` });
  applyStyle(box, st, item);
  // Each text says which record and field it shows (data-lm-comment): people
  // can comment on it, and its comments get a badge (not on thumbnails).
  const mark = (field) => (!small ? { "data-lm-comment": `slides/${s.id}/${field}` } : {});
  const ed = (field) => ({ ...(editable ? { contenteditable: "plaintext-only", "data-field": field, spellcheck: "true" } : {}), ...mark(field) });
  if (item === "image") box.append(imageEl(d.image, small));
  else if (item === "number") box.append(el("span", {}, n));
  else if (item === "bullets") {
    box.append(el("ul", { ...(editable ? { contenteditable: "true", "data-field": "bullets" } : {}), ...mark("bullets") },
      ...(d.bullets?.length ? d.bullets : editable ? [""] : []).map((t) => el("li", {}, ...rich(t)))));
  } else {
    const tag = item === "title" ? (["title", "statement"].includes(layoutOf(s)) ? "h1" : "h2") : "p";
    box.append(el(tag, { ...ed(item), "data-placeholder": ITEM_NAMES[item] }, d[item] || ""));
  }
  if (item === "image" && !small) box.firstChild.setAttribute("data-lm-comment", `slides/${s.id}/image`);
  return box;
}

function fillSlide(box, s, n, editable, small = false) {
  box.className = "slide" + (s ? " l-" + layoutOf(s) : "");
  box.dataset.n = n;
  themeVars(box);
  box.style.background = "";
  box.style.backgroundImage = "";
  if (!s) return box.replaceChildren(el("p", { class: "empty" }, canEdit() ? "No slides yet. Press Edit, then + Slide." : "No slides yet."));
  const bg = styleOf(s, "slide");
  if (bg.background) box.style.background = color(bg.background);
  const ref = bg.image && lm.refs[bg.image];
  if (ref && !ref.missing) box.style.backgroundImage = `url("${imageUrl(ref, small)}")`;
  box.replaceChildren(...ITEMS.filter((it) => shown(s, it)).map((it) => itemEl(s, it, n, editable, small)));
}

// The design of the slide's elements again, without rebuilding them (the caret stays).
function restyle(box, s) {
  themeVars(box);
  const bg = styleOf(s, "slide");
  box.style.background = bg.background ? color(bg.background) : "";
  const ref = bg.image && lm.refs[bg.image];
  box.style.backgroundImage = ref && !ref.missing ? `url("${imageUrl(ref)}")` : "";
  for (const it of box.querySelectorAll(":scope > .item")) {
    const item = it.dataset.item;
    const b = boxOf(s, item);
    it.removeAttribute("style");
    Object.assign(it.style, { left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` });
    applyStyle(it, styleOf(s, item), item);
  }
}

function render() {
  const s = cur();
  // Don't rebuild the slide under the cursor while typing or dragging.
  const typing = S.editing && document.activeElement?.closest?.("#slide, #notes");
  const slide = $("#slide");
  if (!S.drag && (!typing || slide.dataset.id !== s?.id)) {
    fillSlide(slide, s, S.slides.length ? `${S.i + 1}` : "", S.editing);
    if (S.editing) dbg("slide.rebuilt", { slide: s?.id || null, focus: document.activeElement?.dataset?.field || null });
    slide.dataset.id = s?.id || "";
  } else if (!S.drag && s) restyle(slide, s); // the design changed under the caret: the same elements, new styles
  if (W.on) { renderStylebar(); zoomSoon(); }
  markSelection();
  renderBar();
  $("#notes").hidden = !S.notes;
  if (S.notes && !(typing && document.activeElement.closest("#notes"))) {
    $("#notes").replaceChildren(el("h3", {}, "Speaker notes"),
      el("div", { ...(S.editing ? { contenteditable: "plaintext-only", "data-field": "note" } : {}), ...(s ? { "data-lm-comment": `slides/${s.id}/note` } : {}) }, s?.data.note || (S.editing ? "" : "No notes.")));
  }
  $("#inspector").hidden = !S.editing || (narrow() && !S.sheet);
  if (S.editing && !document.activeElement?.closest?.("#inspector")) renderInspector();
  $("#overview").hidden = !S.overview;
  if (S.overview) renderOverview();
}

function renderBar() {
  const n = S.slides.length;
  document.body.classList.toggle("editing", S.editing);
  $("#count-text").textContent = n ? `${S.i + 1} / ${n}` : "–";
  $("#count").setAttribute("aria-pressed", String(S.overview));
  $("#prev").disabled = !n || S.i === 0;
  $("#next").disabled = !n || S.i >= n - 1;
  $("#edit").hidden = !canEdit();
  // Who presents; Follow only matters while someone else does.
  const other = S.presenter?.active && !amPresenter();
  $("#live").hidden = !S.presenter?.active;
  $("#live-who").textContent = amPresenter() ? "You're presenting" : other ? `${S.presenter.name || "Someone"} is presenting` : "";
  $("#follow").hidden = !other;
  $("#follow").setAttribute("aria-pressed", String(S.follow));
  $("#follow").textContent = S.follow ? "Following" : "Follow";
  $("#follow").title = other ? `${S.follow ? "Following" : "Follow"} ${S.presenter.name || "the presenter"}: jump to their slide` : "";
  $("#present").classList.toggle("on", amPresenter());
  setIcon($("#present .icon"), amPresenter() ? "stop" : "play");
  $("#present-lbl").textContent = amPresenter() ? "Stop presenting" : "Present";
  $("#present").setAttribute("aria-label", amPresenter() ? "Stop presenting" : "Present");
  $("#notes-btn").setAttribute("aria-pressed", String(S.notes));
  $("#design").setAttribute("aria-pressed", String(S.sheet));
}

function moreMenu() {
  const s = cur();
  const notes = { label: S.notes ? "Hide speaker notes" : "Speaker notes", icon: "notes", key: "N", action: toggleNotes };
  // Phones: Edit (watching) and Image (editing) live here instead of the bar.
  menu($("#more"), S.editing ? [
    narrow() ? { label: s?.data.image ? "Change image…" : "Image…", icon: "image", disabled: !s, action: chooseImage } : null,
    notes,
    { label: "Move slide earlier", icon: "left", disabled: !s || S.i === 0, action: () => moveSlide(s.id, S.i - 1) },
    { label: "Move slide later", icon: "right", disabled: !s || S.i >= S.slides.length - 1, action: () => moveSlide(s.id, S.i + 1) },
    s?.data.image ? { label: "Remove image", icon: "image", action: removeImage } : null,
    "-",
    { label: "Delete slide", icon: "trash", danger: true, disabled: !s, action: deleteSlide },
  ] : [
    narrow() && canEdit() ? { label: "Edit slides", icon: "edit", key: "E", action: toggleEdit } : null,
    notes,
    { label: "All slides", icon: "grid", key: "O", action: toggleOverview },
    { label: "Full screen", icon: "expand", key: "F", action: fullscreen },
  ]);
}

const NEW_LAYOUTS = ["bullets", "title", "statement", "split", "image"];
function addMenu() {
  menu($("#add"), [
    { header: "New slide after this one" },
    ...NEW_LAYOUTS.map((l) => ({ label: LAYOUT_NAMES[l], icon: `l-${l}`, action: () => addSlide(l) })),
    "-",
    { label: "Duplicate this slide", icon: "copy", disabled: !cur(), action: duplicateSlide },
  ]);
}

function renderOverview() {
  $("#overview").replaceChildren(...S.slides.map((x, i) => {
    const box = el("div", { onclick: () => { S.overview = false; go(i); } });
    fillSlide(box, x, i + 1, false, true);
    box.classList.toggle("cur", i === S.i);
    // Drag a slide onto another to put it there (editors).
    if (canEdit()) {
      box.draggable = true;
      box.addEventListener("dragstart", (e) => { e.dataTransfer.setData("text/plain", x.id); box.classList.add("dragging"); });
      box.addEventListener("dragend", () => box.classList.remove("dragging"));
      box.addEventListener("dragover", (e) => { e.preventDefault(); box.classList.add("drop"); });
      box.addEventListener("dragleave", () => box.classList.remove("drop"));
      box.addEventListener("drop", (e) => { e.preventDefault(); box.classList.remove("drop"); moveSlide(e.dataTransfer.getData("text/plain"), i); });
    }
    return box;
  }));
}

function moveSlide(id, to) {
  const from = S.slides.findIndex((x) => x.id === id);
  if (from < 0 || from === to) return;
  const rest = S.slides.filter((x) => x.id !== id);
  const before = rest[to - (from < to ? 1 : 0)];
  const prev = rest[rest.indexOf(before) - 1];
  // After the slide dropped on when moving forward, before it when moving back.
  const [a, b] = from < to ? [before, rest[rest.indexOf(before) + 1]] : [prev, before];
  const order = a && b ? (a.data.order + b.data.order) / 2 : a ? a.data.order + 1 : b.data.order - 1;
  slidesC.update(id, { order });
}

function go(i, { fromPresenter = false } = {}) {
  if (!S.slides.length) return render();
  const j = Math.max(0, Math.min(S.slides.length - 1, i));
  if (j !== S.i) S.sel = null;
  S.i = j;
  if (!fromPresenter && amPresenter()) stateC.update("presenter", { slide: S.slides[S.i].id }).catch(() => {});
  render();
}

// ------------------------------------------------------------ live data

slidesC.subscribe((docs) => {
  const id = cur()?.id;
  S.slides = [...docs].sort((a, b) => (a.data.order ?? 0) - (b.data.order ?? 0));
  const j = S.slides.findIndex((s) => s.id === id);
  if (j >= 0) S.i = j;
  else S.i = Math.min(S.i, Math.max(0, S.slides.length - 1));
  rebuild();
});

themeC.subscribe((docs) => {
  S.theme = docs.find((d) => d.id === "main")?.data || {};
  rebuild();
});

stateC.subscribe((docs) => {
  S.presenter = docs.find((d) => d.id === "presenter")?.data || null;
  if (S.follow && S.presenter?.active && !amPresenter()) {
    const j = S.slides.findIndex((s) => s.id === S.presenter.slide);
    if (j >= 0 && j !== S.i) return go(j, { fromPresenter: true });
  }
  render();
});

lm.refs.subscribe(() => rebuild());

// Rebuilds the slide with the new data, unless someone types in it: then
// only its design follows (render), the texts once the caret leaves.
const typingInSlide = () => S.editing && !!document.activeElement?.closest?.("#slide");
function rebuild() {
  if (!typingInSlide()) $("#slide").dataset.id = "";
  render();
}
document.addEventListener("focusout", (e) => {
  if (!e.target.closest?.("#slide")) return;
  setTimeout(() => { if (!typingInSlide() && !S.drag) rebuild(); }, 0);
});

// ------------------------------------------------------------ writing the design

// One change to an item's style or box, on this slide or for all slides.
function setDesign(item, kind, patch, scope = S.scope) {
  const s = cur();
  if (!s) return;
  const clean = (o) => { for (const k of Object.keys(o)) if (o[k] == null || o[k] === "") delete o[k]; return o; };
  if (scope === "slide" || item === "slide" && kind === "box") {
    const field = kind === "box" ? "boxes" : "style";
    const all = clone(s.data[field]);
    all[item] = clean({ ...all[item], ...patch });
    if (!Object.keys(all[item]).length) delete all[item];
    return slidesC.update(s.id, { [field]: all });
  }
  const t = clone(S.theme);
  if (kind === "box") {
    const layout = layoutOf(s);
    t.boxes ??= {}; t.boxes[layout] ??= {};
    t.boxes[layout][item] = clean({ ...t.boxes[layout][item], ...patch });
  } else {
    t.items ??= {};
    t.items[item] = clean({ ...t.items[item], ...patch });
  }
  return writeTheme(t);
}

function writeTheme(t) {
  S.theme = t;
  return themeC.set("main", t).catch((e) => lm.ui.toast(e.message, { type: "error" }));
}

// "Use on all slides": the slide's own style and box of the item become the theme's.
async function promote(item) {
  const s = cur();
  const style = s.data.style?.[item];
  const box = s.data.boxes?.[item];
  if (!style && !box) return lm.ui.toast("This slide has nothing of its own for this element.");
  const t = clone(S.theme);
  if (style) { t.items ??= {}; t.items[item] = { ...t.items[item], ...style }; }
  if (box && item !== "slide") { const l = layoutOf(s); t.boxes ??= {}; t.boxes[l] ??= {}; t.boxes[l][item] = { ...t.boxes[l][item], ...box }; }
  await writeTheme(t);
  await resetItem(item, "slide");
  lm.ui.toast(`${ITEM_NAMES[item]}: used on all slides${box ? ` (position: on all “${LAYOUT_NAMES[layoutOf(s)]}” slides)` : ""}.`);
}

function resetItem(item, scope = S.scope) {
  const s = cur();
  if (scope === "slide") {
    const style = clone(s.data.style), boxes = clone(s.data.boxes);
    delete style[item]; delete boxes[item];
    return slidesC.update(s.id, { style, boxes });
  }
  const t = clone(S.theme);
  if (t.items) delete t.items[item];
  if (t.boxes?.[layoutOf(s)]) delete t.boxes[layoutOf(s)][item];
  return writeTheme(t);
}

// ------------------------------------------------------------ selecting, moving, resizing

function markSelection() {
  const slide = $("#slide");
  slide.querySelectorAll(".item").forEach((b) => {
    const on = S.editing && b.dataset.item === S.sel;
    b.classList.toggle("sel", on);
    b.querySelectorAll(".h").forEach((h) => !on && h.remove());
    if (on && !b.querySelector(".h")) {
      b.append(el("span", { class: "h grip", "data-h": "move", title: "Drag to move" }, "⠿"));
      for (const h of ["nw", "n", "ne", "e", "se", "s", "sw", "w"]) b.append(el("span", { class: `h r ${h}`, "data-h": h }));
    }
  });
  slide.classList.toggle("sel-slide", S.editing && S.sel === "slide");
}

function select(item) {
  if (S.sel === item) return;
  dbg("select", { item });
  S.sel = item;
  markSelection();
  renderInspector();
}

const SNAP = [0, 8, 50, 92, 100];
function snap(v, size) {
  for (const t of SNAP) {
    if (Math.abs(v - t) < 1) return t;
    if (Math.abs(v + size - t) < 1) return t - size;
    if (Math.abs(v + size / 2 - t) < 1 && t === 50) return 50 - size / 2;
  }
  return round(v);
}

$("#slide").addEventListener("pointerdown", (e) => {
  if (!S.editing || !cur() || W.on) return; // writing: a finger pans the zoomed slide (below)
  const h = e.target.closest(".h");
  const box = e.target.closest(".item");
  if (!box) { if (!e.target.closest(".empty")) select("slide"); return; }
  select(box.dataset.item);
  // Images move by dragging them anywhere; text by its grip (a click in text puts the caret there).
  const how = h?.dataset.h || (box.dataset.item === "image" || box.dataset.item === "number" ? "move" : null);
  if (!how) return;
  e.preventDefault();
  const r = $("#slide").getBoundingClientRect();
  const b0 = boxOf(cur(), box.dataset.item);
  S.drag = { item: box.dataset.item, how, x0: e.clientX, y0: e.clientY, b0, b: { ...b0 }, r, box };
  try { box.setPointerCapture(e.pointerId); } catch {} // (not for synthetic events)
  box.classList.add("dragging");
  document.body.classList.add("dragging");
  dbg("drag.start", { item: S.drag.item, how, x: Math.round(e.clientX), y: Math.round(e.clientY), pt: e.pointerType, b0 });
});

$("#slide").addEventListener("pointermove", (e) => {
  const d = S.drag;
  if (!d) return;
  const dx = ((e.clientX - d.x0) / d.r.width) * 100;
  const dy = ((e.clientY - d.y0) / d.r.height) * 100;
  const b = { ...d.b0 };
  if (d.how === "move") {
    b.x = snap(clamp(d.b0.x + dx, -d.b0.w + 2, 98), b.w);
    b.y = snap(clamp(d.b0.y + dy, -d.b0.h + 2, 98), b.h);
  } else {
    if (d.how.includes("e")) b.w = clamp(round(d.b0.w + dx), 2, 200);
    if (d.how.includes("s")) b.h = clamp(round(d.b0.h + dy), 2, 200);
    if (d.how.includes("w")) { const w = clamp(round(d.b0.w - dx), 2, 200); b.x = round(d.b0.x + d.b0.w - w); b.w = w; }
    if (d.how.includes("n")) { const hh = clamp(round(d.b0.h - dy), 2, 200); b.y = round(d.b0.y + d.b0.h - hh); b.h = hh; }
  }
  d.b = b;
  Object.assign(d.box.style, { left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` });
  showGuides(b);
});

function endDrag() {
  const d = S.drag;
  if (!d) return;
  S.drag = null;
  d.box.classList.remove("dragging");
  document.body.classList.remove("dragging");
  dbg("drag.end", { item: d.item, how: d.how, b: d.b });
  showGuides(null);
  const { x, y, w, h } = d.b;
  if (x !== d.b0.x || y !== d.b0.y || w !== d.b0.w || h !== d.b0.h) setDesign(d.item, "box", { x, y, w, h });
  else render();
}
$("#slide").addEventListener("pointerup", endDrag);
$("#slide").addEventListener("pointercancel", endDrag);

function showGuides(b) {
  $("#slide").querySelectorAll(".guide").forEach((g) => g.remove());
  if (!b) return;
  const lines = [];
  for (const t of SNAP.slice(1, -1)) {
    if (b.x === t || b.x + b.w === t || (t === 50 && b.x + b.w / 2 === 50)) lines.push(el("span", { class: "guide v", style: `left:${t}%` }));
  }
  if (b.y + b.h / 2 === 50 || b.y === 50) lines.push(el("span", { class: "guide hz", style: "top:50%" }));
  $("#slide").append(...lines);
}

function nudge(dx, dy) {
  const item = S.sel;
  if (!item || item === "slide") return;
  const b = boxOf(cur(), item);
  setDesign(item, "box", { x: round(b.x + dx), y: round(b.y + dy), w: b.w, h: b.h });
}

// ------------------------------------------------------------ the inspector

let inspTimer = 0;
const later = (fn) => { clearTimeout(inspTimer); inspTimer = setTimeout(fn, 250); };

function field(label, ...kids) { return el("label", { class: "f" }, el("span", {}, label), ...kids); }

function num(value, onset, { step = 0.1, min, max, placeholder } = {}) {
  return el("input", { type: "number", step, min, max, value: value ?? "", placeholder,
    oninput: (e) => later(() => onset(e.target.value === "" ? null : Number(e.target.value))) });
}

function seg(options, value, onset) {
  return el("div", { class: "seg" }, ...options.map(([v, label, title]) => el("button", { class: value === v ? "on" : null, title: title || null, onclick: () => onset(value === v ? null : v) }, label)));
}

function colorField(label, value, onset, tokens) {
  const hex = /^#[0-9a-f]{6}$/i.test(value || "") ? value : "#888888";
  return field(label,
    el("div", { class: "swatches" },
      ...tokens.map((t) => el("button", { class: "sw" + (value === t ? " on" : ""), title: t, style: `--c:${COLOR_TOKENS[t] || t}`, onclick: () => onset(value === t ? null : t) })),
      el("input", { type: "color", value: hex, title: "Any color", oninput: (e) => later(() => onset(e.target.value)) }),
      value != null ? el("button", { class: "clear", title: "Back to the default", onclick: () => onset(null) }, "×") : null));
}

function fontSelect(value, onset, withTheme = true) {
  const opts = [...(withTheme ? [["heading", "Theme: heading"], ["body", "Theme: body"]] : []), ...FONTS.map((f) => [f, f])];
  return el("select", { onchange: (e) => onset(e.target.value || null) },
    el("option", { value: "" }, "Default"), ...opts.map(([v, l]) => el("option", { value: v, selected: v === value }, l)));
}

function renderInspector() {
  const p = $("#inspector");
  const s = cur();
  if (!S.editing) return;
  if (!s) return p.replaceChildren(el("p", { class: "hint" }, "Add a slide to design it."));
  const item = S.sel || "slide";
  const scopeBar = el("div", { class: "scope" },
    seg([["slide", "This slide"], ["all", "All slides"]], S.scope, (v) => { S.scope = v || S.scope; renderInspector(); }));
  // What the controls show: the value in effect where we write.
  const st = styleOf(s, item, S.scope);
  const set = (k) => (v) => setDesign(item, "style", { [k]: v });
  const kids = [
    el("div", { class: "insp-head" }, el("h3", {}, ITEM_NAMES[item]), item !== "slide" ? el("button", { class: "link", onclick: () => select("slide") }, "Slide") : null,
      el("button", { class: "sheet-close", "aria-label": "Close the design panel", title: "Close", onclick: () => { S.sheet = false; render(); } }, icon("close"))),
    scopeBar,
    el("p", { class: "hint" }, S.scope === "slide" ? "Changes apply to this slide only." : item === "slide" ? "Changes apply to every slide: the deck's theme." : `Changes apply to the ${ITEM_NAMES[item].toLowerCase()} of every slide${["slide"].includes(item) ? "" : `; positions to all “${LAYOUT_NAMES[layoutOf(s)]}” slides`}.`),
  ];

  if (item === "slide") {
    kids.push(field("Layout", el("select", { onchange: (e) => changeLayout(e.target.value) }, ...LAYOUTS.map((l) => el("option", { value: l, selected: l === layoutOf(s) }, LAYOUT_NAMES[l])))));
    kids.push(colorField("Background", st.background === "background" ? null : st.background, set("background"), ["surface", "accent", "text", "#ffffff", "#111111"]));
    kids.push(field("Picture", el("div", { class: "row" },
      el("button", { onclick: chooseBackground }, st.image ? "Change…" : "Choose…"),
      st.image ? el("button", { onclick: () => setDesign("slide", "style", { image: null }) }, "Remove") : null)));
    kids.push(el("h4", {}, "Elements"), el("div", { class: "checks" }, ...ITEMS.map((it) =>
      el("label", {}, el("input", { type: "checkbox", checked: shown(s, it), onchange: (e) => setDesign(it, "style", { hidden: !e.target.checked }) }), ITEM_NAMES[it]))));
    if (S.scope === "all") kids.push(...themeControls());
    kids.push(el("div", { class: "row end" },
      S.scope === "slide" ? el("button", { onclick: () => slidesC.update(s.id, { style: {}, boxes: {} }) , title: "Remove this slide's own positions and styles" }, "Reset this slide")
        : el("button", { onclick: () => confirm("Reset the theme (colors, fonts, all-slide styles and positions) for everyone?") && writeTheme({}) }, "Reset theme")));
    return p.replaceChildren(...kids);
  }

  const b = boxOf(s, item);
  const setBox = (k) => (v) => v != null && setDesign(item, "box", { ...b, [k]: v });
  if (TEXT_ITEMS.includes(item)) {
    kids.push(el("h4", {}, "Text"));
    kids.push(field("Font", fontSelect(st.font, set("font"))));
    kids.push(el("div", { class: "row2" },
      field("Size", num(st.size, set("size"), { step: 0.1, min: 0.5, max: 30 })),
      field("Weight", el("select", { onchange: (e) => set("weight")(e.target.value ? Number(e.target.value) : null) },
        el("option", { value: "" }, "Default"), ...[300, 400, 500, 600, 700, 800].map((w) => el("option", { value: w, selected: Math.round((st.weight || 0) / 100) * 100 === w }, w))))));
    kids.push(field("Style", el("div", { class: "row" },
      seg([[true, "I", "Italic"]], !!st.italic, (v) => set("italic")(v ? true : null)),
      seg([[true, "AA", "Uppercase"]], !!st.uppercase, (v) => set("uppercase")(v ? true : null)),
      seg([[true, "☼", "Shadow"]], !!st.shadow, (v) => set("shadow")(v ? true : null)))));
    kids.push(field("Align", el("div", { class: "row" },
      seg([["left", "⇤", "Left"], ["center", "↔", "Center"], ["right", "⇥", "Right"]], st.align || "left", set("align")),
      seg([["top", "⤒", "Top"], ["middle", "↕", "Middle"], ["bottom", "⤓", "Bottom"]], st.valign || "top", set("valign")))));
    kids.push(colorField("Color", st.color, set("color"), ["text", "muted", "accent", "#ffffff"]));
    kids.push(el("div", { class: "row2" },
      field("Letter spacing", num(st.tracking, set("tracking"), { step: 0.005, placeholder: "0" })),
      field("Line height", num(st.leading, set("leading"), { step: 0.05, min: 0.7, max: 3 }))));
    if (item === "bullets") {
      kids.push(el("div", { class: "row2" },
        field("Bullet", el("select", { onchange: (e) => set("bullet")(e.target.value) }, ...[["dot", "• Dot"], ["dash", "– Dash"], ["number", "1. Number"], ["none", "None"]].map(([v, l]) => el("option", { value: v, selected: (st.bullet || "dot") === v }, l)))),
        field("Spacing", num(st.spacing, set("spacing"), { step: 0.1, min: 0, max: 10 }))));
    }
  }
  if (item === "image") {
    kids.push(el("h4", {}, "Image"), field("Fit", seg([["cover", "Fill"], ["contain", "Fit"]], st.fit || "cover", set("fit"))),
      field("Picture", el("div", { class: "row" }, el("button", { onclick: chooseImage }, s.data.image ? "Change…" : "Choose…"), s.data.image ? el("button", { onclick: removeImage }, "Remove") : null)));
  }
  kids.push(el("h4", {}, "Box"));
  kids.push(el("div", { class: "row4" },
    field("X", num(b.x, setBox("x"), { step: 0.5 })), field("Y", num(b.y, setBox("y"), { step: 0.5 })),
    field("W", num(b.w, setBox("w"), { step: 0.5, min: 1 })), field("H", num(b.h, setBox("h"), { step: 0.5, min: 1 }))));
  kids.push(colorField("Fill", st.background, set("background"), ["surface", "accent", "scrim", "#ffffff", "#111111"]));
  kids.push(el("div", { class: "row2" },
    field("Padding", num(st.padding, set("padding"), { step: 0.5, min: 0, max: 20 })),
    field("Corners", num(st.radius, set("radius"), { step: 0.5, min: 0, max: 50 }))));
  kids.push(field("Opacity", el("input", { type: "range", min: 0, max: 1, step: 0.05, value: st.opacity ?? 1, oninput: (e) => later(() => set("opacity")(Number(e.target.value) === 1 ? null : Number(e.target.value))) })));
  kids.push(field("Layer", el("div", { class: "row" },
    el("button", { onclick: () => set("z")((st.z || 1) + 1) }, "Forward"),
    el("button", { onclick: () => set("z")(Math.max(0, (st.z || 1) - 1)) }, "Backward"),
    el("button", { onclick: () => setDesign(item, "style", { hidden: true }) }, "Hide"))));
  kids.push(el("div", { class: "row end" },
    el("button", { onclick: () => resetItem(item), title: S.scope === "slide" ? "Back to the deck's design" : "Back to the template's design" }, "Reset"),
    S.scope === "slide" ? el("button", { class: "primary", onclick: () => promote(item), title: "This slide's style (and position) for this element becomes the deck's" }, "Use on all slides") : null));
  p.replaceChildren(...kids);
}

function themeControls() {
  const t = S.theme;
  const setColor = (k) => (v) => writeTheme({ ...clone(t), colors: { ...t.colors, [k]: v || undefined } });
  const setFont = (k) => (v) => writeTheme({ ...clone(t), fonts: { ...t.fonts, [k]: v || undefined } });
  const swatch = (k, label) => el("label", { class: "tc" },
    el("input", { type: "color", value: t.colors?.[k] || getComputedStyle($("#slide")).getPropertyValue(THEME_COLORS[k]).trim() || "#888888", oninput: (e) => later(() => setColor(k)(e.target.value)) }),
    el("span", {}, label), t.colors?.[k] ? el("button", { class: "clear", title: "Default (follows light and dark mode)", onclick: (e) => { e.preventDefault(); setColor(k)(null); } }, "×") : null);
  return [
    el("h4", {}, "Theme colors"),
    el("div", { class: "theme-colors" }, swatch("background", "Background"), swatch("text", "Text"), swatch("muted", "Muted"), swatch("accent", "Accent"), swatch("surface", "Surface")),
    el("h4", {}, "Theme fonts"),
    el("div", { class: "row2" }, field("Headings", fontSelect(t.fonts?.heading, setFont("heading"), false)), field("Text", fontSelect(t.fonts?.body, setFont("body"), false))),
  ];
}

// ------------------------------------------------------------ editing content

// A bullet back to text: bold (shown bold while editing, Ctrl+B) becomes **…**.
function plain(li) {
  return [...li.childNodes].map((n) => (/^(B|STRONG)$/.test(n.nodeName) && n.textContent.trim() ? `**${n.textContent}**` : n.textContent)).join("").replace(/\*\*\s*\*\*/g, "").trim();
}

let saveTimer = 0;
function collect() {
  const s = cur();
  if (!s) return null;
  const patch = {};
  document.querySelectorAll("#slide [data-field], #notes [data-field]").forEach((e) => {
    const f = e.dataset.field;
    patch[f] = f === "bullets" ? [...e.querySelectorAll("li")].map(plain).filter(Boolean) : e.textContent.trim();
  });
  return { id: s.id, patch };
}
document.addEventListener("input", (e) => {
  if (!S.editing || !e.target.closest("#slide, #notes")) return;
  if (W.on) zoomSoon(); // the caret stays in sight (the scale stays)
  clearTimeout(saveTimer);
  const c = collect();
  saveTimer = setTimeout(() => c && slidesC.update(c.id, c.patch).catch((err) => lm.ui.toast(err.message, { type: "error" })), 500);
});

function orderAfter() {
  const s = cur();
  const next = S.slides[S.i + 1];
  return s ? (next ? (s.data.order + next.data.order) / 2 : s.data.order + 1) : 1;
}

const NEW_SLIDE = {
  bullets: { title: "New slide", bullets: ["First point"] },
  title: { title: "Title", subtitle: "Subtitle" },
  statement: { title: "One thing to remember" },
  split: { title: "New slide", bullets: ["First point"] },
  image: { title: "Caption" },
};
async function addSlide(layout = "bullets") {
  const id = await slidesC.add({ order: orderAfter(), layout, ...NEW_SLIDE[layout] });
  const j = S.slides.findIndex((x) => x.id === id);
  go(j >= 0 ? j : S.i + 1);
  if (layout === "split" || layout === "image") chooseImage();
}

async function duplicateSlide() {
  const s = cur();
  if (!s) return;
  const id = await slidesC.add({ ...clone(s.data), order: orderAfter() });
  const j = S.slides.findIndex((x) => x.id === id);
  go(j >= 0 ? j : S.i + 1);
}

async function deleteSlide() {
  const s = cur();
  if (s && confirm(`Delete slide ${S.i + 1} “${s.data.title || ""}” for everyone?`)) await slidesC.delete(s.id);
}

function changeLayout(layout) {
  const s = cur();
  if (!s || !LAYOUTS.includes(layout)) return;
  const patch = { layout };
  if ((layout === "bullets" || layout === "split") && !s.data.bullets?.length) patch.bullets = [s.data.subtitle || "First point"];
  slidesC.update(s.id, patch);
}

async function chooseImage() {
  const s = cur();
  if (!s) return;
  const r = await lm.files.pick({ accept: "image", title: "Image for this slide" });
  if (!r) return;
  const patch = { image: r.key };
  if (!["split", "image"].includes(s.data.layout)) patch.layout = s.data.bullets?.length ? "split" : "image";
  await slidesC.update(s.id, patch);
}

async function chooseBackground() {
  const r = await lm.files.pick({ accept: "image", title: S.scope === "all" ? "Background picture for every slide" : "Background picture for this slide" });
  if (r) await setDesign("slide", "style", { image: r.key });
}

async function removeImage() {
  const s = cur();
  if (!s?.data.image) return;
  const key = s.data.image;
  const patch = { image: null };
  if (s.data.layout === "image") patch.layout = "statement";
  if (s.data.layout === "split") patch.layout = "bullets";
  await slidesC.update(s.id, patch);
  // Drop the reference when no other slide shows it.
  if (!S.slides.some((x) => x.id !== s.id && x.data.image === key) && !JSON.stringify(S.theme).includes(`"${key}"`)) lm.files.remove(key).catch(() => {});
}

function toggleEdit() {
  if (!canEdit()) return;
  if (S.editing) {
    clearTimeout(saveTimer);
    const c = collect();
    if (c) slidesC.update(c.id, c.patch).catch(() => {});
    document.activeElement?.blur?.();
  }
  S.editing = !S.editing;
  S.sel = S.editing ? "slide" : null;
  S.sheet = false;
  closeMenu();
  $("#slide").dataset.id = ""; // rebuild with or without editable fields
  render();
}

function togglePresent() {
  if (amPresenter()) stateC.set("presenter", { active: false });
  else stateC.set("presenter", { active: true, who: me(), name: lm.user.name, slide: cur()?.id || null });
}

function fullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => lm.ui.toast("Full screen isn't allowed here; use the browser's full screen (F11)."));
}

// ------------------------------------------------------------ write mode (phones)

// A tap in a text while editing on a phone: the slide zooms to that text,
// the host's top bar and our bar step aside, the text's style sits at the
// top (the slide between it and the keyboard). ✓ (or leaving the text) ends
// it and zooms back out.
const textItemOf = (node) => node?.closest?.("#slide [data-field]")?.closest(".item")?.dataset.item || null;

function setWriting(on) {
  if (on === W.on) return;
  dbg("writing", { on, item: W.item });
  W.on = on;
  document.body.classList.toggle("writing", on);
  $("#stylebar").hidden = !on;
  $("#sb-colors").hidden = true;
  lm.ui.writing?.(on);
  // No comment buttons over the text being written (its badges stay).
  lm.comments.ui({ select: !on, hover: !on });
  // Phones have no inspector: nothing stays selected once the text is done.
  if (!on) { W.item = null; W.view = null; S.sel = null; $("#slide").style.transform = ""; render(); }
}

document.addEventListener("focusin", (e) => {
  const item = textItemOf(e.target);
  if (!item || !S.editing || !PHONE.matches || S.drag) return; // (not while an element is dragged)
  if (W.item !== item) W.view = null; // another text: zoomed to it
  W.item = item;
  if (S.sel !== item) { S.sel = item; markSelection(); }
  setWriting(true);
  renderStylebar();
  zoomSoon();
});
document.addEventListener("focusout", () => setTimeout(() => {
  if (W.on && !textItemOf(document.activeElement)) setWriting(false);
}, 0));

function finishWriting() {
  clearTimeout(saveTimer);
  const c = collect();
  if (c) slidesC.update(c.id, c.patch).catch((err) => lm.ui.toast(err.message, { type: "error" }));
  document.activeElement?.blur?.();
  document.getSelection()?.removeAllRanges();
  setWriting(false);
}

// Zoom: when writing starts in a text (and when the visible part of the
// stage changes size: the keyboard), the text (what of its box it fills; at
// least a third of the box) as large as that part allows, never smaller
// than the slide, centred; tall ones from their top. Then the scale stays:
// typing, bold or a bigger size (the text may wrap) only move the slide as
// far as the caret needs to stay in sight. Pinched by two fingers, that
// scale stays. W.view: {k, tx, ty, aw, ah, manual}.
let zoomFrame = 0;
const zoomSoon = () => { cancelAnimationFrame(zoomFrame); zoomFrame = requestAnimationFrame(zoom); };
function zoom() {
  const slide = $("#slide");
  const box = W.on && slide.querySelector(`:scope > .item[data-item="${W.item}"]`);
  if (!box) { slide.style.transform = ""; return; }
  const wrap = $("#wrap");
  const pad = 14, aw = wrap.clientWidth, ah = wrap.clientHeight;
  if (!box.offsetWidth || !box.offsetHeight || !aw || !ah) return;
  const v = W.view;
  if (!v || (!v.manual && (Math.abs(v.aw - aw) > 2 || Math.abs(v.ah - ah) > 2))) W.view = fit(slide, box, aw, ah, pad);
  else { v.aw = aw; v.ah = ah; followCaret(slide, aw, ah, pad); } // (a pinched scale stays)
  applyView(slide, aw, ah);
}
function fit(slide, box, aw, ah, pad) {
  // The text's extent in the slide's own (unzoomed) pixels.
  const sr = slide.getBoundingClientRect();
  const k0 = sr.width / slide.offsetWidth || 1;
  const field = box.querySelector("[data-field]");
  const range = document.createRange();
  range.selectNodeContents(field);
  const tr = range.getBoundingClientRect();
  let x = box.offsetLeft, y = box.offsetTop, w = box.offsetWidth, h = box.offsetHeight;
  if (tr.width && field.textContent.trim()) {
    const tx0 = (tr.left - sr.left) / k0, tw = tr.width / k0;
    const minW = w / 3;
    const ew = Math.min(w, Math.max(minW, tw * 1.15 + 8));
    // Keep the extent inside the box, around the text.
    x = clamp(tx0 + tw / 2 - ew / 2, box.offsetLeft, box.offsetLeft + w - ew);
    w = ew;
    const ty0 = (tr.top - sr.top) / k0, th = tr.height / k0;
    if (th < h) { y = clamp(ty0 - th * 0.25, box.offsetTop, box.offsetTop + h - th * 1.5); h = Math.min(h, th * 1.5); }
  }
  const k = clamp(Math.min((aw - 2 * pad) / w, (ah - 2 * pad) / h), 1, 4);
  const tx = (aw - k * w) / 2 - slide.offsetLeft - k * x;
  const ty = (k * h > ah - 2 * pad ? pad : (ah - k * h) / 2) - slide.offsetTop - k * y;
  dbg("zoom.fit", { item: W.item, k: +k.toFixed(3), aw, ah });
  return { k, tx, ty, aw, ah };
}
// The caret in the slide's own pixels (from the rendered rects, so right
// also in the middle of the zoom's transition).
function caretInSlide(slide) {
  const sel = document.getSelection();
  if (!sel?.rangeCount || !slide.contains(sel.focusNode)) return null;
  const sr = slide.getBoundingClientRect();
  const k0 = sr.width / slide.offsetWidth || 1;
  const rg = sel.getRangeAt(0).cloneRange();
  rg.collapse(false);
  let r = rg.getClientRects()[0] || rg.getBoundingClientRect();
  if (!r || !r.height) r = (sel.focusNode.nodeType === 1 ? sel.focusNode : sel.focusNode.parentElement).getBoundingClientRect();
  if (!r?.height) return null;
  return { x: (r.left - sr.left) / k0, y: (r.top - sr.top) / k0, h: r.height / k0 };
}
function followCaret(slide, aw, ah, pad) {
  const v = W.view, c = caretInSlide(slide);
  if (!c) return;
  const margin = 24;
  const x = slide.offsetLeft + v.tx + v.k * c.x, y = slide.offsetTop + v.ty + v.k * c.y, h = v.k * c.h;
  if (x > aw - margin) v.tx -= x - (aw - margin);
  else if (x < margin) v.tx += margin - x;
  if (y + h > ah - pad) v.ty -= y + h - (ah - pad);
  else if (y < pad) v.ty += pad - y;
}
// Some of the slide always stays on screen (panned by a finger, or followed).
function applyView(slide, aw, ah) {
  const v = W.view, keep = 60;
  v.tx = clamp(v.tx, keep - v.k * slide.offsetWidth - slide.offsetLeft, aw - keep - slide.offsetLeft);
  v.ty = clamp(v.ty, keep - v.k * slide.offsetHeight - slide.offsetTop, ah - keep - slide.offsetTop);
  slide.style.transform = `translate(${v.tx.toFixed(1)}px, ${v.ty.toFixed(1)}px) scale(${v.k.toFixed(3)})`;
}
new ResizeObserver(() => W.on && zoomSoon()).observe($("#wrap"));

// Writing: one finger on the text being written moves the caret letter by
// letter (and a tap puts it at the letter, not at the word's end as iOS
// does); one finger elsewhere moves the zoomed slide around, two pinch it
// (around the point between them; that scale then stays, also when the
// keyboard changes) and move it. The page doesn't scroll (touch-action none
// in write mode).
const fingers = new Map(); // pointerId → {x, y}
let pan = null, pinch = null, panEnded = -Infinity;
// The click on the slide right after a pan or pinch would move the caret: swallowed (not the bar's).
addEventListener("click", (c) => { if (performance.now() - panEnded < 400 && c.target.closest?.("#wrap")) { c.preventDefault(); c.stopPropagation(); } }, true);
const wrapPoint = (x, y) => { const r = $("#wrap").getBoundingClientRect(); return { x: x - r.left, y: y - r.top }; };
function startPan(id, moved, caret = false) {
  const f = fingers.get(id);
  pan = { id, x: f.x, y: f.y, tx: W.view.tx, ty: W.view.ty, moved, caret };
}
// The text being written (the focused field in the slide).
const writingField = () => { const a = document.activeElement; return a?.isContentEditable && a.closest("#slide") ? a : null; };
// The caret at the letter under a point, within the text being written.
function caretAt(x, y) {
  const field = writingField();
  if (!field) return false;
  let r = document.caretRangeFromPoint?.(x, y) || null;
  if (!r && document.caretPositionFromPoint) {
    const p = document.caretPositionFromPoint(x, y);
    if (p) { r = document.createRange(); r.setStart(p.offsetNode, p.offset); }
  }
  if (!r || !field.contains(r.startContainer)) return false;
  r.collapse(true);
  const sel = document.getSelection();
  sel.removeAllRanges();
  sel.addRange(r);
  return true;
}
// A tap in the text: the caret at that letter (after the browser's own
// placing; a double tap still selects a word).
$("#wrap").addEventListener("click", (e) => {
  if (!W.on || e.detail > 1 || !writingField()?.contains(e.target) || !document.getSelection().isCollapsed) return;
  caretAt(e.clientX, e.clientY);
});
function startPinch() {
  const [a, b] = [...fingers.values()];
  const m = wrapPoint((a.x + b.x) / 2, (a.y + b.y) / 2);
  pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, m, k0: W.view.k, tx0: W.view.tx, ty0: W.view.ty };
  if (pan) pan.moved = true;
  $("#slide").classList.add("panning");
  dbg("pinch.start", { k: +W.view.k.toFixed(3) });
}
$("#wrap").addEventListener("pointerdown", (e) => {
  if (!W.on || !W.view || e.pointerType === "mouse") return;
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size === 1) startPan(e.pointerId, false, !!writingField()?.contains(e.target));
  else if (fingers.size === 2) startPinch();
});
$("#wrap").addEventListener("pointermove", (e) => {
  if (!fingers.has(e.pointerId) || !W.view) return;
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const slide = $("#slide"), v = W.view;
  if (pinch && fingers.size >= 2) {
    const [a, b] = [...fingers.values()];
    const m = wrapPoint((a.x + b.x) / 2, (a.y + b.y) / 2);
    const k = clamp(pinch.k0 * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d0, 0.5, 6);
    // The slide point under the fingers' midpoint stays under it (and moves with it).
    const px = (pinch.m.x - slide.offsetLeft - pinch.tx0) / pinch.k0, py = (pinch.m.y - slide.offsetTop - pinch.ty0) / pinch.k0;
    v.k = k;
    v.tx = m.x - slide.offsetLeft - k * px;
    v.ty = m.y - slide.offsetTop - k * py;
    v.manual = true;
  } else if (pan?.caret && e.pointerId === pan.id) {
    if (!pan.moved && Math.hypot(e.clientX - pan.x, e.clientY - pan.y) < 4) return;
    if (!pan.moved) { pan.moved = true; dbg("caret.drag", { x: Math.round(pan.x), y: Math.round(pan.y) }); }
    caretAt(e.clientX, e.clientY);
    return;
  } else if (pan && e.pointerId === pan.id) {
    const dx = e.clientX - pan.x, dy = e.clientY - pan.y;
    if (!pan.moved && Math.hypot(dx, dy) < 8) return;
    if (!pan.moved) { pan.moved = true; slide.classList.add("panning"); dbg("pan.start", { x: Math.round(pan.x), y: Math.round(pan.y) }); }
    v.tx = pan.tx + dx;
    v.ty = pan.ty + dy;
  } else return;
  applyView(slide, $("#wrap").clientWidth, $("#wrap").clientHeight);
});
function liftFinger(e) {
  if (!fingers.delete(e.pointerId)) return;
  const moved = pinch || pan?.moved;
  if (pinch && fingers.size < 2) {
    dbg("pinch.end", { k: +(W.view?.k || 1).toFixed(3) });
    pinch = null;
    // One finger still down: it pans on from here.
    if (fingers.size === 1 && W.view) startPan([...fingers.keys()][0], true);
    else pan = null;
  } else if (pan?.id === e.pointerId) {
    if (pan.moved && !pan.caret) dbg("pan.end", { tx: Math.round(W.view?.tx || 0), ty: Math.round(W.view?.ty || 0), cancel: e.type === "pointercancel" });
    pan = null;
  }
  if (moved) panEnded = performance.now();
  if (!fingers.size) setTimeout(() => $("#slide").classList.remove("panning"), 0);
}
$("#wrap").addEventListener("pointerup", liftFinger);
$("#wrap").addEventListener("pointercancel", liftFinger);
lm.ui.onViewport?.(() => W.on && zoomSoon());

// Points on a 13.33-inch (960 pt) slide, as presentation apps count them.
const PT = 9.6;
const ALIGNS = ["left", "center", "right"];
const SB_COLORS = ["text", "muted", "accent", "#ffffff", "#111111", "#2f6bff", "#1f9d55", "#d64545"];

// A strip wider than the screen: fades at the edges with more to scroll (.more-l, .more-r).
function edgeFades(strip) {
  const mark = () => {
    strip.classList.toggle("more-l", strip.scrollLeft > 2);
    strip.classList.toggle("more-r", strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 2);
  };
  strip.addEventListener("scroll", mark, { passive: true });
  new ResizeObserver(mark).observe(strip);
  return mark;
}
const markStyleFades = edgeFades($("#stylebar .sb-tools"));
const markColorFades = edgeFades($("#sb-colors"));

function renderStylebar() {
  const s = cur();
  if (!W.on || !s || !W.item) return;
  const st = styleOf(s, W.item);
  const bar = $("#stylebar");
  $("#sb-size").textContent = `${Math.round((st.size ?? 2) * PT)} pt`;
  bar.querySelector('[data-act="bold"]').classList.toggle("on", (st.weight ?? 400) >= 600);
  bar.querySelector('[data-act="italic"]').classList.toggle("on", !!st.italic);
  bar.querySelector('[data-act="upper"]').classList.toggle("on", !!st.uppercase);
  bar.querySelector('[data-act="color"]').classList.toggle("on", !$("#sb-colors").hidden);
  $("#sb-align use").setAttribute("href", `#i-align-${ALIGNS.includes(st.align) ? st.align : "left"}`);
  $("#sb-swatch").style.background = color(st.color) || "var(--ink)";
  markStyleFades();
  if (!$("#sb-colors").hidden) {
    const own = s.data.style?.[W.item]?.color;
    $("#sb-colors").replaceChildren(
      el("button", { class: "sw def" + (own == null ? " on" : ""), "data-color": "", title: "The deck's color", "aria-label": "Default color" }, "Default"),
      ...SB_COLORS.map((c) => el("button", { class: "sw" + (own === c ? " on" : ""), "data-color": c, title: c, "aria-label": `Color ${c}`, style: `--c:${COLOR_TOKENS[c] || c}` })));
    markColorFades();
  }
}

function styleText(act) {
  const s = cur();
  const item = W.item;
  if (!s || !item) return;
  const st = styleOf(s, item);
  const set = (patch) => setDesign(item, "style", patch, "slide");
  if (act === "smaller" || act === "bigger") {
    const pt = Math.round((st.size ?? 2) * PT);
    const step = pt > 40 ? 4 : pt > 14 ? 2 : 1;
    set({ size: Math.round(clamp((pt + (act === "bigger" ? step : -step)) / PT, 0.5, 30) * 100) / 100 });
  } else if (act === "bold") set({ weight: (st.weight ?? 400) >= 600 ? 400 : 700 });
  else if (act === "italic") set({ italic: st.italic ? null : true });
  else if (act === "upper") set({ uppercase: st.uppercase ? null : true });
  else if (act === "align") set({ align: ALIGNS[(ALIGNS.indexOf(st.align || "left") + 1) % 3] });
  else if (act === "color") { $("#sb-colors").hidden = !$("#sb-colors").hidden; renderStylebar(); }
}

$("#stylebar").addEventListener("mousedown", (e) => e.preventDefault()); // the text keeps the focus (and the keyboard stays)
$("#stylebar").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.color != null) { setDesign(W.item, "style", { color: b.dataset.color || null }, "slide"); $("#sb-colors").hidden = true; renderStylebar(); return; }
  if (b.dataset.act === "done") return finishWriting();
  styleText(b.dataset.act);
});

// ------------------------------------------------------------ controls

function toggleNotes() { S.notes = !S.notes; render(); }
function toggleOverview() { S.overview = !S.overview; render(); }
function toggleFollow() {
  S.follow = !S.follow;
  render();
  if (S.follow) stateC.list().then((d) => { S.presenter = d.find((x) => x.id === "presenter")?.data || null; const j = S.slides.findIndex((s) => s.id === S.presenter?.slide); if (S.presenter?.active && j >= 0) go(j, { fromPresenter: true }); });
}

$("#prev").onclick = () => go(S.i - 1);
$("#next").onclick = () => go(S.i + 1);
$("#count").onclick = toggleOverview;
$("#edit").onclick = toggleEdit;
$("#done").onclick = toggleEdit;
$("#add").onclick = addMenu;
$("#image").onclick = chooseImage;
$("#design").onclick = () => { S.sheet = !S.sheet; render(); };
$("#present").onclick = togglePresent;
$("#notes-btn").onclick = toggleNotes;
$("#full").onclick = fullscreen;
$("#more").onclick = moreMenu;
$("#follow").onclick = toggleFollow;
NARROW.addEventListener("change", () => { S.sheet = false; render(); });

// A click goes to the next slide, unless it ended a text selection (to comment on it) or a swipe.
let swipe = null, swiped = false;
$("#slide").addEventListener("click", (e) => {
  if (swiped) { swiped = false; return; }
  if (!S.editing && !e.target.closest("a") && document.getSelection().isCollapsed) go(S.i + 1);
});
// Touch: swipe left for the next slide, right for the previous one (not while editing).
$("#wrap").addEventListener("pointerdown", (e) => {
  swiped = false;
  swipe = e.pointerType !== "mouse" && !S.editing && !S.overview ? { x: e.clientX, y: e.clientY } : null;
});
$("#wrap").addEventListener("pointerup", (e) => {
  if (!swipe) return;
  const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
  swipe = null;
  if (Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * Math.abs(dy)) { swiped = true; go(S.i + (dx < 0 ? 1 : -1)); }
});
$("#wrap").addEventListener("pointercancel", () => { swipe = null; });

// The comments panel shows a thread's place: go to its slide (and open the notes for a note).
lm.comments.onAnchor(({ record }) => {
  if (!record || record[0] !== "slides") return;
  const i = S.slides.findIndex((x) => x.id === record[1]);
  if (record[2] === "note") S.notes = true;
  if (i >= 0) { S.overview = false; go(i); }
});

document.addEventListener("keydown", (e) => {
  if (openMenu) {
    const items = [...openMenu.box.querySelectorAll("button:not([disabled])")];
    const i = items.indexOf(document.activeElement);
    if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); return closeMenu(true); }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus(); }
    return;
  }
  const inText = e.target.closest?.("[contenteditable], input, textarea, select");
  if (e.key === "Escape") {
    if (S.overview) { S.overview = false; render(); }
    else if (inText) e.target.blur();
    else if (S.editing && S.sel && S.sel !== "slide") select("slide");
    else if (S.editing) toggleEdit();
    return;
  }
  if (inText || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  // While editing, with an element selected: arrows move it, Delete hides it on this slide.
  if (S.editing && S.sel && S.sel !== "slide") {
    const step = e.shiftKey ? 2 : 0.5;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[k]) { e.preventDefault(); return nudge(...moves[k]); }
    if (k === "Delete" || k === "Backspace") { e.preventDefault(); setDesign(S.sel, "style", { hidden: true }, "slide"); return select("slide"); }
  }
  if (k === "ArrowRight" || k === "PageDown" || k === " ") { e.preventDefault(); go(S.i + 1); }
  else if (k === "ArrowLeft" || k === "PageUp") { e.preventDefault(); go(S.i - 1); }
  else if (k === "Home") go(0);
  else if (k === "End") go(S.slides.length - 1);
  else if (k === "e" || k === "E") toggleEdit();
  else if (k === "n" || k === "N") toggleNotes();
  else if (k === "o" || k === "O") toggleOverview();
  else if (k === "p" || k === "P") togglePresent();
  else if (k === "f" || k === "F") fullscreen();
});

// ------------------------------------------------------------ export
// "Export as PDF" (doc.json "outputs": pdf, application/pdf; lm.export): every slide on a page of
// its own (16:9, 13.333 × 7.5 in), built in #print for the browser's print
// and taken away afterwards. The runtime prints in the light theme.
lm.export.on("pdf", () => {
  if (!S.slides.length) throw new Error("There are no slides to export yet");
  const editing = S.editing;
  S.editing = false; // no placeholders or empty boxes on paper
  const pages = el("div", { id: "print" }, ...S.slides.map((s, i) => {
    const box = el("section");
    fillSlide(box, s, `${i + 1}`, false);
    return box;
  }));
  S.editing = editing;
  document.body.append(pages);
  return () => pages.remove();
});

render();
