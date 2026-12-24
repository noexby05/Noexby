// El carrito solicita una cotización. No reserva existencias ni procesa pagos.
const stockCode = item => item.parts ? item.id : item.name.toUpperCase().replace(/ GB$/, "GB");
const units = item => item.custom ? null : shop.stock[stockCode(item)] ?? null;
function availability(item) {
  const count = units(item);
  return priceLabel(priceOf(item)) + (count == null ? "" : count ? ` · ${count} disponibles` : " · Agotado");
}
function action(text, handler, cls = "") {
  const button = element("button", text, cls);
  button.type = "button";
  button.onclick = handler;
  return button;
}
function addButton(item, button = element("button","","button add")) {
  button.type = "button";
  button.disabled = units(item) === 0;
  button.textContent = button.disabled ? "Agotado" : "+ Añadir al carrito";
  button.setAttribute("aria-label", button.textContent + " · " + item.name);
  button.onclick = () => addItem(item);
  return button;
}
// Media geométrica, rasterización a 1080p, calidad media y ultra.
const gpuScores = {
  "GTX 1650 4 GB":["51–57","27–29"],
  "RX 5600 XT 6 GB":["100","58"],
  "RX 6600 8 GB":["116","65"],
  "RTX 3060 12 GB":["121","72"],
  "RTX 4060 8 GB":["142","85"],
  "RTX 4070 12 GB":["178","122"]
};
function gpuReference(item) {
  const gpu = item.parts?.gpu || item.name;
  const scores = gpuScores[gpu];
  if (!scores) return null;
  const panel = element("section","","bench");
  panel.append(element("strong",`${gpu} · 1080p`));
  for (const [i,score] of scores.entries()) {
    const row = element("div");
    const bar = element("span");
    bar.style.width = Math.min(100,parseInt(score)/1.8)+"%";
    row.append(element("small",i ? "Ultra" : "Medio"),bar,element("b",score+" FPS"));
    panel.append(row);
  }
  const foot = element("small","Referencia de la gráfica en 8 juegos con un Core i9-12900K. El rendimiento de tu PC depende del juego y del armado. ");
  const source = anchor("https://www.tomshardware.com/reviews/gpu-hierarchy,4388-2.html","Tom’s Hardware, 2022–2024 ↗");
  source.target = "_blank";
  source.rel = "noopener noreferrer";
  foot.append(source);
  panel.append(foot);
  return panel;
}
function detailPurchase(item, canQuote) {
  const area = byId("item-cost");
  area.replaceChildren();
  byId("item-add").hidden = !canQuote;
  if (!canQuote) {
    area.append(element("strong",priceLabel(priceOf(item)),"cash"),
      element("small",isExtra(item.key) ? "Adicional al precio de la PC · Sujeto a disponibilidad" :
        "Precio referencial dentro del armado · Sujeto a confirmación"));
    return;
  }
  area.append(element("strong",availability(item),"cash"),element("small","Referencial · envío por confirmar"));
  const test = shop.pruebas[item.id];
  if (test) area.append(element("p","Prueba del equipo: " + test));
  const reference = gpuReference(item);
  if (reference) area.append(reference);
  addButton(item,byId("item-add"));
}
for (const pc of orders) {
  const cash = pc.card.querySelector(".cash");
  cash.textContent = availability(pc);
  cash.after(addButton(pc));
  const tag = shop.etiquetas[pc.id];
  if (tag) pc.card.querySelector(".shot").append(element("span",tag,"merit"));
}
// La vitrina elige la siguiente marca sin retroceder en precio. El catálogo
// completo sigue disponible en «Ver todas», incluidos los modelos sin tarifa.
function recommendedGPUs() {
  const priced = [...pieces.values()]
    .filter(item => item.key === "gpu" && units(item) !== 0 && priceOf(item) > 0)
    .sort((a,b) => priceOf(a) - priceOf(b));
  const picks = [];
  for (const item of priced) {
    const amd = item.name.startsWith("RX ");
    if (amd !== (picks.length % 2 === 0)) continue;
    if (picks.length && priceOf(item) <= priceOf(picks.at(-1))) continue;
    picks.push(item);
  }
  if (picks.length % 2) picks.pop();
  return picks;
}
function gpuCard(item,index) {
  const amd = item.name.startsWith("RX ");
  const card = anchor(item.url,"",amd ? "amd" : "");
  const alternate = index % 4 >= 2;
  const photo = amd ? (alternate ? "dark" : "radeon") :
    item.name === "RTX 3060 12 GB" ? "rtx-3060" : (alternate ? "silver" : "geforce");
  const image = byId("gpu-photos").content.querySelector(`[data-photo="${photo}"]`).cloneNode();
  const title = element("h3",item.name.replace(/ \d+ GB$/,""));
  title.append(element("small",item.specs[1][1]));
  card.append(image,element("span",amd ? "AMD Radeon" : "NVIDIA GeForce"),title,
    element("b",availability(item),"tile-price"));
  return card;
}
const gpuList = byId("gpu-list");
gpuList.append(...recommendedGPUs().map(gpuCard));
gpuList.closest(".gpu-picks").hidden = !gpuList.childElementCount;
const refreshGPUs = setupProductCarousel(gpuList,"gpu","gráficas",2);

