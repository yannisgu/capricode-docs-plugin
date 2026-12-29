// The site's HTML from the doc's data. One module for both sides: site.js
// (on the server: the viewers' view, the published site, Export) and
// editor.js (in the editor's page: the same markup, its texts editable).
// Plain ES module: no DOM, no lm.
//
// Data (collections of the doc):
//   site   one record "site": {name, tagline, accent, footer}
//   pages  {title, slug, order, blocks: [{id, type, …fields}]}   slug "" = the home page
// Blocks are this template's own idea: each type below lists its fields
// (text: written in place in the editor; image: a reference of the doc; link:
// a page's slug or an address).

export const BLOCKS = {
  hero: {
    label: "Hero",
    fields: [
      { key: "title", label: "Title", text: true },
      { key: "text", label: "Text", text: true, multi: true },
      { key: "button", label: "Button text", text: true },
      { key: "link", label: "Button link", link: true },
      { key: "image", label: "Background image", image: true },
    ],
    sample: { title: "A headline that says it all", text: "One or two sentences about what this is and who it's for.", button: "Get in touch", link: "" },
  },
  text: {
    label: "Text",
    fields: [
      { key: "heading", label: "Heading", text: true },
      { key: "text", label: "Text", text: true, multi: true },
    ],
    sample: { heading: "A heading", text: "Write a paragraph here.\n\nAn empty line starts a new one." },
  },
  image: {
    label: "Image",
    fields: [
      { key: "image", label: "Image", image: true },
      { key: "caption", label: "Caption", text: true },
      { key: "wide", label: "Full width", flag: true },
    ],
    sample: { caption: "" },
  },
  columns: {
    label: "Three columns",
    fields: [1, 2, 3].flatMap((n) => [
      { key: `title${n}`, label: `Title ${n}`, text: true },
      { key: `text${n}`, label: `Text ${n}`, text: true, multi: true },
    ]),
    sample: { title1: "First", text1: "What's first.", title2: "Second", text2: "What's next.", title3: "Third", text3: "And then." },
  },
  quote: {
    label: "Quote",
    fields: [
      { key: "text", label: "Quote", text: true, multi: true },
      { key: "by", label: "By", text: true },
    ],
    sample: { text: "A sentence someone said about this.", by: "A name" },
  },
  button: {
    label: "Button",
    fields: [
      { key: "label", label: "Text", text: true },
      { key: "link", label: "Link", link: true },
    ],
    sample: { label: "Learn more", link: "" },
  },
};

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** A page's address segment: lower-case letters, digits and dashes. */
export const slugify = (s) =>
  String(s || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

/** The pages in order (the home page first). */
export function pagesOf(records) {
  return (records || [])
    .map((r) => ({ id: r.id, ...r.data, blocks: Array.isArray(r.data?.blocks) ? r.data.blocks : [] }))
    .sort((a, b) => (a.slug === "" ? -1 : b.slug === "" ? 1 : (a.order ?? 0) - (b.order ?? 0)));
}

/** The site's settings with defaults. */
export function siteOf(records, docTitle) {
  const s = (records || []).find((r) => r.id === "site")?.data || {};
  return { name: s.name || docTitle || "Website", tagline: s.tagline || "", accent: /^#[0-9a-f]{6}$/i.test(s.accent || "") ? s.accent : "#2f6fed", footer: s.footer || "" };
}

/**
 * A whole page as HTML.
 * ctx: {site, page, pages, base (links: base + "/" + slug), assets (the code's
 * files: site.css), image(key) → url, edit (the editor: data-b/data-f on texts)}
 */
export function pageHtml(ctx) {
  const { site, page, pages, assets } = ctx;
  const title = page.slug === "" ? site.name : `${page.title} · ${site.name}`;
  const desc = site.tagline || "";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${desc ? `<meta name="description" content="${esc(desc)}">` : ""}
<link rel="stylesheet" href="${esc(assets)}/site.css">
</head>
<body style="--accent: ${esc(site.accent)}">
${bodyHtml(ctx)}
</body>
</html>`;
}

/** What's inside <body>: header with the navigation, the blocks, the footer. */
export function bodyHtml(ctx) {
  const { site, page, pages } = ctx;
  const nav = pages
    .filter((p) => p.slug !== "" && p.nav !== false)
    .map((p) => `<a href="${esc(href(ctx, p.slug))}"${p.id === page.id ? ' aria-current="page"' : ""}>${esc(p.title)}</a>`)
    .join("");
  const blocks = page.blocks.map((b) => blockHtml(b, ctx)).join("\n");
  const empty = !page.blocks.length && !ctx.edit ? `<section class="b-text"><p>This page is empty.</p></section>` : "";
  return `<header class="site-head"><a class="site-name" href="${esc(href(ctx, ""))}">${esc(site.name)}</a><nav>${nav}</nav></header>
<main>
${blocks}${empty}
</main>
<footer class="site-foot">${esc(site.footer || `© ${site.name}`)}</footer>`;
}

/** A link field: a page's slug ("" home), an address, or a #anchor. */
export function href(ctx, link) {
  const l = String(link ?? "").trim();
  if (/^(https?:|mailto:|tel:|#)/i.test(l)) return l;
  const base = (ctx.base || "").replace(/\/+$/, "");
  return `${base}/${slugify(l)}`;
}

/** One block. Texts carry data-b (the block) and data-f (the field) in the editor. */
export function blockHtml(b, ctx) {
  const t = (key, tag, cls = "") => {
    const v = b[key] || "";
    if (!v && !ctx.edit) return "";
    const attrs = ctx.edit ? ` data-b="${esc(b.id)}" data-f="${esc(key)}"` : "";
    return `<${tag}${cls ? ` class="${cls}"` : ""}${attrs}>${esc(v).replace(/\n/g, "<br>")}</${tag}>`;
  };
  const img = (key) => (b[key] && ctx.image ? ctx.image(b[key]) : null);
  const id = ctx.edit ? ` data-block="${esc(b.id)}"` : "";
  switch (b.type) {
    case "hero": {
      const bg = img("image");
      return `<section class="b-hero${bg ? " has-image" : ""}"${id}${bg ? ` style="background-image: url('${esc(bg)}')"` : ""}>
  <div class="inner">${t("title", "h1")}${t("text", "p")}${b.button || ctx.edit ? `<a class="button" href="${esc(href(ctx, b.link))}">${t("button", "span")}</a>` : ""}</div>
</section>`;
    }
    case "text":
      return `<section class="b-text"${id}>${t("heading", "h2")}${t("text", "p")}</section>`;
    case "image": {
      const src = img("image");
      const pic = src ? `<img src="${esc(src)}" alt="${esc(b.caption || "")}" loading="lazy">` : ctx.edit ? `<div class="placeholder">Choose an image</div>` : "";
      return `<figure class="b-image${b.wide ? " wide" : ""}"${id}>${pic}${t("caption", "figcaption")}</figure>`;
    }
    case "columns":
      return `<section class="b-columns"${id}>${[1, 2, 3].map((n) => `<div>${t(`title${n}`, "h3")}${t(`text${n}`, "p")}</div>`).join("")}</section>`;
    case "quote":
      return `<blockquote class="b-quote"${id}>${t("text", "p")}${t("by", "cite")}</blockquote>`;
    case "button":
      return `<p class="b-button"${id}><a class="button" href="${esc(href(ctx, b.link))}">${t("label", "span")}</a></p>`;
    default:
      return ctx.edit ? `<section class="b-text"${id}><p>Unknown block “${esc(b.type)}”</p></section>` : "";
  }
}
