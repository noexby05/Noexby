"use strict";

// Cada enlace funciona también sin JS. El número de la cabecera es el destino común.
const direct = document.getElementById("directo");
const advisor = document.querySelector(".advisor");
const whatsapp = direct.href;
const tariffs = crearTarifas({...shop.ventas,...shop.perifericos});
const money = value => value == null ? "A cotizar" : "S/ " + value.toLocaleString("es-PE", {maximumFractionDigits:2});
const isGear = key => key === "keyboard" || key === "mouse";
const isExtra = key => key === "monitor" || isGear(key);
const priceOf = item => item.parts ? tariffs.total(item.parts) : tariffs.unit(item.name);
const priceLabel = price => price===0 ? "Incluido" : money(price);
// Si falta la tarifa de un periférico, conservar el subtotal conocido sin
// presentar el accesorio como gratuito ni el importe parcial como total.
function quoteAmounts(lines) {
  let cents=0, complete=true;
  for (const {item,qty} of lines) {
    let price=priceOf(item);
    if (price==null && item.parts) {
      const parts={...item.parts};
      for (const key of ["keyboard","mouse"]) {
        if (parts[key] && tariffs.unit(parts[key])==null) delete parts[key];
      }
      complete=false;
      price=tariffs.total(parts);
    }
    if (price==null) return {total:null,subtotal:null};
    cents+=qty*Math.round(price*100);
  }
  return {total:complete ? cents/100 : null,subtotal:cents/100};
}
let viewingQuote = false;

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
  description: card.querySelector(".info > p").textContent,
  parts: Object.freeze(Object.fromEntries([...card.querySelectorAll("[data-spec]")].map(row =>
    [row.dataset.spec, row.querySelector("dd").textContent.trim()])))
}));
// Propuestas editables del cotizador. No implican existencias ni un precio de venta.
const economy = [
  {
    id: "basica-3100", name: "Básica Ryzen 3", use: "Gaming", photo: orders.find(pc => pc.id === "gaming-1").photo,
    description: "Para estudiar, navegar y jugar títulos ligeros. El Ryzen 3 3100 necesita una gráfica dedicada, por eso este armado incluye una GTX 1050.",
    parts: {cpu: "Ryzen 3 3100", board: "B450M", ram: "16 GB DDR4",
      speed: "3200 MHz", disk: "SSD NVMe de 256 GB", gpu: "GTX 1050 2 GB", case: "Mesh de 1 ventilador", psu: "550 W 80+ Bronze"}
  },
  {
    id: "oficina-economica", name: "Oficina económica", use: "Trabajo de oficina", photo: orders[0].photo,
    description: "Para documentos, clases y navegación. El procesador incluye gráficos, así que puedes prescindir de una tarjeta dedicada.",
    parts: {cpu: "Ryzen 5 4600G", board: "B450M", ram: "16 GB DDR4",
      speed: "2666 MHz", disk: "SSD NVMe de 256 GB", gpu: "Radeon integrados", case: "Mesh de 1 ventilador", psu: "550 W 80+ Bronze"}
  },
  {
    id: "gaming-economica", name: "Gaming económica", use: "Gaming", photo: orders.find(pc => pc.id === "gaming-1").photo,
    description: "Para empezar con juegos ligeros. La GTX 1050 Ti se encarga de los gráficos y los 16 GB de RAM permiten usar varias aplicaciones.",
    parts: {cpu: "Core i3-10100F", board: "H510M", ram: "16 GB DDR4",
      speed: "2666 MHz", disk: "SSD NVMe de 500 GB", gpu: "GTX 1050 Ti 4 GB", case: "3 ventiladores ARGB", psu: "550 W 80+ Bronze"}
  }
];
const computers = [...orders, ...economy];
partNames.pending = "Componentes";
partNames.monitor = "Monitor";
const orderedParts = ["pending", "platform", "cpu", "board", "ram", "ramModel", "speed", "disk", "gpu", "case", "psu", "cooler", "monitor", "keyboard", "mouse"];
const specEntries = order => orderedParts.filter(key => order.parts[key])
  .map(key => [partNames[key], order.parts[key]]);

function compose(order) {
  const {total,subtotal}=quoteAmounts([{item:order,qty:1}]);
  const purpose = order.use === "Necesito orientación"
    ? ". Necesito orientación para elegir los componentes"
    : " para " + order.use.toLowerCase();
  return [
    "Hola NOEXBY, quiero cotizar una PC" + purpose + ".",
    (order.custom ? "Configuración: " : "Modelo: NOEXBY ") + order.name,
    "",
    ...(order.parts.pending ? [] : ["Componentes solicitados"]),
    ...specEntries(order).map(([label, value]) => "• " + label + ": " + value),
    ...(order.parts.pending ? ["Uso: " + order.description] : []),
    "",
    ...(total ? ["Estimado sin envío: " + money(total)] : subtotal ?
      ["Subtotal sin los periféricos por cotizar: " + money(subtotal)] : []),
    "Promoción: teclado y mouse de regalo por PC.",
    ...(order.amount ? ["Presupuesto: S/ " + order.amount] : []),
    ...(order.notes ? ["Detalles: " + order.notes] : []),
    "¿Me confirmas el precio en soles y la disponibilidad?"
  ].join("\n");
}

for (const order of computers) {
  model.add(new Option(order.name, order.id));
  if (!order.card) continue;
  const link = order.card.querySelector(".consult");
  link.href = whatsapp + "?text=" + encodeURIComponent(compose(order));
  link.setAttribute("aria-label", "Cotizar por WhatsApp " + order.name);
}

let previewPhoto;
function quotePreview(order, detailsOnly) {
  const message = compose(order);
  document.getElementById("message").value = message;
  advisor.href = whatsapp + "?text=" + encodeURIComponent(message);
  if (viewingQuote) direct.href = advisor.href;
  const amount = document.getElementById("selected-budget");
  amount.hidden = !order.amount;
  amount.textContent = "Presupuesto: S/ " + order.amount;
  const extra = document.getElementById("selected-notes");
  extra.hidden = !order.notes;
  extra.textContent = "Detalles: " + order.notes;
  const {total,subtotal} = quoteAmounts([{item:order,qty:1}]);
  const over = total && order.amount && total > Number(order.amount);
  document.getElementById("quote-total").textContent = total
    ? `Estimado sin envío: ${money(total)}` + (over ? ` · Supera tu presupuesto por ${money(total-order.amount)}` : "")
    : subtotal ? `Subtotal: ${money(subtotal)} · Falta cotizar: ${[order.parts.keyboard,order.parts.mouse].filter(name=>name && tariffs.unit(name)==null).join(", ")}.`
    : "Precio a consultar. Confirmaremos el total de esta combinación por WhatsApp.";
  if (detailsOnly) return;
  if (previewPhoto !== order.photo) {
    document.getElementById("selected-image").src = order.photo.src;
    previewPhoto = order.photo;
  }
  document.getElementById("selected-use").textContent = order.use;
  document.getElementById("selected-name").textContent = order.name;
  const prices = new Map(tariffs.breakdown(order.parts).map(row=>[
    partNames[row.key],row.price==null ? null : row.price*(row.qty || 1)
  ]));
  const rows = specEntries(order).map(([label, value]) => {
    const row = document.createElement("div");
    const term = document.createElement("dt");
    const detail = document.createElement("dd");
    term.textContent = label;
    appendValue(detail, value);
    if (prices.has(label)) {
      const price=prices.get(label);
      detail.append(" · "+(value.startsWith("Sin fuente") ? "S/ 0" : priceLabel(price)));
    }
    row.append(term, detail);
    return row;
  });
  document.getElementById("selected-parts").replaceChildren(...rows);
}