// La vitrina y el cotizador usan las mismas opciones y precios.
const monitors = [...pieces.values()].filter(item=>item.key==="monitor")
  .sort((a,b)=>(priceOf(a) ?? Infinity)-(priceOf(b) ?? Infinity));
const monitorList=byId("monitor-list");
function extraCard(item) {
  const card=anchor(item.url,"","extra-card");
  const image=reference(item.image,true,true);
  const copy=element("div");
  const monitor=item.key==="monitor";
  const [size,rate]=item.name.split(" · ");
  copy.append(element("span",monitor ? rate : item.kind),
    element("h3",monitor ? size : item.name),
    element("b",money(priceOf(item)),"tile-price"));
  card.append(image,copy,icon("out"));
  return card;
}
monitorList.append(...monitors.map(extraCard));
byId("gear-list").append(...gearModels.map(m=>extraCard(pieces.get(slug(m.value)))));
for (const button of byId("gpu-controls").children) {
  const copy=button.cloneNode(true);
  copy.id=button.id.replace("gpu","monitor");
  copy.setAttribute("aria-controls","monitor-list");
  copy.setAttribute("aria-label",copy.id==="previous-monitor" ? "Monitor anterior" : "Monitor siguiente");
  byId("monitor-controls").append(copy);
}
const refreshMonitors=setupProductCarousel(monitorList,"monitor","monitores",1);
for (const id of ["min-price","max-price","price-sort"]) byId(id).oninput = filterCatalog;
byId("clear-prices").onclick = () => {
  for (const id of ["min-price","max-price","price-sort"]) byId(id).value = "";
  filterCatalog();
};

