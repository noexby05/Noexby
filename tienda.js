"use strict";

// Cada enlace funciona también sin JS. El número de la cabecera es el destino común.
const direct = document.getElementById("directo");
const advisor = document.querySelector(".advisor");
const whatsapp = direct.href;
let viewingQuote = false;
const saludo = "Hola Jeremy, vengo de NOEXBY.";
for (const link of document.querySelectorAll("[data-message]")) {
  const message = saludo + " " + link.dataset.message;
  link.href = whatsapp + "?text=" + encodeURIComponent(message);
}

const products = [...document.querySelectorAll(".product")];
const quote = document.getElementById("quote-form");
const model = document.getElementById("modelo");
const usage = document.getElementById("uso");
const budget = document.getElementById("monto");
const notes = document.getElementById("detalles");
const inputs = [...quote.querySelectorAll("[data-part]")];
const controls = Object.fromEntries(inputs.map(node => [node.dataset.part, node]));
const partNames = Object.fromEntries(inputs.map(node => [
  node.dataset.part, node.closest("label").firstChild.textContent.trim()
]));

// Los modelos de vitrina permanecen fijos. Cada borrador parte de una copia.
const orders = products.map(card => ({
  card, id: card.dataset.model, name: card.querySelector("h3").textContent.trim(),
  photo: card.querySelector("img"), use: card.querySelector(".tag").textContent.trim(),
  parts: Object.freeze(Object.fromEntries([...card.querySelectorAll("[data-spec]")].map(row =>
    [row.dataset.spec, row.querySelector("dd").textContent.trim()])))
}));
const orderedParts = ["platform", "cpu", "board", "ram", "speed", "disk", "condition", "gpu", "psu", "case", "cooler"];
const specEntries = order => orderedParts.filter(key => order.parts[key])
  .map(key => [partNames[key], order.parts[key]]);

function compose(order) {
  const purpose = order.use === "Necesito orientación"
    ? ". Necesito orientación para elegir los componentes"
    : " para " + order.use.toLowerCase();
  return [
    "Hola Jeremy, quiero cotizar una PC" + purpose + ".",
    (order.custom ? "Configuración: " : "Modelo: ") + order.name,
    "",
    "Componentes solicitados",
    ...specEntries(order).map(([label, value]) => "• " + label + ": " + value),
    "",
    ...(order.amount ? ["Presupuesto: S/ " + order.amount] : []),
    ...(order.notes ? ["Detalles: " + order.notes] : []),
    "¿Me confirmas el precio en soles y la disponibilidad?"
  ].join("\n");
}

for (const order of orders) {
  model.add(new Option(order.name, order.id));
  const link = order.card.querySelector(".consult");
  link.href = whatsapp + "?text=" + encodeURIComponent(compose(order));
  link.setAttribute("aria-label", "Cotizar por WhatsApp " + order.name);
}

function quotePreview(order) {
  const message = compose(order);
  document.getElementById("message").value = message;
  advisor.href = whatsapp + "?text=" + encodeURIComponent(message);
  if (viewingQuote) direct.href = advisor.href;
  const image = document.getElementById("selected-image");
  if (image.src !== order.photo.src) image.src = order.photo.src;
  document.getElementById("selected-use").textContent = order.use;
  document.getElementById("selected-name").textContent = order.name;
  const rows = specEntries(order).map(([label, value]) => {
    const row = document.createElement("div");
    const term = document.createElement("dt");
    const detail = document.createElement("dd");
    term.textContent = label;
    detail.textContent = value;
    row.append(term, detail);
    return row;
  });
  document.getElementById("selected-parts").replaceChildren(...rows);
  const amount = document.getElementById("selected-budget");
  amount.hidden = !order.amount;
  amount.textContent = "Presupuesto: S/ " + order.amount;
  const extra = document.getElementById("selected-notes");
  extra.hidden = !order.notes;
  extra.textContent = "Detalles: " + order.notes;
}

