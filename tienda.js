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
const selectOptions = new Map(inputs.filter(node => node.tagName === "SELECT")
  .map(node => [node, [...node.options].map(option => option.value)]));

// Cada modelo conserva su propio pedido. La ficha es la fuente de los valores iniciales.
const orders = products.map(card => {
  const parts = Object.fromEntries([...card.querySelectorAll("[data-spec]")].map(row =>
    [row.dataset.spec, row.querySelector("dd").textContent.trim()]));
  return {
    card, id: card.dataset.model, name: card.querySelector("h3").textContent.trim(),
    photo: card.querySelector("img"), use: card.querySelector(".tag").textContent.trim(), parts
  };
});
orders.push({
  id: "custom", name: "PC a medida", use: "Necesito orientación",
  parts: {cpu: "Por definir", ram: "Por definir", disk: "Por definir", gpu: "Por definir"}
});
const orderedParts = ["cpu", "board", "ram", "disk", "gpu", "psu", "case"];
const currentOrder = () => orders.find(order => order.id === model.value);
const specEntries = order => orderedParts.filter(key => order.parts[key])
  .map(key => [partNames[key], order.parts[key]]);

function compose(order) {
  const purpose = order.use === "Necesito orientación"
    ? ". Necesito orientación para elegir los componentes"
    : " para " + order.use.toLowerCase();
  return [
    "Hola Jeremy, quiero cotizar una PC" + purpose + ".",
    "Modelo: " + order.name,
    "",
    "Componentes solicitados",
    ...specEntries(order).map(([label, value]) => "• " + label + ": " + value),
    "",
    ...(order.amount ? ["Presupuesto: S/ " + order.amount] : []),
    ...(order.notes ? ["Detalles: " + order.notes] : []),
    "¿Me confirmas el precio en soles y la disponibilidad?"
  ].join("\n");
}

function refreshCard(order) {
  if (!order.card) return;
  const card = order.card;
  card.querySelector(".consult").href = whatsapp + "?text=" + encodeURIComponent(compose(order));
  card.querySelector(".tag span").textContent = order.use;
  const symbol = order.use === "Gaming" ? "#game" :
    ["Alto rendimiento", "Edición de video", "Streaming"].includes(order.use) ? "#bolt" : "#study";
  card.querySelector(".tag use").setAttribute("href", symbol);
  for (const row of card.querySelectorAll("[data-spec]")) {
    const key = row.dataset.spec;
    row.hidden = !order.parts[key];
    row.querySelector("dd").textContent = order.parts[key] || "";
  }
}

function quotePreview(order) {
  const message = compose(order);
  document.getElementById("message").value = message;
  advisor.href = whatsapp + "?text=" + encodeURIComponent(message);
  if (viewingQuote) direct.href = advisor.href;
  const image = document.getElementById("selected-image");
  image.hidden = !order.photo;
  if (order.photo && image.src !== order.photo.src) image.src = order.photo.src;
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

// Las PC Start usan gráficos integrados. En la RX se conserva la gráfica del modelo.
function adjustOptions() {
  const requiresGPU = value => / (5600|5700X)$/.test(value);
  const integrated = controls.gpu.value === "Radeon integrados";
  for (const option of controls.cpu.options) {
    option.disabled = integrated && requiresGPU(option.value);
  }
  const needsCard = requiresGPU(controls.cpu.value);
  for (const option of controls.gpu.options) {
    option.disabled = needsCard && option.value === "Radeon integrados";
  }
}

function chooseOrder(order) {
  model.value = order.id;
  usage.value = order.use;
  budget.value = order.amount || "";
  notes.value = order.notes || "";
  for (const input of inputs) {
    const key = input.dataset.part;
    const value = order.parts[key] || "";
    if (selectOptions.has(input)) {
      const values = new Set([order.defaults.parts[key], ...selectOptions.get(input)]);
      if (key === "gpu" && order.id === "performance") values.delete("Radeon integrados");
      input.replaceChildren(...[...values].filter(Boolean).map(v => new Option(v, v)));
      input.disabled = key === "gpu" && ["start","rx"].includes(order.id);
    }
    input.value = value;
  }
  document.getElementById("extras").open = Boolean(order.parts.psu || order.parts.board ||
    order.parts.case !== order.defaults.parts.case);
  adjustOptions();
  refreshCard(order);
  quotePreview(order);
}

function recordOrder() {
  const order = currentOrder();
  adjustOptions();
  order.use = usage.value;
  order.amount = budget.validity.valid ? budget.value : "";
  order.notes = notes.value.trim();
  for (const input of inputs) order.parts[input.dataset.part] = input.value.trim();
  refreshCard(order);
  quotePreview(order);
}

for (const order of orders) {
  model.add(new Option(order.name, order.id));
  if (![...usage.options].some(option => option.value === order.use)) usage.add(new Option(order.use));
  order.defaults = {use: order.use, parts: {...order.parts}};
  if (!order.card) continue;
  const configure = order.card.querySelector(".configure");
  configure.hidden = false;
  configure.setAttribute("aria-label", "Personalizar " + order.name);
  configure.addEventListener("click", () => chooseOrder(order));
  order.card.querySelector(".consult").setAttribute("aria-label", "Cotizar por WhatsApp " + order.name);
  refreshCard(order);
}

quote.action = whatsapp;
quote.hidden = false;
chooseOrder(orders[0]);
quote.addEventListener("input", event => {
  if (event.target !== model) recordOrder();
});
quote.addEventListener("change", event => {
  if (event.target === model) chooseOrder(currentOrder());
  else recordOrder();
});
quote.addEventListener("submit", recordOrder);
document.getElementById("reset-pc").addEventListener("click", () => {
  const order = currentOrder();
  order.parts = {...order.defaults.parts};
  order.use = order.defaults.use;
  order.notes = "";
  order.amount = "";
  chooseOrder(order);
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
