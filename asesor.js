// Clasificador bayesiano local de intención. La recomendación siempre se
// resuelve contra el catálogo de la tienda, no con precios generados.
const advisorSamples = {
  estudio: [
    "estudio estudiar clases colegio universidad escuela tareas virtuales",
    "office word excel documentos oficina trabajo negocio zoom internet",
    "programar programación navegar videollamadas trabajos escolares",
    "ofimática económica barata básica casa niños escritorio contabilidad"
  ],
  gaming: [
    "gaming gamer jugar juegos videojuegos competitivo esports online",
    "valorant fortnite dota lol league legends counter strike cs2 roblox minecraft",
    "gta warzone apex overwatch fc fifa free fire rocket pubg steam",
    "fps juegos jugar gaming full hd 1080p 1440p cyberpunk red dead"
  ],
  rendimiento: [
    "edición editar videos video fotos fotografía contenido youtube premiere davinci",
    "render renderizar blender 3d autocad arquitectura modelado solidworks diseño profesional",
    "photoshop illustrator after effects adobe animación producción música edición",
    "streaming transmitir stream obs directo multitarea alto rendimiento renderizado"
  ],
  grafica: [
    "comprar tarjeta gráfica suelta dedicada separado gpu video placa de video",
    "gráficas tarjetas gpus actualizar gráfica tarjeta reemplazar gráfica",
    "gráfica mejorar tarjeta gpu sola"
  ]
};
const tokens = text => slug(text).split("-").filter(w =>
  w.length > 1 && !/^\d+$/.test(w) && !["de","en","con","mi","la","para","una","un","por","pc","me","que"].includes(w));