// Catálogo público de opciones, sin precios ni datos de compra.
const intel1700 = {
  cpus: ["Core i5-12400F", "Core i3-12100F", "Core i3-13100F", "Core i5-13400F", "Core i5-14400F"],
  boards: ["H610M", "B660M", "B760M"]
};
const platforms = {
  "Ryzen AM4": {
    memory: "DDR4",
    cpus: ["Ryzen 5 5600G", "Ryzen 5 4600G", "Ryzen 5 PRO 4650G", "Ryzen 5 5600GT", "Ryzen 7 5700G",
      "Ryzen 3 3100", "Ryzen 5 3600", "Ryzen 5 4500", "Ryzen 5 5500", "Ryzen 5 5600", "Ryzen 5 5600X", "Ryzen 7 5700X"],
    boards: ["A520M", "B450M", "B550M", "A320M"]
  },
  "Ryzen AM5": {
    memory: "DDR5",
    cpus: ["Ryzen 5 8600G", "Ryzen 5 8500G", "Ryzen 7 8700G", "Ryzen 5 7500F", "Ryzen 5 8400F",
      "Ryzen 5 7600", "Ryzen 5 7600X", "Ryzen 7 7700", "Ryzen 7 7700X"],
    boards: ["A620M", "B650M"]
  },
  "Intel LGA 1200": {
    memory: "DDR4",
    cpus: ["Core i5-10400F", "Core i3-10100F", "Core i5-11400F"],
    boards: ["H510M", "B560M", "H410M", "B460M"]
  },
  "Intel LGA 1700 DDR4": {...intel1700, memory: "DDR4"},
  "Intel LGA 1700 DDR5": {...intel1700, memory: "DDR5"}
};
const speeds = {DDR4: [2400, 2666, 3000, 3200], DDR5: [4800, 5600]};
const graphics = {
  "NVIDIA GeForce GTX": [
    "GTX 750 Ti 4 GB", "GTX 970 4 GB", "GTX 980 4 GB", "GTX 1050 2 GB", "GTX 1050 Ti 4 GB",
    "GTX 1060 6 GB", "GTX 1070 8 GB", "GTX 1080 8 GB", "GTX 1650 4 GB", "GTX 1650 Super 4 GB",
    "GTX 1660 6 GB", "GTX 1660 Super 6 GB", "GTX 1660 Ti 6 GB"
  ],
  "NVIDIA GeForce RTX": [
    "RTX 2060 6 GB", "RTX 2060 Super 8 GB", "RTX 2070 8 GB", "RTX 3050 6 GB", "RTX 3050 8 GB",
    "RTX 3060 12 GB", "RTX 3060 Ti 8 GB", "RTX 3070 8 GB", "RTX 3070 Ti 8 GB", "RTX 4060 8 GB",
    "RTX 4060 Ti 8 GB", "RTX 4070 12 GB", "RTX 5060 8 GB", "RTX 5060 Ti 8 GB", "RTX 5060 Ti 16 GB"
  ],
  "AMD Radeon": [
    "RX 570 4 GB", "RX 570 8 GB", "RX 580 2048SP 8 GB", "RX 5500 XT 4 GB", "RX 5500 XT 8 GB",
    "RX 5600 XT 6 GB", "RX 5700 XT 8 GB", "RX 6600 8 GB", "RX 6600 XT 8 GB", "RX 6650 XT 8 GB",
    "RX 6700 10 GB", "RX 6700 XT 12 GB", "RX 6750 XT 12 GB", "RX 7600 8 GB", "RX 7600 XT 16 GB",
    "RX 7700 XT 12 GB", "RX 9060 XT 8 GB", "RX 9060 XT 16 GB"
  ]
};

const integrated = "Radeon integrados";
const dedicated = "Dedicada por elegir";
const hasGraphics = cpu => /G(T)?$| 7[67]00X?$/.test(cpu);
function supportsBoard(cpu, board) {
  if (board === "A320M") return / 3[16]00$/.test(cpu);
  if (board === "H410M" || board === "B460M") return cpu.startsWith("Core i") && cpu.includes("-10");
  return true;
}

