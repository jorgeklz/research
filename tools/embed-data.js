// Regenera assets/data-embed.js a partir de data/*.json (uso: node tools/embed-data.js desde la raíz del sitio)
const fs = require("fs"), path = require("path");
const dir = path.join(__dirname, "..", "data"), out = {};
fs.readdirSync(dir).filter((f) => f.endsWith(".json")).forEach((f) => { out[f.slice(0, -5)] = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); });
fs.writeFileSync(path.join(__dirname, "..", "assets", "data-embed.js"),
  "/* Copia de data/*.json para abrir el sitio con doble clic (file://). Solo se usa si fetch falla.\n   Regenerar al cambiar los datos: node tools/embed-data.js */\nwindow.__SITE_DATA=" + JSON.stringify(out) + ";\n");
console.log("assets/data-embed.js actualizado");