// Catálogo público de opciones.
const intel1700 = {
  cpus: ["Core i5-12400F", "Core i3-12100F", "Core i3-13100F", "Core i5-13400F", "Core i5-14400F"],
  boards: ["H610M", "B660M", "B760M"]
};
const platforms = {
  "Ryzen AM4": {
    memory: "DDR4",
    cpus: ["Ryzen 5 5600G", "Ryzen 5 4600G", "Ryzen 5 PRO 4650G", "Ryzen 5 5600GT", "Ryzen 7 5700G",
      "Ryzen 3 3100", "Ryzen 5 3600", "Ryzen 5 4500", "Ryzen 5 5500", "Ryzen 5 5600", "Ryzen 5 5600X", "Ryzen 7 5700X"],
    boards: ["A520M", "ASUS PRIME A520M-K", "MSI A520M-A PRO", "B450M", "B550M", "A320M"]
  },
  "Ryzen AM5": {
    memory: "DDR5",
    cpus: ["Ryzen 5 8600G", "Ryzen 5 8500G", "Ryzen 7 8700G", "Ryzen 5 7500F", "Ryzen 5 8400F",
      "Ryzen 5 7600", "Ryzen 5 7600X", "Ryzen 7 7700", "Ryzen 7 7700X"],
    boards: ["A620M", "ASUS PRIME A620M-K", "MSI PRO A620M-E", "B650M"]
  },
  "Intel LGA 1200": {
    memory: "DDR4",
    cpus: ["Core i5-10400F", "Core i3-10100F", "Core i5-11400F"],
    boards: ["H510M", "B560M", "H410M", "B460M"]
  },
  "Intel LGA 1700 DDR4": {...intel1700, memory: "DDR4"},
  "Intel LGA 1700 DDR5": {...intel1700, memory: "DDR5"}
};
const capacities = ["8 GB", "16 GB", "16 GB (2×8)", "32 GB", "32 GB (2×16)", "64 GB"];
const speeds = {DDR4: [2400, 2666, 3000, 3200], DDR5: [4800, 5600]};
const memoryKits = [
  {name: "JUHOR 16 GB (2×8) DDR4 3200", ram: "16 GB (2×8) DDR4", speed: "3200 MHz"},
  {name: "JUHOR 16 GB DDR5 5600", ram: "16 GB DDR5", speed: "5600 MT/s"},
  {name: "Kingston FURY Beast 16 GB DDR4 3200", ram: "16 GB DDR4", speed: "3200 MHz"},
  {name: "Kingston FURY Beast 16 GB DDR5 5600", ram: "16 GB DDR5", speed: "5600 MT/s"}
];
function syncMemory(preferred) {
  const {ram, ramModel, speed} = controls;
  const kits = memoryKits.filter(kit => kit.ram === ram.value);
  options(ramModel, ["", ...kits.map(kit => kit.name)], preferred);
  ramModel.closest("label").hidden = !kits.length;
  const kit = kits.find(item => item.name === ramModel.value);
  if (kit) speed.value = kit.speed;
  speed.disabled = ram.disabled || Boolean(kit);
  for (const option of speed.options) {
    if (option.value) option.textContent=option.value+" · "+priceLabel(tariffs.unit(kit?.name || ram.value+" · "+option.value));
  }
}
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
const pending = "Por definir";
const hasGraphics = cpu => /G(T)?$| 7[67]00X?$/.test(cpu);
function supportsBoard(cpu, board) {
  if (board === "A320M") return / 3[16]00$/.test(cpu);
  if (board === "H410M" || board === "B460M") return cpu.startsWith("Core i") && cpu.includes("-10");
  return true;
}

function pricedOption(value,label=value) {
  const price=tariffs.unit(value);
  return new Option(price==null ? label : label+" · "+priceLabel(price), value);
}
function options(select, items, preferred, alternative = items[0]) {
  select.replaceChildren(...items.map(item => pricedOption(item,item || "Por recomendar")));
  select.value = items.includes(preferred) ? preferred : alternative;
}
options(controls.platform, Object.keys(platforms));
for (const [brand, cards] of Object.entries(graphics)) {
  const group = document.createElement("optgroup");
  group.label = brand;
  group.append(...cards.map(card => pricedOption(card)));
  controls.gpu.append(group);
}
const internalGPU = new Option(integrated, integrated);
controls.gpu.prepend(internalGPU, new Option(dedicated, dedicated), new Option(pending, pending));

const psuOptions = [...controls.psu.options].map(option => option.value);
for (const key of ["disk","case","cooler"]) {
  for (const option of controls[key].querySelectorAll("option")) {
    const {value,text}=option;
    if (value && value!==pending) option.replaceWith(pricedOption(value,text));
  }
}
function syncPower(requested) {
  const bundled = controls.case.value.endsWith("con fuente");
  const choices = controls.gpu.value === "RX 5600 XT 6 GB"
    ? psuOptions.filter(item => !item.startsWith("500 W")) : psuOptions;
  options(controls.psu, bundled ? ["Incluida en el case"] : choices, requested);
  controls.psu.disabled = bundled;
}

// Al cambiar de plataforma se conserva la capacidad, nunca la generación anterior.
function syncPlatform(parts) {
  const key = controls.platform.value;
  const note = document.getElementById("compatibility");
  const waiting = key === pending;
  for (const input of [controls.cpu, controls.board, controls.ram, controls.speed]) input.disabled = waiting;
  if (waiting) {
    for (const input of [controls.cpu, controls.board, controls.ram]) options(input, [pending]);
    options(controls.speed, [""]);
    syncMemory("");
    controls.ram.classList.remove("ddr5");
    delete controls.ram.dataset.generation;
    internalGPU.remove();
    controls.gpu.value = parts.gpu || pending;
    note.textContent = "Elige la plataforma para ver los procesadores, placas y memorias compatibles.";
    return;
  }
  const {cpus, boards, memory} = platforms[key];
  options(controls.cpu, [pending, ...cpus], parts.cpu, cpus[0]);
  const cpu = controls.cpu.value;
  const matched = boards.filter(board => cpu === pending || supportsBoard(cpu, board));
  options(controls.board, [pending, ...matched], parts.board, pending);

  const previous = (parts.ram || "").replace(/ DDR[45]$/, "");
  if (controls.ram.dataset.generation !== memory) {
    controls.ram.dataset.generation = memory;
    controls.ram.classList.toggle("ddr5", memory === "DDR5");
  }
  options(controls.ram, capacities.map(item => item + " " + memory), previous + " " + memory, "16 GB " + memory);
  const unit = memory === "DDR4" ? " MHz" : " MT/s";
  const rates=speeds[memory].map(rate=>rate+unit);
  options(controls.speed, ["", ...rates], parts.speed,parts.speed ? rates[0] : "");
  syncMemory(parts.ramModel);
  const canUseInternal = hasGraphics(cpu) || (cpu === pending && key.startsWith("Ryzen"));
  if (!canUseInternal) internalGPU.remove();
  else if (!internalGPU.parentNode) controls.gpu.prepend(internalGPU);
  controls.gpu.value = parts.gpu || "";
  if (!controls.gpu.value) controls.gpu.value = canUseInternal ? integrated : dedicated;
  note.textContent = key.replace(/ DDR[45]$/, "") + " · Memoria " + memory +
    (cpu === pending || canUseInternal ? "." : ". Este procesador necesita una gráfica dedicada.");
}

const presets = new Map(computers.map(order => [order.id, order]));
const drafts = new Map();
const readParts = () => Object.fromEntries(inputs.map(el => [el.dataset.part, el.value]));
function recordOrder(detailsOnly = false) {
  const base = presets.get(model.value);
  const category = ["Edición de video", "Streaming"].includes(usage.value) ? "Alto rendimiento" : usage.value;
  const picture = base || orders.find(order => order.use === category) || orders[0];
  const draft = {
    custom: true, use: usage.value, parts: readParts(),
    name: base ? "PC a medida · Base " + base.name : "PC a medida",
    photo: picture.photo,
    notes: notes.value.trim(), amount: budget.validity.valid ? budget.value : ""
  };
  drafts.set(model.value, draft);
  quotePreview(draft, detailsOnly);
}

// Ayuda económica: prueba configuraciones compatibles del inventario de tarifas.
// No promete stock ni inventa un precio; si el presupuesto no alcanza, informa el mínimo.
function budgetBuild(amount, extras = {}, gaming = false) {
  let best, minimum;
  for (const cpu of platforms["Ryzen AM4"].cpus.filter(hasGraphics))
  for (const board of ["A520M","B450M","B550M"])
  for (const ram of ["16 GB (2×8) DDR4","8 GB DDR4"])
  for (const mhz of speeds.DDR4)
  for (const disk of ["SSD NVMe de 256 GB","SSD NVMe de 500 GB","SSD NVMe de 1 TB"])
  for (const box of ["Mesh con fuente","Cerrado con fuente","Mesh de 1 ventilador"]) {
    if (!supportsBoard(cpu,board)) continue;
    const bundled = box.endsWith("con fuente");
    const parts = {platform:"Ryzen AM4",cpu,board,ram,speed:mhz+" MHz",disk,gpu:integrated,
      case:box,psu:bundled ? "Incluida en el case" : "550 W 80+ Bronze",...extras};
    const total = tariffs.total(parts);
    if (!Number.isFinite(total) || tariffs.breakdown(parts).some(row =>
      !["gpu",...(bundled?["psu"]:[])].includes(row.key) &&
      (!(row.price>0) || shop.stock[tariffs.source(row.name)]===0))) continue;
    const score = (ram.startsWith("16") ? 100 : 0) + (mhz-2400)/(gaming?40:100)
      + (disk.includes("500")?10:disk.includes("1 TB")?14:0)
      + (/5700/.test(cpu)?18:/5600/.test(cpu)?12:0) + (bundled?0:6);
    const option = {parts,total,score};
    if (!minimum || total<minimum.total) minimum=option;
    if (total<=amount && (!best || score>best.score || score===best.score && total<best.total)) best=option;
  }
  return best || minimum;
}