function options(select, items, preferred, alternative = items[0]) {
  select.replaceChildren(...items.map(item => new Option(item || "Por recomendar", item)));
  select.value = items.includes(preferred) ? preferred : alternative;
}
options(controls.platform, Object.keys(platforms));
for (const [brand, cards] of Object.entries(graphics)) {
  const group = document.createElement("optgroup");
  group.label = brand;
  group.append(...cards.map(card => new Option(card, card)));
  controls.gpu.append(group);
}
const internalGPU = new Option(integrated, integrated);
controls.gpu.prepend(internalGPU, new Option(dedicated, dedicated));

const psuOptions = [...controls.psu.options].map(option => option.value);
function syncPower(requested) {
  const bundled = controls.case.value.endsWith("con fuente");
  options(controls.psu, bundled ? ["Incluida en el case"] : psuOptions, requested);
  controls.psu.disabled = bundled;
}

// Al cambiar de plataforma se conserva la capacidad, nunca la generación anterior.
function syncPlatform(parts) {
  const key = controls.platform.value;
  const {cpus, boards, memory} = platforms[key];
  options(controls.cpu, cpus, parts.cpu);
  const cpu = controls.cpu.value;
  options(controls.board, boards.filter(board => supportsBoard(cpu, board)), parts.board);
  const capacities = ["8 GB", "16 GB", "16 GB (2×8)", "32 GB", "32 GB (2×16)", "64 GB"];
  const previous = (parts.ram || "").replace(/ DDR[45]$/, "");
  if (controls.ram.dataset.generation !== memory) {
    controls.ram.dataset.generation = memory;
    controls.ram.classList.toggle("ddr5", memory === "DDR5");
  }
  options(controls.ram, capacities.map(item => item + " " + memory), previous + " " + memory, "16 GB " + memory);
  options(controls.speed, ["", ...speeds[memory].map(rate => rate + " MT/s")], parts.speed);
  const canUseInternal = hasGraphics(cpu);
  if (!canUseInternal) internalGPU.remove();
  else if (!internalGPU.parentNode) controls.gpu.prepend(internalGPU);
  controls.gpu.value = parts.gpu || "";
  if (!controls.gpu.value) controls.gpu.value = canUseInternal ? integrated : dedicated;
  const note = document.getElementById("compatibility");
  note.textContent = key.replace(/ DDR[45]$/, "") + " · Memoria " + memory +
    (canUseInternal ? "." : ". Este procesador necesita una gráfica dedicada.");
}

const presets = new Map(orders.map(order => [order.id, order]));
const drafts = new Map();
const readParts = () => Object.fromEntries(inputs.map(el => [el.dataset.part, el.value]));
function recordOrder() {
  const base = presets.get(model.value);
  const draft = {
    custom: true, use: usage.value, parts: readParts(),
    name: base ? "PC a medida · Base " + base.name : "PC a medida",
    photo: base?.photo || orders[usage.value === "Gaming" ? 1 : ["Alto rendimiento", "Edición de video", "Streaming"].includes(usage.value) ? 2 : 0].photo,
    notes: notes.value.trim(), amount: budget.validity.valid ? budget.value : ""
  };
  drafts.set(model.value, draft);
  quotePreview(draft);
}
function loadDraft() {
  clearSearch();
  const saved = drafts.get(model.value);
  const base = presets.get(model.value);
  const parts = saved?.parts || base?.parts || {disk: "SSD NVMe de 500 GB"};
  usage.value = saved?.use || base?.use || "Estudio";
  notes.value = saved?.notes || "";
  budget.value = saved?.amount || "";
  controls.platform.value = parts.platform ||
    Object.keys(platforms).find(key => platforms[key].cpus.includes(parts.cpu)) || "Ryzen AM4";
  syncPlatform(parts);
  for (const key of ["case", "condition", "cooler", "disk"]) {
    const el = controls[key];
    el.value = parts[key] || "";
    if (el.selectedIndex < 0) el.selectedIndex = 0;
  }
  syncPower(parts.psu);
  document.getElementById("extras").open = Boolean(parts.speed || parts.condition || parts.cooler);
  recordOrder();
}

