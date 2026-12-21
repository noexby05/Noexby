// El carrito solicita una cotización. No reserva existencias ni procesa pagos.
const stockCode = item => item.parts ? item.id : item.name.toUpperCase().replace(/ GB$/, "GB");
const units = item => item.custom ? null : shop.stock[stockCode(item)] ?? null;
function availability(item) {
  const count = units(item);
  return money(priceOf(item)) + (count == null ? "" : count ? ` · ${count} disponibles` : " · Agotado");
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
  if (!canQuote) return;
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
for (const card of document.querySelectorAll(".gpu-grid a")) {
  const item = pieces.get(card.hash.split("/")[1]);
  if (item) card.append(element("b",availability(item),"tile-price"));
}
for (const id of ["min-price","max-price","price-sort"]) byId(id).oninput = filterCatalog;
byId("clear-prices").onclick = () => {
  for (const id of ["min-price","max-price","price-sort"]) byId(id).value = "";
  filterCatalog();
};

const basket = byId("basket");
const cartKey = "noexby.pedido.1";
const cart = [];
const savedValue = key => {
  try { return localStorage.getItem(key); } catch { return null; }
};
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
      ? {name:"PC a medida",custom:true,parts:entry.parts,use:String(entry.use || "")}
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
  const complete = lines.every(line => priceOf(line.item) != null);
  const sum = lines.reduce((n,line) => n + line.qty * (priceOf(line.item) || 0),0);
  return complete ? "Total referencial: " + money(sum) : "Total pendiente de cotización";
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
      panel.append(send, action("Descargar cotización PDF",() => downloadPDF(cart),"button secondary"));
    }
    panel.append(action("Seguir comprando",() => dialog.close(),"continue"),status);
  }
  showDetail("Mi carrito","commerce",panel);
}
basket.onclick = openCart;
basket.hidden = false;
updateBasket();
byId("draft-add").onclick = () => addItem(drafts.get(model.value));
byId("draft-pdf").onclick = () => downloadPDF([{item:drafts.get(model.value),qty:1}]);

// La biblioteca se carga localmente solo al generar un PDF.
let pdfReady;
async function downloadPDF(lines) {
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
    const pdf = new window.jspdf.jsPDF({unit:"mm",format:"a4",compress:true});
    pdf.setProperties({title:"Cotización NOEXBY",author:"NOEXBY PC"});
    const mark = document.querySelector(".topbar .brand img");
    const logo = document.createElement("canvas");
    logo.width = 100;
    logo.height = 84;
    logo.getContext("2d").drawImage(mark,0,0,100,84);
    const date = new Date().toLocaleDateString("es-PE",{timeZone:"America/Lima"});
    let y;
    function page() {
      pdf.setFillColor(12,20,50).rect(0,0,210,33,"F");
      pdf.addImage(logo.toDataURL(),"PNG",14,7,22,18);
      pdf.setFont("helvetica","bold").setFontSize(19).setTextColor(97,240,227).text("NOEXBY",40,18);
      pdf.setTextColor(255).setFontSize(10).text("PCs y componentes",40,24);
      pdf.setFontSize(14).text("COTIZACIÓN",194,16,{align:"right"});
      pdf.setFontSize(10).text(date,194,23,{align:"right"});
      pdf.setTextColor(82,96,125).setFontSize(9).text("NOEXBY Perú    |    WhatsApp +51 939 006 588",16,288);
      pdf.text("Pág. " + pdf.getNumberOfPages(),194,288,{align:"right"});
      y=46;
    }
    function text(value, bold = false) {
      const clean = value.replace(/″/g,'"').replace(/[^\x20-\xff\n]/g," ");
      pdf.setFont("helvetica",bold ? "bold" : "normal").setFontSize(bold ? 12 : 10);
      for (const line of pdf.splitTextToSize(clean,174)) {
        if (y>272) { pdf.addPage(); page(); }
        pdf.setFont("helvetica",bold ? "bold" : "normal").setFontSize(bold ? 12 : 10)
          .setTextColor(...(bold ? [37,52,125] : [46,54,75])).text(line,17,y);
        y+=bold ? 8 : 5.5;
      }
    }
    page();
    for (const {item,qty} of snapshot) {
      if (y>247) { pdf.addPage(); page(); }
      const unit = priceOf(item);
      text(`${qty} x ${item.name}   |   ${money(unit)} c/u   |   ${money(unit == null ? null : unit*qty)}`,true);
      for (const line of detailLines(item)) text(line);
      if (item.parts) text("Promoción: teclado y mouse de regalo por cada PC.");
      y+=6;
    }
    if (y>247) { pdf.addPage(); page(); }
    text(summaryOf(snapshot),true);
    text("Montos en soles, sin envío. Precios, compatibilidad, stock y garantía sujetos a confirmación. Este documento no reserva productos ni es un comprobante de pago.");
    pdf.save("NOEXBY-cotizacion.pdf");
  } catch (err) {
    pdfReady = null;
    console.error(err);
    window.alert("No se pudo generar el PDF. Vuelve a intentarlo o solicita la cotización por WhatsApp.");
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
  info.append(element("p","NOEXBY guarda tu carrito en este navegador. El asesor analiza tus consultas en el dispositivo y el PDF se genera aquí. El carrito no conserva tus notas al recargar."),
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