function budgetSummary({parts:p,total},gaming) {
  return `${money(total)} sin envío: ${p.cpu} con gráficos integrados, ${p.board}, ${p.ram} a ${p.speed}, ${p.disk}, ${p.case}${p.case.endsWith("con fuente")?"":" y "+p.psu}${p.monitor?" + "+p.monitor:""}. `+
    (gaming?"Pensada para juegos ligeros. ":"")+"Confirma stock, BIOS y fuente antes de comprar.";
}

function optimizeBudget() {
  const amount = Number(budget.value);
  const advice = document.getElementById("budget-advice");
  if (!budget.validity.valid || !Number.isInteger(amount) || amount < 100) {
    advice.textContent = "Escribe primero un presupuesto válido en soles.";
    return;
  }
  const current = readParts();
  const extras = Object.fromEntries(["monitor","keyboard","mouse","cooler"].map(k=>[k,current[k]]));
  const gaming = usage.value==="Gaming";
  const chosen = budgetBuild(amount,extras,gaming);
  if (!chosen) {
    advice.textContent = "No puedo calcular una configuración económica con las tarifas actuales. Consulta un asesor para un armado especial.";
    return;
  }
  if (chosen.total>amount) {
    advice.textContent = `Con tus extras, la opción más económica que encontré sale en ${money(chosen.total)}. Faltan ${money(chosen.total-amount)}. Conservé tu selección.`;
    return;
  }
  const price = tariffs.total(current);
  if (price>0 && price<=amount && !current.psu.startsWith("Sin fuente")) {
    advice.textContent=`Tu selección ya entra en el presupuesto: ${money(price)} sin envío.`;
    return;
  }
  model.value="custom";
  drafts.set("custom",{parts:chosen.parts,amount:budget.value,use:usage.value,notes:notes.value});
  history.replaceState(history.state,"","#contacto/custom");
  loadDraft();
  advice.textContent = "Opción básica por "+budgetSummary(chosen,gaming);
}