// Búsqueda sobre el catálogo local. No se envían las palabras que escribe el visitante.
const finder = document.querySelector(".finder");
const search = document.getElementById("buscar");
const suggestions = document.getElementById("resultados");
const statusText = document.getElementById("sugerencias");
const catalog = [];
for (const [platform, config] of Object.entries(platforms)) {
  for (const cpu of config.cpus) catalog.push({key: "cpu", value: cpu, platform});
  for (const board of config.boards) catalog.push({key: "board", value: board, platform});
}
for (const group of Object.values(graphics)) {
  for (const gpu of group) catalog.push({key: "gpu", value: gpu});
}
function clearSearch() {
  search.value = "";
  suggestions.hidden = true;
  suggestions.replaceChildren();
  statusText.textContent = "";
}
function pick(item) {
  const parts = readParts();
  if (item.platform) controls.platform.value = item.platform;
  parts[item.key] = item.value;
  if (item.key === "board" && !supportsBoard(parts.cpu, item.value)) {
    parts.cpu = platforms[item.platform].cpus.find(cpu => supportsBoard(cpu, item.value));
  }
  syncPlatform(parts);
  recordOrder();
  clearSearch();
  controls[item.key].focus({preventScroll:true});
}
const normalized = str => str.toLowerCase().replace(/[\s-]/g, "");
function findParts() {
  const query = normalized(search.value);
  suggestions.replaceChildren();
  suggestions.hidden = !query;
  if (!query) {
    statusText.textContent = "";
    return;
  }
  const matches = catalog.filter(item => normalized(item.value + (item.platform || "")).includes(query))
    .sort((a, b) => Number(normalized(b.value).endsWith(query)) - Number(normalized(a.value).endsWith(query)));
  const count = matches.length;
  statusText.textContent = count === 1 ? "1 resultado" : count + " resultados";
  if (!count) {
    suggestions.textContent = "Sin resultados. Puedes pedir otra pieza en tus preferencias.";
    return;
  }
  for (const item of matches) {
    const button = document.createElement("button");
    button.type = "button";
    const tag = document.createElement("small");
    tag.textContent = item.platform || "Tarjeta gráfica";
    button.append(item.value, tag);
    button.addEventListener("click", () => pick(item));
    suggestions.append(button);
  }
  suggestions.scrollTop = 0;
}
search.addEventListener("input", findParts);
search.addEventListener("focus", findParts);
finder.addEventListener("focusout", e => {
  if (!finder.contains(e.relatedTarget)) suggestions.hidden = true;
});
finder.addEventListener("mousedown", e => {
  if (e.target.closest("button")) e.preventDefault();
});
finder.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    clearSearch();
    search.focus();
  } else if (e.key === "Enter" && e.target === search) {
    e.preventDefault();
    suggestions.querySelector("button")?.click();
  } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    if (e.target === search) suggestions.firstElementChild?.focus();
    else if (e.key === "ArrowDown") e.target.nextElementSibling?.focus();
    else (e.target.previousElementSibling || search).focus();
  }
});

quote.action = whatsapp;
quote.hidden = false;
loadDraft();
quote.addEventListener("input", e => {
  if (e.target === budget || e.target === notes) recordOrder();
});
quote.addEventListener("change", e => {
  if (e.target === model) return loadDraft();
  if (e.target === controls.platform || e.target === controls.cpu) syncPlatform(readParts());
  if (e.target === controls.case) syncPower(controls.psu.value);
  if (e.target !== search) recordOrder();
});
quote.addEventListener("submit", recordOrder);
document.getElementById("reset-pc").addEventListener("click", () => {
  drafts.delete(model.value);
  loadDraft();
});

const topbar = document.querySelector(".topbar");
const toggle = document.querySelector(".menu-toggle");
const menu = document.getElementById("menu");
const links = [...menu.querySelectorAll("a")];
const sections = links.map(link => document.querySelector(link.hash));
toggle.hidden = false;

function setMenu(open) {
  menu.classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  if (open) links[0].focus({preventScroll: true});
}

