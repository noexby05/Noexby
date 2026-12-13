"use strict";

// Cada enlace funciona también sin JS. El número de la cabecera es el destino común.
const whatsapp = document.getElementById("directo").href;
const saludo = "Hola Jeremy, vengo de NOEXBY.";
for (const link of document.querySelectorAll("[data-message]")) {
  const message = saludo + " " + link.dataset.message;
  link.href = whatsapp + "?text=" + encodeURIComponent(message);
}

const quote = document.getElementById("quote-form");
quote.action = whatsapp;
quote.hidden = false;
quote.addEventListener("submit", () => {
  const use = document.getElementById("uso").value;
  const budget = document.getElementById("monto").valueAsNumber;
  const details = document.getElementById("detalles").value.trim();
  // Solo se envía a WhatsApp el mensaje que el cliente va a revisar.
  document.getElementById("message").value = [
    saludo + " Quiero cotizar una PC completa a medida.",
    use && "Uso principal: " + use + ".",
    budget > 0 && "Presupuesto: S/ " + budget + ".",
    details && "Detalles: " + details,
    "¿Qué configuración me recomiendas?"
  ].filter(Boolean).join("\n");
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
  current = index;
}
window.addEventListener("scroll", markSection, {passive: true});
window.addEventListener("resize", markSection);
window.addEventListener("hashchange", markSection);
markSection();

const products = [...document.querySelectorAll(".product")];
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
  const specifications = products.map(product =>
    new Map([...product.querySelectorAll("dt")].map(term =>
      [term.textContent, term.nextElementSibling.textContent]
    ))
  );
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