document.getElementById("optimize-budget")?.addEventListener("click", optimizeBudget);
function loadDraft() {
  clearSearch();
  const saved = drafts.get(model.value);
  const base = presets.get(model.value);
  const start = base?.parts.pending
    ? {platform: pending, cpu: pending, board: pending, ram: pending, disk: pending, gpu: pending, case: pending, psu: pending}
    : (base || orders[0]).parts;
  const parts = saved?.parts || start;
  usage.value = saved?.use || base?.use || "Estudio";
  notes.value = saved?.notes || "";
  budget.value = saved?.amount || "";
  const keys = Object.keys(platforms);
  if (base?.parts.pending || parts.platform === pending) keys.unshift(pending);
  const platform = parts.platform ||
    Object.keys(platforms).find(key => platforms[key].cpus.includes(parts.cpu)) || "Ryzen AM4";
  options(controls.platform, keys, platform);
  syncPlatform(parts);
  for (const key of ["case", "cooler", "monitor", "keyboard", "mouse", "disk"]) {
    const el = controls[key];
    el.value = parts[key] || "";
    if (el.selectedIndex < 0) el.selectedIndex = 0;
  }
  syncPower(parts.psu);
  document.getElementById("extras").open = Boolean(saved && (parts.speed || parts.cooler || parts.psu || parts.case));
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
for (const option of controls.monitor.options) {
  const value=option.value;
  if (!value) continue;
  option.value=value;
  option.textContent=value.replace("Monitor de ","")+" · "+money(tariffs.unit(value));
  catalog.push({key:"monitor",value});
}
const gearModels = [
  {key:"keyboard",value:"AULA F87",image:"f87",specs:[["Formato","TKL · 87 teclas"],["Tipo","Mecánico"],["Marca","AULA"]],
    description:"Teclado sin bloque numérico, con flechas y teclas de función. Deja más espacio para el mouse."},
  {key:"keyboard",value:"AJAZZ AK820",image:"ak820",specs:[["Formato","75 % · con perilla"],["Conexión","USB-C con cable"],["Tipo","Mecánico"],["Marca","AJAZZ"]],
    description:"Teclado mecánico compacto con perilla de volumen y flechas dedicadas."},
  ...[["X6","26 000"],["X11","22 000"]].map(([model,dpi])=>({
    key:"mouse",value:"ATTACK SHARK "+model,image:model.toLowerCase(),
    specs:[["Sensibilidad","Hasta "+dpi+" DPI"],["Conexión","2.4 GHz, Bluetooth o USB-C"],["Carga","Base de carga"],["Marca","ATTACK SHARK"]],
    description:"Mouse gamer con tres modos de conexión y base de carga. Puedes usarlo con cable o de forma inalámbrica."
  }))
];
for (const item of gearModels) {
  const {key,value}=item;
  const price=tariffs.unit(value);
  controls[key].add(new Option(price==null ? value : value+" · "+money(price),value));
  catalog.push(item);
}
function clearSearch() {
  search.value = "";
  suggestions.hidden = true;
  suggestions.replaceChildren();
  statusText.textContent = "";
}
function pick(item) {
  const parts = readParts();
  if (isExtra(item.key) || ["cooler","psu","case","disk"].includes(item.key)) {
    if (item.key==="psu") {
      if (controls.case.value.endsWith("con fuente")) controls.case.value=pending;
      if (controls.gpu.value==="RX 5600 XT 6 GB" && item.value.startsWith("500 W")) controls.gpu.value=dedicated;
      syncPower(item.value);
    }
    const field=controls[item.key];
    field.value = item.value;
    if (item.key==="case") syncPower(parts.psu);
    if (field.closest("details")) field.closest("details").open=true;
    recordOrder();
    clearSearch();
    field.focus({preventScroll:true});
    field.scrollIntoView({block:"center"});
    return;
  }
  if (item.platform) controls.platform.value = item.platform;
  if (item.key==="ram") {
    parts.ram=item.kit?.ram || item.value;
    parts.speed=item.kit?.speed || "";
    parts.ramModel=item.kit?.name || "";
    controls.platform.value=memoryPlatform(controls.platform.value,parts.ram.slice(-4));
    if (controls.platform.value!==parts.platform) parts.cpu=parts.board=pending;
  } else parts[item.key] = item.value;
  if (item.key === "board" && !supportsBoard(parts.cpu, item.value)) {
    parts.cpu = platforms[item.platform].cpus.find(cpu => supportsBoard(cpu, item.value));
  }
  syncPlatform(parts);
  syncPower(parts.psu);
  recordOrder();
  clearSearch();
  controls[item.key].focus({preventScroll:true});
}
function findParts() {
  const query = search.value.trim().replace(/pantallas?|monitores/i,"monitor");
  suggestions.replaceChildren();
  suggestions.hidden = !query;
  if (!query) {
    statusText.textContent = "";
    return;
  }
  const words=searchWords(query);
  const matches=words.length ? catalog.filter(item=>words.every(word=>item.text.includes(word))) : [];
  const exact=fold(query);
  matches.sort((a,b)=>Number(b.alias===exact || fold(b.value)===exact)-Number(a.alias===exact || fold(a.value)===exact) ||
    Number(b.platform===controls.platform.value)-Number(a.platform===controls.platform.value));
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
    tag.textContent = (item.platform || partNames[item.key])+" · "+priceLabel(priceOf(item.piece));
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
quote.addEventListener("input", e => {
  document.getElementById("budget-advice").textContent="";
  if (e.target === budget || e.target === notes) recordOrder(true);
});
quote.addEventListener("change", e => {
  if (e.target === model) {
    history.replaceState(history.state, "", "#contacto/" + model.value);
    return loadDraft();
  }
  if (e.target === controls.platform || e.target === controls.cpu) syncPlatform(readParts());
  if (e.target === controls.ram || e.target === controls.ramModel) syncMemory(controls.ramModel.value);
  if ([controls.case, controls.gpu, controls.platform, controls.cpu].includes(e.target)) syncPower(controls.psu.value);
  if (e.target !== search) recordOrder();
});
quote.addEventListener("submit", () => recordOrder());
document.getElementById("reset-pc").addEventListener("click", () => {
  drafts.delete(model.value);
  loadDraft();
});

const topbar = document.querySelector(".topbar");
const menu = document.getElementById("menu");
const links = [...menu.querySelectorAll("a")];

const dialog = document.getElementById("detail");
const body = document.getElementById("detail-body");

function showDetail(title, mode, ...content) {
  document.getElementById("detail-title").textContent = title;
  dialog.className = mode;
  body.replaceChildren(...content);
  stopSlides();
  dialog.showModal();
  dialog.scrollTop = 0;
}

// En celular se ve una familia a la vez. En escritorio cada columna se lee de arriba abajo.
const families = document.querySelector(".families");
const grid = document.getElementById("equipos");
const familyButtons = [...families.querySelectorAll("button")];
const mobile = matchMedia("(max-width: 760px)");
let activeFamily = familyButtons[0].dataset.family;
function filterCatalog() {
  const home = document.body.classList.contains("home");
  const low = Number(byId("min-price").value) || 0;
  const high = byId("max-price").value === "" ? Infinity : Number(byId("max-price").value);
  const sort = Number(byId("price-sort").value);
  const inBudget = pc => !low && high === Infinity || priceOf(pc) != null && priceOf(pc) >= low && priceOf(pc) <= high;
  const filtering = !home && Boolean(low || high !== Infinity || sort);
  grid.classList.toggle("filtered", filtering);
  byId("filters").hidden = home;
  families.hidden = home || !mobile.matches;
  for (const button of familyButtons) {
    button.setAttribute("aria-pressed", String(activeFamily === button.dataset.family));
  }
  for (const pc of orders) {
    pc.card.hidden = !home && (!inBudget(pc) || mobile.matches && pc.card.dataset.family !== activeFamily);
    pc.card.style.order = !home && sort ? (priceOf(pc) == null ? 9999999 : Math.round(sort*100*priceOf(pc))) : "";
  }
  const count = products.filter(p => !p.hidden).length;
  byId("filter-count").textContent = count ? `${count} ${count === 1 ? "equipo" : "equipos"}` :
    "Sin coincidencias. Prueba otro presupuesto" + (mobile.matches ? " o categoría." : ".");
  const options = economy.filter(pc => home || inBudget(pc)).sort((a,b) => sort*(priceOf(a)-priceOf(b)));
  byId("economicas").hidden = !options.length;
  byId("economicas").querySelector(".tiles").replaceChildren(...options.map(tile));
}
for (const button of familyButtons) {
  button.addEventListener("click", () => {
    if (activeFamily === button.dataset.family) return;
    // Al cambiar de categoría, el selector debe quedarse debajo de la cabecera.
    const pinned = grid.getBoundingClientRect().top < families.getBoundingClientRect().bottom - 1;
    activeFamily = button.dataset.family;
    filterCatalog();
    if (pinned) {
      const delta = grid.getBoundingClientRect().top - topbar.offsetHeight - families.offsetHeight;
      window.scrollBy(0, delta);
    }
    remember();
  });
}
mobile.addEventListener?.("change", filterCatalog);

// En lugar de comprimir ocho fichas en una tabla, el cliente elige hasta tres.
function compareModels() {
  const initial = mobile.matches && !document.body.classList.contains("home")
    ? orders.filter(order => order.card.dataset.family === activeFamily)
    : familyButtons.map(button => orders.find(order => order.card.dataset.family === button.dataset.family));
  const picker = document.createElement("div");
  picker.className = "compare-selects";
  const table = document.createElement("table");
  table.setAttribute("aria-label", "Comparación de PCs armadas");
  const head = table.createTHead();
  const rows = table.createTBody();
  function label(row, text, scope) {
    const el = document.createElement("th");
    el.scope = scope;
    el.textContent = text;
    row.append(el);
    return el;
  }
  function draw() {
    const chosen = inputs.map(field => presets.get(field.value)).filter(Boolean);
    for (const field of inputs) {
      for (const item of field.options) item.disabled = !item.selected && chosen.some(order => order.id === item.value);
    }
    head.replaceChildren();
    rows.replaceChildren();
    const names = head.insertRow();
    label(names, "Modelo", "col");
    for (const {card, name, url} of chosen) {
      const heading = label(names, "", "col");
      heading.className = card.classList[1];
      heading.append(anchor(url, name + " ↗"));
    }
    const costs = rows.insertRow();
    label(costs, "Precio referencial", "row");
    for (const pc of chosen) costs.insertCell().textContent = money(priceOf(pc));
    const fields = orderedParts.filter(key => key !== "pending" && chosen.some(order => order.parts[key]));
    if (!fields.length) fields.push("pending");
    for (const key of fields) {
      const row = rows.insertRow();
      label(row, partNames[key], "row");
      for (const order of chosen) row.insertCell().textContent = order.parts[key] || pending;
    }
    const quotes = rows.insertRow();
    label(quotes, "WhatsApp", "row");
    for (const {card, name} of chosen) {
      const link = card.querySelector(".consult").cloneNode();
      link.className = "";
      link.textContent = "Cotizar ↗";
      link.setAttribute("aria-label", "Cotizar " + name);
      quotes.insertCell().append(link);
    }
    table.style.setProperty("--compare-count", String(chosen.length));
  }
  const inputs = [0,1,2].map(i => {
    const field = document.createElement("select");
    field.setAttribute("aria-label", "Equipo " + (i+1));
    if (i === 2) field.add(new Option("Sin tercer equipo", ""));
    for (const order of orders) field.add(new Option(order.name,order.id));
    field.value = initial[i]?.id || "";
    field.addEventListener("change",draw);
    picker.append(field);
    return field;
  });
  draw();
  showDetail("Comparar modelos", "comparison", picker, table, document.querySelector("#pcs .note").cloneNode(true));
}

if (typeof dialog.showModal === "function") {
  const compare = document.querySelector(".compare");
  compare.hidden = false;
  compare.addEventListener("click", compareModels);
  dialog.querySelector(".close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    if (!dialog.open) body.replaceChildren();
  });
}

// Las fichas y el buscador comparten las opciones del cotizador.
const byId = id => document.getElementById(id);
const element = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
function anchor(href, text, cls) {
  const link = element("a", text, cls);
  link.href = href;
  return link;
}
function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const use = document.createElementNS(svg.namespaceURI, "use");
  svg.setAttribute("class", "icon");
  svg.setAttribute("aria-hidden", "true");
  use.setAttribute("href", "#" + name);
  svg.append(use);
  return svg;
}
const slug = text => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const fold = text => slug(text.replaceAll("×","x")).replaceAll("-", "");
const groups = {
  graficas: {title: "Tarjetas gráficas", key: "gpu"},
  monitores: {title:"Monitores", key:"monitor", image:"monitor", hint:"22″, 24″ y 27″ · Hasta 144 Hz"},
  perifericos: {title:"Teclados y mouse", key:"perifericos", image:"f87", hint:"AULA, AJAZZ y ATTACK SHARK"},
  procesadores: {title: "Procesadores", key: "cpu", image: "ryzen", hint: "AMD Ryzen e Intel Core"},
  memoria: {title: "Memorias RAM", key: "ram", image: "ddr4", hint: "DDR4 y DDR5"},
  placas: {title: "Placas madre", key: "board", image: "asus-am4", hint: "ASUS, MSI y más"},
  almacenamiento: {title: "Almacenamiento", key: "disk", image: "nvme", hint: "SSD SATA y NVMe"},
  fuentes: {title: "Fuentes de poder", key: "psu", image: "fuente-atx", hint: "De 500 a 850 W"},
  cases: {title: "Cases", key: "case", image: "case-vidrio", hint: "Básicos y con vidrio lateral"},
  refrigeracion: {title: "Refrigeración", key: "cooler", image: "rz400-v2", hint: "Aire y líquida de 240 o 360 mm"}
};
// Miniaturas incluidas en el HTML. La foto grande se carga al abrir una ficha.
const thumbnails = /* FOTOS_PIEZAS */ {};
byId("screen-preview").src=thumbnails.monitor;
function reference(file, full = false, lazy = !full) {
  const image = new Image();
  image.alt = "";
  image.className = "reference";
  image.decoding = "async";
  image.loading = lazy ? "lazy" : "eager";
  if (full && lazy) image.fetchPriority="low";
  const path = "assets/piezas/" + file + ".webp?v=2";
  if (full && thumbnails[file]) image.addEventListener("error", () => { image.src = thumbnails[file]; }, {once:true});
  image.src = full ? path : thumbnails[file] || path;
  return image;
}
for (const [code, group] of Object.entries(groups)) {
  if (group.key === "gpu") continue;
  const card = anchor("#componentes/" + code, "", "component-card");
  const copy = element("div");
  copy.append(element("h3", group.title), element("small", group.hint));
  card.append(reference(group.image), copy, icon("out"));
  byId("part-groups").append(card);
}
const pieces = new Map();
const linksByName = new Map();
function addPiece(key, name, specs, image, description, kit) {
  const id = slug(name);
  const url = "#pieza/" + id;
  const photo = reference(image);
  pieces.set(id, {id, key, name, specs, image, photo, description, url, kit,
    kind: key === "gpu" ? "Tarjeta gráfica" : partNames[key]});
  linksByName.set(name, url);
}
for (const [brand, list] of Object.entries(graphics)) {
  for (const name of list) addPiece("gpu", name, [
    ["Familia", brand], ["Memoria de video", name.match(/\d+ GB$/)[0]], ["Tipo", "Tarjeta dedicada"],
    ["Venta", "Por separado o en una PC"]
  ], name.startsWith("RX") ? "radeon" : name.slice(0, 3).toLowerCase(), "Cuéntanos qué fuente y case tienes para revisar los conectores y el espacio disponible.");
}
for (const name of psuOptions.filter(val => /^\d/.test(val))) {
  addPiece("psu", name, [["Potencia", name.split(" 80")[0]], ["Eficiencia", "80+ " + name.split(" ")[3]],
    ["Modelo exacto", "Por confirmar"]], "fuente-atx",
    "Revisamos la potencia y los conectores que necesitan el procesador y la gráfica de tu armado.");
}
for (const {key, value, image:gearImage, specs:gearSpecs, description} of catalog) {
  if (key === "gpu" || linksByName.has(value)) continue;
  if (isGear(key)) {
    addPiece(key,value,gearSpecs,gearImage,description+" Se cotiza aparte del combo de regalo.");
    continue;
  }
  if (key === "monitor") {
    const [size, rate] = value.replace("Monitor de ", "").split(" · ");
    addPiece(key, value, [["Tamaño", size], ["Frecuencia", rate.replace("/", " Hz o ")],
      ["Marca y modelo", "Por confirmar"], ["Conexión", "Según el equipo"]], "monitor",
      "Pantalla opcional para tu PC armada. Confirmaremos los puertos y la frecuencia disponibles al cotizar.");
    continue;
  }
  const matches = catalog.filter(row => row.value === value);
  const platform = matches[0].platform.replace(/ DDR[45]$/, "");
  const specs = [["Plataforma", platform], ["Memoria", matches.map(row => platforms[row.platform].memory).join(" o ")]];
  if (key === "cpu") {
    const cores = /Ryzen 7/.test(value) ? "8 / 16" : /Ryzen 5/.test(value) ? "6 / 12" :
      /Ryzen 3|Core i3/.test(value) ? "4 / 8" : /13400|14400/.test(value) ? "10 / 16" : "6 / 12";
    specs.push(["Núcleos / hilos", cores], ["Gráficos", hasGraphics(value) ? integrated : "Requiere gráfica dedicada"]);
    addPiece(key, value, specs, platform.startsWith("Intel") ? "intel" : "ryzen",
      hasGraphics(value) ? "Puedes empezar con los gráficos del procesador y añadir una tarjeta después." :
        "Incluye una tarjeta gráfica dedicada en tu armado para conectar el monitor.");
  } else {
    const brand = value.match(/^(ASUS|MSI)/)?.[1];
    if (brand) specs.unshift(["Marca", brand], ["Formato", "Micro ATX"], ["Chipset", value.match(/A[56]20/)[0]]);
    const image = platform.startsWith("Intel") ? "placa-intel" :
      (brand === "MSI" ? "msi-" : "asus-") + (platform === "Ryzen AM5" ? "am5" : "am4");
    addPiece(key, value, specs, image, "Revisamos la versión de BIOS y la compatibilidad con el procesador antes del armado.");
  }
}
function addMemory(name, ram, kit) {
  const [size, type] = ram.split(/ (?=DDR)/);
  const specs = [["Capacidad", size], ["Generación", type],
    [kit ? "Velocidad" : "Velocidades a elegir", kit?.speed || speeds[type].join(" / ") + (type === "DDR4" ? " MHz" : " MT/s")],
    ["Formato", "DIMM para PC"]];
  if (kit?.name) specs.unshift(["Marca", name.split(" ")[0]]);
  addPiece("ram", name, specs, (name.startsWith("Kingston") ? "kingston-" : "") + type.toLowerCase(), "La placa y el procesador determinan la velocidad de trabajo de la memoria.", kit);
}
for (const type of Object.keys(speeds)) {
  for (const size of capacities) {
    const ram=size+" "+type;
    for (const rate of speeds[type]) {
      const speed=rate+(type==="DDR4" ? " MHz" : " MT/s");
      const name=ram+" · "+speed;
      if (tariffs.source(name)) addMemory(name,ram,{ram,speed});
    }
    addMemory(ram,ram);
  }
}
for (const kit of memoryKits) addMemory(kit.name, kit.ram, kit);
for (const key of ["disk", "case", "cooler"]) {
  for (const {value} of controls[key].options) {
    if (!value || value === pending) continue;
    if (key === "disk") {
      const [format, capacity] = value.split(" de ");
      addPiece(key, value, [["Capacidad", capacity], ["Tipo", format]], "nvme","SSD nuevo para tu PC armada.");
    } else if (key === "case") {
      const plain = value.startsWith("Cerrado");
      const fan = value.match(/(\d) ventilador/);
      addPiece(key, value, [["Panel", value.includes("Vidrio") ? "Vidrio templado lateral" : plain ? "Cerrado" : "Según modelo"],
        ["Ventiladores", fan?.[1] || (value==="ARGB con fuente" ? "3 o 4" : value==="Mesh con fuente" ? "1" : "Por confirmar")], ["Fuente", value.endsWith("con fuente") ? "Incluida" : "Se elige aparte"]],
        plain || value.startsWith("Mesh") ? "case-basico" : "case-vidrio",
        "Revisamos el espacio para la tarjeta gráfica y el sistema de refrigeración de tu PC.");
    } else {
      const liquid = /Líquida|MasterLiquid/.test(value);
      const radiator = value.includes("360") ? "360 mm" : "240 mm";
      const specs = liquid ? [["Tipo", "Líquida"], ["Radiador",radiator]] : [["Tipo","Aire"]];
      if (value.includes("MasterLiquid")) specs.push(["Ventiladores", "2 × 120 mm"]);
      if (value.includes("RZ400")) specs.push(["Ventilador","1 × 120 mm"],["Tubos de calor","4 de 6 mm"],["Altura","155 mm"]);
      if (value.includes("tubos")) specs.push(["Tubos de calor",value.match(/\d+/)[0]]);
      addPiece(key, value, specs, liquid ? "liquida-240" : "rz400-v2",
        liquid ? `El case debe admitir un radiador de ${radiator}.` :
        "Confirmamos que el disipador sea adecuado para el procesador, el socket y el espacio de tu case.");
    }
  }
}
function appendValue(parent, value) {
  const url = linksByName.get(value);
  parent.append(url ? anchor(url, value + " ↗") : value);
}
for (const pc of computers) {
  pc.url = "#pc/" + pc.id;
  pc.kind = pc.use;
  pc.specs = specEntries(pc);
  if (!pc.card) continue;
  const title = anchor(pc.url, pc.name);
  title.append(element("small", "Ver ficha ↗"));
  pc.card.querySelector("h3").replaceChildren(title);
  setupSpecToggle(pc);
}

