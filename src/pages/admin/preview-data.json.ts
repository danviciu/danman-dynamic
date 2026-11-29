// Datele publice de care are nevoie previzualizarea din admin (nume categorii, texte implicite).
import type { APIRoute } from "astro";
import home from "../../data/home.json";
import pages from "../../data/pages.json";
import { categories, getActiveCategories, getProducts, getProjects } from "../../utils/catalog";

export const GET: APIRoute = async () => {
  const [products, projects, active] = await Promise.all([getProducts(), getProjects(), getActiveCategories()]);
  return new Response(
    JSON.stringify({
      categories: Object.fromEntries(categories.map((c) => [c.slug, c.name])),
      defaults: pages.productDefaults,
      projectCta: pages.projects.ctaLabel,
      homeCta: home.cta.label,
      counts: { produse: products.length, proiecte: projects.length, categorii: active.length },
    }),
    { headers: { "Content-Type": "application/json; charset=utf-8" } },
  );
};
