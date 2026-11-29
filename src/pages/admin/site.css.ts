// Stilurile globale ale site-ului, servite si previzualizarii din admin,
// ca adminul sa foloseasca mereu aceleasi culori/fonturi ca site-ul.
import type { APIRoute } from "astro";
import css from "../../styles/global.css?raw";

export const GET: APIRoute = () =>
  new Response(css, { headers: { "Content-Type": "text/css; charset=utf-8" } });