// Solo se pliega la vista de la tarjeta. El pedido conserva todas las piezas.
function setupSpecToggle({card, id, name}) {
  const list = card.querySelector(".info dl");
  const rows = [...list.children].filter(row =>
    !["cpu", "gpu", "ram", "pending"].includes(row.dataset.spec));
  if (!rows.length) return;

  const extra = element("dl", "", "extra");
  extra.id = "specs-" + id;
  extra.append(...rows);
  const button = element("button", "", "more");
  button.type = "button";
  button.setAttribute("aria-controls", extra.id);
  const label = element("span");
  button.append(label, icon("down"));
  list.classList.add("summary");
  list.after(button, extra);

  function show(open) {
    extra.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    label.textContent = open ? "Ver menos" : "Ver todo";
    button.setAttribute("aria-label", label.textContent + " de " + name);
  }
  button.addEventListener("click", () => show(extra.hidden));
  show(false);
}

function tile(item) {
  const link = anchor(item.url, "", "tile");
  const copy = element("div");
  const sub = item.parts
    ? [item.parts.cpu, item.parts.ram, item.parts.gpu].filter(Boolean).join(" · ") || item.description
    : item.kind + (item.key === "gpu" ? " · Venta individual" : " · Solo en PC armada");
  copy.append(element("strong", item.name), element("small", sub));
  copy.append(element("b", availability(item), "tile-price"));
  if (item.photo) {
    const thumb = item.photo.cloneNode();
    thumb.alt = "";
    link.append(thumb);
  } else {
    link.append(icon(item.key === "psu" ? "bolt" : "chip"));
  }
  link.append(copy, icon("out"));
  return link;
}
function searchable(item) {
  const aliases={monitor:"monitores pantallas pulgadas",keyboard:"periféricos teclados",
    mouse:"periféricos mouse ratón",psu:"fuente psu",gpu:"gpu",cpu:"cpu",cooler:"disipador cooler"};
  return fold([item.name,item.kind,aliases[item.key],tariffs.source(item.name)].join(" "));
}
for (const piece of pieces.values()) {
  if (["psu","disk","ram","cooler","case"].includes(piece.key)) {
    catalog.push({key:piece.key,value:piece.name,kit:piece.kit});
  }
}
for (const entry of catalog) {
  entry.piece=pieces.get(slug(entry.value));
  entry.text=searchable(entry.piece)+fold(entry.platform || "");
  entry.alias=fold((tariffs.source(entry.value) || entry.value).replace(/ \d+\/\d+$/,""));
}
const searchIndex = [...computers, ...pieces.values()].map(item => ({
  item, text: (item.parts ? "pc" : "")+searchable(item)+fold([item.description,...item.specs.flat()].join(" "))
}));
function searchWords(value) {
  return value.trim().split(/\s+/).map(w=>fold(w).replace(/^atack/,"attack")).filter(Boolean);
}
const query = byId("query");
let groupFilter;
function findMatches(value, group = null) {
  const words = searchWords(value);
  const keyboard = words.some(w=>/^teclados?$/.test(w));
  const mouse = words.some(w=>/^(?:mouse|raton)$/.test(w));
  const gearKey = keyboard===mouse ? null : keyboard ? "keyboard" : "mouse";
  const monitorsOnly = words.some(word => ["monitor","monitores","pantalla","pantallas"].includes(word));
  if (monitorsOnly && group && group.key !== "monitor") return [];
  if (monitorsOnly) group = groups.monitores;
  if (value.trim() && !words.length) return [];
  return searchIndex.filter(({item, text}) =>
    (!group || (group.key==="perifericos" ? isGear(item.key) : item.key === group.key)) &&
    (!gearKey || item.key===gearKey) && words.every(word => text.includes(word)));
}
const resultCards = new Map();
let lastList;
function renderResults() {
  const matches = findMatches(query.value, groupFilter);
  byId("count").textContent = matches.length === 1 ? "1 resultado" : matches.length + " resultados";
  const list = byId("matches");
  if (lastList!==groupFilter) {
    list.replaceChildren();
    resultCards.clear();
    lastList=groupFilter;
  }
  const visible=new Set(matches);
  list.querySelectorAll(":scope > :not(.tile)").forEach(node=>node.remove());
  // Cada ficha se crea una vez por categoría; filtrar solo cambia su visibilidad.
  let next=null;
  for (let i=searchIndex.length-1;i>=0;i--) {
    const row=searchIndex[i];
    let card=resultCards.get(row);
    const hide=!visible.has(row);
    if (!card && !hide) {
      card=tile(row.item);
      resultCards.set(row,card);
      list.insertBefore(card,next);
    }
    if (card) {
      if (card.hidden!==hide) card.hidden=hide;
      next=card;
    }
  }
  if (!matches.length) {
    list.append(element("p", "Prueba con otro modelo o consulta por la pieza que buscas.", "hint"),
      anchor("#contacto", "Pedir una PC a medida →", "return-link"));
  }
}
// Un solo catálogo alimenta las sugerencias de cabecera y la página de resultados.
const shopSearch = byId("shop-search");
const shopQuery = byId("shop-query");
const quickResults = byId("quick-results");
const quickCount = byId("quick-count");
const quickCompare = byId("quick-compare");
shopSearch.hidden = false;
quickCompare.hidden = typeof dialog.showModal !== "function";
quickCompare.addEventListener("click", compareModels);
if (new Date().getMonth() === 11) {
  topbar.classList.add("december");
  document.body.classList.add("december");
}

