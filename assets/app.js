/* Jorge Parraga-Alava — researcher profile
   Minimalist, blue/white, Avenir. Top-right menu. Separate pages.
   Publications live from ORCID (+ local enrichment) with pagination.
   Dynamic plain-language post generation from Crossref. */

(function () {
  "use strict";

  /* ---------- thin scroll-progress bar pinned to the top of the viewport ---------- */
  (function initScrollProgress() {
    function boot() {
      const bar = document.createElement("div");
      bar.id = "scroll-progress";
      document.body.appendChild(bar);
      let ticking = false;
      function update() {
        const h = document.documentElement;
        const scrollTop = h.scrollTop || document.body.scrollTop;
        const height = h.scrollHeight - h.clientHeight;
        bar.style.width = (height > 0 ? (scrollTop / height) * 100 : 0) + "%";
        ticking = false;
      }
      function onScroll() {
        if (!ticking) {
          window.requestAnimationFrame(update);
          ticking = true;
        }
      }
      document.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
      update();
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else boot();
  })();

  const LANG = document.documentElement.lang === "es" ? "es" : "en";
  const ROOT = document.body.dataset.root || ".";

  // PWA (the manifest link is declared in each page <head>)
  if ('serviceWorker' in navigator) navigator.serviceWorker.register(ROOT + '/sw.js').catch(()=>{});

  // Contador de visitas (assets/visitas.js): se carga aquí para no repetirlo en cada página.
  // Cambia VISITAS_V (AAAAMMDD-HHMM) cada vez que edites config.js, visitas.js o visitas.css.
  const VISITAS_V = "20261011-1415";
  (function cargarVisitas() {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = ROOT + "/assets/visitas.css?v=" + VISITAS_V;
    document.head.appendChild(css);
    ["config.js", "visitas.js"].forEach((f) => {
      const s = document.createElement("script");
      s.src = ROOT + "/assets/" + f + "?v=" + VISITAS_V;
      s.async = false;  // config.js debe correr antes que visitas.js
      document.body.appendChild(s);
    });
  })();

  // Fade Up Observer
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('visible'); observer.unobserve(e.target); }
    });
  }, { threshold: 0.1 });

  const PAGE = document.body.dataset.page;
  const POST_PAGE = LANG === "es" ? "entrada.html" : "post.html";
  const ORCID_ID = "0000-0001-8558-9122";
  const PAGE_SIZE = 6;
  const NEWS_PAGE = 6;
  // works hidden from the site (and therefore from the metrics)
  const EXCLUDE_DOIS = new Set([]);
  const isExcluded = (p) => p && EXCLUDE_DOIS.has((p.doi || "").toLowerCase());

  const T = {
    en: {
      journal: "Journal", conference: "Conference", software: "Software", book: "Book",
      paper: "New paper", news: "Posts",
      readMore: "Read the post", cite: "BibTeX", copied: "BibTeX copied", doi: "DOI",
      openAccess: "Open access", all: "All", post: "Post", aboutPaper: "About the paper", readPaper: "Read the paper", aboutBook: "About the book", readBook: "Read the book",
      readOriginalPaper: "Read the original paper",
      postLink: "Explanatory post", article: "Article", minRead: "min read", cvEdu: "Education", cvExp: "Academic experience", cvAwards: "Awards & recognition", cvBackground: "Background",
      cvProjects: "Research projects", projResearch: "Research projects", projSoftware: "Software",
      projRole: "Role", projFunder: "Funded by", projStatus: "Status", projReg: "Reg.",
      projNote: "Only the most notable projects are shown.", dsDownload: "Download", copiedCmd: "Copied",
      projOpen: "Open project site", projLabel: "Research project", projBack: "All projects", projNone: "Project not found.",
      stOngoing: "Ongoing", stProposal: "Proposal", stCompleted: "Completed",
      projSummary: "Summary",
      railProjects: "Projects", railTools: "Software", railData: "Datasets",
      projProject: "Project", projProjectSub: "Description and objective", projTeam: "Team", projTeamSub: "People and institutions", projResultsSub: "Publications and observatories",
      projSections: "Sections of the project", projBackground: "Background", projObjective: "General objective", projTop: "Top of page", projAlignment: "Alignment", projRefs: "References",
      tmPI: "Director", tmRes: "Researchers", tmPhd: "PhD students", tmMs: "Master's students", tmBsc: "Undergraduate students", projPartners: "Partner institutions",
      projPublications: "Publications", projObservatories: "Observatories", projSoftwareH: "Software", projWebsites: "Websites", projObservatory: "Observatory",
      projPubEmpty: "Papers from this project will be listed here as they are published.",
      projResults: "Results", projPaper: "Paper", projWebsite: "Website", projNoResults: "Papers, software and websites from this project will be listed here as they are published.",
      cvToolbox: "Tools & databases",
      tbTool: "Tool", tbSoftware: "Software", tbDatabase: "Database",
      tbTools: "Tools & software", tbDatabases: "Datasets",
      tbOpen: "Open", tbTodo: "To be completed",
      dsName: "Dataset", dsDomain: "Domain", dsDesc: "Description", dsYear: "Year", dsRepo: "Repository",
      usedIn: "Used in publications",
      views: "views", viewsOne: "view", shareWa: "Share on WhatsApp",
      empty: "Nothing here yet.", notFound: "Post not found.", loadingOrcid: "Loading publications from ORCID…",
      syncedOrcid: "Live from ORCID", worksTotal: "publications",
      back: "Back", prev: "← Prev", next: "Next →", pageOf: (a, b) => `Page ${a} of ${b}`, goTo: "Go to",
      backNews: "← All posts", generating: "Preparing a plain-language summary…",
      autoNote: "Summary generated automatically from the publication metadata.",
      autoSummary: "Read a plain-language summary of this paper, generated from its abstract.",
      loadFail: "Could not load data. Serve the site with a local server (python3 -m http.server) instead of opening the file directly.",
      orcidFail: "Could not reach ORCID. Showing the curated list instead.",
      dlAll: "Download all publications (Word)", pubsExportTitle: "Publications", pubsExportSub: "APA 7th Edition",
      pubsExportGenerated: (d) => `Generated on ${d}`, dlPreparing: "Preparing…", contact: "Contact",
      ytEmpty: "No videos yet.", ytFail: "Could not load the videos. Watch them on YouTube instead.",
      citedByScholar: (n) => `${n} ${n === 1 ? "citation" : "citations"} (Scholar)`,
      citedByOpenAlex: (n) => `${n} ${n === 1 ? "citation" : "citations"} (OpenAlex)`,
      advMetricsShow: "Show advanced bibliometrics",
      advMetricsHide: "Hide advanced bibliometrics",
      advMetricsBadge: "8 more",
      sortLabel: "Sort by:",
      yearLabel: "Year", allYears: "All years", quartileLabel: "Quartile", allQuartiles: "All quartiles", typeLabel: "Type", allTypes: "All types", clearFilters: "Clear all",
      sortRecent: "Newest first",
      sortCites: "Most cited",
      sortTitle: "Title (A–Z)",
      summaryCount: (shown, total, cites) => `Showing ${shown} of ${total} publications · ${cites} citations`,
      liveSyncText: "Calculated live via OpenAlex & ORCID",
      chartTitle: (a, b) => `Scientific trajectory (${a}–${b})`,
      chartPubs: "Publications",
      chartCites: "Citations",
      perYear: "per year",
      chartOa: "Open Access"
    },
    es: {
      journal: "Revista", conference: "Congreso", software: "Software", book: "Libro",
      paper: "Nuevo artículo", news: "Posts",
      readMore: "Leer el post", cite: "BibTeX", copied: "BibTeX copiado", doi: "DOI",
      openAccess: "Acceso abierto", all: "Todas", post: "Post", aboutPaper: "Sobre el artículo", readPaper: "Leer el paper", aboutBook: "Sobre el libro", readBook: "Leer el libro",
      readOriginalPaper: "Leer el paper original",
      postLink: "Post explicativo de la publicación", article: "Artículo", minRead: "min de lectura", cvEdu: "Educación", cvExp: "Experiencia académica", cvAwards: "Premios y reconocimientos", cvBackground: "Formación",
      cvProjects: "Proyectos de investigación", projResearch: "Proyectos de investigación", projSoftware: "Software",
      projRole: "Rol", projFunder: "Financia", projStatus: "Estado", projReg: "Reg.",
      projNote: "Se muestran solo los proyectos más destacados.", dsDownload: "Descargar", copiedCmd: "Copiado",
      projOpen: "Abrir sitio del proyecto", projLabel: "Proyecto de investigación", projBack: "Todos los proyectos", projNone: "Proyecto no encontrado.",
      stOngoing: "Vigente", stProposal: "Propuesta", stCompleted: "Finalizado",
      projSummary: "Resumen",
      railProjects: "Proyectos", railTools: "Software", railData: "Datos",
      projProject: "Proyecto", projProjectSub: "Descripción y objetivo", projTeam: "Equipo", projTeamSub: "Personas e instituciones", projResultsSub: "Publicaciones y observatorios",
      projSections: "Secciones del proyecto", projBackground: "Antecedentes", projObjective: "Objetivo general", projTop: "Volver arriba", projAlignment: "Alineación", projRefs: "Referencias",
      tmPI: "Director", tmRes: "Investigadores", tmPhd: "Estudiantes de doctorado", tmMs: "Estudiantes de maestría", tmBsc: "Estudiantes de grado", projPartners: "Instituciones socias",
      projPublications: "Publicaciones", projObservatories: "Observatorios", projSoftwareH: "Software", projWebsites: "Sitios web", projObservatory: "Observatorio",
      projPubEmpty: "Los artículos de este proyecto se listarán aquí a medida que se publiquen.",
      projResults: "Resultados", projPaper: "Artículo", projWebsite: "Sitio web", projNoResults: "Los artículos, el software y los sitios web de este proyecto se listarán aquí a medida que se publiquen.",
      cvToolbox: "Herramientas y bases de datos",
      tbTool: "Herramienta", tbSoftware: "Software", tbDatabase: "Base de datos",
      tbTools: "Herramientas y software", tbDatabases: "Bases de datos",
      tbOpen: "Acceder", tbTodo: "Por completar",
      dsName: "Conjunto de datos", dsDomain: "Dominio", dsDesc: "Descripción", dsYear: "Año", dsRepo: "Repositorio",
      usedIn: "Usado en publicaciones",
      views: "vistas", viewsOne: "vista", shareWa: "Compartir en WhatsApp",
      empty: "Aún no hay contenido.", notFound: "Entrada no encontrada.", loadingOrcid: "Cargando publicaciones desde ORCID…",
      syncedOrcid: "En vivo desde ORCID", worksTotal: "publicaciones",
      back: "Volver", prev: "← Ant.", next: "Sig. →", pageOf: (a, b) => `Página ${a} de ${b}`, goTo: "Ir a",
      backNews: "← Todos los posts", generating: "Preparando un resumen divulgativo…",
      autoNote: "Resumen generado automáticamente a partir de los metadatos de la publicación.",
      autoSummary: "Lee un resumen en lenguaje simple de este artículo, generado a partir de su abstract.",
      loadFail: "No se pudieron cargar los datos. Sirve el sitio con un servidor local (python3 -m http.server).",
      orcidFail: "No se pudo conectar con ORCID. Se muestra la lista curada.",
      dlAll: "Descargar todas las publicaciones (Word)", pubsExportTitle: "Publicaciones", pubsExportSub: "Edición APA 7",
      pubsExportGenerated: (d) => `Generado el ${d}`, dlPreparing: "Preparando…", contact: "Contacto",
      ytEmpty: "Aún no hay videos.", ytFail: "No se pudieron cargar los videos. Míralos directo en YouTube.",
      citedByScholar: (n) => `${n} ${n === 1 ? "cita" : "citas"} (Scholar)`,
      citedByOpenAlex: (n) => `${n} ${n === 1 ? "cita" : "citas"} (OpenAlex)`,
      advMetricsShow: "Ver métricas bibliométricas avanzadas",
      advMetricsHide: "Ocultar métricas avanzadas",
      advMetricsBadge: "8 más",
      sortLabel: "Ordenar por:",
      yearLabel: "Año", allYears: "Todos los años", quartileLabel: "Cuartil", allQuartiles: "Todos los cuartiles", typeLabel: "Tipo", allTypes: "Todos los tipos", clearFilters: "Quitar todos",
      sortRecent: "Más recientes",
      sortCites: "Más citadas",
      sortTitle: "Título (A–Z)",
      summaryCount: (shown, total, cites) => `Mostrando ${shown} de ${total} publicaciones · ${cites} citas`,
      liveSyncText: "Calculado en vivo vía OpenAlex y ORCID",
      chartTitle: (a, b) => `Trayectoria científica (${a}–${b})`,
      chartPubs: "Publicaciones",
      chartCites: "Citas",
      perYear: "por año",
      chartOa: "Acceso Abierto"
    }
  }[LANG];

  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pick = (v) => (v && typeof v === "object" && (v.en || v.es) ? (v[LANG] || v.en || v.es) : v);
  const normDoi = (d) => (d || "").toLowerCase().replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "").replace(/^doi:\s*/i, "").trim();

  const VER = 167;
  // Si fetch falla (por ejemplo al abrir el HTML con doble clic, file://), se usa la copia embebida de los datos.
  let embedLoad = null;
  const fromEmbed = (name) => {
    if (!embedLoad) embedLoad = window.__SITE_DATA ? Promise.resolve() : new Promise((ok, no) => {
      const sc = document.createElement("script"); sc.src = `${ROOT}/assets/data-embed.js?v=${VER}`; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc);
    });
    return embedLoad.then(() => { if (!window.__SITE_DATA || !(name in window.__SITE_DATA)) throw new Error(name + ": no embed"); return window.__SITE_DATA[name]; });
  };
  const fetchJSON = (name) => fetch(`${ROOT}/data/${name}.json?v=${VER}`).then((r) => {
    if (!r.ok) throw new Error(name + ": " + r.status); return r.json();
  }).catch((err) => fromEmbed(name).catch(() => { throw err; }));

  /* ---------- line icons (stroke = currentColor) ---------- */
  const svg = (inner, w) => `<svg width="${w || 15}" height="${w || 15}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  const ICON = {
    scholar: svg('<path d="M12 3 2 8l10 5 10-5-10-5Z"/><path d="M5 10v5c0 1.5 3.1 3 7 3s7-1.5 7-3v-5"/><path d="M22 8v5"/>'),
    scopus: svg('<circle cx="12" cy="12" r="9"/><path d="M15 9.2a4 4 0 1 0 0 5.6"/>'),
    wos: svg('<circle cx="12" cy="12" r="2.2"/><circle cx="5" cy="6" r="1.6"/><circle cx="19" cy="6" r="1.6"/><circle cx="5" cy="18" r="1.6"/><circle cx="19" cy="18" r="1.6"/><path d="M10.3 10.6 6.2 7M13.7 10.6 17.8 7M10.3 13.4 6.2 17M13.7 13.4 17.8 17"/>'),
    orcid: svg('<circle cx="12" cy="12" r="9"/><line x1="9.2" y1="9" x2="9.2" y2="16.5"/><circle cx="9.2" cy="6.6" r=".2"/><path d="M12.4 9v7.5h2.2a3.75 3.75 0 0 0 0-7.5h-2.2Z"/>'),
    dblp: svg('<line x1="8" y1="6" x2="20" y2="6"/><line x1="8" y1="12" x2="20" y2="12"/><line x1="8" y1="18" x2="20" y2="18"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>'),
    github: svg('<path d="M9 19c-4 1.5-4-2-6-2.5m12 4.5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1-.3-3.4 1.3a11.6 11.6 0 0 0-6 0C6.9 3.5 5.9 3.8 5.9 3.8a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4.5 10.2c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>'),
    link: svg('<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.5-1.5"/>', 13),
    external: svg('<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>', 13),
    cite: svg('<path d="M7 8H5a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h1v3l3-3a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2Z"/><path d="M18 8h-2a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h1v3l3-3a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2Z"/>', 13),
    copy: svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>', 13),
    download: svg('<path d="M12 3v12"/><polyline points="7 10 12 15 17 10"/><path d="M5 19h14"/>', 13),
    dataset: svg('<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.6 3.1 3 7 3s7-1.4 7-3V6"/><path d="M5 12v6c0 1.6 3.1 3 7 3s7-1.4 7-3v-6"/>', 18),
    papers: svg('<path d="M6 2h9l5 5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z"/><path d="M15 2v5h5"/><line x1="9" y1="13" x2="16" y2="13"/><line x1="9" y1="17" x2="14" y2="17"/>', 13),
    oa: svg('<rect x="4" y="11" width="16" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/><circle cx="12" cy="15.5" r="1.3"/>', 13),
    doc: svg('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z"/><polyline points="14 3 14 9 20 9"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>', 13),
    mail: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>', 14),
    arrow: svg('<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>', 12),
    read: svg('<path d="M12 6.5C9 3.5 4.5 4 3 4v13c1.5 0 6-.5 9 2.5M12 6.5C15 3.5 19.5 4 21 4v13c-1.5 0-6-.5-9 2.5M12 6.5V19"/>', 16),
    cal: svg('<rect x="3" y="4.5" width="18" height="16" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="8" y1="2.5" x2="8" y2="6"/><line x1="16" y1="2.5" x2="16" y2="6"/>', 13),
    clock: svg('<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>', 13),
    eye: svg('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>', 13),
    pin: svg('<path d="M12 21s7-6.4 7-11.5A7 7 0 1 0 5 9.5C5 14.6 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.3"/>', 13),
    whatsapp: svg('<path d="M3 21l1.4-4.4A8 8 0 1 1 8.6 19.6 8 8 0 0 1 3 21Z"/><path d="M8.7 8.4c.3 0 .5.35.6.6l.5 1.35c.05.15.05.3-.05.45l-.45.6c-.1.15-.1.3 0 .45.35.6.85 1.2 1.4 1.65.55.45 1.15.8 1.75 1.05.15.05.3.05.4-.05l.55-.55c.15-.15.3-.15.45-.1l1.3.55c.25.1.55.3.55.6 0 .6-.4 1.2-.95 1.4-.6.25-1.3.3-2.15 0a7.2 7.2 0 0 1-2.9-1.85 7.2 7.2 0 0 1-1.85-2.9c-.3-.85-.25-1.55 0-2.15.2-.55.8-.95 1.4-.95Z"/>', 13),
    tJournal: svg('<path d="M4 5a2 2 0 0 1 2-2h5v16H6a2 2 0 0 0-2 2V5Z"/><path d="M20 5a2 2 0 0 0-2-2h-5v16h5a2 2 0 0 1 2 2V5Z"/>', 13),
    tConf: svg('<rect x="3" y="4" width="18" height="12" rx="2"/><line x1="12" y1="16" x2="12" y2="20"/><line x1="8" y1="20" x2="16" y2="20"/><polyline points="8.5 11 11 8.5 13 10.5 16 7"/>', 13),
    tBook: svg('<path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2V5Z"/><path d="M4 20a2 2 0 0 0 2 2h13v-4"/><line x1="9" y1="8" x2="14" y2="8"/>', 13),
    tSoft: svg('<polyline points="9 8 5 12 9 16"/><polyline points="15 8 19 12 15 16"/>', 13),
    // metric icons
    mPub: svg('<path d="M4 4h9l3 3v13H4z"/><path d="M13 4v3h3"/><line x1="7" y1="12" x2="13" y2="12"/><line x1="7" y1="16" x2="12" y2="16"/>'),
    mCite: svg('<path d="M7 7H4v5h3v5l3-3V7zM17 7h-3v5h3v5l3-3V7z"/>'),
    mH: svg('<line x1="4" y1="20" x2="20" y2="20"/><rect x="5" y="12" width="3.5" height="8"/><rect x="10.5" y="7" width="3.5" height="13"/><rect x="16" y="14" width="3.5" height="6"/>'),
    mOa: svg('<rect x="4" y="11" width="16" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/><circle cx="12" cy="15.5" r="1.3"/>'),
    mCpp: svg('<line x1="7" y1="18" x2="17" y2="6"/><circle cx="7.5" cy="7.5" r="1.6"/><circle cx="16.5" cy="16.5" r="1.6"/>'),
    mI10: svg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.4"/><circle cx="12" cy="12" r="0.6" fill="currentColor"/>'),
    mG: svg('<circle cx="12" cy="12" r="8"/><path d="M15.5 9.5A4 4 0 1 0 16 14h-3"/>'),
    mM: svg('<polyline points="4 16 10 10 13 13 20 6"/><polyline points="15 6 20 6 20 11"/>'),
    mAuth: svg('<circle cx="9" cy="8" r="3"/><path d="M3.5 20a5.5 5.5 0 0 1 11 0"/><path d="M16 6a3 3 0 0 1 0 6"/><path d="M17 14.5a5.5 5.5 0 0 1 3.5 5.5"/>'),
    mFirst: svg('<polygon points="12 3 14.5 9 21 9.5 16 13.7 17.6 20 12 16.5 6.4 20 8 13.7 3 9.5 9.5 9"/>'),
    mIntl: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14.5 14.5 0 0 1 0 18"/><path d="M12 3a14.5 14.5 0 0 0 0 18"/>'),
    mCited: svg('<circle cx="12" cy="12" r="9"/><polyline points="8 12.5 11 15.5 16 9"/>'),
    mChart: svg('<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>'),
    comments: svg('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'),
    chevronDown: svg('<path d="m6 9 6 6 6-6"/>', 13)
  };
  function socialIcon(label) {
    const k = label.toLowerCase();
    if (k.includes("scholar")) return ICON.scholar;
    if (k.includes("scopus")) return ICON.scopus;
    if (k.includes("science") || k.includes("wos")) return ICON.wos;
    if (k.includes("orcid")) return ICON.orcid;
    if (k.includes("dblp")) return ICON.dblp;
    if (k.includes("github")) return ICON.github;
    return ICON.link;
  }

  // development-platform icons for tools — minimalist line style, matching the
  // footer's social icons (stroke = currentColor, no fills)
  const PLATFORM_LOGO = {
    r: svg('<path d="M7 5v14"/><path d="M7 5h6a4 4 0 0 1 0 8H7"/><path d="M11.4 13 17 19"/>', 18),
    web: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18Z"/>', 18)
  };

  /* ---------- text utils ---------- */
  function md(text) {
    return String(text || "").split(/\n\s*\n/).map((blk) => {
      let b = esc(blk.trim()); if (!b) return "";
      b = b.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>")
           .replace(/`(.+?)`/g, "<code>$1</code>")
           .replace(/\[(.+?)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
      if (b.startsWith("## ")) return `<h2>${b.slice(3)}</h2>`;
      return `<p>${b.replace(/\n/g, "<br>")}</p>`;
    }).join("\n");
  }
  const firstPara = (t) => String(t || "").split(/\n\s*\n/)[0] || "";
  const stripJats = (t) => {
    let s = String(t || "");
    // Crossref/OpenAlex sometimes double-escape JATS markup (e.g. "&amp;lt;jats:italic&amp;gt;");
    // decode entities repeatedly (bounded) so any nested escaping is fully resolved before we strip tags.
    // DOMParser builds an inert document: unlike innerHTML on a detached element, it never loads
    // images or runs handlers (<img onerror=...>) found in third-party abstracts.
    const toText = (html) => new DOMParser().parseFromString(html, "text/html").body.textContent || "";
    for (let i = 0; i < 3; i++) {
      const decoded = toText(s);
      if (decoded === s) break;
      s = decoded;
    }
    // now remove any real/decoded tags (JATS <italic>, <sub>, <mml:...>, etc.)
    s = toText(s.replace(/<[^>]+>/g, " "));
    // normalize unicode (combining forms -> precomposed) so accents render consistently
    if (s.normalize) s = s.normalize("NFC");
    return s
      .replace(/\s+/g, " ")
      .replace(/\s+([,.;:!?])/g, "$1")   // stray space before punctuation left by tag removal
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "") // stray control chars
      .trim();
  };
  const fmtDate = (iso) => { try { return new Date(iso + "T12:00:00").toLocaleDateString(LANG === "es" ? "es-EC" : "en-GB", { year: "numeric", month: "short", day: "numeric" }); } catch (e) { return iso; } };
  const boldSelf = (a) => {
    const marked = a.map((x) => /parraga|párraga/i.test(x) ? `<b>${esc("Jorge Párraga-Álava")}</b>` : esc(x));
    if (marked.length <= 1) return marked.join("");
    const conj = LANG === "es" ? " y " : " and ";
    return marked.slice(0, -1).join(", ") + conj + marked[marked.length - 1];
  };
  const typeLabel = (t) => T[t] || (t === "journal-article" ? T.journal : /conf|proceed/.test(t || "") ? T.conference : t) || "";

  function bibtex(p) {
    const key = (p.authors && p.authors[0] || "ref").split(/\s+/).pop().toLowerCase().replace(/[^a-z]/g, "") + (p.year || "");
    const kind = p.type === "book" ? "book" : p.type === "journal" ? "article" : "inproceedings";
    const field = p.type === "book" ? "publisher" : p.type === "journal" ? "journal" : "booktitle";
    const L = [`@${kind}{${key},`, `  author    = {${(p.authors || []).join(" and ")}},`,
      `  title     = {${p.title}},`, `  ${field} = {${p.venue || ""}},`, `  year      = {${p.year || ""}},`];
    if (p.pages) L.push(`  pages     = {${p.pages}},`);
    if (p.doi) L.push(`  doi       = {${p.doi}},`);
    L.push("}"); return L.join("\n");
  }
  function toast(msg) {
    let t = $("#toast"); if (!t) { t = document.createElement("div"); t.id = "toast"; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 1700);
  }
  const indexPosts = (posts) => {
    const m = {};
    (posts.items || []).forEach((p) => {
      if (p.id) m[p.id] = p;
      if (p.doi) m[normDoi(p.doi)] = p;
    });
    return m;
  };


  function updateGoto(container, pages, current, onGo) {
    if (!container) return;
    let g = container.querySelector(".goto");
    if (!g) {
      g = document.createElement("label");
      g.className = "goto";
      g.innerHTML = `<span>${T.goTo}</span><select aria-label="${T.goTo}"></select>`;
      container.appendChild(g);
      g.querySelector("select").addEventListener("change", (e) => onGo(parseInt(e.target.value, 10)));
    }
    const sel = g.querySelector("select");
    if (sel.options.length !== pages) {
      sel.innerHTML = "";
      for (let i = 0; i < pages; i++) {
        const o = document.createElement("option");
        o.value = String(i); o.textContent = String(i + 1);
        sel.appendChild(o);
      }
    }
    sel.value = String(current);
    g.style.display = pages > 1 ? "inline-flex" : "none";
  }

  /* ---------- Crossref ---------- */
  function crossref(doi) {
    return fetch("https://api.crossref.org/works/" + encodeURIComponent(doi))
      .then((r) => { if (!r.ok) throw new Error("cr " + r.status); return r.json(); })
      .then((j) => {
        const m = j.message || {};
        const authors = (m.author || []).map((a) => [a.given, a.family].filter(Boolean).join(" ")).filter(Boolean);
        let year = null;
        for (const k of ["published-print", "published-online", "issued"]) {
          const dp = (m[k] || {})["date-parts"]; if (dp && dp[0] && dp[0][0]) { year = dp[0][0]; break; }
        }
        const ct = m["container-title"] || [];
        const venueName = stripJats(ct[0] || "");
        const venueLooksLikeConference = /conference|proceedings|symposium|workshop|congress|congreso/i.test(venueName);
        let type = m.type === "journal-article" ? "journal" : /proceed|conf/.test(m.type || "") ? "conference" : /^(book|monograph|edited-book|reference-book)$/.test(m.type || "") ? "book" : "other";
        if (venueLooksLikeConference) type = "conference";
        return {
          title: stripJats((m.title || [""])[0]), authors, venue: venueName, year,
          volume: m.volume || null, issue: m.issue || null,
          pages: m.page || null, type, abstract: stripJats(m.abstract || ""),
          openAccess: (m.license || []).some((l) => /creativecommons/.test(l.URL || ""))
        };
      });
  }

  /* ---------- secondary abstract source: OpenAlex (covers many DOIs Crossref lacks) ---------- */
  function openAlexAbstract(doi) {
    return fetch("https://api.openalex.org/works/https://doi.org/" + encodeURIComponent(doi))
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const idx = j && j.abstract_inverted_index;
        if (!idx) return "";
        const words = [];
        Object.keys(idx).forEach((w) => { idx[w].forEach((pos) => { words[pos] = w; }); });
        return words.join(" ").replace(/\s+/g, " ").trim();
      })
      .catch(() => "");
  }
  function topicLabel(t) { return String(t || "").replace(/-/g, " "); }
  /* crude EN/ES language guess so we never silently pass off an English abstract as a Spanish one */
  function looksEnglish(text) {
    const t = " " + String(text || "").toLowerCase() + " ";
    const en = (t.match(/ (the|and|of|is|with|this|were|from|study|using|based) /g) || []).length;
    const es = (t.match(/ (el|la|los|las|de|que|es|con|este|esta|estudio|para|una|del) /g) || []).length;
    return en > es;
  }

  /* ---------- dynamic bilingual post from metadata (Crossref abstract) ---------- */
  function splitParagraphs(text, n) {
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    // Abbreviations whose trailing "." must not be treated as a sentence end.
    const ABBR = /\b(et al|e\.g|i\.e|vs|cf|approx|fig|figs|eq|eqs|no|pp|p|vol|ref|refs|dr|mr|mrs|ms|prof|st|dept|resp|resp|vol|no)\.$/i;
    const raw = clean.match(/[^.!?]+[.!?]+(?:["')\]]+)?\s*/g) || [clean];
    const sents = [];
    for (const piece of raw) {
      const trimmed = piece.trim();
      if (!trimmed) continue;
      const prev = sents[sents.length - 1];
      // merge with previous fragment if it ended on a known abbreviation, or if this
      // fragment is just a lone number/letter (decimal points, initials, "Fig. 3.")
      if (prev && (ABBR.test(prev) || /\d\.$/.test(prev) && /^\d/.test(trimmed) || /^[a-z0-9]$/i.test(trimmed.replace(/[.)\]]+$/, "")))) {
        sents[sents.length - 1] = (prev + " " + trimmed).trim();
      } else {
        sents.push(trimmed);
      }
    }
    if (sents.length <= 1) return [clean];
    const per = Math.max(1, Math.ceil(sents.length / n)), out = [];
    for (let i = 0; i < sents.length; i += per) out.push(sents.slice(i, i + per).join(" ").trim());
    return out.filter(Boolean);
  }
  function buildPost(meta, doi) {
    const venue = meta.venue || "";
    const abs = meta.abstract || "";
    const oaEn = meta.openAccess ? " It is open access, so anyone can read it in full." : "";
    const oaEs = meta.openAccess ? " Es de acceso abierto, así que cualquiera puede leerlo completo." : "";
    const abstractIsEnglish = abs && looksEnglish(abs);
    const esNote = abstractIsEnglish
      ? `*Nota: aún no hay una versión en español de este resumen; se muestra tal como aparece en la fuente original (inglés).*\n\n`
      : "";

    let en, es;
    if (abs) {
      const parts = splitParagraphs(abs, 3);
      en = parts.join("\n\n") +
        `\n\nYou can read the full paper through the link below.${oaEn}`;
      es = esNote + parts.join("\n\n") +
        `\n\nPuedes leer el artículo completo en el enlace de abajo.${oaEs}`;
    } else {
      const topics = (meta.topics || []).map(topicLabel);
      const topicsEn = topics.length
        ? `Based on its publication record, this work relates to ${topics.slice(0, 3).join(", ")}.\n\n`
        : "";
      const topicsEs = topics.length
        ? `Según su registro de publicación, este trabajo se relaciona con ${topics.slice(0, 3).join(", ")}.\n\n`
        : "";
      en = `The publisher does not provide a public abstract for this work, so this page is limited to what is listed in its metadata; the full details live in the paper itself.\n\n` +
        topicsEn +
        `You can read the full paper through the link below.${oaEn}`;
      es = `La editorial no ofrece un resumen público de este trabajo, así que esta página se limita a lo que indican sus metadatos; los detalles completos están en el propio artículo.\n\n` +
        topicsEs +
        `Puedes leer el artículo completo en el enlace de abajo.${oaEs}`;
    }

    return {
      auto: true, doi,
      date: (meta.year ? meta.year + "-01-01" : new Date().toISOString().slice(0, 10)),
      type: meta.type === "conference" ? "conference" : meta.type === "software" ? "software" : meta.type === "book" ? "book" : "journal",
      title: { en: meta.title, es: meta.title },
      summary: {
        en: `New publication${venue ? " in " + venue : ""}${meta.year ? " (" + meta.year + ")" : ""}.`,
        es: `Nueva publicación${venue ? " en " + venue : ""}${meta.year ? " (" + meta.year + ")" : ""}.`
      },
      body: { en, es },
      links: doi ? [{ label: "DOI", url: "https://doi.org/" + doi }] : []
    };
  }

  /* ---------- publication card ---------- */
  /* ---------- shared: curated list + ORCID live fetch/merge (used by Publications and News pages) ---------- */
  function curatedPubsSorted(pubs) {
    return [...pubs.items].sort((a, b) => (b.year || 0) - (a.year || 0) || (b.date || "").localeCompare(a.date || "") || (b.citations || 0) - (a.citations || 0));
  }
  function fetchLivePubs(pubs) {
    const localByDoi = {}; pubs.items.forEach((p) => { if (p.doi) localByDoi[normDoi(p.doi)] = p; });
    return fetch(`https://pub.orcid.org/v3.0/${ORCID_ID}/works`, { headers: { Accept: "application/json" } })
      .then((r) => { if (!r.ok) throw new Error("orcid " + r.status); return r.json(); })
      .then((data) => {
        const groups = data.group || [];
        const works = groups.map((g) => g["work-summary"] && g["work-summary"][0]).filter(Boolean).map((w) => {
          const title = (w.title && w.title.title && w.title.title.value) || "";
          const year = (w["publication-date"] && w["publication-date"].year && w["publication-date"].year.value) || null;
          const month = (w["publication-date"] && w["publication-date"].month && w["publication-date"].month.value) || null;
          const day = (w["publication-date"] && w["publication-date"].day && w["publication-date"].day.value) || null;
          const date = year ? `${year}-${String(month || 1).padStart(2, "0")}-${String(day || 1).padStart(2, "0")}` : null;
          const jt = (w["journal-title"] && w["journal-title"].value) || "";
          let doi = null;
          const ids = (w["external-ids"] && w["external-ids"]["external-id"]) || [];
          const d = ids.find((e) => e["external-id-type"] === "doi"); if (d) doi = d["external-id-value"];
          const wtype = (w.type || "").toLowerCase();
          const type = wtype.includes("journal") ? "journal" : (wtype.includes("conference") || wtype.includes("proceed")) ? "conference" : (wtype.includes("book") ? "book" : "other");
          const local = doi && localByDoi[normDoi(doi)];
          if (local) return Object.assign({}, local, { date: local.date || date });
          return { title, year: year ? Number(year) : null, date, venue: jt, doi, type, authors: [], _needsEnrich: !!doi };
        }).filter((w) => w.title);
        // dedupe by doi/title
        const seen = new Set();
        const merged = [];
        (pubs.items || []).forEach((p) => {
          if (isExcluded(p)) return;
          const k = normDoi(p.doi) || (p.title || "").toLowerCase();
          if (k && !seen.has(k)) {
            seen.add(k);
            merged.push(p);
          }
        });
        works.forEach((w) => {
          if (isExcluded(w)) return;
          const k = normDoi(w.doi) || w.title.toLowerCase();
          if (!seen.has(k)) {
            seen.add(k);
            merged.push(w);
          }
        });
        merged.sort((a, b) => (b.year || 0) - (a.year || 0) || (b.date || "").localeCompare(a.date || "") || (b.citations || 0) - (a.citations || 0));
        return merged;
      });
  }

  /* ---------- Publications page: ORCID live + local merge + pagination ---------- */
  /* ---------- APA 7 reference list + Word export ---------- */
  function apaAuthorName(full) {
    const parts = String(full || "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "";
    if (parts.length === 1) return parts[0];
    const family = parts[parts.length - 1];
    const initials = parts.slice(0, -1).map((g) => g.charAt(0).toUpperCase() + ".").join(" ");
    return `${family}, ${initials}`;
  }
  function apaAuthorList(authors) {
    const list = (authors || []).map(apaAuthorName).filter(Boolean);
    if (!list.length) return "";
    if (list.length === 1) return list[0] + ".";
    if (list.length <= 20) return list.slice(0, -1).join(", ") + ", & " + list[list.length - 1] + ".";
    return list.slice(0, 19).join(", ") + ", . . . " + list[list.length - 1] + ".";
  }
  function apaReference(p) {
    const authors = apaAuthorList(p.authors);
    const year = `(${p.year || (LANG === "es" ? "s.f." : "n.d.")}).`;
    let title = esc(p.title || "").trim();
    if (title && !/[.?!]$/.test(title)) title += ".";
    let venue = "";
    if (p.type === "book") {
      if (p.venue) venue = ` ${esc(p.venue)}.`;
    } else if (p.type === "conference") {
      if (p.venue) venue = ` ${LANG === "es" ? "En" : "In"} <em>${esc(p.venue)}</em>${p.pages ? ` (pp. ${esc(p.pages)})` : ""}.`;
    } else if (p.venue) {
      const volIssue = p.volume ? `, <em>${esc(p.volume)}</em>${p.issue ? `(${esc(p.issue)})` : ""}` : "";
      venue = ` <em>${esc(p.venue)}</em>${volIssue}${p.pages ? `, ${esc(p.pages)}` : ""}.`;
    }
    const doi = p.doi ? ` https://doi.org/${esc(p.doi)}` : "";
    return [authors, year, title, venue, doi].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
  }
  function exportPublicationsWord(profile, items, btn) {
    if (!items || !items.length) return;
    const label = btn ? btn.querySelector("span") : null;
    const labelText = label ? label.textContent : null;
    if (btn) { btn.disabled = true; if (label) label.textContent = T.dlPreparing; }
    const sorted = items.slice().sort((a, b) => (b.year || 0) - (a.year || 0));
    // enrich every item from Crossref first, so volume/issue/pages are complete
    // even for works that were never scrolled into view on the page itself
    Promise.all(sorted.map((p) => {
      if (!p.doi) return Promise.resolve(p);
      return crossref(p.doi).then((m) => Object.assign({}, p, {
        venue: m.venue || p.venue,
        volume: m.volume || p.volume || null,
        issue: m.issue || p.issue || null,
        pages: m.pages || p.pages || null,
        authors: (p.authors && p.authors.length ? p.authors : m.authors) || p.authors
      })).catch(() => p);
    })).then((enriched) => buildPublicationsDoc(profile, enriched))
      .finally(() => { if (btn) { btn.disabled = false; if (label && labelText) label.textContent = labelText; } });
  }
  function buildPublicationsDoc(profile, sorted) {
    const refsHtml = sorted.map((p) =>
      `<p style="margin:0 0 12pt 0;text-indent:-0.5in;margin-left:0.5in;line-height:2;font-family:'Times New Roman',serif;font-size:12pt;color:#000000;">${apaReference(p)}</p>`
    ).join("\n");
    const dateStr = new Date().toLocaleDateString(LANG === "es" ? "es-EC" : "en-GB", { year: "numeric", month: "long", day: "numeric" });
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8"><title>${esc(profile.name)} — ${esc(T.pubsExportTitle)}</title>
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom><w:DoNotOptimizeForBrowser/></w:WordDocument></xml><![endif]-->
<style>
@page { size: 8.5in 11in; margin: 1in; }
body { font-family: 'Times New Roman', serif; color:#000000; }
</style>
</head>
<body>
<div style="border-bottom:3px solid #43795f;padding-bottom:14pt;margin-bottom:26pt;">
  <div style="font-family:Calibri,Arial,sans-serif;font-size:9pt;letter-spacing:2pt;text-transform:uppercase;color:#43795f;font-weight:bold;margin-bottom:6pt;">${esc(T.pubsExportSub)}</div>
  <div style="font-family:Calibri,Arial,sans-serif;font-size:22pt;font-weight:bold;color:#1c2a24;">${esc(profile.name)}</div>
  <div style="font-family:Calibri,Arial,sans-serif;font-size:12pt;color:#305744;font-weight:bold;margin-top:2pt;">${esc(T.pubsExportTitle)}</div>
  <div style="font-family:Calibri,Arial,sans-serif;font-size:9.5pt;color:#45564e;margin-top:8pt;">${esc(T.pubsExportGenerated(dateStr))} · ${sorted.length} ${esc(T.worksTotal)}</div>
</div>
${refsHtml}
</body>
</html>`;
    const blob = new Blob(["\ufeff", html], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const fname = LANG === "es" ? "publicaciones-jorge-parraga-alava.doc" : "publications-jorge-parraga-alava.doc";
    a.href = url; a.download = fname;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  // publication as a row for the by-year list: title, "type · venue" line, authors and links
  const PUB_ICO = {
    journal: svg('<path d="M6 2h9l5 5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z"/><path d="M15 2v5h5"/><line x1="9" y1="13" x2="16" y2="13"/><line x1="9" y1="17" x2="14" y2="17"/>', 14),
    conference: svg('<rect x="3" y="4" width="18" height="12" rx="1"/><path d="M12 16v4M8 20h8"/>', 14),
    software: svg('<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>', 14),
    book: svg('<path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2V5Z"/><path d="M4 20a2 2 0 0 0 2 2h13v-4"/><line x1="9" y1="8" x2="14" y2="8"/>', 14)
  };
  function pubRow(p, byId) {
    const el = document.createElement("div");
    el.className = "proj-ri pr";
    const doiURL = p.doi ? "https://doi.org/" + p.doi : null;
    const curated = (p.postId && byId[p.postId]) || (p.doi && byId[normDoi(p.doi)]);
    const postHref = curated ? `${POST_PAGE}?id=${encodeURIComponent(curated.id)}`
      : (p.doi && (p.year || 0) >= 2024 ? `${POST_PAGE}?doi=${encodeURIComponent(p.doi)}` : null);
    const venue = p.venue ? p.venue + (p.pages && !String(p.venue).includes(String(p.pages)) ? ", " + p.pages : "") : "";
    const parts = [esc(typeLabel(p.type)), venue ? esc(venue) : "",
      p.quartile ? `<b class="pr-q q-${esc(p.quartile)}">${esc(p.quartile)}</b>` : "",
      p.openAccess ? esc(T.openAccess) : "",
      typeof p.citations === "number" && p.citations > 0 ? `<span class="pr-c pr-co">${ICON.mCite}${esc(T.citedByOpenAlex(p.citations))}</span>` : "",
      typeof p.scholarCitations === "number" && p.scholarCitations > 0 ? `<span class="pr-c pr-cs">${ICON.mCite}${esc(T.citedByScholar(p.scholarCitations))}</span>` : ""].filter(Boolean);
    el.innerHTML = `${doiURL ? `<a href="${doiURL}" target="_blank" rel="noopener">${esc(p.title)}</a>` : `<span class="proj-rt">${esc(p.title)}</span>`}
      <div class="proj-rk">${PUB_ICO[p.type] || PUB_ICO.journal}<span>${parts.join(" · ")}</span></div>
      ${p.authors && p.authors.length ? `<div class="pr-au">${boldSelf(p.authors)}</div>` : ""}
      <div class="pr-ls">
        ${postHref ? `<a class="pr-post" href="${postHref}">${ICON.doc} ${T.postLink}</a>` : ""}
        ${doiURL ? `<a href="${doiURL}" target="_blank" rel="noopener">${ICON.external} ${T.doi}</a>` : ""}
        <button type="button" class="bib">${ICON.cite} ${T.cite}</button>
      </div>`;
    el.querySelector("button.bib").addEventListener("click", () =>
      navigator.clipboard.writeText(bibtex(p)).then(() => toast(T.copied)).catch(() => toast(T.copied)));
    return el;
  }

  function fillPublications(profile, pubs, posts) {
    const list = $("#pub-list"), fw = $("#pub-filters"), byId = indexPosts(posts);
    const pag = $("#pub-pagination"), info = $("#pag-info");
    const prev = $("#pag-prev"), next = $("#pag-next"), note = $("#orcid-note");
    let sortSelect = null; const sumEl = $("#pub-summary"), tagsEl = $("#pub-tags");

    let all = [], filtered = [], type = "all", sort = "recent", page = 0, searchQuery = "";
    let year = "all", quart = "all", oaOnly = false, topic = "all", topicPage = 0;
    let yearSel = null, qSel = null, typeSel = null, topicSel = null, clearBtn = null, yearsSig = "", quartSig = "", topicsSig = "";

    const searchInput = $("#pub-search");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        searchQuery = e.target.value.toLowerCase();
        apply();
      });
    }

    // topics section (Publications page): every research topic with its count; a click filters the papers
    const topicsEl = $("#topics-list");
    function renderTopics() {
      if (!topicsEl) return;
      const cnt = new Map();
      all.forEach((p) => (p.topics || []).forEach((t) => cnt.set(t, (cnt.get(t) || 0) + 1)));
      const all5 = [...cnt.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      const tPages = Math.max(1, Math.ceil(all5.length / 5));
      topicPage = Math.min(topicPage, tPages - 1);
      const rows = all5.slice(topicPage * 5, topicPage * 5 + 5);
      topicsEl.innerHTML = rows.length
        ? `<div class="tp-list">${rows.map(([t, n]) => `<button type="button" class="tp-row${t === topic ? " on" : ""}" data-t="${esc(t)}">${RL_ICON.tag}<span>${esc(topicLabel(t))}</span><small>${n}</small></button>`).join("")}</div>`
        : `<p class="loading">${T.empty}</p>`;
      if (tPages > 1) topicsEl.innerHTML += `<div class="pagination"><button type="button" data-tp="-1"${topicPage === 0 ? " disabled" : ""}>${T.prev}</button><span class="info">${T.pageOf(topicPage + 1, tPages)}</span><button type="button" data-tp="1"${topicPage >= tPages - 1 ? " disabled" : ""}>${T.next}</button></div>`;
    }
    if (topicsEl) topicsEl.addEventListener("click", (e) => {
      const pg = e.target.closest("[data-tp]");
      if (pg) { topicPage += +pg.dataset.tp; renderTopics(); return; }
      const b = e.target.closest(".tp-row"); if (!b) return;
      openTopicModal(b.dataset.t);
    });
    function openTopicModal(t) {
      const items = all.filter((p) => (p.topics || []).includes(t))
        .sort((x, y) => (y.year || 0) - (x.year || 0));
      const old = document.getElementById("tp-modal"); if (old) old.remove();
      const m = document.createElement("div"); m.id = "tp-modal"; m.className = "tp-modal";
      m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
      const row = (p) => {
        const curated = (p.postId && byId[p.postId]) || (p.doi && byId[normDoi(p.doi)]);
        const post = curated ? `${POST_PAGE}?id=${encodeURIComponent(curated.id)}`
          : (p.doi && (p.year || 0) >= 2024 ? `${POST_PAGE}?doi=${encodeURIComponent(p.doi)}` : null);
        const doi = p.doi ? "https://doi.org/" + p.doi : null;
        const href = post || doi;
        return `<li>${href ? `<a href="${href}"${post ? "" : ' target="_blank" rel="noopener"'}>${esc(p.title)}</a>` : `<span>${esc(p.title)}</span>`}
          <small>${esc([p.year, p.venue].filter(Boolean).join(" · "))}${post && doi ? ` · <a href="${doi}" target="_blank" rel="noopener">${T.doi}</a>` : ""}</small></li>`;
      };
      let pg = 0; const pages = Math.max(1, Math.ceil(items.length / 3));
      const draw = () => {
        m.innerHTML = `<div class="tp-card"><div class="tp-hd"><h3>${esc(topicLabel(t))}<small>${items.length}</small></h3><button type="button" class="tp-x" aria-label="${LANG === "es" ? "Cerrar" : "Close"}">×</button></div><ul>${items.slice(pg * 3, pg * 3 + 3).map(row).join("")}</ul>${pages > 1 ? `<div class="pagination"><button type="button" data-d="-1"${pg === 0 ? " disabled" : ""}>${T.prev}</button><span class="info">${T.pageOf(pg + 1, pages)}</span><button type="button" data-d="1"${pg >= pages - 1 ? " disabled" : ""}>${T.next}</button></div>` : ""}</div>`;
      };
      const close = () => { m.remove(); document.removeEventListener("keydown", onKey); };
      const onKey = (e) => { if (e.key === "Escape") close(); };
      m.addEventListener("click", (e) => {
        if (e.target === m || e.target.closest(".tp-x")) return close();
        const b = e.target.closest("button[data-d]"); if (b) { pg = Math.max(0, Math.min(pages - 1, pg + +b.dataset.d)); draw(); }
      });
      document.addEventListener("keydown", onKey);
      draw(); document.body.appendChild(m);
    }

    const dlBtn = $("#dl-pubs");
    if (dlBtn) dlBtn.addEventListener("click", () => exportPublicationsWord(profile, all, dlBtn));

    function syncFilterOptions() {
      if (yearSel) {
        const years = [...new Set(all.map((p) => p.year).filter(Boolean))].sort((x, y) => y - x);
        if (years.join() !== yearsSig) {
          yearsSig = years.join();
          yearSel.innerHTML = `<option value="all">${T.allYears}</option>` + years.map((y) => `<option value="${y}">${y}</option>`).join("");
          yearSel.value = years.map(String).includes(year) ? year : "all";
          year = yearSel.value;
        }
      }
      if (qSel) {
        const qs = ["Q1", "Q2", "Q3", "Q4", "none"];
        if (qs.join() !== quartSig) {
          quartSig = qs.join();
          if (!qs.includes(quart)) quart = "all";
          const noQLbl = LANG === "es" ? "Sin Q" : "No Q";
          qSel.innerHTML = `<option value="all">${T.allQuartiles}</option>` +
            ["Q1", "Q2", "Q3", "Q4"].map((q) => `<option value="${q}">${q}</option>`).join("") +
            `<option value="none">${noQLbl}</option>`;
          qSel.value = quart;
          qSel.hidden = false;
        }
      }
      if (topicSel) {
        const cnt = new Map();
        all.forEach((p) => (p.topics || []).forEach((t) => cnt.set(t, (cnt.get(t) || 0) + 1)));
        const tps = [...cnt.keys()].sort((a, b) => (cnt.get(b) - cnt.get(a)) || a.localeCompare(b));
        if (tps.join() !== topicsSig) {
          topicsSig = tps.join();
          if (topic !== "all" && !tps.includes(topic)) topic = "all";
          const allTopicLbl = LANG === "es" ? "Tema" : "Topic";
          topicSel.innerHTML = `<option value="all">${allTopicLbl}</option>` + tps.map((t) => `<option value="${esc(t)}">${esc(topicLabel(t))}</option>`).join("");
          topicSel.value = topic;
          topicSel.hidden = tps.length === 0;
        }
      }
    }
    function apply() {
      syncFilterOptions();
      filtered = all.filter((p) =>
        (type === "all" || p.type === type) &&
        (year === "all" || String(p.year) === year) &&
        (quart === "all" || (quart === "none" ? !p.quartile : p.quartile === quart)) &&
        (topic === "all" || (p.topics || []).includes(topic)) &&
        (!oaOnly || p.openAccess));
      const tags = [];
      if (type !== "all") tags.push(["type", T[type] || type]);
      if (year !== "all") tags.push(["year", year]);
      if (quart !== "all") tags.push(["quart", quart === "none" ? (LANG === "es" ? "Sin Q" : "No Q") : quart]);
      if (topic !== "all") tags.push(["topic", topicLabel(topic)]);
      if (tagsEl) tagsEl.innerHTML = tags.map(([k, l]) => `<button type="button" class="pub-tag" data-k="${k}" aria-label="${esc(l)} ×">${esc(l)} <span aria-hidden="true">×</span></button>`).join("");
      if (clearBtn) clearBtn.hidden = !(tags.length || searchQuery);
      [[typeSel, type], [yearSel, year], [qSel, quart], [topicSel, topic]].forEach(([el, v]) => { if (el) { el.value = v; el.classList.toggle("is-set", v !== "all"); } });
      renderTopics();
      if (searchQuery) {
        filtered = filtered.filter((p) => {
          const t = (p.title || "").toLowerCase();
          const a = (p.authors || []).join(" ").toLowerCase();
          const v = (p.venue || "").toLowerCase();
          return t.includes(searchQuery) || a.includes(searchQuery) || v.includes(searchQuery);
        });
      }
      if (sort === "cites") {
        filtered.sort((a, b) => (b.citations || 0) - (a.citations || 0) || (b.year || 0) - (a.year || 0));
      } else if (sort === "title") {
        filtered.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
      } else {
        filtered.sort((a, b) => (b.year || 0) - (a.year || 0) || (b.date || "").localeCompare(a.date || "") || (b.citations || 0) - (a.citations || 0));
      }
      if (sumEl) {
        const sumCites = filtered.reduce((acc, p) => acc + (p.citations || 0), 0);
        sumEl.textContent = T.summaryCount(filtered.length, all.length, sumCites);
      }
      page = 0; render();
    }
    function render() {
      const limit = +(list && list.dataset.limit) || 0;
      const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
      page = Math.min(page, pages - 1);
      list.innerHTML = "";
      const slice = limit ? filtered.slice(0, limit) : filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
      if (!slice.length) { list.innerHTML = `<p class="loading">${T.empty}</p>`; }
      // by-year rows: a new year block whenever the year changes along the list
      const yrs = document.createElement("div"); yrs.className = "proj-years";
      let grp = null, gy = null;
      slice.forEach((p) => {
        if (!grp || gy !== p.year) {
          gy = p.year;
          const blk = document.createElement("div"); blk.className = "proj-yr";
          blk.innerHTML = `<b>${esc(p.year || "")}</b><div></div>`;
          yrs.appendChild(blk); grp = blk.lastElementChild;
        }
        const el = pubRow(p, byId);
        grp.appendChild(el);
        if (p._needsEnrich && p.doi) enrich(p, el);
      });
      if (slice.length) list.appendChild(yrs);
      if (pag) {
        pag.style.display = !limit && filtered.length > PAGE_SIZE ? "flex" : "none";
        info.textContent = T.pageOf(page + 1, pages);
        prev.disabled = page === 0; next.disabled = page >= pages - 1;
        updateGoto(pag, pages, page, (i) => { page = Math.max(0, Math.min(i, pages - 1)); render(); window.scrollTo({ top: 0, behavior: "smooth" }); });
      }
    }
    function enrich(p, el) {
      p._needsEnrich = false;
      crossref(p.doi).then((m) => {
        if (m.authors.length) p.authors = m.authors;
        if (m.venue) p.venue = m.venue;
        if (m.pages) p.pages = m.pages;
        if (m.type !== "other") p.type = m.type;
        if (m.openAccess) p.openAccess = true;
        const fresh = pubRow(p, byId);
        el.replaceWith(fresh);
      }).catch(() => {});
    }

    if (prev) prev.addEventListener("click", () => { if (page > 0) { page--; render(); window.scrollTo({ top: 0, behavior: "smooth" }); } });
    if (next) next.addEventListener("click", () => { page++; render(); window.scrollTo({ top: 0, behavior: "smooth" }); });

    // one line of menus: type, year, quartile, order. Applied filters show as removable tags.
    const bar = $("#pub-bar");
    if (bar) {
      const mk = (id, label, opts) => {
        const el = document.createElement("select");
        el.id = id; el.className = "pub-menu"; el.setAttribute("aria-label", label);
        el.innerHTML = opts; bar.appendChild(el); return el;
      };
      yearSel = mk("pub-year-select", T.yearLabel, `<option value="all">${T.allYears}</option>`);
      typeSel = mk("pub-type-select", T.typeLabel, `<option value="all">${T.allTypes}</option><option value="journal">${T.journal}</option><option value="conference">${T.conference}</option><option value="book">${T.book}</option>`);
      topicSel = mk("pub-topic-select", LANG === "es" ? "Tema" : "Topic", `<option value="all">${LANG === "es" ? "Tema" : "Topic"}</option>`);
      qSel = mk("pub-quart-select", T.quartileLabel, `<option value="all">${T.allQuartiles}</option>`);
      sortSelect = mk("pub-sort-select", T.sortLabel, `<option value="recent">${T.sortRecent}</option><option value="cites">${T.sortCites}</option><option value="title">${T.sortTitle}</option>`);
      typeSel.addEventListener("change", () => { type = typeSel.value; apply(); });
      yearSel.addEventListener("change", () => { year = yearSel.value; apply(); });
      topicSel.addEventListener("change", () => { topic = topicSel.value; apply(); });
      qSel.addEventListener("change", () => { quart = qSel.value; apply(); });
      sortSelect.addEventListener("change", () => { sort = sortSelect.value; apply(); });
    }
    if (tagsEl) tagsEl.addEventListener("click", (e) => {
      const b = e.target.closest(".pub-tag"); if (!b) return;
      const k = b.dataset.k;
      if (k === "type") type = "all"; else if (k === "year") year = "all"; else if (k === "quart") quart = "all"; else if (k === "topic") topic = "all";
      apply();
    });
    clearBtn = $("#pub-clear");
    if (clearBtn) {
      clearBtn.textContent = T.clearFilters;
      clearBtn.addEventListener("click", () => {
        type = "all"; year = "all"; quart = "all"; searchQuery = ""; topic = "all";
        if (searchInput) searchInput.value = "";
        apply();
      });
    }

    // curated (local) list as immediate fallback
    all = curatedPubsSorted(pubs); apply();

    // live ORCID
    fetchLivePubs(pubs)
      .then((merged) => {
        all = merged;
        if (note) note.querySelector(".txt").textContent = `${merged.length} ${T.worksTotal} · ${T.syncedOrcid}`;
        apply();
        // OpenAlex citation counts: merged into each item (shown as a chip on every
        // card) and also fed into the home page's aggregate metrics stat grid.
        fetchOpenAlexMap()
          .then((map) => {
            merged.forEach((p) => {
              const doi = normDoi(p.doi);
              const oa = doi && map.get(doi);
              if (oa) p.citations = oa.cites;
            });
            apply();
            if ($("#stat-grid")) renderMetrics(computeMetrics(shownMetricList(merged, map)));
          })
          .catch(() => { if ($("#stat-grid")) renderMetrics(computeMetrics(shownMetricList(merged, null))); });
      })
      .catch(() => { if (note) note.querySelector(".txt").textContent = T.orcidFail; });
  }

  /* ---------- other pages ---------- */
  function readingMinutes(post) {
    const t = pick(post.body) || "";
    const words = t.replace(/[#*`>_\[\]()]/g, " ").split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 200));
  }
  /* ---------- visit counter (per post, shared across visitors) ---------- */
  const VIEWS_NS = "jorgeparragaalava-site-posts";
  function postViewKey(post) {
    return post.id || (post.doi ? "doi-" + normDoi(post.doi) : "page-" + location.search);
  }
  function loadViewCount(post) {
    const wrap = $("#post-views");
    if (!wrap) return;
    const label = wrap.querySelector(".views-count");
    const key = encodeURIComponent(postViewKey(post));
    const show = (raw) => {
      const n = Number(raw) || 1;
      const fmt = n.toLocaleString(LANG === "es" ? "es-EC" : "en-US");
      label.textContent = `${fmt} ${n === 1 ? T.viewsOne : T.views}`;
    };
    // primary: Abacus (abacus.jasoncameron.dev). countapi.xyz is discontinued, so it is not used here.
    fetch(`https://abacus.jasoncameron.dev/hit/${VIEWS_NS}/${key}`)
      .then((r) => { if (!r.ok) throw new Error("abacus"); return r.json(); })
      .then((d) => show(d.value))
      .catch(() => {
        // fallback: CounterAPI v1 (no auth required)
        fetch(`https://api.counterapi.dev/v1/${VIEWS_NS}/${key}/up`)
          .then((r) => { if (!r.ok) throw new Error("counterapi"); return r.json(); })
          .then((d) => show(d.value))
          .catch(() => { wrap.style.display = "none"; });
      });

  }
  function parseVenueLocation(venue) {
    const parts = String(venue || "").split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.length < 3) return null;
    const city = parts[1];
    const country = parts[2].replace(/\s*\([^)]*\)\s*$/, "").trim();
    if (!city || !country) return null;
    return `${city}, ${country}`;
  }
  function pubKind(post, pubs) {
    const pub = post.doi && (pubs.items || []).find((p) => normDoi(p.doi) === normDoi(post.doi));
    const type = pub ? pub.type : (["conference", "software", "book"].includes(post.type) ? post.type : "journal");
    const venue = (pub && pub.venue) || (post._ref && post._ref.venue) || "";
    if (type === "conference") return { label: T.conference, icon: ICON.tConf, location: parseVenueLocation(venue) };
    if (type === "software") return { label: T.software, icon: ICON.tSoft };
    if (type === "book") return { label: T.book, icon: ICON.tBook };
    return { label: T.journal, icon: ICON.tJournal };
  }
  function postMeta(post, pubs, opts) {
    opts = opts || {};
    const k = pubKind(post, pubs);
    const mins = readingMinutes(post);
    const locHtml = k.location ? `<span class="mi">${ICON.pin}${esc(k.location)}</span>` : "";
    const viewsHtml = opts.showViews
      ? `<span class="mi" id="post-views">${ICON.eye}<span class="views-count">···</span></span>`
      : "";
    const shareHtml = opts.shareUrl
      ? `<a class="mi share-wa" href="https://api.whatsapp.com/send?text=${encodeURIComponent(pick(post.title) + " — " + opts.shareUrl)}" target="_blank" rel="noopener">${ICON.whatsapp}<span>${esc(T.shareWa)}</span></a>`
      : "";
    return `<div class="meta">
      <span class="mi">${ICON.cal}<time datetime="${esc(post.date)}">${fmtDate(post.date)}</time></span>
      <span class="mi">${k.icon}${esc(k.label)}</span>
      ${locHtml}
      <span class="mi">${ICON.clock}${mins} ${esc(T.minRead)}</span>
      ${viewsHtml}
      <span class="mi" title="Comentarios">${ICON.comments} <span class="gc-counter" data-uid="${post.id || post.doi || "unknown"}">${post.commentsCount !== undefined ? post.commentsCount : 0}</span></span>
      ${shareHtml}
    </div>`;
  }
  function postCardHref(post) {
    return post.id ? `${POST_PAGE}?id=${encodeURIComponent(post.id)}`
      : `${POST_PAGE}?doi=${encodeURIComponent(post.doi)}`;
  }
  function fillChrome(profile) {
    const name = LANG === "es" && profile.nameEs ? profile.nameEs : profile.name;
    $$(".brand .bname").forEach((e) => e.textContent = name);
    $$(".brand .logo").forEach((e) => e.setAttribute("alt", name));
    if (profile.profiles) {
      const socHtml = profile.profiles.map((p) =>
        `<a href="${esc(p.url)}" target="_blank" rel="noopener" title="${esc(p.label)}">${socialIcon(p.label)}<span>${esc(p.label)}</span></a>`).join("");
      $$(".socials").forEach((el) => { el.innerHTML = socHtml; });
      const heroSoc = $("#hero-socials");
      if (heroSoc) {
        const hasMail = profile.profiles.some((p) => /mail|correo/i.test(p.label));
        const mailHtml = (!hasMail && profile.email)
          ? `<a href="mailto:${esc(profile.email)}" title="Email">${ICON.mail}<span>Email</span></a>` : "";
        heroSoc.innerHTML = socHtml + mailHtml;
      }
    }
    const yr = $("#foot-year"); if (yr) yr.textContent = new Date().getFullYear();
  }

  // ---------- bibliometrics computed from the full ORCID publication set ----------
  const METRIC_ICON = {
    pubs: ICON.mPub, cites: ICON.mCite, h: ICON.mH, oa: ICON.mOa,
    cpp: ICON.mCpp, i10: ICON.mI10, g: ICON.mG, m: ICON.mM,
    app: ICON.mAuth, first: ICON.mFirst, intl: ICON.mIntl, cited: ICON.mCited
  };

  const METRICS = {
    en: [
      { k: "pubs", label: "Publications", abbr: "P", hero: true },
      { k: "cites", label: "Citations", abbr: "C", hero: true },
      { k: "h", label: "h-index", abbr: "h", hero: true },
      { k: "oa", label: "Open Access", abbr: "OA", hero: true },
      { k: "cpp", label: "Citations per publication", abbr: "C/P" },
      { k: "i10", label: "i10-index", abbr: "i10" },
      { k: "g", label: "g-index", abbr: "g" },
      { k: "m", label: "m-index", abbr: "m" },
      { k: "app", label: "Authors per publication", abbr: "A/P" },
      { k: "first", label: "First-author share", abbr: "1A" },
      { k: "intl", label: "International collaboration", abbr: "Intl" },
      { k: "cited", label: "Cited publications", abbr: "≥1 cit" }
    ],
    es: [
      { k: "pubs", label: "Publicaciones", abbr: "P", hero: true },
      { k: "cites", label: "Citas", abbr: "C", hero: true },
      { k: "h", label: "Índice h", abbr: "h", hero: true },
      { k: "oa", label: "Acceso Abierto", abbr: "OA", hero: true },
      { k: "cpp", label: "Citas por publicación", abbr: "C/P" },
      { k: "i10", label: "Índice i10", abbr: "i10" },
      { k: "g", label: "Índice g", abbr: "g" },
      { k: "m", label: "Índice m", abbr: "m" },
      { k: "app", label: "Autores por publicación", abbr: "A/P" },
      { k: "first", label: "Como primer autor", abbr: "1A" },
      { k: "intl", label: "Colaboración internacional", abbr: "Intl" },
      { k: "cited", label: "Con al menos 1 cita", abbr: "≥1 cit" }
    ]
  }[LANG];

  function computeMetrics(list) {
    const n = list.length;
    if (!n) return null;
    const cs = list.map((x) => x.citations || 0).sort((a, b) => b - a);
    const cites = cs.reduce((a, b) => a + b, 0);
    let h = 0; for (let i = 0; i < cs.length; i++) { if (cs[i] >= i + 1) h = i + 1; else break; }
    const i10 = cs.filter((c) => c >= 10).length;
    let g = 0, sum = 0; for (let i = 0; i < cs.length; i++) { sum += cs[i]; if (sum >= (i + 1) * (i + 1)) g = i + 1; else break; }
    const years = list.map((x) => x.year).filter(Boolean);
    const firstYear = years.length ? Math.min.apply(null, years) : null;
    const age = firstYear ? (new Date().getFullYear() - firstYear + 1) : null;
    const m = age ? h / age : null;
    const cpp = cites / n;
    const auth = list.map((x) => x.nAuthors).filter((v) => v > 0);
    const app = auth.length ? auth.reduce((a, b) => a + b, 0) / auth.length : null;
    const wa = list.filter((x) => x.hasAuthorInfo);
    const first = wa.length ? Math.round(100 * wa.filter((x) => x.first).length / wa.length) : null;
    const cited = Math.round(100 * list.filter((x) => (x.citations || 0) >= 1).length / n);

    // Open access share
    const oaCount = list.filter((x) => x.isOa).length;
    const oa = Math.round(100 * oaCount / n);

    // International collaboration: coauthors from countries outside Ecuador (EC)
    const withInst = list.filter((x) => x.countries && x.countries.length > 0);
    const intlPubs = withInst.filter((x) => x.countries.some((c) => c !== "EC")).length;
    const intl = withInst.length ? Math.round(100 * intlPubs / withInst.length) : null;

    const distinctCountries = new Set();
    list.forEach((x) => (x.countries || []).forEach((c) => { if (c && c !== "EC") distinctCountries.add(c); }));
    const intlCountries = distinctCountries.size;

    // Yearly breakdown for interactive chart (2018 to current year)
    const currYr = new Date().getFullYear();
    const minYr = 2018;
    const byYr = {};
    for (let y = minYr; y <= currYr; y++) byYr[y] = { year: y, pubs: 0, cites: 0, oa: 0 };
    list.forEach((x) => {
      if (x.year && x.year >= minYr && x.year <= currYr) {
        byYr[x.year].pubs += 1;
        byYr[x.year].cites += (x.citations || 0);
        if (x.isOa) byYr[x.year].oa += 1;
      }
    });
    const yearly = Object.values(byYr).sort((a, b) => a.year - b.year);

    return { pubs: n, cites, h, oa, cpp, i10, g, m, app, first, intl, intlCountries, cited, yearly };
  }

  function fmtMetric(k, v) {
    if (v == null) return "—";
    if (k === "cpp" || k === "app") return v.toFixed(1);
    if (k === "m") return v.toFixed(2);
    if (k === "oa" || k === "first" || k === "cited" || k === "intl") return v + "<small>%</small>";
    return typeof v === "number" ? v.toLocaleString() : String(v);
  }

  const METRIC_DESC = {
    en: {
      pubs: "Total number of publications shown on this site (synced live with ORCID).",
      cites: "Total citations received across those publications according to OpenAlex.",
      h: "h-index: h publications with at least h citations each.",
      oa: "Share of publications freely accessible under Open Access licenses.",
      cpp: "Average citations per publication (total citations divided by publications).",
      i10: "i10-index: number of publications with at least 10 citations.",
      g: "g-index: the largest g such that the top g publications together gather at least g² citations.",
      m: "m-index: the h-index divided by the number of years since the first publication.",
      app: "Average number of authors per publication.",
      first: "Share of publications where he appears as the first author.",
      intl: "Share of publications coauthored with researchers outside Ecuador.",
      cited: "Share of publications with at least one citation."
    },
    es: {
      pubs: "Número total de publicaciones mostradas en este sitio (sincronizado con ORCID).",
      cites: "Total de citas recibidas por esas publicaciones según OpenAlex.",
      h: "Índice h: h publicaciones con al menos h citas cada una.",
      oa: "Porcentaje de publicaciones disponibles en acceso abierto sin barreras de pago.",
      cpp: "Promedio de citas por publicación (citas totales dividido entre publicaciones).",
      i10: "Índice i10: número de publicaciones con al menos 10 citas.",
      g: "Índice g: el mayor g tal que las g mejores publicaciones reúnen al menos g² citas.",
      m: "Índice m: el índice h dividido entre los años transcurridos desde la primera publicación.",
      app: "Número promedio de autores por publicación.",
      first: "Porcentaje de publicaciones donde figura como primer autor.",
      intl: "Porcentaje de publicaciones en coautoría con investigadores internacionales (fuera de Ecuador).",
      cited: "Porcentaje de publicaciones con al menos una cita."
    }
  }[LANG];

  function fitTip(stat) {
    // CSS position:absolute handles placement — just toggle class
    $$(".stat.open").forEach((o) => { if (o !== stat) o.classList.remove("open"); });
    stat.classList.add("open");
  }

  function animateCountUp(el, targetVal, k) {
    if (!el || targetVal == null) return;
    if (typeof targetVal !== "number" || isNaN(targetVal)) {
      el.innerHTML = fmtMetric(k, targetVal);
      return;
    }
    const isPercent = (k === "oa" || k === "first" || k === "cited" || k === "intl");
    const isDecimal = (k === "cpp" || k === "app" || k === "m");
    const decimals = k === "m" ? 2 : 1;
    const duration = 800;
    const startTime = performance.now();

    function frame(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = targetVal * eased;
      if (progress >= 1) {
        el.innerHTML = fmtMetric(k, targetVal);
      } else {
        if (isPercent) {
          el.innerHTML = Math.round(current) + "<small>%</small>";
        } else if (isDecimal) {
          el.innerHTML = current.toFixed(decimals);
        } else {
          el.innerHTML = Math.round(current).toLocaleString();
        }
        requestAnimationFrame(frame);
      }
    }
    requestAnimationFrame(frame);
  }

  /* ---------- interactive SVG trajectory chart ---------- */
  function renderYearlyChart(yearly) {
    const wrap = $("#metrics-chart-body");
    if (!wrap) return;
    if (!yearly || !yearly.length) {
      wrap.innerHTML = `<p class="loading">${T.empty}</p>`;
      return;
    }

    const chartTitleEl = document.querySelector(".chart-t");
    if (chartTitleEl) chartTitleEl.textContent = T.chartTitle(yearly[0].year, yearly[yearly.length - 1].year);

    const maxPubs = Math.max(...yearly.map((d) => d.pubs), 1);
    const maxCites = Math.max(...yearly.map((d) => d.cites), 1);

    // two panels, each with its own y-axis: publications (bars + trend) and citations (line)
    const W = 330, H = 170;
    const padL = 32, padR = 10, padT = 14, padB = 28;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const n = yearly.length;
    const colW = plotW / n;
    const barW = Math.max(7, Math.min(18, colW - 10));
    const cxOf = (i) => padL + i * colW + colW / 2;
    const yearStep = n > 10 ? 2 : 1;

    const gridFor = (max) => [...new Set([0, Math.round(max / 2), max])].map((val) => {
      const y = (padT + plotH * (1 - val / max)).toFixed(1);
      return `<line x1="${padL}" y1="${y}" x2="${(W - padR).toFixed(1)}" y2="${y}" stroke="var(--line)" stroke-dasharray="3 3" stroke-width="1"/>` +
             `<text class="chart-axis-txt" x="${(padL - 5).toFixed(1)}" y="${y}" text-anchor="end" dominant-baseline="middle">${val}</text>`;
    }).join("");

    const groupFor = (d, i, inner) => `
      <g class="chart-group" tabindex="0" data-year="${d.year}" data-pubs="${d.pubs}" data-oa="${d.oa}" data-cites="${d.cites}">
        <rect class="chart-hit" x="${(padL + i * colW).toFixed(1)}" y="${padT}" width="${colW.toFixed(1)}" height="${plotH + padB}"/>
        ${inner}
        ${i % yearStep === 0 ? `<text class="chart-yr-txt" x="${cxOf(i).toFixed(1)}" y="${H - 8}" text-anchor="middle">${d.year}</text>` : ""}
      </g>`;

    // publications: bars + linear trend
    const ysRaw = yearly.map((d) => padT + plotH - (d.pubs / maxPubs) * plotH);
    const xs = yearly.map((_, i) => cxOf(i));
    const sumX = xs.reduce((s, v) => s + v, 0), sumY = ysRaw.reduce((s, v) => s + v, 0);
    const sumXY = xs.reduce((s, v, i) => s + v * ysRaw[i], 0), sumXX = xs.reduce((s, v) => s + v * v, 0);
    const den = n * sumXX - sumX * sumX;
    const slope = den ? (n * sumXY - sumX * sumY) / den : 0;
    const intercept = (sumY - slope * sumX) / n;
    const clampY = (y) => Math.min(padT + plotH, Math.max(padT, y)).toFixed(1);
    const trendLine = n > 1
      ? `<line class="chart-trend-line" x1="${xs[0].toFixed(1)}" y1="${clampY(slope * xs[0] + intercept)}" x2="${xs[n - 1].toFixed(1)}" y2="${clampY(slope * xs[n - 1] + intercept)}"/>`
      : "";
    const pubsCols = yearly.map((d, i) => {
      const h = d.pubs > 0 ? Math.max(4, (d.pubs / maxPubs) * plotH) : 0;
      return groupFor(d, i, h ? `<rect class="cbar cbar-pubs" x="${(cxOf(i) - barW / 2).toFixed(1)}" y="${(padT + plotH - h).toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="3"/>` : "");
    }).join("");

    // citations: line + dots
    const pts = yearly.map((d, i) => [cxOf(i), padT + plotH - (d.cites / maxCites) * plotH]);
    const poly = pts.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
    const citesCols = yearly.map((d, i) => groupFor(d, i, `<circle class="cdot" cx="${pts[i][0].toFixed(1)}" cy="${pts[i][1].toFixed(1)}" r="4"/>`)).join("");

    const panel = (cls, title, body) => `
      <div class="chart-panel">
        <div class="chart-panel-t"><span class="leg-dot ${cls}"></span>${title}</div>
        <svg viewBox="0 0 ${W} ${H}" class="metrics-svg" preserveAspectRatio="xMidYMid meet">${body}</svg>
      </div>`;

    wrap.innerHTML = `
      <div class="chart-svg-wrap chart-panels">
        ${panel("pt-pubs", `${T.chartPubs} ${T.perYear}`,
          `<g class="chart-grid">${gridFor(maxPubs)}</g><g class="chart-trend">${trendLine}</g><g class="chart-cols">${pubsCols}</g>`)}
        ${panel("pt-cites", `${T.chartCites} ${T.perYear}`,
          `<g class="chart-grid">${gridFor(maxCites)}</g><polyline class="cline" points="${poly}"/><g class="chart-cols">${citesCols}</g>`)}
        <div class="chart-tooltip" id="chart-tooltip" role="tooltip"></div>
      </div>
    `;

    const tip = $("#chart-tooltip", wrap);
    if (!tip) return;
    const groups = $$(".chart-group", wrap);
    groups.forEach((g) => {
      function show() {
        const yr = g.dataset.year;
        const pubs = g.dataset.pubs;
        const oa = g.dataset.oa;
        const cites = g.dataset.cites;
        tip.innerHTML = `
          <div class="tip-yr">${yr}</div>
          <div class="tip-row"><span class="dot-p"></span>${pubs} ${LANG === "es" ? "publicaciones" : "publications"} <small>(${oa} OA)</small></div>
          <div class="tip-row"><span class="dot-c"></span>${cites} ${LANG === "es" ? (cites === "1" ? "cita" : "citas") : (cites === "1" ? "citation" : "citations")}</div>
        `;
        tip.classList.add("visible");
        groups.forEach((x) => x.classList.toggle("is-on", x.dataset.year === yr));
        // Position relative to the chart-svg-wrap container
        const svgWrap = wrap.querySelector(".chart-svg-wrap");
        const wrapRect = svgWrap ? svgWrap.getBoundingClientRect() : wrap.getBoundingClientRect();
        const gRect = g.getBoundingClientRect();
        const tipW = tip.offsetWidth || 160;
        const tipH = tip.offsetHeight || 60;
        let left = (gRect.left + gRect.width / 2) - wrapRect.left;
        let top = gRect.top - wrapRect.top - tipH - 6;
        // Clamp horizontally
        if (left - tipW / 2 < 4) left = tipW / 2 + 4;
        if (left + tipW / 2 > wrapRect.width - 4) left = wrapRect.width - tipW / 2 - 4;
        // If above top of wrap, flip below bar
        if (top < 2) top = (gRect.bottom - wrapRect.top) + 6;
        tip.style.left = `${Math.round(left)}px`;
        tip.style.top = `${Math.round(top)}px`;
      }
      function hide() { tip.classList.remove("visible"); groups.forEach((x) => x.classList.remove("is-on")); }
      g.addEventListener("mouseenter", show);
      g.addEventListener("mouseleave", hide);
      g.addEventListener("focus", show);
      g.addEventListener("blur", hide);
      g.addEventListener("click", (e) => { e.stopPropagation(); show(); });
    });
  }

  function renderMetrics(metrics) {
    const heroGrid = $("#stat-hero-grid");
    const advGrid = $("#stat-grid");
    if (!heroGrid && !advGrid) return;

    const hasRealData = metrics && (metrics.pubs > 0 || metrics.cites > 0);

    const makeCard = (mm, isHero) => `
      <div class="stat ${isHero ? "stat-hero" : ""}" tabindex="0">
        <div class="stat-hd"><span class="ic">${METRIC_ICON[mm.k] || ""}</span><span class="l">${esc(mm.label)} <span class="ab">(${esc(mm.abbr)})</span></span></div>
        <div class="n" id="m-${mm.k}">${metrics ? fmtMetric(mm.k, metrics[mm.k]) : "—"}</div>
        <div class="tip">${esc(METRIC_DESC[mm.k] || "")}</div>
      </div>`;

    const heroMetrics = METRICS.filter((m) => m.hero);
    const advMetrics = METRICS.filter((m) => !m.hero);

    if (heroGrid) {
      heroGrid.innerHTML = heroMetrics.map((m) => makeCard(m, true)).join("");
      if (advGrid) advGrid.innerHTML = advMetrics.map((m) => makeCard(m, false)).join("");
    } else if (advGrid) {
      advGrid.innerHTML = METRICS.map((m) => makeCard(m, false)).join("");
    }

    // Bind tooltip handlers to all cards
    $$(".stat", document).forEach((s) => {
      s.addEventListener("mouseenter", () => {
        $$(".stat.open").forEach((o) => { if (o !== s) o.classList.remove("open"); });
        fitTip(s);
      });
      s.addEventListener("mouseleave", () => {
        s.classList.remove("open");
      });
      s.addEventListener("focus", () => {
        $$(".stat.open").forEach((o) => { if (o !== s) o.classList.remove("open"); });
        fitTip(s);
      });
      s.addEventListener("blur", () => {
        s.classList.remove("open");
      });
      s.addEventListener("click", (e) => {
        e.stopPropagation();
        if (s.classList.contains("open")) {
          s.classList.remove("open");
        } else {
          $$(".stat.open").forEach((o) => { if (o !== s) o.classList.remove("open"); });
          fitTip(s);
        }
      });
    });

    if (!renderMetrics._outsideClickBound) {
      renderMetrics._outsideClickBound = true;
      document.addEventListener("click", () => {
        $$(".stat.open").forEach((s) => s.classList.remove("open"));
      });
    }

    // Toggle button for advanced bibliometrics
    const toggleBtn = $("#stat-toggle-btn");
    const advWrap = $("#stat-advanced-wrap");
    if (toggleBtn && advWrap && !renderMetrics._toggleBound) {
      renderMetrics._toggleBound = true;
      toggleBtn.addEventListener("click", () => {
        const isExpanded = toggleBtn.getAttribute("aria-expanded") === "true";
        const willExpand = !isExpanded;
        toggleBtn.setAttribute("aria-expanded", String(willExpand));
        advWrap.hidden = !willExpand;
        if (willExpand) document.dispatchEvent(new CustomEvent("rl-show", { detail: "sec-network" }));
        const txtEl = toggleBtn.querySelector(".btn-txt");
        if (txtEl) txtEl.textContent = willExpand ? T.advMetricsHide : T.advMetricsShow;
        toggleBtn.classList.toggle("on", willExpand);
      });
    }

    // Run count-up animations on live data
    if (hasRealData) {
      METRICS.forEach((mm) => {
        const el = $(`#m-${mm.k}`);
        if (el && typeof metrics[mm.k] === "number") {
          animateCountUp(el, metrics[mm.k], mm.k);
        }
      });
    }

    // Render trajectory chart
    if (metrics && metrics.yearly) {
      renderYearlyChart(metrics.yearly);
    }
  }

  // OpenAlex citation/author/OA/country info keyed by DOI
  function fetchOpenAlexMap() {
    const url = "https://api.openalex.org/works?filter=author.orcid:" + ORCID_ID +
      "&per-page=200&select=doi,cited_by_count,authorships,open_access,publication_year&mailto=jorge.parraga@utm.edu.ec";
    return fetch(url).then((r) => { if (!r.ok) throw new Error("openalex " + r.status); return r.json(); })
      .then((data) => {
        const m = new Map();
        (data.results || []).forEach((w) => {
          const doi = (w.doi || "").replace(/^https?:\/\/doi\.org\//i, "").toLowerCase();
          if (!doi) return;
          const a = w.authorships || [];
          const fa = a.find((x) => x.author_position === "first");
          const isSelf = (au) => au && ((au.orcid || "").indexOf(ORCID_ID) >= 0 || /parraga|párraga/i.test(au.display_name || ""));
          const countries = new Set();
          a.forEach((auth) => {
            (auth.institutions || []).forEach((inst) => {
              if (inst.country_code) countries.add(inst.country_code.toUpperCase());
            });
          });
          const isOa = !!(w.open_access && w.open_access.is_oa);
          m.set(doi, {
            cites: w.cited_by_count || 0,
            nAuthors: a.length,
            first: fa ? isSelf(fa.author) : false,
            isOa: isOa,
            countries: Array.from(countries),
            year: w.publication_year || null
          });
        });
        return m;
      });
  }

  // metric list computed strictly over the publications shown on the site (the merged ORCID list)
  function shownMetricList(shown, oaMap) {
    return shown.map((p) => {
      const doi = normDoi(p.doi);
      const oa = doi && oaMap && oaMap.get(doi);
      const localAuthors = Array.isArray(p.authors) && p.authors.length ? p.authors : null;
      return {
        year: p.year || (oa ? oa.year : null),
        citations: oa ? oa.cites : (p.citations || 0),
        nAuthors: oa ? oa.nAuthors : (localAuthors ? localAuthors.length : 0),
        hasAuthorInfo: oa ? oa.nAuthors > 0 : !!localAuthors,
        first: oa ? oa.first : (localAuthors ? /parraga|párraga/i.test(localAuthors[0] || "") : false),
        isOa: (oa && typeof oa.isOa === "boolean") ? oa.isOa : !!p.openAccess,
        countries: (oa && oa.countries) || [],
        type: p.type || "journal",
        quartile: p.quartile || null
      };
    });
  }


  // ---- destacado de inicio (4 posts al azar del último año), buscador del menú y altura del escenario ----
  function renderHeroFeatured(pubs, posts) {
    const body = document.getElementById("fh-body"); if (!body) return;
    const es = LANG === "es";
    const allWithBooks = buildNewsList(curatedPubsSorted(pubs), posts || { items: [] });
    const all = allWithBooks.filter((p) => p.id && p.type !== "book");
    const cutoff = new Date(new Date().getFullYear() - 1, 0, 1).getTime(); // año actual y el anterior
    // la antigüedad se mide con la fecha de la publicación científica, no con la del post
    const pubOf = (post) => post.doi && ((pubs && pubs.items) || []).find((x) => normDoi(x.doi) === normDoi(post.doi));
    const pubTime = (post) => { const x = pubOf(post); if (!x) return NaN; const t = new Date(x.date || ""); return isNaN(t) ? (x.year ? new Date(x.year, 0, 1).getTime() : NaN) : t.getTime(); };
    let pool = all.filter((p) => pubTime(p) >= cutoff);
    if (pool.length < 4) pool = all.filter((p) => !isNaN(pubTime(p))).sort((a, b) => pubTime(b) - pubTime(a)).slice(0, 4);
    // el primero es siempre el primer post de la lista del inicio (el mismo orden que las secciones de abajo); los otros 3 al azar
    const first = allWithBooks.find((p) => p.id) || pool[0];
    pool = pool.filter((p) => p !== first);
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const items = [first].concat(pool.slice(0, 3)).filter(Boolean);
    if (!items.length) { const h = document.getElementById("fhero"); if (h) h.hidden = true; return; }
    const L = es ? { play: "Leer el post", paper: "Ver publicación", segs: "Destacados" } : { play: "Read the post", paper: "View publication", segs: "Featured" };
    const nn = (n) => String(n).padStart(2, "0");
    let cur = 0, timer = null;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function show(n) {
      cur = (n + items.length) % items.length;
      const post = items[cur];
      const k = pubKind(post, pubs || { items: [] });
      const href = postCardHref(post);
      const doi = post.doi ? `https://doi.org/${post.doi}` : "";
      body.innerHTML = `<div class="fh-meta"><span class="mi">${ICON.cal}${esc(fmtDate(post.date))}</span><span class="mi">${k.icon}${esc(k.label)}</span><span class="mi">${ICON.clock}${readingMinutes(post)} ${esc(T.minRead)}</span></div>
        <h2 class="fh-title">${esc(pick(post.title))}</h2>
        <p class="fh-sum">${esc(pick(post.summary))}</p>
        <div class="fh-cta"><a class="fh-btn pri" href="${href}"><span class="dotc">${ICON.doc}</span>${esc(L.play)}</a>${doi ? `<a class="fh-btn" href="${esc(doi)}" target="_blank" rel="noopener">${esc(L.paper)}</a>` : ""}</div>
        <div class="fh-prog"><div class="fh-segs" role="tablist" aria-label="${esc(L.segs)}">${items.map((_, i) => `<button type="button" role="tab" aria-selected="${i === cur}" aria-label="${nn(i + 1)}" class="${i === cur ? "on" : i < cur ? "done" : ""}"><i></i></button>`).join("")}</div><span class="fh-ct">${nn(cur + 1)} / ${nn(items.length)}</span></div>`;
      body.querySelectorAll(".fh-segs button").forEach((b, i) => b.addEventListener("click", () => { show(i); auto(); }));
      setStage();
    }
    function auto() { clearInterval(timer); if (!reduce && items.length > 1) timer = setInterval(() => show(cur + 1), 8000); }
    show(0); auto();
  }
  function setStage() {
    const el = document.getElementById("fhero") || document.querySelector(".page-banner");
    if (!el) return;
    const h = Math.round(el.getBoundingClientRect().bottom + window.scrollY) + (el.id === "fhero" ? 12 : 40);
    document.documentElement.style.setProperty("--stage-h", h + "px");
  }
  window.addEventListener("resize", setStage);
  window.addEventListener("load", setStage);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(setStage);
  // segundo botón "ocultar" al final de las métricas avanzadas, para no tener que subir hasta el primero
  function addHideBottom() {
    const wrap = document.getElementById("stat-advanced-wrap"), top = document.getElementById("stat-toggle-btn");
    if (!wrap || !top || wrap.querySelector(".stat-hide-bottom")) return;
    const b = document.createElement("button");
    b.type = "button"; b.className = "stat-toggle-btn stat-hide-bottom";
    b.innerHTML = `<span class="btn-ic"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 15 6-6 6 6"/></svg></span><span class="btn-txt">${LANG === "es" ? "Ocultar métricas avanzadas" : "Hide advanced bibliometrics"}</span>`;
    b.addEventListener("click", () => { top.click(); top.scrollIntoView({ block: "center", behavior: "smooth" }); });
    const row = document.createElement("div"); row.className = "stat-hide-row"; row.appendChild(b);
    wrap.appendChild(row);
  }

  function fillHome(profile, pubs, posts, projects) {
    addHideBottom();
    renderHeroFeatured(pubs, posts);
    const say = $("#say"); if (say) say.textContent = pick(profile.tagline);
    renderMetrics({ pubs: 0, cites: 0, h: 0, oa: 0, cpp: 0, i10: 0, g: 0, m: 0, app: 0, first: 0, intl: 0, cited: 0 });
    wireHomeTabs(profile.youtube && profile.youtube.channelId);

    // 3 most recent plain-language posts, grouped by year (left year, right list)
    const postsEl = $("#home-posts");
    if (postsEl) {
      const sortedPubs = ((pubs && pubs.items) || []).slice()
        .sort((a, b) => (b.year || 0) - (a.year || 0) || (b.date || "").localeCompare(a.date || ""));
      const news = buildNewsList(sortedPubs, posts || { items: [] }).slice(0, 3);
      if (!news.length) {
        postsEl.innerHTML = `<p class="loading">${T.empty}</p>`;
      } else {
        const yrs = document.createElement("div"); yrs.className = "proj-years";
        let grp = null, gy = null;
        news.forEach((post) => {
          const y = (post.date || "").slice(0, 4);
          if (!grp || gy !== y) {
            gy = y;
            const blk = document.createElement("div"); blk.className = "proj-yr";
            blk.innerHTML = `<b>${esc(y)}</b><div></div>`;
            yrs.appendChild(blk); grp = blk.lastElementChild;
          }
          grp.appendChild(newsRow(post, pubs || { items: [] }));
        });
        postsEl.innerHTML = "";
        postsEl.appendChild(yrs);
      }
    }

    // Portfolio (research projects), grouped by year (left year, right list)
    const portEl = $("#home-portfolio");
    if (portEl) {
      const rank = { ongoing: 0, proposal: 1, completed: 2 };
      const items = ((projects && projects.items) || []).slice()
        .sort((a, b) => (+b.since || 0) - (+a.since || 0) || (rank[a.status] ?? 3) - (rank[b.status] ?? 3));
      if (!items.length) {
        portEl.innerHTML = `<p class="loading">${T.empty}</p>`;
      } else {
        const yrs = document.createElement("div"); yrs.className = "proj-years";
        let grp = null, gy = null;
        items.forEach((p) => {
          const y = String(p.since || "");
          if (!grp || gy !== y) {
            gy = y;
            const blk = document.createElement("div"); blk.className = "proj-yr";
            blk.innerHTML = `<b>${esc(y)}</b><div></div>`;
            yrs.appendChild(blk); grp = blk.lastElementChild;
          }
          const meta = [pick(p.period), pick(p.role), pick(p.funder), projStatus(p.status)].filter(Boolean).join(" · ");
          const row = document.createElement("div"); row.className = "proj-ri";
          row.innerHTML = `<a href="${PROJECT_PAGE}?id=${encodeURIComponent(p.id)}">${esc(p.short)}</a>
            <div class="proj-rk">${ICON.doc}<span>${esc(meta)}</span></div>
            <p class="nw-s">${esc(pick(p.title))}</p>
            <div class="pr-ls"><a class="pr-post" href="${PROJECT_PAGE}?id=${encodeURIComponent(p.id)}">${esc(T.projOpen)} ${ICON.arrow}</a></div>`;
          grp.appendChild(row);
        });
        portEl.innerHTML = "";
        portEl.appendChild(yrs);
      }
    }

    // Mobile sticky section tabs active highlight
    const mTabs = $$(".mobile-sec-tabs a");
    mTabs.forEach((a) => {
      a.addEventListener("click", () => {
        mTabs.forEach((x) => x.classList.toggle("on", x === a));
      });
    });
  }

  /* ---------- YouTube latest videos (home page "Latest classes" tab) ----------
     Reads the channel's public RSS feed through rss2json (no API key, no server)
     and shows the newest few videos as cards. Lazy-loaded only when the tab is
     opened, and only fetched once per page view. */
  // derive a thumbnail straight from a YouTube watch link (…?v=ID)
  function ytThumbFromLink(link) {
    const m = (link || "").match(/[?&]v=([^&]+)/) || (link || "").match(/youtu\.be\/([^?&]+)/);
    return m ? `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` : "";
  }
  // parse the raw YouTube channel RSS (Atom XML) into our simple video shape
  function parseYtFeedXml(xml, limit) {
    const doc = new DOMParser().parseFromString(xml, "text/xml");
    if (doc.getElementsByTagName("parsererror").length) throw new Error("yt-xml");
    const entries = Array.prototype.slice.call(doc.getElementsByTagName("entry"), 0, limit);
    const out = entries.map((e) => {
      const t = e.getElementsByTagName("title")[0];
      const title = t ? t.textContent : "";
      const linkEl = e.getElementsByTagName("link")[0];
      const link = linkEl ? (linkEl.getAttribute("href") || "") : "";
      const mt = e.getElementsByTagName("media:thumbnail")[0] || e.getElementsByTagName("thumbnail")[0];
      const thumb = (mt && mt.getAttribute("url")) || ytThumbFromLink(link);
      return { title, link, thumb };
    }).filter((v) => v.link);
    if (!out.length) throw new Error("yt-empty");
    return out;
  }
  // Load the channel feed with several fallbacks, so one failing proxy does not
  // break the tab: rss2json first, then two CORS proxies that return the raw RSS.
  function fetchYouTubeVideos(channelId, limit) {
    const rss = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;
    const viaRss2json = () => fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rss)}`)
      .then((r) => r.json()).then((d) => {
        if (d.status !== "ok" || !Array.isArray(d.items) || !d.items.length) throw new Error("yt-feed");
        return d.items.slice(0, limit).map((it) => {
          const fromDesc = it.description && (it.description.match(/src="([^"]+)"/) || [])[1];
          return { title: it.title, link: it.link, thumb: it.thumbnail || fromDesc || ytThumbFromLink(it.link) };
        });
      });
    const viaAllOrigins = () => fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(rss)}`)
      .then((r) => r.text()).then((xml) => parseYtFeedXml(xml, limit));
    const viaCorsProxy = () => fetch(`https://corsproxy.io/?url=${encodeURIComponent(rss)}`)
      .then((r) => r.text()).then((xml) => parseYtFeedXml(xml, limit));
    return viaRss2json().catch(viaAllOrigins).catch(viaCorsProxy);
  }
  function renderYouTube(videos) {
    const wrap = $("#yt-list"); if (!wrap) return;
    if (!videos.length) { wrap.innerHTML = `<p class="loading">${T.ytEmpty}</p>`; return; }
    const useVNode = wrap.classList.contains("home-classes-grid");
    wrap.innerHTML = videos.map((v) => {
      const card = `<a class="yt-card" href="${esc(v.link)}" target="_blank" rel="noopener">
        <span class="yt-thumb"><img src="${esc(v.thumb)}" alt="" loading="lazy"></span>
        <span class="yt-title"><span class="yt-title-t">${esc(v.title)}</span></span>
      </a>`;
      return useVNode ? `<div class="v-node">${card}</div>` : card;
    }).join("");
  }
  // Fisher-Yates shuffle on a copy
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  let ytLoaded = false;
  function loadYouTubeOnce(channelId) {
    if (ytLoaded) return;
    ytLoaded = true;
    const wrap = $("#yt-list"); if (!wrap) return;
    if (!channelId) { wrap.innerHTML = `<p class="loading">${T.ytEmpty}</p>`; return; }
    const limit = +(wrap && wrap.dataset.limit) || 0;
    fetchJSON("youtube")
      .then((d) => (d && Array.isArray(d.items) && d.items.length ? d.items : Promise.reject(new Error("yt-json-empty"))))
      .catch(() => fetchYouTubeVideos(channelId, 15))
      .then((all) => renderYouTube(shuffle(all).slice(0, limit || 5)))
      .catch(() => { wrap.innerHTML = `<p class="loading">${T.ytFail}</p>`; });
  }
  function wireHomeTabs(channelId) {
    const tabsEl = $("#home-tabs");
    // no tabs: the classes section sits below the publications, so load it right away
    if (!tabsEl) { if ($("#yt-list")) loadYouTubeOnce(channelId); return; }
    const tabs = $$("button", tabsEl);
    const panels = { pubs: $("#home-panel-pubs"), yt: $("#home-panel-yt") };
    tabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.tab;
        tabs.forEach((b) => b.classList.toggle("on", b === btn));
        Object.keys(panels).forEach((k) => { if (panels[k]) panels[k].hidden = k !== key; });
        if (key === "yt") loadYouTubeOnce(channelId);
      });
    });
  }
  function fillAbout(profile) {
    const bio = $("#bio"); if (bio) bio.innerHTML = md(pick(profile.bio));
    const mail = $("#about-mail");
    if (mail) {
      mail.innerHTML = `<a class="contact-mail" href="mailto:${esc(profile.email)}">${ICON.mail}<span>${esc(profile.email)}</span></a>`;
    }
  }
  // Card grid for tools / software / databases, in the spirit of a research-lab
  // "software & data" page: each item is a card with a type badge, a short
  // description and an access link when one exists. Items still to be filled in
  // render as dashed placeholder cards.
  // extra card actions shared by tools and datasets: GitHub repo link, and a
  // contextual menu listing the site's publications that used the item
  function itemExtras(it) {
    let h = "";
    if (it.github) h += `<a class="ds-gh" href="${esc(it.github)}" target="_blank" rel="noopener" title="GitHub">${ICON.github}</a>`;
    if (it.usedIn && it.usedIn.length) {
      const rows = it.usedIn.map((u) => {
        // each associated publication links to its original DOI
        const href = u.doi ? "https://doi.org/" + u.doi : (u.url || "#");
        return `<a href="${esc(href)}" data-doi="${esc(u.doi)}" target="_blank" rel="noopener">${ICON.external}<span class="ds-used-t">${esc(u.label || u.doi)}</span></a>`;
      }).join("");
      h += `<span class="ds-used"><button type="button" class="ds-used-btn" aria-label="${esc(T.usedIn)}" title="${esc(T.usedIn)}">${ICON.papers}</button><div class="ds-used-menu"><div class="ds-used-hd">${esc(T.usedIn)}</div>${rows}</div></span>`;
    }
    return h;
  }
  // fetch real publication titles (once) the first time a menu opens
  function loadUsedTitles(wrap) {
    if (wrap.dataset.loaded === "1") return;
    wrap.dataset.loaded = "1";
    wrap.querySelectorAll(".ds-used-menu a[data-doi]").forEach((a) => {
      const span = a.querySelector(".ds-used-t");
      crossref(a.dataset.doi).then((m) => { if (m && m.title) span.textContent = m.title; }).catch(() => {});
    });
  }
  function wireUsedMenus(container) {
    container.querySelectorAll(".ds-used-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const wrap = btn.parentElement, open = wrap.classList.contains("open");
        document.querySelectorAll(".ds-used.open").forEach((m) => m.classList.remove("open"));
        if (!open) { wrap.classList.add("open"); loadUsedTitles(wrap); }
      });
    });
    if (!wireUsedMenus._bound) {
      wireUsedMenus._bound = true;
      document.addEventListener("click", () => document.querySelectorAll(".ds-used.open").forEach((m) => m.classList.remove("open")));
    }
  }

  // lists of 5 rows with a small pager (Portfolio)
  function paginateRows(box, size) {
    const items = [...box.children];
    if (items.length <= size) return;
    const nav = document.createElement("div"); nav.className = "pagination";
    box.after(nav);
    let pg = 0; const pages = Math.ceil(items.length / size);
    const show = () => {
      items.forEach((el, i) => { el.hidden = Math.floor(i / size) !== pg; });
      nav.innerHTML = `<button type="button" data-d="-1"${pg === 0 ? " disabled" : ""}>${T.prev}</button><span class="info">${T.pageOf(pg + 1, pages)}</span><button type="button" data-d="1"${pg >= pages - 1 ? " disabled" : ""}>${T.next}</button>`;
    };
    nav.addEventListener("click", (e) => { const b = e.target.closest("button[data-d]"); if (!b) return; pg = Math.max(0, Math.min(pages - 1, pg + +b.dataset.d)); show(); });
    show();
  }

  function toolboxCards(container, items) {
    const list = items.filter((it) => it.type === "tool" || it.type === "software")
      .sort((a, b) => (+b.year || 0) - (+a.year || 0));
    if (!list.length) { container.innerHTML = ""; return; }
    const card = (it) => {
      const logo = PLATFORM_LOGO[it.platform] || "";
      const link = it.url
        ? `<a class="topen" href="${esc(it.url)}" target="_blank" rel="noopener">${ICON.external} ${esc(T.tbOpen)}</a>` : "";
      const extras = itemExtras(it);
      return `<article class="tool-card">
        <div class="tool-hd"><span class="tool-ic">${logo}</span><div class="tt">${esc(pick(it.name))}</div>${it.year ? `<span class="ds-yr">${esc(it.year)}</span>` : ""}</div>
        ${it.meta ? `<div class="tmeta">${esc(pick(it.meta))}</div>` : ""}
        ${pick(it.desc) ? `<p class="td">${esc(pick(it.desc))}</p>` : ""}
        ${(link || extras) ? `<div class="ds-act">${link}${extras}</div>` : ""}
      </article>`;
    };
    container.innerHTML = `<div class="cv-block"><h2>${esc(T.tbTools)}</h2><div class="toolbox">${list.map(card).join("")}</div></div>`;
    wireUsedMenus(container);
    paginateRows(container.querySelector(".toolbox"), 5);
  }

  // Dataset cards — same minimalist card design as the R packages: one line-style
  // dataset icon for all, a very short description, a link to the repository and a
  // cite button (BibTeX to clipboard, like the publications list). Sorted by year.
  function datasetsCards(container, datasets) {
    if (!datasets || !datasets.length) { container.innerHTML = ""; return; }
    const sorted = datasets.slice().sort((a, b) => (+b.year || 0) - (+a.year || 0));
    const cards = sorted.map((d) => {
      const url = d.doi ? "https://doi.org/" + d.doi : d.url;
      return `<article class="tool-card ds-card" data-key="${esc((d.name || "").toLowerCase())}">
        <div class="tool-hd"><span class="tool-ic">${ICON.dataset}</span><div class="tt">${esc(d.name)}</div>${d.year ? `<span class="ds-yr">${esc(d.year)}</span>` : ""}</div>
        ${d.domain ? `<div class="tmeta">${esc(pick(d.domain))}</div>` : ""}
        ${pick(d.desc) ? `<p class="td">${esc(pick(d.desc))}</p>` : ""}
        <div class="ds-act">
          ${url ? `<a class="ds-dl" href="${esc(url)}" target="_blank" rel="noopener">${ICON.external} ${esc(T.dsRepo)}</a>` : ""}
          ${itemExtras(d)}
        </div>
      </article>`;
    }).join("");
    container.innerHTML = `<div class="cv-block"><h2>${esc(T.tbDatabases)}</h2><div class="toolbox">${cards}</div></div>`;
    wireUsedMenus(container);
    paginateRows(container.querySelector(".toolbox"), 5);
  }


  /* ---------- research projects ---------- */
  const PROJECT_PAGE = LANG === "es" ? "proyecto.html" : "project.html";
  const projStatus = (st) => ({ ongoing: T.stOngoing, proposal: T.stProposal, completed: T.stCompleted }[st] || st || "");

  function projectsCards(container, items) {
    const rank = { ongoing: 0, proposal: 1, completed: 2 };
    const list = (items || []).slice().sort((a, b) => (rank[a.status] ?? 3) - (rank[b.status] ?? 3) || (+b.since || 0) - (+a.since || 0));
    if (!list.length) { container.innerHTML = ""; return; }
    const card = (p) => {
      const meta = [pick(p.period), pick(p.role)].filter(Boolean).join(" · ");
      return `<article class="tool-card proj-card">
        <div class="tool-hd"><span class="tool-ic">${ICON.doc}</span><div class="tt">${esc(p.short)}</div><span class="ds-yr">${esc(projStatus(p.status))}</span></div>
        ${meta ? `<div class="tmeta">${esc(meta)}</div>` : ""}
        <p class="td">${esc(pick(p.title))}</p>
        <div class="ds-act"><a class="topen proj-open" href="${PROJECT_PAGE}?id=${encodeURIComponent(p.id)}">${esc(T.projOpen)} ${ICON.arrow}</a></div>
      </article>`;
    };
    container.innerHTML = `<div class="cv-block" id="projects"><h2>${esc(T.cvProjects)}</h2><div class="toolbox">${list.map(card).join("")}</div></div>`;
    paginateRows(container.querySelector(".toolbox"), 5);
  }

  // Project page: header and summary, then (when the project has detail or a team) three
  // axes beside an icon rail: Project, Team, Results and production. Papers given by DOI
  // take title, venue and year from publications.json.
  const LI_ICON = '<svg class="tm-li" viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9h2.77v8.37H6.46v-8.37M7.84 6.2a1.62 1.62 0 1 0 0 3.24 1.62 1.62 0 0 0 0-3.24z"/></svg>';
  function fillProject(profile, projects, pubs) {
    const stage = $("#project-stage"); if (!stage) return;
    const id = new URLSearchParams(location.search).get("id");
    const items = projects.items || [];
    const p = items.find((x) => x.id === id) || (!id ? items[0] : null);
    const back = LANG === "es" ? "portafolio.html#projects" : "portfolio.html#projects";
    if (!p) { stage.innerHTML = `<p class="loading">${esc(T.projNone)} <a href="${back}">${esc(T.projBack)}</a></p>`; return; }
    document.title = `${p.short} | ${profile.name}`;
    setBreadcrumb([
      { label: LANG === "es" ? "Inicio" : "Home", href: "index.html", icon: NAV_ICON.home },
      { label: LANG === "es" ? "Portafolio" : "Portfolio", href: LANG === "es" ? "portafolio.html" : "portfolio.html", icon: NAV_ICON.port },
      { label: p.short }
    ]);
    setPageMeta(document.title, String((pick(p.summary) || [])[0] || "").slice(0, 200));
    const lang = $(".lang-top"); if (lang) lang.setAttribute("href", lang.getAttribute("href").split("?")[0] + "?id=" + encodeURIComponent(p.id));

    const meta = [pick(p.period), pick(p.role), pick(p.funder)].filter(Boolean).join(" · ");
    const paras = pick(p.summary) || [];
    const host = (u) => { try { const x = new URL(u); return (x.hostname.replace(/^www\./, "") + x.pathname).replace(/\/$/, ""); } catch (e) { return ""; } };
    const ICO = {
      paper: svg('<path d="M6 2h9l5 5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z"/><path d="M15 2v5h5"/><line x1="9" y1="13" x2="16" y2="13"/><line x1="9" y1="17" x2="14" y2="17"/>', 14),
      software: svg('<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>', 14),
      code: svg('<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>', 14),
      website: svg('<circle cx="12" cy="12" r="9"/><line x1="3" y1="12" x2="21" y2="12"/><path d="M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>', 14),
      observatory: svg('<path d="M3 3v18h18"/><path d="m7 15 4-5 3 3 5-7"/>', 14),
      pending: svg('<circle cx="12" cy="12" r="9" stroke-dasharray="3 3"/>', 14),
      dash: svg('<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>', 14),
      book: svg('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Z"/><path d="M4 19a2 2 0 0 1 2-2h13"/>', 14),
      target: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>', 15),
      flag: svg('<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>', 15),
      project: svg('<path d="M6 2h9l5 5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z"/><path d="M15 2v5h5"/><line x1="9" y1="13" x2="16" y2="13"/><line x1="9" y1="17" x2="14" y2="17"/>', 24),
      team: svg('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M17 14.2c2.4.2 4 2 4 5"/>', 24),
      results: svg('<circle cx="12" cy="9" r="5.5"/><path d="m8.5 13.5-1.7 7.5L12 18l5.2 3-1.7-7.5"/>', 24),
      building: svg('<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M9 8h2M13 8h2M9 12h2M13 12h2M10 21v-4h4v4"/>', 15)
    };
    const KIND = { paper: T.projPaper, software: T.projSoftware, website: T.projWebsite, observatory: T.projObservatory };
    const ORDER = { paper: 0, software: 1, observatory: 2, website: 3 };
    const res = [];
    (p.outputs || []).forEach((o) => {
      if (o.doi) {
        const ref = (pubs.items || []).find((x) => normDoi(x.doi) === normDoi(o.doi));
        res.push({ k: "paper", t: ref ? ref.title : (pick(o.label) || o.doi), m: ref ? ref.venue : (pick(o.meta) || ""), y: ref ? ref.year : o.year, u: "https://doi.org/" + normDoi(o.doi) });
      } else if (ORDER[o.type] !== undefined) {
        res.push({ k: o.type, t: pick(o.label), m: pick(o.sub) || pick(o.meta) || host(o.url), y: o.year, u: o.url, pend: !!o.pending });
      }
    });
    const item = (r) => `<div class="proj-ri${r.pend ? " pend" : ""}">${r.u ? `<a href="${esc(r.u)}" target="_blank" rel="noopener">${esc(r.t)}</a>` : `<span class="proj-rt">${esc(r.t)}</span>`}<div class="proj-rk">${ICO[r.pend ? "pending" : r.k]}<span>${esc([KIND[r.k], r.m].filter(Boolean).join(" · "))}</span></div></div>`;
    // by year (newest first); items still planned go after the dated ones
    const yearList = (list) => {
      const dated = list.filter((r) => !r.pend), planned = list.filter((r) => r.pend);
      const years = [...new Set(dated.map((r) => r.y || ""))].sort((a, b) => (+b || 0) - (+a || 0));
      return `<div class="proj-years">${years.map((y) => `<div class="proj-yr"><b>${esc(y)}</b><div>${dated.filter((r) => (r.y || "") === y).map(item).join("")}</div></div>`).join("")}${planned.length ? `<div class="proj-yr"><b></b><div>${planned.map(item).join("")}</div></div>` : ""}</div>`;
    };
    const grp = (ic, title, n, body) => `<div class="proj-g">${ic}<span>${esc(title)}</span><small>${n}</small></div>${body}`;
    const by = (k) => res.filter((r) => r.k === k);
    const papers = by("paper"), soft = by("software"), obs = by("observatory"), web = by("website");
    const showPubs = papers.length || p.detail;
    let resHtml = "";
    if (showPubs) resHtml += grp(ICO.paper, T.projPublications, papers.length, papers.length ? yearList(papers) : `<p class="proj-empty">${esc(T.projPubEmpty)}</p>`);
    if (obs.length) resHtml += grp(ICO.observatory, T.projObservatories, obs.filter((r) => !r.pend).length, yearList(obs));
    if (soft.length) resHtml += grp(ICO.software, T.projSoftwareH, soft.length, yearList(soft));
    if (web.length) resHtml += grp(ICO.website, T.projWebsites, web.length, yearList(web));
    if (!resHtml) resHtml = `<p class="proj-empty">${esc(T.projNoResults)}</p>`;
    const extra = (p.related || []).length ? `<p class="proj-rel">${p.related.map((r) => `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(pick(r.label))}</a>`).join(" · ")}</p>` : "";

    // axis 1: project description
    const d = p.detail;
    let projHtml = "";
    if (d) {
      const row = (l, h) => `<div class="proj-row"><span>${esc(l)}</span><div>${h}</div></div>`;
      projHtml = (d.background ? row(T.projBackground, `<p>${esc(pick(d.background))}</p>`) : "")
        + (d.objective ? row(T.projObjective, `<p>${esc(pick(d.objective))}</p>`) : "")
        + ((p.facts || []).map((f) => row(pick(f.l), `<p>${esc(pick(f.v))}</p>`)).join(""))
        + ((d.alignment || []).length ? row(T.projAlignment, `<div class="proj-align">${d.alignment.map((a) => `<span>${ICO[a.icon] || ""}${esc(pick(a.t))}</span>`).join("")}</div>`) : "");
    }
    if (d && (p.refs || []).length) {
      projHtml += `<div class="proj-row"><span>${esc(T.projRefs)}</span><div><ol class="proj-refs">${p.refs.map((r) => `<li>${esc(r.t)}${r.doi ? ` <a href="https://doi.org/${esc(r.doi)}" target="_blank" rel="noopener">doi:${esc(r.doi)}</a>` : ""}</li>`).join("")}</ol></div></div>`;
    }
    // axis 2: team (LinkedIn chips in the same style as MeteoNet)
    const team = p.team || [];
    let teamHtml = "";
    if (team.length || (p.partners || []).length) {
      const chip = (m) => m.url === "#"
        ? `<span class="tm-chip">${LI_ICON}<span>${esc(m.name)}</span></span>`
        : `<a class="tm-chip" href="${esc(m.url)}" target="_blank" rel="noopener noreferrer" title="LinkedIn: ${esc(m.name)}">${LI_ICON}<span>${esc(m.name)}</span></a>`;
      const GROUPS = [["pi", T.tmPI], ["res", T.tmRes], ["phd", T.tmPhd], ["ms", T.tmMs], ["bsc", T.tmBsc]];
      teamHtml = GROUPS.map(([g, label]) => {
        const ms = team.filter((m) => m.group === g);
        return ms.length ? `<div class="proj-g"><span>${esc(label)}</span></div><div class="tm-grid">${ms.map(chip).join("")}</div>` : "";
      }).join("");
      if ((p.partners || []).length) teamHtml += `<div class="proj-g"><span>${esc(T.projPartners)}</span></div><div class="tm-grid">${p.partners.map((n) => `<a class="tm-chip tm-inst" href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">${ICO.building}<span>${esc(n.name)}</span></a>`).join("")}</div>`;
    }

    const axes = [];
    if (projHtml) axes.push(["proj-project", "project", T.projProject, T.projProjectSub, projHtml]);
    if (teamHtml) axes.push(["proj-team", "team", T.projTeam, T.projTeamSub, teamHtml]);
    axes.push(["proj-results", "results", T.projResults, T.projResultsSub, resHtml + extra]);
    const TOP = `<a class="to-top" href="#top">${svg('<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>', 14)}<span>${esc(T.projTop)}</span></a>`;
    const axis = (a) => `<section class="proj-ax" id="${a[0]}"><h2>${esc(a[2])}</h2><p class="proj-sub">${esc(a[3])}</p>${a[4]}<div class="to-top-wrap">${TOP}</div></section>`;
    const rail = axes.length > 1
      ? `<nav class="proj-rail" aria-label="${esc(T.projSections)}">${axes.map((a, i) => `<a href="#${a[0]}"${i === 0 ? ' class="on"' : ""}>${ICO[a[1]]}<span>${esc(a[2])}</span></a>`).join("")}</nav>` : "";

    stage.innerHTML = `<header class="page-head proj-head">
        <h1 class="proj-title">${esc(p.short)}</h1>
      </header>
      ${paras.length ? `<section class="cv-block proj-sum">${paras.map((t) => `<p>${esc(t)}</p>`).join("")}</section>` : ""}
      <div class="proj-body${rail ? " has-rail" : ""}">${rail}<div class="proj-main">${axes.map(axis).join("")}</div></div>
      <a class="backlink" href="${back}">← ${esc(T.projBack)}</a>`;

    // with several axes, only the selected one is shown (Project by default)
    const links = [...stage.querySelectorAll(".proj-rail a")];
    if (links.length) {
      const panels = [...stage.querySelectorAll(".proj-ax")];
      const open = (pid, focus) => {
        if (!panels.some((x) => x.id === pid)) pid = panels[0].id;
        panels.forEach((x) => { x.hidden = x.id !== pid; });
        links.forEach((a) => { const on = a.getAttribute("href") === "#" + pid; a.classList.toggle("on", on); a.setAttribute("aria-current", on ? "true" : "false"); });
      };
      links.forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); open(a.getAttribute("href").slice(1)); }));
      open((location.hash || "").slice(1));
    }
  }

  /* ---------- fixed icon rail (Home, Portfolio) ---------- */
  const RL_ICON = {
    chart: svg('<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>', 24),
    network: svg('<circle cx="12" cy="12" r="2.2"/><circle cx="5" cy="6" r="1.8"/><circle cx="19" cy="6" r="1.8"/><circle cx="5" cy="18" r="1.8"/><circle cx="19" cy="18" r="1.8"/><path d="M10.3 10.6 6.4 7.2M13.7 10.6 17.6 7.2M10.3 13.4 6.4 16.8M13.7 13.4 17.6 16.8"/>', 24),
    paper: svg('<path d="M6 2h9l5 5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z"/><path d="M15 2v5h5"/><line x1="9" y1="13" x2="16" y2="13"/><line x1="9" y1="17" x2="14" y2="17"/>', 24),
    video: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9.5 5 2.5-5 2.5Z"/>', 24),
    flask: svg('<path d="M9 3h6"/><path d="M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21.5h11.6a2 2 0 0 0 1.7-3L14 9V3"/>', 24),
    code: svg('<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>', 24),
    tag: svg('<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z"/><circle cx="7.5" cy="7.5" r="1"/>', 18),
    database: svg('<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.6 3.1 3 7 3s7-1.4 7-3V6"/><path d="M5 12v6c0 1.6 3.1 3 7 3s7-1.4 7-3v-6"/>', 24)
  };
  // the top bar is sticky: its height keeps the rail and the anchors clear of it
  function syncTopbar() { const tb = $(".topbar"); if (tb) document.documentElement.style.setProperty("--tb-h", tb.offsetHeight + "px"); }
  function initRails() {
    syncTopbar();
    $$(".rl-body[data-rail]").forEach((body) => {
      if (body.dataset.ready) return; body.dataset.ready = "1";
      const secs = $$(".rl-ax", body);
      if (!secs.length) return;
      secs.forEach((s) => {
        if (!s.hasAttribute("data-noh")) {
          const h = document.createElement("div"); h.className = "rl-hd";
          h.innerHTML = `<h2>${esc(s.dataset.title || s.dataset.label)}</h2>${s.dataset.sub ? `<p class="rl-sub">${esc(s.dataset.sub)}</p>` : ""}`;
          s.insertBefore(h, s.firstChild);
        }
        const top = document.createElement("div"); top.className = "to-top-wrap";
        top.innerHTML = `<a class="to-top" href="#top">${svg('<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>', 14)}<span>${esc(T.projTop)}</span></a>`;
        s.appendChild(top);
      });
      if (secs.length < 2) return;
      const nav = document.createElement("nav"); nav.className = "rl-nav"; nav.setAttribute("aria-label", T.projSections);
      nav.innerHTML = secs.map((s, i) => `<a href="#${s.id}"${i === 0 ? ' class="on"' : ""}>${RL_ICON[s.dataset.icon] || ""}<span>${esc(s.dataset.label)}</span></a>`).join("");
      body.insertBefore(nav, body.firstChild); body.classList.add("has-rail");
      const links = $$("a", nav);
      if (body.hasAttribute("data-select")) {
        // one section at a time: the first one by default, the others only when picked
        const open = (id, user) => {
          let k = secs.findIndex((x) => x.id === id || x.id === "sec-" + id); if (k < 0) k = 0;
          secs.forEach((x, i) => { x.hidden = i !== k; });
          links.forEach((a, i) => a.classList.toggle("on", i === k));
          document.dispatchEvent(new CustomEvent("rl-show", { detail: secs[k].id }));
          if (user) {
            const tb = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--tb-h"), 10) || 140;
            const y = body.getBoundingClientRect().top - tb - 12;
            if (y < 0) window.scrollBy({ top: y });
          }
        };
        links.forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); open(a.getAttribute("href").slice(1), true); }));
        document.addEventListener("rl-open", (e) => open(e.detail, true));
        open((location.hash || "").slice(1));
      } else {
        const spy = () => {
          const y = (parseInt(getComputedStyle(document.documentElement).getPropertyValue("--tb-h"), 10) || 140) + 90;
          let cur = 0; secs.forEach((x, i) => { if (x.getBoundingClientRect().top <= y) cur = i; });
          links.forEach((a, i) => a.classList.toggle("on", i === cur));
        };
        window.addEventListener("scroll", spy, { passive: true }); spy();
      }
    });
  }
  window.addEventListener("resize", syncTopbar);

  function renderYearPagedSection(container, items, getYear, buildRow, pageSize) {
    if (!container) return;
    let page = 0;
    const per = pageSize || 3;
    function draw() {
      const pages = Math.max(1, Math.ceil(items.length / per));
      page = Math.min(page, pages - 1);
      const slice = items.slice(page * per, page * per + per);
      container.innerHTML = "";
      if (!slice.length) { container.innerHTML = `<p class="loading">${T.empty}</p>`; return; }
      const yrs = document.createElement("div"); yrs.className = "proj-years";
      let grp = null, gy = null;
      slice.forEach((it) => {
        const y = String(getYear(it) || "");
        if (!grp || gy !== y) {
          gy = y;
          const blk = document.createElement("div"); blk.className = "proj-yr";
          blk.innerHTML = `<b>${esc(y)}</b><div></div>`;
          yrs.appendChild(blk); grp = blk.lastElementChild;
        }
        grp.appendChild(buildRow(it));
      });
      container.appendChild(yrs);
      wireUsedMenus(container);
      if (pages > 1) {
        const nav = document.createElement("div"); nav.className = "pagination port-pag";
        nav.innerHTML = `<button type="button" data-d="-1"${page === 0 ? " disabled" : ""}>${T.prev}</button><span class="info">${T.pageOf(page + 1, pages)}</span><button type="button" data-d="1"${page >= pages - 1 ? " disabled" : ""}>${T.next}</button>`;
        nav.addEventListener("click", (e) => {
          const b = e.target.closest("button[data-d]"); if (!b || b.disabled) return;
          page = Math.max(0, Math.min(pages - 1, page + +b.dataset.d));
          draw();
        });
        container.appendChild(nav);
      }
    }
    draw();
  }

  function fillCV(profile, projects) {
    const stage = $("#cv-stage"); if (!stage) return;
    const tabsEl = $("#cv-tabs"); if (tabsEl) tabsEl.remove();
    const prj = (projects && projects.items) || [];
    const tools = (profile.toolbox || []).filter((it) => it.type === "tool" || it.type === "software")
      .sort((a, b) => (+b.year || 0) - (+a.year || 0));
    const ds = (profile.datasets || []).slice().sort((a, b) => (+b.year || 0) - (+a.year || 0));

    const blocks = [];
    if (prj.length) blocks.push(`<section class="home-sec" id="projects"><div class="home-sec-hd"><h2>${esc(T.cvProjects)}</h2></div><div class="v-node home-pubs" id="cv-projects"></div></section>`);
    if (tools.length) blocks.push(`<section class="home-sec" id="sec-tools"><div class="home-sec-hd"><h2>${esc(T.tbTools)}</h2></div><div class="v-node home-pubs" id="cv-toolbox"></div></section>`);
    if (ds.length) blocks.push(`<section class="home-sec" id="sec-data"><div class="home-sec-hd"><h2>${esc(T.tbDatabases)}</h2></div><div class="v-node home-pubs" id="cv-datasets"></div></section>`);
    stage.innerHTML = `<div class="port-stack">${blocks.join('<div class="h-rule"></div>')}</div>`;

    if (prj.length) {
      const rank = { ongoing: 0, proposal: 1, completed: 2 };
      const sortedPrj = prj.slice().sort((a, b) => (+b.since || 0) - (+a.since || 0) || (rank[a.status] ?? 3) - (rank[b.status] ?? 3));
      renderYearPagedSection($("#cv-projects"), sortedPrj, (p) => p.since, (p) => {
        const meta = [pick(p.period), pick(p.role), pick(p.funder), projStatus(p.status)].filter(Boolean).join(" · ");
        const row = document.createElement("div"); row.className = "proj-ri";
        row.innerHTML = `<a href="${PROJECT_PAGE}?id=${encodeURIComponent(p.id)}">${esc(p.short)}</a>
          <div class="proj-rk">${ICON.doc}<span>${esc(meta)}</span></div>
          <p class="nw-s">${esc(pick(p.title))}</p>
          <div class="pr-ls"><a class="pr-post" href="${PROJECT_PAGE}?id=${encodeURIComponent(p.id)}">${esc(T.projOpen)} ${ICON.arrow}</a></div>`;
        return row;
      }, 3);
    }

    if (tools.length) {
      renderYearPagedSection($("#cv-toolbox"), tools, (it) => it.year, (it) => {
        const link = it.url ? `<a class="topen" href="${esc(it.url)}" target="_blank" rel="noopener">${ICON.external} ${esc(T.tbOpen)}</a>` : "";
        const extras = itemExtras(it);
        const row = document.createElement("div"); row.className = "proj-ri";
        row.innerHTML = `${it.url ? `<a href="${esc(it.url)}" target="_blank" rel="noopener">${esc(pick(it.name))}</a>` : `<span class="proj-rt">${esc(pick(it.name))}</span>`}
          ${it.meta ? `<div class="proj-rk"><span>${esc(pick(it.meta))}</span></div>` : ""}
          ${pick(it.desc) ? `<p class="nw-s">${esc(pick(it.desc))}</p>` : ""}
          ${(link || extras) ? `<div class="ds-act">${link}${extras}</div>` : ""}`;
        return row;
      }, 3);
    }

    if (ds.length) {
      renderYearPagedSection($("#cv-datasets"), ds, (d) => d.year, (d) => {
        const url = d.doi ? "https://doi.org/" + d.doi : d.url;
        const row = document.createElement("div"); row.className = "proj-ri ds-card"; row.dataset.key = (d.name || "").toLowerCase();
        row.innerHTML = `${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(d.name)}</a>` : `<span class="proj-rt">${esc(d.name)}</span>`}
          ${d.domain ? `<div class="proj-rk"><span>${esc(pick(d.domain))}</span></div>` : ""}
          ${pick(d.desc) ? `<p class="nw-s">${esc(pick(d.desc))}</p>` : ""}
          <div class="ds-act">${url ? `<a class="ds-dl" href="${esc(url)}" target="_blank" rel="noopener">${ICON.external} ${esc(T.dsRepo)}</a>` : ""}${itemExtras(d)}</div>`;
        return row;
      }, 3);
    }
  }
  // Builds the news feed as one entry per publication, in the exact order the
  // publications themselves are listed (pubList, already sorted newest-first).
  // A publication with a curated post uses it; a 2024+ publication without one
  // gets a lightweight placeholder card that links to the dynamically-generated
  // post (post.html?doi=...), same rule the Publications page already follows.
  function buildNewsList(pubList, posts) {
    const byDoi = {}; (posts.items || []).forEach((p) => { if (p.doi) byDoi[normDoi(p.doi)] = p; });
    const out = [];
    pubList.forEach((p) => {
      if (isExcluded(p)) return;
      const curated = p.doi && byDoi[normDoi(p.doi)];
      if (curated) { out.push(curated); return; }
      if ((p.year || 0) < 2024 || !p.doi) return; // matches the Publications-page rule
      out.push({
        id: null,
        doi: p.doi,
        date: `${p.year}-01-01`,
        type: p.type,
        auto: true,
        topics: p.topics || [],
        title: { en: p.title, es: p.title },
        summary: { en: T.autoSummary, es: T.autoSummary }
      });
    });
    // Remaining curated posts (e.g. software, or newly added papers) go next, newest first.
    const usedIds = new Set(out.map((x) => x.id).filter(Boolean));
    const leftover = (posts.items || []).filter((p) => !usedIds.has(p.id))
      .sort((a, b) => (a.date < b.date ? 1 : -1));
    return out.concat(leftover);
  }
  function newsRow(post, pubs) {
    const el = document.createElement("div"); el.className = "proj-ri nw";
    const href = postCardHref(post);
    const k = pubKind(post, pubs);
    const mins = readingMinutes(post);
    el.innerHTML = `<a href="${href}">${esc(pick(post.title))}</a>
      <div class="proj-rk">${k.icon}<span>${esc(fmtDate(post.date))} · ${esc(k.label)} · ${mins} ${esc(T.minRead)}</span></div>
      <p class="nw-s">${esc(pick(post.summary))}</p>
      <div class="pr-ls"><a class="pr-post" href="${href}">${ICON.doc} ${T.readMore}</a></div>`;
    return el;
  }

  function fillNews(profile, pubs, posts) {
    const wrap = $("#news-list");
    const pag = $("#news-pagination"), info = $("#news-info");
    const prev = $("#news-prev"), next = $("#news-next");
    const countEl = $("#news-count"), allBtn = $("#news-toggle-all");
    let s = buildNewsList(curatedPubsSorted(pubs), posts);
    let page = 0, showAll = false;
    function render() {
      const pages = Math.max(1, Math.ceil(s.length / NEWS_PAGE));
      page = Math.min(page, pages - 1);
      wrap.innerHTML = "";
      if (!s.length) { wrap.innerHTML = `<p class="loading">${T.empty}</p>`; }
      const slice = showAll ? s : s.slice(page * NEWS_PAGE, page * NEWS_PAGE + NEWS_PAGE);
      const yrs = document.createElement("div"); yrs.className = "proj-years";
      let grp = null, gy = null;
      slice.forEach((p) => {
        const y = String(p.date || "").slice(0, 4);
        if (!grp || gy !== y) {
          gy = y;
          const blk = document.createElement("div"); blk.className = "proj-yr";
          blk.innerHTML = `<b>${esc(y)}</b><div></div>`;
          yrs.appendChild(blk); grp = blk.lastElementChild;
        }
        grp.appendChild(newsRow(p, pubs));
      });
      if (s.length) wrap.appendChild(yrs);
      if (countEl) {
        countEl.textContent = LANG === "es"
          ? `Mostrando ${slice.length} de ${s.length} posts`
          : `Showing ${slice.length} of ${s.length} posts`;
      }
      if (allBtn) {
        allBtn.hidden = s.length <= NEWS_PAGE;
        allBtn.textContent = showAll
          ? (LANG === "es" ? "Ver paginado" : "Show paginated")
          : (LANG === "es" ? `Mostrar todos los posts (${s.length})` : `Show all posts (${s.length})`);
      }
      if (pag) {
        pag.style.display = (!showAll && s.length > NEWS_PAGE) ? "flex" : "none";
        info.textContent = T.pageOf(page + 1, pages);
        prev.disabled = page === 0; next.disabled = page >= pages - 1;
        updateGoto(pag, pages, page, (i) => { page = Math.max(0, Math.min(i, pages - 1)); render(); window.scrollTo({ top: 0, behavior: "smooth" }); });
      }
      setTimeout(window.reloadGraphCommentCounts, 100);
    }
    if (allBtn) allBtn.addEventListener("click", () => { showAll = !showAll; render(); });
    if (prev) prev.addEventListener("click", () => { if (page > 0) { page--; render(); window.scrollTo({ top: 0, behavior: "smooth" }); } });
    if (next) next.addEventListener("click", () => { page++; render(); window.scrollTo({ top: 0, behavior: "smooth" }); });
    render();
    // refine with the live ORCID-ordered list once it arrives, keeping the same order rule
    fetchLivePubs(pubs).then((merged) => { s = buildNewsList(merged, posts); render(); }).catch(() => {});
  }

  // dynamic pages (one post, one project): canonical and social title follow the content shown
  function setPageMeta(title, desc) {
    try {
      const cn = document.querySelector('link[rel="canonical"]');
      if (cn) cn.setAttribute("href", location.origin + location.pathname + location.search);
      const set = (sel, v) => { const m = document.querySelector(sel); if (m && v) m.setAttribute("content", v); };
      set('meta[property="og:title"]', title); set('meta[name="twitter:title"]', title);
      set('meta[property="og:url"]', location.origin + location.pathname + location.search);
      if (desc) { set('meta[name="description"]', desc); set('meta[property="og:description"]', desc); set('meta[name="twitter:description"]', desc); }
    } catch (e) {}
  }

  function renderPost(profile, pubs, post) {
    const hero = $("#post-hero"), body = $("#article"), links = $("#post-links");
    document.title = pick(post.title) + " — " + profile.name;
    setBreadcrumb([
      { label: LANG === "es" ? "Inicio" : "Home", href: "index.html", icon: NAV_ICON.home },
      { label: "Posts", href: LANG === "es" ? "noticias.html" : "news.html", icon: NAV_ICON.posts },
      { label: pick(post.title) }
    ]);
    hero.innerHTML = `<h1 class="proj-title">${esc(pick(post.title))}</h1>${postMeta(post, pubs, { showViews: true, shareUrl: location.href })}`;
    loadViewCount(post);
    setPageMeta(pick(post.title) + " | " + profile.name, String(pick(post.summary) || "").slice(0, 200));
    let html = md(pick(post.body));
    const pub = post.doi && pubs.items.find((p) => normDoi(p.doi) === normDoi(post.doi));
    const ref = pub || post._ref;
    const doiURL = post.doi ? "https://doi.org/" + post.doi : ((post.links || [])[0] || {}).url;
    const oa = (post.links || []).some((l) => /open access|acceso abierto/i.test(l.label));
    const linkItems = [];
    if (doiURL) linkItems.push(`<a class="rp-l" href="${esc(doiURL)}" target="_blank" rel="noopener">${ICON.external}<span>${post.type === "book" ? T.readBook : T.readPaper}</span>${oa ? `<em>${T.openAccess}</em>` : ""}</a>`);
    (post.links || []).filter((l) => l.url !== doiURL).forEach((l) => linkItems.push(`<a class="rp-l" href="${esc(l.url)}" target="_blank" rel="noopener">${ICON.external}<span>${esc(l.label)}</span></a>`));
    const linksHtml = linkItems.length ? `<div class="rp-links">${linkItems.join("")}</div>` : "";
    if (ref) {
      html += `<div class="refbox">
        <span class="lab">${post.type === "book" ? T.aboutBook : T.aboutPaper}</span>
        <div class="ref-body"><div class="ref-cite"><em>${esc(ref.title)}</em>. ${esc(ref.venue || "")}${ref.year ? ", " + ref.year : ""}.${post.doi ? ` <a href="https://doi.org/${esc(post.doi)}" target="_blank" rel="noopener">doi:${esc(post.doi)}</a>` : ""}</div>
        ${linksHtml}</div>
      </div>`;
    } else if (linksHtml) {
      html += `<div class="refbox"><span class="lab">${post.type === "book" ? T.aboutBook : T.aboutPaper}</span><div class="ref-body">${linksHtml}</div></div>`;
    }
    if (post.auto) html += `<p style="color:var(--ink-3);font-size:.9em"><em>${T.autoNote}</em></p>`;
    body.innerHTML = html;
    if (links) links.innerHTML = "";
    
    // Inject GraphComment widget
    const commentsSec = $("#comments-section");
    if (commentsSec) {
      commentsSec.innerHTML = `<h3 style="font-size: 1.2rem; color: var(--navy); margin-bottom: 1rem;">${LANG === "es" ? "Comentarios" : "Comments"}</h3>
      <div id="graphcomment"></div>`;
      
      const graphCommentId = "Personal-research-site";
      const pageId = post.id || post.doi || "unknown";

      window.__semio__params = {
        graphcommentId: graphCommentId,
        behaviour: {
          uid: pageId,
          language: LANG === "es" ? "es" : "en"
        }
      };

      if (!window.__semio__onload_defined) {
        window.__semio__onload = function() {
          if (window.__semio__gc_graphlogin) {
            window.__semio__gc_graphlogin(window.__semio__params);
          }
        };
        window.__semio__onload_defined = true;
      }

      if (!document.getElementById("graphcomment-script")) {
        const gc = document.createElement('script'); 
        gc.id = "graphcomment-script";
        gc.type = 'text/javascript'; 
        gc.async = true; 
        gc.defer = true;
        gc.onload = window.__semio__onload;
        gc.src = 'https://integration.graphcomment.com/gc_graphlogin.js?' + Date.now();
        (document.head || document.body).appendChild(gc);
      } else if (window.__semio__gc_graphlogin) {
        window.__semio__gc_graphlogin(window.__semio__params);
      }
    }

    const sw = $(".lang-top");
    if (sw) { const base = sw.getAttribute("href").split("?")[0]; sw.href = base + location.search; }

    // Related posts in right sidebar
    const relEl = $("#post-related");
    if (relEl && post._posts) {
      const allPosts = buildNewsList(curatedPubsSorted(pubs), post._posts);
      const curDoi = normDoi(post.doi);
      const curTopics = new Set(post.topics || []);
      const candidates = allPosts.filter((x) => {
        if (post.id && x.id === post.id) return false;
        if (curDoi && normDoi(x.doi) === curDoi) return false;
        return true;
      });
      const score = (x) => {
        let s = 0;
        (x.topics || []).forEach((t) => { if (curTopics.has(t)) s += 3; });
        if (post.type && x.type === post.type) s += 1;
        return s;
      };
      const picked = candidates.slice().sort((a, b) => score(b) - score(a) || String(b.date || "").localeCompare(String(a.date || ""))).slice(0, 4);
      if (picked.length) {
        const heading = LANG === "es" ? "Posts relacionados" : "Related posts";
        relEl.innerHTML = `<h3 class="post-related-hd">${esc(heading)}</h3>
          <div class="v-node">${picked.map((x) => {
            const k = pubKind(x, pubs);
            return `<div class="post-rel-item">
              <a href="${postCardHref(x)}">${esc(pick(x.title))}</a>
              <div class="post-rel-meta">${esc(fmtDate(x.date))} · ${esc(k.label)}</div>
            </div>`;
          }).join("")}</div>`;
      } else {
        relEl.innerHTML = "";
      }
    }
    
    window.reloadGraphCommentCounts();
  }

  function fillPost(profile, pubs, posts) {
    const params = new URLSearchParams(location.search);
    const id = params.get("id"), doi = params.get("doi");
    const hero = $("#post-hero"), body = $("#article");
    if (id) {
      const post = posts.items.find((p) => p.id === id);
      if (post) { post._posts = posts; return renderPost(profile, pubs, post); }
    }
    if (doi) {
      // If a curated post already exists for this DOI, always show it — even when the
      // page was reached through a ?doi= link instead of ?id=. This keeps hand-written
      // posts from being replaced by the generic auto-generated fallback.
      const curatedByDoi = posts.items.find((p) => p.doi && normDoi(p.doi) === normDoi(doi));
      if (curatedByDoi) { curatedByDoi._posts = posts; return renderPost(profile, pubs, curatedByDoi); }
    }
    if (doi) {
      // Dynamic generation from metadata. Works for ANY publication with a DOI,
      // including brand-new ORCID works that are not in the local curated JSON and
      // not yet indexed by Crossref. We gather metadata from every source we can
      // (local JSON → live ORCID → Crossref → OpenAlex) and ALWAYS build a post,
      // so the page never renders blank.
      const local = pubs.items.find((p) => normDoi(p.doi) === normDoi(doi));
      hero.innerHTML = `<h1 class="proj-title">${esc(local ? local.title : "")}</h1>`;
      body.innerHTML = `<p class="loading">${T.generating}</p>`;

      const finish = (meta) => {
        const post = buildPost(meta, doi);
        post._posts = posts;
        post._ref = { title: meta.title, authors: meta.authors, venue: meta.venue, year: meta.year };
        renderPost(profile, pubs, post);
      };

      // If the DOI isn't in the local JSON, look it up in the live ORCID list so we
      // always have a real title/authors/venue/year even when Crossref has nothing.
      const orcidP = local
        ? Promise.resolve(local)
        : fetchLivePubs(pubs).then((list) => list.find((p) => normDoi(p.doi) === normDoi(doi)) || null).catch(() => null);

      Promise.all([crossref(doi).catch(() => null), orcidP]).then(([cr, orc]) => {
        const base = local || orc || null;
        // nothing anywhere about this DOI → genuine not-found
        if (!base && !cr) { hero.innerHTML = `<h1>${T.notFound}</h1>`; body.innerHTML = ""; return; }
        // merge fields: prefer curated/ORCID metadata, fall back to Crossref
        const meta = {
          title: (base && base.title) || (cr && cr.title) || "",
          authors: (base && base.authors && base.authors.length ? base.authors : (cr && cr.authors)) || [],
          venue: (base && base.venue) || (cr && cr.venue) || "",
          year: (base && base.year) || (cr && cr.year) || null,
          type: (cr && cr.type && cr.type !== "other") ? cr.type : ((base && base.type) || "journal"),
          openAccess: (cr && cr.openAccess) || (base && base.openAccess) || false,
          topics: (base && base.topics) || [],
          abstract: (cr && cr.abstract) || ""
        };
        if (meta.abstract) finish(meta);
        else openAlexAbstract(doi).then((abs) => { meta.abstract = abs; finish(meta); }).catch(() => finish(meta));
      }).catch(() => {
        // last resort: build from whatever local/ORCID metadata we managed to get
        if (local) finish({ title: local.title, authors: local.authors, venue: local.venue, year: local.year, type: local.type, openAccess: local.openAccess, topics: local.topics, abstract: "" });
        else { hero.innerHTML = `<h1>${T.notFound}</h1>`; body.innerHTML = ""; }
      });
      return;
    }
    hero.innerHTML = `<h1>${T.notFound}</h1>`;
  }

  window.reloadGraphCommentCounts = function() {
    document.querySelectorAll(".gc-counter").forEach(span => {
      const uid = span.getAttribute("data-uid");
      if (!uid) return;
      fetch("https://graphcomment.com/api/pub/numberOfComments?website=Personal-research-site&uid=" + encodeURIComponent(uid) + "&url=/")
        .then(r => {
          if (!r.ok) throw new Error("graphcomment " + r.status);
          return r.text();
        })
        .then(txt => {
          // the API answers with plain text ("not found") when the thread has no comments yet
          let data = null;
          try { data = JSON.parse(txt); } catch (e) { /* not JSON: leave the counter as is */ }
          if (data && data.count !== undefined) span.textContent = data.count;
        })
        .catch(() => { /* counter is optional: stay silent */ });
    });
  };

  /* ---------- breadcrumbs (inner page top navigation with minimalist icons) ---------- */
  const NAV_ICON = {
    home: svg('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/>', 13),
    pubs: svg('<path d="M6 2h9l5 5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z"/><path d="M15 2v5h5"/><line x1="9" y1="13" x2="16" y2="13"/><line x1="9" y1="17" x2="14" y2="17"/>', 13),
    posts: svg('<path d="M12 6.5C9 3.5 4.5 4 3 4v13c1.5 0 6-.5 9 2.5M12 6.5C15 3.5 19.5 4 21 4v13c-1.5 0-6-.5-9 2.5M12 6.5V19"/>', 13),
    port: svg('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>', 13)
  };
  function setBreadcrumb(items) {
    const wrap = $(".page-banner .wrap");
    if (!wrap || !items || !items.length) return;
    let nav = $(".breadcrumb", wrap);
    if (!nav) {
      nav = document.createElement("nav");
      nav.className = "breadcrumb";
      nav.setAttribute("aria-label", LANG === "es" ? "Ruta de navegación" : "Breadcrumb");
      wrap.insertBefore(nav, wrap.firstChild);
    }
    nav.innerHTML = items.map((it, i) => {
      const last = i === items.length - 1;
      const sep = i > 0 ? '<span class="bc-sep" aria-hidden="true">›</span>' : "";
      const ic = it.icon || "";
      const raw = String(it.label || "");
      const short = (last && raw.length > 42) ? raw.slice(0, 40).trimEnd() + "…" : raw;
      if (last || !it.href) return `${sep}<span class="bc-cur" aria-current="page" title="${esc(raw)}">${ic}<span>${esc(short)}</span></span>`;
      return `${sep}<a href="${esc(it.href)}">${ic}<span>${esc(raw)}</span></a>`;
    }).join("");
  }

  /* ---------- boot ---------- */
  (function initBreadcrumb() {
    if (PAGE === "home") return;
    const es = LANG === "es";
    const home = { label: es ? "Inicio" : "Home", href: "index.html", icon: NAV_ICON.home };
    const map = {
      publications: [home, { label: es ? "Publicaciones" : "Publications", icon: NAV_ICON.pubs }],
      news: [home, { label: "Posts", icon: NAV_ICON.posts }],
      cv: [home, { label: es ? "Portafolio" : "Portfolio", icon: NAV_ICON.port }],
      post: [home, { label: "Posts", href: es ? "noticias.html" : "news.html", icon: NAV_ICON.posts }],
      project: [home, { label: es ? "Portafolio" : "Portfolio", href: es ? "portafolio.html" : "portfolio.html", icon: NAV_ICON.port }]
    };
    if (map[PAGE]) setBreadcrumb(map[PAGE]);
  })();

  /* ---------- mobile floating back-to-top button ---------- */
  (function initMobileTopFab() {
    const a = document.createElement("a");
    a.className = "fab-top";
    a.href = "#top";
    const lbl = LANG === "es" ? "Arriba" : "Top";
    a.setAttribute("aria-label", LANG === "es" ? "Volver arriba" : "Back to top");
    a.innerHTML = `${svg('<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>', 14)}<span>${lbl}</span>`;
    document.body.appendChild(a);
    const toggle = () => a.classList.toggle("show", window.scrollY > 220);
    window.addEventListener("scroll", toggle, { passive: true });
    toggle();
  })();
  // menú móvil: se cierra al tocar fuera o con Escape
  (function closeMenuOutside() {
    const box = document.getElementById("nav-toggle"); if (!box) return;
    const close = () => { box.checked = false; };
    document.addEventListener("click", (e) => { if (box.checked && e.target !== box && !e.target.closest(".nav") && !e.target.closest(".nav-toggle")) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    window.addEventListener("scroll", () => { if (box.checked) close(); }, { passive: true });
  })();
  syncTopbar(); initRails();
  Promise.all([fetchJSON("profile"), fetchJSON("publications"), fetchJSON("posts"),
    (PAGE === "home" || PAGE === "cv" || PAGE === "project") ? fetchJSON("projects").catch(() => ({ items: [] })) : Promise.resolve({ items: [] })])
    .then(([profile, pubs, posts, projects]) => {
      fillChrome(profile);
      setStage();
      if (PAGE === "home") { fillHome(profile, pubs, posts, projects); fillPublications(profile, pubs, posts); }
      else if (PAGE === "about") fillAbout(profile);
      else if (PAGE === "cv") fillCV(profile, projects);
      else if (PAGE === "project") fillProject(profile, projects, pubs);
      else if (PAGE === "publications") {
        fillPublications(profile, pubs, posts);
      }
      else if (PAGE === "news") fillNews(profile, pubs, posts);
      else if (PAGE === "post") fillPost(profile, pubs, posts);
      
      setTimeout(() => {
        if (PAGE === "home" && typeof initNetworkGraph === "function") {
          // the network needs a visible container to measure itself: start it when its section opens
          let netDone = false;
          const startNet = () => {
            const sec = $("#sec-network") || $("#stat-advanced-wrap");
            if (netDone || (sec && sec.hidden)) return;
            netDone = true; initNetworkGraph(pubs.items, ROOT);
          };
          document.addEventListener("rl-show", (e) => { if (e.detail === "sec-network") setTimeout(startNet, 30); });
          startNet();
        }
        if (typeof VanillaTilt !== 'undefined') {
          VanillaTilt.init(document.querySelectorAll(".card"), { max: 3, speed: 400, glare: true, "max-glare": 0.05 });
        }
      }, 500);
    })
    .catch((err) => {
      console.error(err);
      const c = $(".content");
      if (c) { const p = document.createElement("p"); p.className = "loading"; p.textContent = T.loadFail; c.prepend(p); }
    });


})();