toggle.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
document.addEventListener("click", event => {
  if (menu.classList.contains("open") && !toggle.contains(event.target)) setMenu(false);
});
document.addEventListener("focusin", event => {
  if (menu.classList.contains("open") && !topbar.contains(event.target)) setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menu.classList.contains("open")) {
    setMenu(false);
    toggle.focus();
  }
});
matchMedia("(max-width: 970px)").addEventListener?.("change", () => setMenu(false));

let current = -1;
function markSection() {
  const cutoff = topbar.offsetHeight + 65;
  let index = 0;
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= cutoff) index = i;
  });
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
    // En pantallas altas, dos enlaces pueden llevar al mismo final de página.
    const target = links.findIndex(link => link.hash === location.hash);
    const atAnchor = target >= 0 && sections[target].getBoundingClientRect().top >= topbar.offsetHeight - 2;
    index = atAnchor ? target : links.length - 1;
  }
  if (current === index) return;
  if (current !== -1) links[current].removeAttribute("aria-current");
  links[index].setAttribute("aria-current", "location");
  viewingQuote = sections[index].contains(quote);
  direct.href = viewingQuote ? advisor.href : whatsapp;
  current = index;
}
window.addEventListener("scroll", markSection, {passive: true});
window.addEventListener("resize", markSection);
window.addEventListener("hashchange", markSection);
markSection();

const dialog = document.getElementById("detail");
const body = document.getElementById("detail-body");

function showDetail(title, mode, ...content) {
  document.getElementById("detail-title").textContent = title;
  dialog.className = mode;
  body.replaceChildren(...content);
  dialog.showModal();
}

function showProduct(product) {
  const title = product.querySelector("h3").textContent;
  const image = product.querySelector("img").cloneNode();
  const note = document.querySelector("#pcs .note").cloneNode(true);
  const link = product.querySelector(".consult").cloneNode(true);
  showDetail(title, "photo", image, note, link);
}

// La tabla toma las especificaciones de las propias fichas para mantener una sola versión.
function compareModels() {
  const table = document.createElement("table");
  table.setAttribute("aria-label", "Comparación de PCs armadas");
  const head = table.createTHead().insertRow();
  const rows = table.createTBody();

  function label(row, text, scope) {
    const el = document.createElement("th");
    el.scope = scope;
    el.textContent = text;
    row.append(el);
    return el;
  }

  label(head, "Modelo", "col");
  for (const product of products) {
    const name = product.querySelector("h3").textContent.replace("NOEXBY ", "");
    label(head, name, "col").className = product.className.replace("product ", "");
  }
  const specifications = orders.filter(order => order.card).map(order => new Map(specEntries(order)));
  const fields = new Set(specifications.flatMap(spec => [...spec.keys()]));
  const useRow = rows.insertRow();
  label(useRow, "Uso", "row");
  for (const product of products) useRow.insertCell().textContent = product.querySelector(".tag").textContent;
  for (const field of fields) {
    const row = rows.insertRow();
    label(row, field, "row");
    for (const spec of specifications) row.insertCell().textContent = spec.get(field) || "A consultar";
  }
  const quotes = rows.insertRow();
  label(quotes, "WhatsApp", "row");
  for (const product of products) {
    const link = product.querySelector(".consult").cloneNode();
    link.className = "";
    link.textContent = "Cotizar ↗";
    link.setAttribute("aria-label", "Cotizar " + product.querySelector("h3").textContent);
    quotes.insertCell().append(link);
  }
  showDetail("Comparar modelos", "comparison", table, document.querySelector("#pcs .note").cloneNode(true));
}

if (typeof dialog.showModal === "function") {
  const compare = document.querySelector(".compare");
  compare.hidden = false;
  compare.addEventListener("click", compareModels);
  for (const product of products) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "zoom";
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-label", "Ampliar imagen de " + product.querySelector("h3").textContent);
    button.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#expand"/></svg>';
    button.addEventListener("click", () => showProduct(product));
    product.querySelector(".shot").append(button);
  }
  dialog.querySelector(".close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => body.replaceChildren());
}
