// Genereaza la build CSS-ul care pune poza, categoria si pretul pe cardurile din admin.
// E doar CSS (fara JS care sa modifice interfata Decap), deci nu poate strica CMS-ul.
// O intrare nou adaugata primeste poza pe card dupa publicare (urmatorul build).
import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { basename } from "node:path";
import globalCss from "../../styles/global.css?raw";
import { formatPrice, getCategory } from "../../utils/catalog";
import { existingImages, thumbnailUrl } from "../../utils/images";

/** Sir CSS sigur: fara ghilimele, backslash, "<" sau linii noi interpretate. */
const cssString = (value: string) =>
  `"${value.replace(/[^\p{L}\p{N} .,–—·()+-]/gu, (c) => `\\${c.codePointAt(0)!.toString(16)} `)}"`;

interface Card {
  collections: string[];
  file: string;
  images: Array<string | undefined>;
  badge?: string;
  price?: string;
  draft: boolean;
}

const rule = ({ collections, file, images, badge, price, draft }: Card) => {
  const selector = collections
    .map((name) => `a[href$=${JSON.stringify(`/collections/${name}/entries/${file}`)}]`)
    .join(",");
  const cover = existingImages(images)[0];
  const vars = [
    cover ? `--thumb:url(${JSON.stringify(thumbnailUrl(cover))});--no-thumb:""` : "",
    badge ? `--badge:${cssString(badge)}` : "",
    price ? `--price:${cssString(price)}` : "",
    draft ? "--card-opacity:.5" : "",
  ].filter(Boolean);
  return `${selector}{${vars.join(";")}}`;
};

const fileSlug = (entry: { id: string; filePath?: string }) =>
  entry.filePath ? basename(entry.filePath, ".md") : entry.id;

export const GET: APIRoute = async () => {
  const tokens = globalCss.match(/:root\s*\{[^}]*\}/)?.[0] ?? "";

  const products = (await getCollection("products")).map((entry) =>
    rule({
      collections: ["products", "products_advanced"],
      file: fileSlug(entry),
      images: entry.data.images.map((i) => i.image),
      badge: getCategory(entry.data.category)?.name ?? entry.data.category,
      price: entry.data.draft ? "Ascuns" : formatPrice(entry.data),
      draft: entry.data.draft,
    }),
  );
  const projects = (await getCollection("projects")).map((entry) =>
    rule({
      collections: ["projects", "projects_advanced"],
      file: fileSlug(entry),
      images: entry.data.images.map((i) => i.image),
      badge: getCategory(entry.data.category)?.name ?? "Proiect",
      price: entry.data.draft ? "Ascuns" : entry.data.location,
      draft: entry.data.draft,
    }),
  );
  const posts = (await getCollection("blog")).map((entry) =>
    rule({
      collections: ["blog"],
      file: fileSlug(entry),
      images: [entry.data.coverImage],
      badge: "Articol",
      price: entry.data.draft ? "Ascuns" : undefined,
      draft: entry.data.draft,
    }),
  );

  return new Response([tokens, ...products, ...projects, ...posts].join("\n"), {
    headers: { "Content-Type": "text/css; charset=utf-8" },
  });
};
