// Genera la página estática para GitHub Pages. Requiere Node.js y ImageMagick 7.
// Desde el repositorio: node _src/build.mjs
import {readFileSync, readdirSync, writeFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import crearTarifas from "./tarifas.cjs";

const root = new URL("../", import.meta.url);
const read = file => readFileSync(new URL(file, root), "utf8");
const dataURI = (mime, bytes) => "data:" + mime + ";base64," + bytes.toString("base64");
const asset = (path, mime) => dataURI(mime, readFileSync(new URL(path, root)));

// El catálogo usa copias ligeras. Se conservan los archivos de alta resolución en assets.
const copies = new Map();
function image(path) {
  if (!copies.has(path)) {
    const [size, quality] = path.startsWith("assets/piezas/") ? [128, 69] : {
      "assets/pc-noexby.webp": [1120, 76],
      "assets/noexby.png": [192, 95],
      "assets/noexby-avatar.webp": [160, 90],
      "assets/noexby-titular.webp": [720, 82],
      "assets/graficas.webp": [400, 77],
      "assets/fuente.webp": [400, 77]
    }[path] || [448, 76];
    const bytes = execFileSync("magick", [
      fileURLToPath(new URL(path, root)), "-strip", "-resize", size + "x" + size + ">",
      "-quality", String(quality), "-define", "webp:method=6", "webp:-"
    ]);
    copies.set(path, dataURI("image/webp", bytes));
  }
  return copies.get(path);
}

const css = (read("tienda.css") + "\n" + read("compras.css")).replace(/url\(["']?(assets\/[\w.-]+)["']?\)/g, (_, path) => {
  const mime = path.endsWith(".woff") ? "font/woff" : "image/svg+xml";
  return 'url("' + asset(path, mime) + '")';
});
const thumbnails = Object.fromEntries(readdirSync(new URL("assets/piezas/", root))
  .filter(name => name.endsWith(".webp")).sort()
  .map(name => [name.slice(0, -5), image("assets/piezas/" + name)]));
const ventas = JSON.parse(read("_src/ventas.json"));
const commerce = JSON.parse(read("_src/comercio.json"));
const pcs = JSON.parse(read("_src/equipos.json"));
const rates = crearTarifas(ventas);
const escape = str => str.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll('"',"&quot;");
const labels = {cpu:"Procesador",board:"Placa madre",ram:"Memoria RAM",speed:"Velocidad de RAM",disk:"Almacenamiento",gpu:"Gráficos",case:"Case",psu:"Fuente de poder"};
function buildCard({id, family, name, description, photo, alt, parts}) {
  const [color,symbol,category] = {
    estudio:["start","study","Estudio"], gaming:["rx","game","Gaming"], rendimiento:["performance","bolt","Alto rendimiento"]
  }[family];
  if (!/^[a-z0-9-]+$/.test(id) || !/^[\w-]+\.webp$/.test(photo)) throw Error("Modelo inválido: " + id);
  const spec = Object.entries(labels).map(([key,label]) =>
    `<div data-spec="${key}"><dt>${label}</dt><dd>${escape(parts[key])}</dd></div>`).join("\n                ");
  const text = encodeURIComponent(`Hola NOEXBY, quisiera cotizar ${name} con ${parts.cpu} y ${parts.gpu}.`);
  const price = rates.total(parts);
  return `<article class="product ${color}" data-model="${id}" data-family="${family}">
            <div class="shot">
              <img src="assets/${photo}" width="724" height="724" loading="lazy" alt="${escape(alt)}">
              <span class="tag"><svg class="icon" aria-hidden="true"><use href="#${symbol}"/></svg><span>${category}</span></span>
            </div>
            <div class="info">
              <h3>${escape(name)}</h3>
              <p>${escape(description)}</p>
              <dl>${spec}</dl>
              <strong class="cash">${price ? "S/ "+price : "Precio a consultar"}</strong>
              <a class="button consult" href="https://wa.me/51939006588?text=${text}" target="_blank" rel="noopener noreferrer">
                <svg class="icon" aria-hidden="true"><use href="#whatsapp"/></svg>Cotizar por WhatsApp
              </a>
            </div>
          </article>`;
}
const config = JSON.stringify({ventas,...commerce}).replaceAll("<","\\u003c");
const js = [read("_src/tarifas.cjs"), `const shop = ${config};`, read("tienda.js")
  .replace("/* FOTOS_PIEZAS */ {}", () => JSON.stringify(thumbnails))
  .replace("/* COMPRAS */", () => ["compras.js","consultas.js","referencias.js","nexo-online.js","asesor.js","cotizacion.js"].map(read).join("\n"))].join("\n");
const output = read("_src/index.html")
  .replace("<!-- EQUIPOS -->", () => pcs.map(buildCard).join("\n          "))
  .replace("<!doctype html>", "<!doctype html>\n<!-- Generado con node _src/build.mjs. Editar _src/index.html, tienda.css y tienda.js. -->")
  .replace('href="assets/icono.png"', () => 'href="' + asset("assets/icono.png", "image/png") + '"')
  .replace(/<img src="(assets\/[\w.-]+)"/g, (_, path) =>
    '<img data-original="' + path + '" src="' + image(path) + '"')
  .replace("/* TIENDA_CSS */", () => "\n" + css)
  .replace("/* TIENDA_JS */", () => "\n" + js);
if (/(?:src|href)="assets\/|url\(["']?assets\/|TIENDA_(?:CSS|JS)/.test(output) ||
    !output.includes(js) || !output.includes(css)) throw Error("Quedan recursos sin integrar");
writeFileSync(new URL("index.html", root), output);
console.log("index.html", Buffer.byteLength(output), "bytes");

// Las vistas con # comparten una URL canónica. Publicar las fotos originales,
// no las miniaturas incrustadas en la página.
const canonical = new URL(output.match(/<link rel="canonical" href="([^"]+)"/)[1]);
const photos = [...copies.keys()].filter(path => /^assets\/[\w.-]+\.webp$/.test(path));
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${canonical}</loc>
${photos.map(path => `    <image:image><image:loc>${new URL(path, canonical)}</image:loc></image:image>`).join("\n")}
  </url>
</urlset>
`;
writeFileSync(new URL("sitemap.xml", root), sitemap);
console.log("sitemap.xml", photos.length, "imágenes");