const samples = Object.entries(advisorSamples).map(([intent,examples]) => {
  const words = tokens(examples.join(" "));
  const counts = new Map();
  for (const word of words) counts.set(word,(counts.get(word) || 0)+1);
  return {intent,counts,n:words.length};
});
const vocab = new Set(samples.flatMap(s => [...s.counts.keys()]));
function classify(text) {
  const input = tokens(text).filter(w => vocab.has(w));
  if (!input.length) return null;
  const scores = samples.map(({intent,counts,n}) => ({
    intent, score:input.reduce((sum,w) => sum+Math.log(((counts.get(w) || 0)+0.25)/(n+vocab.size*0.25)),0)
  }));
  return scores.sort((a,b) => b.score-a.score)[0].intent;
}
function readLimit(text) {
  const clean = text.toLowerCase()
    .replace(/\b(?:rtx|gtx|rx|ryzen\s*\d|i[3579])[\s-]*\d{3,5}\w*/g,"")
    .replace(/\b(?:1080|1440|2160)p\b/g,"")
    .replace(/\b(?:[1-9]\d{1,2})\s*(?:gb|hz|fps)\b/g,"");
  const match = clean.match(/\b(\d{1,2}(?:[.,]\d+)?\s*(?:mil|k)|\d{1,2}[., ]\d{3}|\d{3,5})\b/);
  if (!match) return null;
  if (/mil|k/.test(match[1])) return Math.round(parseFloat(match[1].replace(",","."))*1000);
  return Number(match[1].replace(/\D/g,""));
}
function recommend(text, state) {
  const normalized = slug(text);
  const gpu = normalized.match(/(?:rtx|gtx|rx)-?\d{3,4}(?:-?(?:ti|xt|super))?/)?.[0];
  let family = classify(text);
  const wantsPC = /(?:^|-)(?:pc|computadora|equipo)(?:-|$)/.test(normalized) && !/mi-pc|mi-computadora|solo-la|suelta/.test(normalized);
  if (wantsPC && (family === "grafica" || gpu && !family)) family = "gaming";
  if (family) state.intent = family;
  if (gpu && !family && !state.intent) state.intent = normalized.includes("pc") ? "gaming" : "grafica";
  if (/sin-limite|sin-presupuesto/.test(normalized)) state.limit = null;
  else state.limit = readLimit(text) ?? state.limit;
  if (gpu || family || /cualquier|otra-grafica/.test(normalized)) state.gpu = gpu;
  if (/sin-monitor/.test(normalized)) state.monitor = false;
  else if (/con-monitor|incluye-monitor|y-monitor/.test(normalized)) state.monitor = true;
  if (state.intent === "grafica") state.monitor = false;
  const budgetText = state.limit ? " hasta " + money(state.limit) : "";
  if (/garantia|envio|entrega|pago|yape|plin/.test(normalized)) {
    const key = normalized.includes("garantia") ? "warranty" : /envio|entrega/.test(normalized) ? "shipping" : "pay";
    return {message:byId(key+"-info").textContent};
  }
  if (!state.intent && !state.limit) return {message:"¿La quieres para estudiar, jugar, editar o solo necesitas una gráfica? Dime tu presupuesto en soles."};
  const graphicsOnly = state.intent === "grafica";
  const monitor = state.monitor ? [...pieces.values()].find(item => item.key === "monitor" && tariffs.unit(item.name)) : null;
  const extra = monitor ? tariffs.unit(monitor.name) : 0;
  const available = (graphicsOnly ? [...pieces.values()].filter(it => it.key === "gpu") : computers)
    .filter(item => units(item) !== 0 && priceOf(item) != null &&
      (!state.gpu || fold((item.parts?.gpu || item.name).replace(/ \d+ GB$/,"")) === fold(state.gpu)));
  const kind = {estudio:"Estudio",gaming:"Gaming",rendimiento:"Alto rendimiento"}[state.intent];
  const suitable = available.filter(it => !kind || it.use === kind ||
    (kind === "Estudio" && it.use === "Trabajo de oficina"));
  const options = suitable.filter(it => !state.limit || priceOf(it)+extra <= state.limit);
  if (!options.length) {
    const min = suitable.sort((a,b) => priceOf(a)-priceOf(b))[0];
    return {message: min ? `No encuentro una opción${budgetText} para ese uso. La más económica empieza en ${money(priceOf(min)+extra)}${monitor ? " con monitor" : ""}. ¿Quieres cambiar el presupuesto?`
      : "No veo esa combinación con precio confirmado. Puedes cambiar la gráfica o pedir un armado personalizado."};
  }
  const affordable = /barat|economic|menor|ahorr/.test(normalized) || state.intent === "estudio" || !state.limit;
  const sorted = options.sort((a,b) => (affordable ? 1 : -1)*(priceOf(a)-priceOf(b)));
  const best = sorted[0];
  const reason = graphicsOnly ? `La ${best.name} tiene ${best.specs[1][1]} de memoria de video. Confirma la potencia de tu fuente y el tamaño del case.`
    : `${best.name} combina ${best.parts.cpu} con ${best.parts.ram}. ${best.description}`;
  const rest = state.limit-priceOf(best)-extra;
  const margin = state.limit && rest > 0 ? ` Te quedan ${money(rest)} antes del envío.` : "";
  const bundle = monitor ? ` Con ${monitor.name.toLowerCase()} por ${money(extra)}, el conjunto sale en ${money(priceOf(best)+extra)}. Las fichas muestran solo la torre.` : "";
  return {message:reason+bundle+margin, items:sorted.slice(0,2),monitor};
}
function openAdvisor() {
  const state = {};
  const panel = element("div","","chat-panel");
  const log = element("div","","conversation");
  log.setAttribute("role","log");
  log.append(element("p","¡Hola! Soy el asesor de NOEXBY. ¿Qué juegos o programas usas y cuánto quieres gastar?"));
  const examples = element("div","","suggestions");
  const form = element("form");
  const field = document.createElement("input");
  field.placeholder = "Ej. Fortnite con 2800 soles";
  field.setAttribute("aria-label","Consulta al asesor");
  field.maxLength=300;
  const ask = text => {
    if (!text.trim()) return;
    const turn = element("p",text,"question");
    log.append(turn);
    const result = recommend(text,state);
    log.append(element("p",result.message));
    for (const item of result.items || []) log.append(tile(item));
    if (result.items && !result.monitor && !result.items[0].parts) {
      log.append(anchor("#componentes/graficas","Comparar más gráficas →","ai-link"));
    } else if (result.items) {
      const best = result.items[0];
      const custom = anchor("#contacto/"+best.id,"Personalizar "+best.name+" →","ai-link");
      if (result.monitor) custom.onclick = () => {
        drafts.set(best.id,{...best,parts:{...best.parts,monitor:result.monitor.name},amount:state.limit || ""});
      };
      log.append(custom);
    }
    field.value="";
    field.focus();
    log.scrollTop=turn.offsetTop-log.offsetTop;
  };
  for (const example of ["Estudio S/ 1500","Valorant S/ 2700","Edición S/ 4500","Gráfica S/ 1200"]) {
    examples.append(action(example,() => {state.gpu=null; state.monitor=false; ask(example);}));
  }
  const submit = element("button","Enviar");
  submit.type="submit";
  form.append(field,submit);
  form.onsubmit = event => { event.preventDefault(); ask(field.value); };
  panel.append(log,examples,form,element("small","IA local para recomendar equipos del catálogo · Precios referenciales sin envío."),
    sendLink("Hola NOEXBY, necesito asesoría para elegir mi equipo.","Hablar con una persona ↗"));
  showDetail("Asesor IA","commerce",panel);
  field.focus();
}
byId("ask-ai").hidden = false;
byId("ask-ai").onclick = openAdvisor;
