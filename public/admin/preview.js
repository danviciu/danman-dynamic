/*
 * Previzualizare live in admin: arata produsul/proiectul/articolul/prima pagina ca pe site,
 * in timp ce completezi. Culorile si fonturile vin din stilurile site-ului (/admin/site.css).
 */
(function () {
  "use strict";
  var CMS = window.CMS;
  var h = window.h;
  var createClass = window.createClass;
  if (!CMS || !h || !createClass) return;

  var site = { categories: {}, defaults: {}, counts: {} };
  fetch("/admin/preview-data.json")
    .then(function (r) {
      return r.ok ? r.json() : site;
    })
    .then(function (data) {
      site = data;
    })
    .catch(function () {});

  CMS.registerPreviewStyle("/admin/site.css");
  CMS.registerPreviewStyle("/admin/preview.css");
  CMS.registerPreviewStyle(
    "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400..800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap",
  );

  /* ---------- ajutoare ---------- */
  var toJS = function (value) {
    return value && typeof value.toJS === "function" ? value.toJS() : value;
  };
  var dataOf = function (props) {
    return toJS(props.entry.get("data")) || {};
  };
  // Pozele vechi (/img/... in afara de uploads) sunt deja pe site; cele noi vin din CMS.
  var src = function (props, path) {
    if (!path) return "";
    if (/^\/img\//.test(path) && !/^\/img\/uploads\//.test(path)) return path;
    var asset = props.getAsset(path);
    return asset ? asset.toString() : path;
  };
  var imagesOf = function (props, list) {
    return (list || [])
      .map(function (item) {
        return src(props, typeof item === "string" ? item : item && item.image);
      })
      .filter(Boolean);
  };
  var paragraphs = function (text) {
    return String(text || "")
      .split(/\n+/)
      .map(function (p) {
        return p.trim().replace(/^[-*]\s+/, "• ");
      })
      .filter(Boolean)
      .map(function (p, i) {
        return h("p", { key: i }, p);
      });
  };
  var price = function (d) {
    var format = new Intl.NumberFormat("ro-RO").format;
    if (Number(d.price) > 0) return format(d.price) + " RON";
    if (Number(d.priceFrom) > 0) return "De la " + format(d.priceFrom) + " RON";
    return "Preț la cerere";
  };
  var block = function (title, children) {
    return h("section", { className: "content-block" }, h("h2", {}, title), children);
  };
  var listOf = function (items) {
    return h(
      "ul",
      {},
      (items || []).map(function (t, i) {
        return h("li", { key: i }, t);
      }),
    );
  };
  var gallery = function (images, title) {
    return h(
      "div",
      { className: "card pv-gallery" },
      images.length
        ? h("img", { className: "pv-main", src: images[0], alt: title })
        : h("div", { className: "pv-empty" }, "Adaugă o poză și o vezi aici"),
      images.length > 1 &&
        h(
          "div",
          { className: "pv-thumbs" },
          images.map(function (image, i) {
            return h("img", { key: i, src: image, alt: "" });
          }),
        ),
    );
  };
  var header = function () {
    return h(
      "div",
      { className: "site-header pv-header" },
      h(
        "div",
        { className: "brand" },
        h("img", { className: "pv-logo", src: "/img/brand/logo-mark.webp", alt: "" }),
        h(
          "span",
          { className: "brand-text" },
          h("span", { className: "brand-name" }, "DANMAN"),
          h("span", { className: "brand-sub" }, "Woodworks"),
        ),
      ),
    );
  };
  var page = function () {
    return h.apply(null, ["div", { className: "pv-page" }].concat(Array.prototype.slice.call(arguments)));
  };
  var template = function (render) {
    return createClass({
      render: function () {
        return h("div", {}, header(), render(this.props, dataOf(this.props)));
      },
    });
  };

  /* ---------- produs ---------- */
  var Product = template(function (props, d) {
    var images = imagesOf(props, d.images);
    var category = site.categories[d.category] || d.category;
    var def = site.defaults || {};
    var faqs = d.faqs && d.faqs.length ? d.faqs : def.faqs || [];
    var title = d.title || "Denumirea produsului";

    return page(
      gallery(images, title),
      h(
        "div",
        { className: "card" },
        h(
          "div",
          { className: "card-content" },
          category && h("span", { className: "chip" }, category),
          h("h1", {}, title),
          d.shortDesc && h("p", { className: "pv-lead" }, d.shortDesc),
          h(
            "div",
            { className: "pv-meta" },
            h("div", {}, h("b", {}, "Preț"), h("strong", {}, price(d))),
            h(
              "div",
              {},
              h("b", {}, "Termen de execuție"),
              h("strong", {}, d.leadTimeDays ? d.leadTimeDays + " zile" : "La cerere"),
            ),
          ),
          h("span", { className: "cta-btn" }, def.ctaLabel || "Cere ofertă"),
          h("div", { className: "prose content-block" }, paragraphs(d.longDesc)),
          d.options &&
            d.options.length > 0 &&
            block(
              "Opțiuni disponibile",
              d.options.map(function (o, i) {
                return h(
                  "div",
                  { key: i },
                  h("p", { className: "pv-lead" }, o && o.nume),
                  listOf(
                    ((o && o.valori) || []).map(function (v) {
                      return v && v.nume + (v.cost_add > 0 ? " (+" + v.cost_add + " RON)" : "");
                    }),
                  ),
                );
              }),
            ),
          d.benefits && d.benefits.length > 0 && block("Avantaje", listOf(d.benefits)),
          d.materialsText && block("Materiale și finisaje", h("p", {}, d.materialsText)),
          d.dimensionsText && block("Dimensiuni", h("p", {}, d.dimensionsText)),
          block("Livrare și montaj", h("p", {}, d.shippingText || def.shipping)),
          block("Întreținere", h("p", {}, d.careText || def.care)),
          faqs.length > 0 &&
            block(
              "Întrebări frecvente",
              faqs.map(function (f, i) {
                return h("p", { key: i }, h("b", {}, f && f.q), h("br"), f && f.a);
              }),
            ),
        ),
      ),
      h("h2", { className: "pv-section" }, "Cum apare în catalog"),
      h(
        "div",
        { className: "card pv-card" },
        images[0] && h("img", { src: images[0], alt: "" }),
        h(
          "div",
          { className: "card-content" },
          category && h("span", { className: "chip" }, category),
          h("h3", {}, title),
          h("strong", { className: "pv-price" }, price(d)),
        ),
      ),
    );
  });

  /* ---------- proiect ---------- */
  var Project = template(function (props, d) {
    var title = d.title || "Denumirea proiectului";
    var meta = [site.categories[d.category] || d.category, d.location, d.year].filter(Boolean).join(" · ");
    return page(
      gallery(imagesOf(props, d.images), title),
      h(
        "div",
        { className: "card" },
        h(
          "div",
          { className: "card-content" },
          meta && h("span", { className: "chip" }, meta),
          h("h1", {}, title),
          h("div", { className: "prose" }, paragraphs(d.story || d.shortDesc)),
          h("span", { className: "cta-btn" }, site.projectCta || "Cere ofertă"),
        ),
      ),
    );
  });

  /* ---------- blog ---------- */
  var Post = createClass({
    render: function () {
      var d = dataOf(this.props);
      var cover = src(this.props, d.coverImage);
      return h(
        "div",
        {},
        header(),
        page(
          h(
            "div",
            { className: "card" },
            cover && h("img", { className: "pv-main", src: cover, alt: "" }),
            h(
              "div",
              { className: "card-content" },
              h("h1", {}, d.title || "Titlul articolului"),
              h("div", { className: "prose" }, this.props.widgetFor("body")),
            ),
          ),
        ),
      );
    },
  });

  /* ---------- prima pagina ---------- */
  var Home = template(function (props, d) {
    var hero = d.hero || {};
    var benefits = d.benefits || {};
    var process = d.process || {};
    var cta = d.cta || {};
    var fill = function (value) {
      return String(value || "").replace(/\{(categorii|produse|proiecte)\}/g, function (m, key) {
        return site.counts[key] || m;
      });
    };
    var sectionTitle = function (s) {
      return s && s.title
        ? h("div", { className: "pv-section" }, h("h2", { className: "section-title" }, s.title), s.lead && h("p", {}, s.lead))
        : null;
    };
    var cards = function (items) {
      return (items || []).map(function (item, i) {
        return h(
          "div",
          { key: i, className: "card pv-item" },
          h("div", { className: "card-content" }, h("h3", {}, item && item.title), h("p", {}, item && item.text)),
        );
      });
    };
    return page(
      h("p", { className: "pv-eyebrow" }, hero.eyebrow),
      h("h1", {}, hero.title),
      h("p", { className: "pv-lead" }, hero.lead),
      h(
        "p",
        { className: "pv-actions" },
        h("span", { className: "cta-btn" }, hero.primaryLabel),
        h("span", { className: "secondary-btn" }, hero.secondaryLabel),
      ),
      hero.image && h("div", { className: "card" }, h("img", { className: "pv-main", src: src(props, hero.image), alt: "" })),
      h(
        "div",
        { className: "pv-meta" },
        (d.trust || []).map(function (t, i) {
          return h("div", { key: i }, h("strong", {}, fill(t && t.value)), h("span", {}, t && t.label));
        }),
      ),
      sectionTitle(d.categories),
      sectionTitle(benefits),
      cards(benefits.items),
      sectionTitle(process),
      cards(process.steps),
      sectionTitle(d.featured),
      sectionTitle(d.projects),
      h(
        "div",
        { className: "pv-cta" },
        h("h2", {}, cta.title),
        h("p", {}, cta.text),
        h("span", { className: "cta-btn" }, cta.label),
      ),
    );
  });

  CMS.registerPreviewTemplate("products", Product);
  CMS.registerPreviewTemplate("products_advanced", Product);
  CMS.registerPreviewTemplate("projects", Project);
  CMS.registerPreviewTemplate("projects_advanced", Project);
  CMS.registerPreviewTemplate("blog", Post);
  CMS.registerPreviewTemplate("home", Home);
})();