function closeQuickSearch() {
  quickResults.hidden = true;
  quickCount.textContent = "";
}
function previewMatches() {
  const term = shopQuery.value.trim();
  if (!term) return closeQuickSearch();
  const matches = findMatches(term);
  const count = matches.length === 1 ? "1 resultado" : matches.length + " resultados";
  quickCount.textContent = count;
  quickResults.replaceChildren();
  if (matches.length) {
    quickResults.append(...matches.slice(0,4).map(({item}) => tile(item)));
    const all = element("button", "Ver resultados (" + matches.length + ") →", "show-all");
    all.type = "submit";
    quickResults.append(all);
  } else {
    quickResults.append(element("p", "Sin resultados. Prueba con otro modelo."),
      anchor("#contacto","Pedir una PC a medida →","show-all"));
  }
  quickResults.hidden = false;
  quickResults.scrollTop = 0;
}
shopQuery.addEventListener("input", () => {
  if (location.hash === "#busqueda") {
    query.value = shopQuery.value;
    renderResults();
    closeQuickSearch();
    window.scrollTo({top:0,behavior:"instant"});
  } else previewMatches();
});
shopQuery.addEventListener("focus", () => {
  if (location.hash !== "#busqueda") previewMatches();
});
shopQuery.addEventListener("click", () => {
  if (quickResults.hidden && location.hash !== "#busqueda") previewMatches();
});
shopSearch.addEventListener("submit", event => {
  event.preventDefault();
  const from = location.hash || "#inicio";
  const term = shopQuery.value.trim();
  if (from !== "#busqueda") {
    remember();
    history.pushState({from, query:term}, "", "#busqueda");
  } else history.replaceState({...history.state, query:term, y:0}, "");
  route();
});
shopSearch.addEventListener("keydown", event => {
  if (event.key === "Escape" && !quickResults.hidden) {
    event.preventDefault();
    shopQuery.focus();
    closeQuickSearch();
    return;
  }
  if (quickResults.hidden || !["ArrowDown","ArrowUp"].includes(event.key)) return;
  event.preventDefault();
  const items = [shopQuery, ...quickResults.querySelectorAll("a,button")];
  const delta = event.key === "ArrowDown" ? 1 : -1;
  items[(items.indexOf(event.target) + delta + items.length) % items.length].focus();
});
for (const name of ["pointerdown","focusin"]) {
  document.addEventListener(name, event => {
    if (!quickResults.hidden && !shopSearch.contains(event.target)) closeQuickSearch();
  });
}
query.addEventListener("input", () => {
  if (!groupFilter) shopQuery.value = query.value;
  renderResults();
});


// Una pieza del catálogo se incorpora al borrador personalizado, nunca al modelo fijo.
function memoryPlatform(current,memory) {
  if (platforms[current]?.memory===memory) return current;
  return current.startsWith("Intel LGA 1700") ? "Intel LGA 1700 " + memory :
    memory === "DDR5" ? "Ryzen AM5" : "Ryzen AM4";
}
function addToBuild(item) {
  const base = drafts.get(model.value) || drafts.get("custom");
  const parts = {...(base?.parts || orders[0].parts)};
  const current = parts.platform || "Ryzen AM4";
  let platform = current;
  if (item.key === "cpu" || item.key === "board") {
    const candidates = catalog.filter(row => row.value === item.name);
    platform = (candidates.find(row => row.platform === current) || candidates[0]).platform;
  } else if (item.key === "ram") {
    const memory = (item.kit?.ram || item.name).slice(-4);
    platform = memoryPlatform(current,memory);
  }
  if (platform !== current) {
    const next = platforms[platform];
    parts.platform = platform;
    if (!next.cpus.includes(parts.cpu)) {
      parts.cpu = pending;
    }
    if (!next.boards.includes(parts.board)) parts.board = pending;
    parts.ramModel = "";
  }
  if (item.key === "ram") {
    parts.ram = item.kit?.ram || item.name;
    parts.ramModel = item.kit?.name || "";
    if (item.kit) parts.speed = item.kit.speed;
  } else {
    parts[item.key] = item.name;
  }
  if (item.key === "cpu") {
    if (!hasGraphics(item.name) && parts.gpu === integrated) parts.gpu = dedicated;
  }
  if (item.key === "board" && !supportsBoard(parts.cpu, parts.board)) {
    parts.cpu = pending;
  }
  if (item.key === "psu") {
    if (parts.case?.endsWith("con fuente")) parts.case = pending;
    if (parts.gpu === "RX 5600 XT 6 GB" && item.name.startsWith("500 W")) parts.gpu = dedicated;
  }
  drafts.set("custom", {...base, parts});
}

