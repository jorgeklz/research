// Actualiza versiones de caché (?v=N) en los HTML públicos, app.js y sw.js.
// Uso desde la raíz del sitio:
//   node tools/bump-version.js                 (muestra versiones actuales)
//   node tools/bump-version.js theme           (sube theme.css y sw.js)
//   node tools/bump-version.js theme app       (sube theme.css, app.js y sw.js)
//   node tools/bump-version.js all             (sube todos los assets y sw.js)

const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const HTML_FILES = [
  "index.html",
  "news.html",
  "portfolio.html",
  "post.html",
  "project.html",
  "publications.html",
  "es/index.html",
  "es/noticias.html",
  "es/portafolio.html",
  "es/entrada.html",
  "es/proyecto.html",
  "es/publicaciones.html",
];

const ASSETS = {
  theme: "theme.css",
  style: "style.css",
  app: "app.js",
  network: "network.js",
  logo: "logo-forest.svg",
};

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function write(rel, content) {
  fs.writeFileSync(path.join(ROOT, rel), content, "utf8");
}

function getCurrentVersion(assetFile) {
  const re = new RegExp(`assets/${assetFile.replace(".", "\\.")}\\?v=(\\d+)`);
  for (const f of HTML_FILES) {
    const m = read(f).match(re);
    if (m) return Number(m[1]);
  }
  return null;
}

function getSwVersion() {
  const m = read("sw.js").match(/CACHE_NAME\s*=\s*'jorge-v(\d+)'/);
  return m ? Number(m[1]) : null;
}

function bumpAsset(key) {
  const file = ASSETS[key];
  const cur = getCurrentVersion(file);
  if (cur === null) {
    console.warn(`No se encontró referencia a assets/${file}?v=N`);
    return;
  }
  const next = cur + 1;
  const re = new RegExp(`(assets/${file.replace(".", "\\.")}\\?v=)\\d+`, "g");
  let count = 0;
  for (const rel of HTML_FILES) {
    const src = read(rel);
    const out = src.replace(re, `$1${next}`);
    if (out !== src) {
      write(rel, out);
      count++;
    }
  }
  if (key === "app") {
    const appRel = "assets/app.js";
    const src = read(appRel);
    const out = src.replace(/(const VER = )\d+;/, `$1${next};`);
    if (out !== src) write(appRel, out);
  }
  console.log(`${file}: v${cur} -> v${next} (${count} HTML actualizados)`);
}

function bumpSw() {
  const cur = getSwVersion();
  if (cur === null) {
    console.warn("No se encontró CACHE_NAME en sw.js");
    return;
  }
  const next = cur + 1;
  const src = read("sw.js");
  const out = src.replace(/(CACHE_NAME\s*=\s*'jorge-v)\d+(')/, `$1${next}$2`);
  write("sw.js", out);
  console.log(`sw.js: jorge-v${cur} -> jorge-v${next}`);
}

const args = process.argv.slice(2);
if (!args.length) {
  console.log("Versiones actuales:");
  for (const [k, f] of Object.entries(ASSETS)) {
    console.log(`  ${k.padEnd(8)} (${f}): v${getCurrentVersion(f)}`);
  }
  console.log(`  ${"sw".padEnd(8)} (sw.js): jorge-v${getSwVersion()}`);
  console.log("\nUso: node tools/bump-version.js <theme|style|app|network|logo|sw|all> [...]");
  process.exit(0);
}

const valid = new Set([...Object.keys(ASSETS), "sw", "all"]);
for (const a of args) {
  if (!valid.has(a)) {
    console.error(`Opción desconocida: "${a}". Opciones: ${[...valid].join(", ")}`);
    process.exit(1);
  }
}

const targets = args.includes("all") ? Object.keys(ASSETS) : args.filter((a) => a !== "sw");
for (const key of new Set(targets)) {
  bumpAsset(key);
}
bumpSw();