const basket = byId("basket");
const cartKey = "noexby.pedido.1";
const cart = [];
function savedValue(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function saveValue(key,value) {
  try { localStorage.setItem(key,value); } catch { /* Navegación privada: solo en memoria. */ }
}
function updateBasket() {
  const count = cart.reduce((n,line) => n + line.qty,0);
  basket.querySelector("b").textContent = count;
  basket.setAttribute("aria-label", `Carrito, ${count} unidades`);
  // Nunca guardar el texto libre del cliente ni precios antiguos.
  const records = cart.map(({item,qty}) => item.custom
    ? {qty,parts:item.parts,use:item.use} : {qty,url:item.url});
  saveValue(cartKey,JSON.stringify(records));
}
try {
  for (const entry of JSON.parse(savedValue(cartKey) || "[]")) {
    const item = entry.parts && typeof entry.parts === "object" && orderedParts.every(k =>
      entry.parts[k] == null || typeof entry.parts[k] === "string" && entry.parts[k].length < 130)
      ? {name:"PC a medida",custom:true,parts:Object.fromEntries(orderedParts.filter(k=>entry.parts[k]!=null).map(k=>[k,entry.parts[k]])),use:String(entry.use || "")}
      : searchIndex.find(row => row.item.url === entry.url)?.item;
    if (item && (item.parts || item.key === "gpu") && Number.isInteger(entry.qty) && entry.qty > 0) {
      cart.push({item,qty:Math.min(99,entry.qty)});
    }
  }
} catch { /* Ignorar una sesión dañada. */ }
function addItem(item) {
  const line = cart.find(row => row.item === item);
  if (line && line.qty < Math.min(99,units(item) ?? 99)) line.qty++;
  else if (!line && units(item) !== 0) cart.push({item,qty:1});
  updateBasket();
  openCart();
}
function summaryOf(lines) {
  const {total,subtotal}=quoteAmounts(lines);
  return total!=null ? "Total referencial: " + money(total) : subtotal!=null ?
    "Subtotal: "+money(subtotal)+" · Periféricos por cotizar" : "Total pendiente de cotización";
}
function detailLines(item) {
  return item.parts ? [
    ...specEntries(item).map(([name,value]) => name + ": " + value),
    ...(item.amount ? ["Presupuesto: " + money(Number(item.amount))] : []),
    ...(item.notes ? ["Preferencias: " + item.notes] : [])
  ] : [];
}
function sendLink(text,label) {
  const link = anchor(whatsapp + "?text=" + encodeURIComponent(text),label,"button primary");
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}
function orderText() {
  const message = ["Hola NOEXBY, quisiera confirmar este pedido:"];
  for (const {item,qty} of cart) {
    message.push(`\n${qty} × ${item.name} · ${money(priceOf(item))} c/u`);
    if (item.custom) message.push(...detailLines(item));
  }
  if (cart.some(line => line.item.parts)) message.push("\nPromo: teclado + mouse por cada PC.");
  message.push(summaryOf(cart), "¿Me confirman stock, precio final, garantía, pago y costo de envío?");
  return message.join("\n");
}
function openCart() {
  const panel = element("div","","cart-panel");
  const status = element("p","","hint");
  status.setAttribute("role","status");
  if (!cart.length) {
    panel.append(element("p","Tu carrito está vacío."),anchor("#pcs","Explorar PCs →","button primary"),
      anchor("#componentes/graficas","Ver tarjetas gráficas →","button secondary"));
  } else {
    for (const line of cart) {
      const {item,qty} = line;
      const row = element("div","","cart-row");
      const copy = element("div");
      copy.append(item.url ? anchor(item.url,item.name+" ↗") : element("strong",item.name),
        element("small",money(priceOf(item)) + " por unidad"));
      if (item.custom) {
        const details = element("details");
        details.append(element("summary","Ver configuración"), element("small",detailLines(item).join(" · ")));
        copy.append(details);
      }
      const amount = element("div","","quantity");
      function change(n) {
        line.qty = n;
        if (!n) cart.splice(cart.indexOf(line),1);
        updateBasket();
        openCart();
      }
      const plus = action("+",() => change(qty+1));
      plus.disabled = qty >= Math.min(units(item) ?? 99,99);
      plus.setAttribute("aria-label","Sumar una unidad de "+item.name);
      const minus = action("−",() => change(qty-1));
      minus.setAttribute("aria-label","Restar una unidad de "+item.name);
      amount.append(minus,element("b",String(qty)),plus);
      row.append(copy,amount,action("Quitar",() => change(0),"remove"));
      panel.append(row);
    }
    const over = cart.some(({item,qty}) => qty > (units(item) ?? 99));
    panel.append(element("strong",summaryOf(cart),"cash"));
    if (cart.some(line => line.item.parts)) panel.append(element("p","Incluye teclado y mouse de regalo por cada PC.","freebie"));
    panel.append(element("small","Envío no incluido. Confirma stock y condiciones antes de pagar."));
    if (over) panel.append(element("p","El stock cambió. Reduce las cantidades o quita los productos agotados."));
    else {
      const send = sendLink(orderText(),"Enviar pedido por WhatsApp ↗");
      panel.append(send, action("Descargar cotización PDF",() => quoteCustomer(cart,true),"button secondary"));
    }
    panel.append(action("Seguir comprando",() => dialog.close(),"continue"),status);
  }
  showDetail("Mi carrito","commerce",panel);
}
basket.onclick = openCart;
basket.hidden = false;
updateBasket();
byId("draft-add").onclick = () => addItem(drafts.get(model.value));
byId("draft-pdf").onclick = () => quoteCustomer([{item:drafts.get(model.value),qty:1}]);

// La biblioteca se carga localmente solo al generar un PDF.
let pdfReady;
async function downloadPDF(lines, customer = {}) {
  const snapshot = lines.map(({item,qty}) => ({item,qty}));
  try {
    pdfReady ??= new Promise((resolve,reject) => {
      const script = document.createElement("script");
      script.src = "assets/jspdf/dist/jspdf.umd.min.js";
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
    await pdfReady;
    await document.querySelector(".topbar .brand img").decode();
    const {pdf,number} = makeQuotePDF(snapshot,customer);
    pdf.save(`NOEXBY-Cotizacion-${number}.pdf`);
    return true;
  } catch (err) {
    pdfReady = null;
    console.error(err);
    window.alert("No se pudo generar el PDF. Vuelve a intentarlo o solicita la cotización por WhatsApp.");
    return false;
  }
}

// Promociones reales y accesos a las fichas.
const specials = [
  ["Promo","Teclado y mouse gratis con cada PC","#pcs"],
  ...orders.filter(pc => priceOf(pc) && units(pc) !== 0)
    .sort((a,b) => Number(Boolean(shop.etiquetas[b.id])) - Number(Boolean(shop.etiquetas[a.id])))
    .map(pc => [shop.etiquetas[pc.id] || pc.use,pc.name + " · " + pc.parts.cpu + " · " + money(priceOf(pc)),pc.url])
];
let promoIndex = 0;
function promoStep(step) {
  promoIndex = (promoIndex + step + specials.length) % specials.length;
  const [tag,text,url] = specials[promoIndex];
  const link = byId("deal-link");
  link.href = url;
  link.replaceChildren(element("b",tag), element("span",text + " ↗"));
}
byId("deal-prev").onclick = () => promoStep(-1);
byId("deal-next").onclick = () => promoStep(1);
promoStep(0);
if (shop.pagos.length) byId("pay-info").textContent = "Medios de pago: " + shop.pagos.join(", ") + ". Confirma los datos con NOEXBY.";
if (shop.envios) byId("shipping-info").textContent = shop.envios;
if (shop.garantia) byId("warranty-info").textContent = shop.garantia;
if (shop.opiniones.length) {
  const reviews = byId("reviews");
  reviews.hidden = false;
  reviews.append(element("h2","Opiniones de clientes"),...shop.opiniones.map(text => element("blockquote",text)));
}
byId("claims").onclick = () => {
  const content = element("div","","cart-panel");
  if (shop.libro?.startsWith("https://")) {
    content.append(anchor(shop.libro,"Abrir Libro de Reclamaciones ↗","button primary"));
  }
  content.append(element("p","Para consultar un pedido o solicitar el Libro de Reclamaciones, contacta con NOEXBY al +51 939 006 588."),
    sendLink("Hola NOEXBY, quisiera solicitar acceso al Libro de Reclamaciones.","Solicitar el libro por WhatsApp ↗"),
    element("small","El mensaje de WhatsApp no registra un reclamo formal."));
  showDetail("Reclamos y atención","commerce",content);
};
const analyticsKey = "noexby.estadisticas";
function startAnalytics() {
  if (!/^G-[A-Z0-9]+$/.test(shop.analytics) || savedValue(analyticsKey) !== "si" || window.dataLayer) return;
  const script = document.createElement("script");
  script.src = "https://www.googletagmanager.com/gtag/js?id="+shop.analytics;
  script.async = true;
  window.dataLayer = [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag("js",new Date());
  gtag("config",shop.analytics,{allow_google_signals:false,allow_ad_personalization_signals:false});
  document.head.append(script);
}
byId("privacy").onclick = () => {
  const info = element("div","","cart-panel");
  info.append(element("p","NOEXBY guarda tu carrito en este navegador. Nexo lee tus imágenes y responde el chat local en el dispositivo. La foto no se sube ni se guarda en el historial. Al pulsar «Consultar stock» se envían solo uso, presupuesto y monitor al servicio de NOEXBY mediante Cloudflare y n8n; esos servicios pueden procesar datos técnicos como la IP. El PDF se genera aquí. El carrito no conserva tus notas al recargar."),
    element("p","Al abrir WhatsApp, el pedido y los detalles que hayas escrito se transfieren a ese servicio para preparar el mensaje. Evita incluir datos bancarios. GitHub Pages aloja la web y puede registrar datos técnicos de acceso."),
    element("p","Para consultar o solicitar la eliminación de los datos de tu pedido, contacta a NOEXBY al +51 939 006 588."),
    action("Borrar carrito guardado",() => { cart.length=0; updateBasket(); dialog.close(); },"button secondary"));
  if (shop.analytics) {
    const active = savedValue(analyticsKey) === "si";
    info.append(element("p","Google Analytics mide visitas mediante cookies opcionales. Estado: "+(active ? "activado" : "desactivado")),
      action(active ? "Desactivar estadísticas" : "Permitir estadísticas",() => {
        saveValue(analyticsKey,active ? "no" : "si");
        if (active) location.reload(); else { startAnalytics(); dialog.close(); }
      },"button secondary"));
  }
  showDetail("Privacidad y datos","commerce",info);
};
startAnalytics();