function brandIcon() {
  const mark = document.querySelector(".topbar .brand img").cloneNode();
  mark.className = "nx-mark";
  mark.alt = "";
  return mark;
}
function productStage(container,item) {
  const image = item.image ? reference(item.image,true) : item.photo.cloneNode();
  image.loading = "eager";
  image.alt = item.name;
  container.classList.add("exhibit");
  if (item.image) container.classList.add("burst");
  const stamp = element("span","","nx-stamp");
  stamp.setAttribute("aria-hidden","true");
  stamp.append(brandIcon(),"NOEXBY");
  container.append(image,stamp);
}
function fillDetail(item) {
  const isPC = Boolean(item.parts);
  const separate = item.key === "gpu";
  byId("kind").textContent = (isPC ? "NOEXBY  /  " : "") + item.kind;
  byId("item-title").textContent = item.name;
  byId("summary").textContent = item.description || "Disponible como opción para el armado de una PC completa. La compatibilidad depende de la configuración final.";
  byId("specs").replaceChildren(...item.specs.map(([label, value]) => {
    const row = element("div");
    const dd = element("dd");
    if (isPC) appendValue(dd, value);
    else dd.textContent = value;
    row.append(element("dt", label), dd);
    return row;
  }));
  const guide = item.card?.querySelector(".pending");
  byId("guidance").replaceChildren(...(guide ? [guide.cloneNode(true)] : []));
  const related = byId("related");
  related.replaceChildren();
  const matches = isPC ? [] :
    computers.filter(pc => pc.parts[item.key] === item.name);
  related.hidden = !matches.length;
  if (matches.length) {
    const tiles = element("div", "", "tiles");
    tiles.append(...matches.map(tile));
    related.append(element("h2", "PCs con esta pieza"), tiles);
  }
  const canQuote = isPC || separate;
  detailPurchase(item, canQuote);
  const inquire = byId("inquire");
  const tailor = byId("tailor");
  inquire.hidden = !canQuote;
  byId("contact-note").hidden = !canQuote;
  byId("included").hidden = canQuote;
  if (canQuote) {
    const message = isPC ? compose(item) : "Hola NOEXBY, quiero cotizar la tarjeta gráfica " + item.name +
      " por separado. ¿Me confirman el precio en soles y la disponibilidad?";
    direct.href = inquire.href = whatsapp + "?text=" + encodeURIComponent(message);
  } else {
    inquire.removeAttribute("href");
    direct.removeAttribute("href");
  }
  tailor.href = isPC ? "#contacto/" + item.id : "#contacto/custom";
  tailor.textContent = isPC ? "Personalizar PC" : isExtra(item.key) ? "Añadir a mi cotización" : "Usar en mi PC";
  tailor.className = "button " + (canQuote ? "secondary" : "primary");
  tailor.onclick = isPC ? null : event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
    addToBuild(item);
  };
  const visual = byId("visual");
  const zoom = element("button", "", "portrait");
  zoom.setAttribute("aria-label", "Ampliar imagen referencial de " + item.name);
  productStage(zoom,item);
  const note = element("p", item.key === "monitor" ? "Foto referencial de Samsung Odyssey. La marca y el diseño pueden variar." : item.image ? "Foto de referencia de la categoría. El modelo puede variar." : "Imagen referencial", "note");
  if (typeof dialog.showModal === "function") {
    zoom.append(icon("expand"));
    zoom.onclick = () => {
      const photo = element("div");
      productStage(photo,item);
      const content = [photo, note.cloneNode(true)];
      if (canQuote) {
        const contact = inquire.cloneNode(true);
        contact.removeAttribute("id");
        content.push(contact);
      }
      showDetail(item.name, "photo", ...content);
    };
  } else zoom.disabled = true;
  visual.replaceChildren(zoom, note);
  byId("copy-link").textContent = "Copiar enlace";
  byId("share-url").hidden = true;
}
byId("copy-link").onclick = async () => {
  const url = location.href;
  try {
    await navigator.clipboard.writeText(url);
    if (location.href === url) byId("copy-link").textContent = "Enlace copiado ✓";
  } catch {
    const input = byId("share-url");
    input.hidden = false;
    input.value = url;
    input.select();
  }
};

// Inicio usa las mismas fichas que el catálogo, intercaladas por categoría.
const slider = byId("slider-controls");
const play = byId("play-pcs");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const snow = element("div", "", "snow");
const today = new Date();
if (today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() <= 6)) {
  snow.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 54; i++) {
    const flake = element("span", i % 3 === 1 ? "•" : "❄︎");
    const duration = 13 + i % 12;
    Object.assign(flake.style, {
      left: `${(i * 37) % 100}%`, fontSize: `${12 + i % 13}px`,
      opacity: (.25 + (i % 5) / 10) * (.5 + Math.min(.5,Math.abs((i*37)%100-50)/50)), animationDuration: `${duration}s`,
      animationDelay: `${-duration * ((i * 61) % 100) / 100}s`
    });
    snow.append(flake);
  }
  const toggle = element("button","❄︎","snow-toggle");
  toggle.type = "button";
  toggle.setAttribute("aria-label","Nieve navideña");
  function setSnow(on) {
    snow.hidden = !on;
    toggle.setAttribute("aria-pressed",String(on));
    toggle.title = on ? "Desactivar nieve" : "Activar nieve";
  }
  toggle.onclick = () => {
    setSnow(snow.hidden);
    saveValue("noexby.nieve",snow.hidden ? "no" : "si");
  };
  const updateSnow = () => setSnow(!reduced.matches && savedValue("noexby.nieve") !== "no");
  reduced.addEventListener?.("change",updateSnow);
  document.body.append(snow,toggle);
  updateSnow();
}
const slides = [...products].sort((a,b) =>
  a.dataset.model.split("-").pop() - b.dataset.model.split("-").pop());
const compareButton = document.querySelector(".compare");
const more = byId("more");
const rail = more.querySelector(".rail span");
const cover = document.querySelector(".showcase");
const feature = byId("featured-pc");
const coverPlay = byId("show-play");
const steps = cover.querySelector(".show-steps");
const custom = feature.firstElementChild.cloneNode(true);
const lineup = [null, ...slides.map(card => presets.get(card.dataset.model))];
let playing = !reduced.matches, coverVisible = false, cardsVisible = false;
let timer, lastSlide = 0, selected = 0;

steps.append(...lineup.map(() => element("span")));
steps.firstElementChild.className = "current";
byId("show-controls").hidden = false;

function sceneFor(pc) {
  if (!pc) return custom.cloneNode(true);
  const scene = element("div", "", "scene");
  scene.style.setProperty("--tone", getComputedStyle(pc.card).getPropertyValue("--tone"));
  const img = pc.photo.cloneNode();
  img.loading = "eager";
  img.draggable = false;
  const caption = element("div", "", "caption");
  const name = element("strong", pc.name);
  name.append(icon("out"));
  const {cpu, ram, gpu} = pc.parts;
  const summary = cpu ? [cpu === "Por definir" ? ram : cpu, gpu].join(" · ") : pc.description;
  caption.append(name, element("span", summary));
  scene.append(img, caption);
  return scene;
}
function changeFeature(direction) {
  selected = (selected + direction + lineup.length) % lineup.length;
  const pc = lineup[selected];
  const next = sceneFor(pc);
  const old = feature.lastElementChild;
  feature.href = pc ? pc.url : "#contacto";
  steps.querySelector(".current").className = "";
  steps.children[selected].className = "current";
  if (reduced.matches) return feature.replaceChildren(next);
  feature.classList.toggle("reverse", direction < 0);
  feature.querySelector(".leave")?.remove();
  old.setAttribute("aria-hidden","true");
  old.classList.remove("enter");
  old.classList.add("leave");
  next.classList.add("enter");
  feature.append(next);
  old.addEventListener("animationend", () => old.remove(), {once:true});
}
function browseFeature(direction) {
  changeFeature(direction);
  schedule();
}
byId("show-prev").onclick = () => browseFeature(-1);
byId("show-next").onclick = () => browseFeature(1);
cover.addEventListener("keydown", event => {
  if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  stopSlides();
  changeFeature(event.key === "ArrowLeft" ? -1 : 1);
});
feature.addEventListener("focus", () => {
  if (feature.matches(":focus-visible")) stopSlides();
});

// El gesto horizontal cambia la PC, el vertical sigue desplazando la página.
let touchStart;
feature.addEventListener("touchstart", event => {
  touchStart = event.touches.length === 1 ? event.touches[0] : null;
  clearTimeout(timer);
}, {passive:true});
feature.addEventListener("touchend", event => {
  const point = event.changedTouches[0];
  if (touchStart) {
    const dx = point.clientX - touchStart.clientX;
    const dy = point.clientY - touchStart.clientY;
    if (Math.abs(dx) > Math.max(36, Math.abs(dy))) {
      if (event.cancelable) event.preventDefault();
      changeFeature(dx < 0 ? 1 : -1);
    }
  }
  touchStart = null;
  schedule();
}, {passive:false});
feature.addEventListener("touchcancel", () => {
  touchStart = null;
  schedule();
}, {passive:true});

