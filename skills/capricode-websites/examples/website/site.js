// The site (doc.json outputs.web, the viewers' view and the published site):
// one HTML page per page of the doc, rendered on the server by render.js.
// Links use urls.base (under /w/<slug>/ once published), the stylesheet
// urls.assets (the code's own files).
import { pageHtml, pagesOf, siteOf, slugify } from "./render.js";

export default function (doc, options, urls) {
  const pages = pagesOf(doc.collections.pages);
  const site = siteOf(doc.collections.site, doc.title);
  const image = (key) => doc.refs[key]?.url || null;
  const ctx = { site, pages, base: urls.base, assets: urls.assets, image, edit: false };
  const out = {};
  if (!pages.some((p) => p.slug === "")) pages.unshift({ id: "home", title: site.name, slug: "", blocks: [] });
  for (const page of pages) {
    const slug = page.slug === "" ? "" : slugify(page.slug || page.title);
    if (slug === "404" || (slug && out[`/${slug}`])) continue;
    out[`/${slug}`] = pageHtml({ ...ctx, page });
  }
  out["/404"] = pageHtml({
    ...ctx,
    page: { id: "404", title: "Not found", slug: "404", blocks: [{ id: "x", type: "text", heading: "This page doesn't exist", text: "Go back to the home page." }] },
  });
  return out;
}