function bounds(track = grid, stride = 1) {
  const cards = track.children;
  const step = cards[stride] ? cards[stride].offsetLeft - cards[0].offsetLeft : 0;
  const max = track.scrollWidth - track.clientWidth;
  const end = step ? Math.round(max / step) : 0;
  const index = !step || max - track.scrollLeft < 2 ? end : Math.round(track.scrollLeft / step);
  return {step,max,index,end};
}
let railIndex=-1,railEnd=-1;
function updateRail() {
  if (slider.hidden || !grid.clientWidth) return;
  const {index,end} = bounds();
  lastSlide = index;
  if (railEnd!==end) rail.style.width = 100 / (end+1) + "%";
  if (railIndex!==index) rail.style.transform = "translateX(" + (index*100) + "%)";
  railEnd=end;
  railIndex=index;
}
function advance(direction, track = grid, stride = 1) {
  const {index,end,max,step} = bounds(track,stride);
  const next = (index + direction + end + 1) % (end + 1);
  track.scrollTo({left: Math.min(next * step,max), behavior: reduced.matches || Math.abs(next-index)>1 ? "instant" : "smooth"});
}
function schedule() {
  clearTimeout(timer);
  if (!playing || slider.hidden || document.hidden || dialog.open) return;
  // Solo se mueve el carrusel que el cliente está mirando.
  const onCover = coverVisible || !("IntersectionObserver" in window) && cover.getBoundingClientRect().bottom > topbar.offsetHeight;
  if (!onCover && !cardsVisible) return;
  timer = setTimeout(() => {
    if (onCover) changeFeature(1);
    else advance(1);
    schedule();
  }, onCover ? 3700 : 3600);
}
function playbackLabel(button,name,on) {
  button.classList.toggle("paused", !on);
  button.title = (on ? "Pausar " : "Reproducir ") + name;
  button.setAttribute("aria-label", button.title);
}
function setPlaying(on) {
  playing = on;
  playbackLabel(play,"carrusel",on);
  playbackLabel(coverPlay,"portada",on);
  schedule();
}
function stopSlides() {
  if (!slider.hidden && playing) setPlaying(false);
}
play.onclick = coverPlay.onclick = () => setPlaying(!playing);
byId("previous-pc").onclick = () => { stopSlides(); advance(-1); };
byId("next-pc").onclick = () => { stopSlides(); advance(1); };
grid.addEventListener("focusin", stopSlides);
grid.addEventListener("wheel", event => {
  if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) stopSlides();
}, {passive:true});
grid.addEventListener("touchstart", () => clearTimeout(timer), {passive:true});
for (const event of ["touchend","touchcancel"]) grid.addEventListener(event, schedule, {passive:true});
grid.addEventListener("onscrollend" in grid ? "scrollend" : "scroll",updateRail,{passive:true});
grid.addEventListener("keydown", event => {
  if (slider.hidden || !["ArrowLeft","ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  stopSlides();
  const current = slides.indexOf(event.target.closest(".product"));
  const dir = event.key === "ArrowLeft" ? -1 : 1;
  if (current === -1) return advance(dir);
  slides[(current+dir+slides.length)%slides.length].querySelector("h3 a").focus();
});
reduced.addEventListener?.("change", () => setPlaying(!reduced.matches));
document.addEventListener("visibilitychange", schedule);
window.addEventListener("resize",updateRail);
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.target === cover) coverVisible = entry.intersectionRatio >= .45;
      else cardsVisible = entry.intersectionRatio >= .12;
    }
    schedule();
  }, {threshold:[0,.12,.45]});
  observer.observe(cover);
  observer.observe(grid);
} else cardsVisible = true;
setPlaying(playing);
function setCarousel(home) {
  if (home === slider.hidden) {
    slider.hidden = !home;
    byId("pc-title").textContent = home ? "PCs destacadas" : "PCs armadas";
    grid.prepend(...(home ? slides : products));
    if (home) {
      grid.setAttribute("role","region");
      grid.setAttribute("aria-roledescription","carrusel");
      grid.setAttribute("aria-labelledby","pc-title");
      more.append(compareButton);
    } else {
      for (const attr of ["role","aria-roledescription","aria-labelledby"]) grid.removeAttribute(attr);
      slider.after(compareButton);
    }
  }
  if (home) {
    grid.scrollLeft = lastSlide * bounds().step;
    updateRail();
  }
  refreshGPUs();
  refreshMonitors();
  schedule();
}

// Cada vitrina tiene pausa independiente. Las gráficas avanzan en parejas.
function setupProductCarousel(track,id,label,stride) {
  const controls = byId(id+"-controls");
  const toggle = byId("play-"+id);
  let auto = !reduced.matches, visible = !("IntersectionObserver" in window);
  let timeout;
  function scheduleNext() {
    clearTimeout(timeout);
    if (!visible || !auto || document.hidden || dialog.open || controls.hidden) return;
    timeout = setTimeout(() => {
      if (dialog.open || !track.clientWidth) return;
      advance(1,track,stride);
      scheduleNext();
    },3600);
  }
  function setAuto(on) {
    auto = on;
    playbackLabel(toggle,label,on);
    scheduleNext();
  }
  function refresh() {
    controls.hidden = track.scrollWidth <= track.clientWidth + 1;
    scheduleNext();
  }
  function browse(direction) {
    setAuto(false);
    advance(direction,track,stride);
  }
  toggle.onclick = () => setAuto(!auto);
  byId("previous-"+id).onclick = () => browse(-1);
  byId("next-"+id).onclick = () => browse(1);
  track.addEventListener("focusin", event => {
    if (event.target.matches(":focus-visible")) setAuto(false);
  });
  track.addEventListener("keydown", event => {
    if (!["ArrowLeft","ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    setAuto(false);
    const cards = [...track.children];
    const dir = event.key === "ArrowLeft" ? -1 : 1;
    const current = cards.indexOf(event.target.closest("a"));
    cards[(current+dir+cards.length)%cards.length].focus();
  });
  track.addEventListener("touchstart", () => clearTimeout(timeout), {passive:true});
  for (const event of ["touchend","touchcancel"]) track.addEventListener(event,scheduleNext,{passive:true});
  track.addEventListener("wheel", event => {
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) setAuto(false);
  },{passive:true});
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .4;
      refresh();
    }, {threshold:[0,.4]});
    observer.observe(track);
  }
  reduced.addEventListener?.("change", () => setAuto(!reduced.matches));
  dialog.addEventListener("close",scheduleNext);
  document.addEventListener("visibilitychange",scheduleNext);
  window.addEventListener("resize",refresh);
  setAuto(auto);
  return refresh;
}

/* COMPRAS */

// Navegación local con enlaces directos compatibles con GitHub Pages.
const main = byId("principal");
main.tabIndex = -1;
const mainTitle = document.title;
const band = document.querySelector(".pc-band");
const sections = [byId("inicio"), band, byId("contacto"), byId("componentes"), byId("nosotros"), byId("listado"), byId("ficha")];
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
function remember() {
  history.replaceState({...history.state, y: scrollY, family: activeFamily, query: query.value, model: model.value}, "");
}
function route() {
  closeQuickSearch();
  if (dialog.open) dialog.close();
  const [view, id] = location.hash.slice(1).split("/");
  const item = view === "pc" ? presets.get(id) : view === "pieza" ? pieces.get(id) : null;
  groupFilter = view === "componentes" && Object.prototype.hasOwnProperty.call(groups, id) ? groups[id] : null;
  const listing = groupFilter || view === "busqueda";
  const page = item ? (item.parts ? "pcs" : "componentes") :
    view === "busqueda" || links.some(a => a.hash === "#" + view) ? view : "inicio";
  const state = history.state || {};
  const home = page === "inicio";
  byId("specials").hidden = !home;
  document.body.classList.toggle("home", home);
  const section = item ? byId("ficha") : listing ? byId("listado") : page === "pcs" ? band : byId(page);
  for (const el of sections) el.hidden = el !== section && !(home && el === band);
  viewingQuote = page === "contacto";
  direct.hidden = Boolean((item && !item.parts && item.key !== "gpu") || (groupFilter && groupFilter.key !== "gpu"));
  if (direct.hidden) direct.removeAttribute("href");
  else direct.href = whatsapp;
  activeFamily = state.family || activeFamily;
  filterCatalog();
  more.hidden = !home;
  byId("foot-chat").hidden = direct.hidden;
  setCarousel(home);
  const showMonitors = groupFilter?.key === "monitor" || item?.key === "monitor";
  const showGear = groupFilter?.key === "perifericos" || isGear(item?.key);
  for (const a of links) {
    if (a.hash === (showMonitors ? "#componentes/monitores" : showGear ? "#componentes/perifericos" : "#" + page)) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  const back = section.querySelector(".return-link");
  if (back) {
    back.href = state.from || (item ? "#" + page : groupFilter ? "#componentes" : "#inicio");
    back.textContent = state.from ? "← Volver" : "← " + (item ? (item.parts ? "PCs armadas" : "Componentes") :
      groupFilter ? "Componentes" : "Inicio");
  }
  if (item) fillDetail(item);
  shopQuery.value = view === "busqueda" ? state.query || "" : "";
  if (listing) {
    query.parentElement.hidden = !groupFilter;
    byId("list-title").textContent = groupFilter?.title || "Resultados de búsqueda";
    byId("list-access").hidden = !groupFilter;
    byId("list-access").textContent = groupFilter?.key === "gpu" ? "Venta individual o como parte de una PC." :
      "Solo para PCs armadas. Abre una ficha para ver sus especificaciones.";
    query.placeholder = groupFilter?.key === "monitor" ? "Filtra por pulgadas o Hz" : groupFilter ? "Filtra por modelo o característica" : "Busca una PC o un componente";
    query.value = state.query || "";
    renderResults();
  }
  if (viewingQuote) {
    model.value = presets.has(id) || id === "custom" ? id : state.model || model.value;
    loadDraft();
  }
  document.title = home ? mainTitle : (item?.name || section.querySelector("h2").textContent) + " | NOEXBY";
  main.focus({preventScroll: true});
  window.scrollTo({top: state.y || 0, behavior: "instant"});
}
document.addEventListener("click", event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (link.classList.contains("skip")) { main.focus(); return window.scrollTo(0, 0); }
  if (link.classList.contains("return-link") && link.hash === history.state?.from) return history.back();
  const from = location.hash || "#inicio";
  if (link.hash !== from) {
    remember();
    history.pushState({from}, "", link.hash);
  } else history.replaceState({...history.state, y: 0}, "");
  route();
});
window.addEventListener("popstate", route);
route();
