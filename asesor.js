// Clasificador bayesiano local de intención. La recomendación siempre se
// resuelve contra el catálogo de la tienda, no con precios generados.
const advisorSamples = {
  estudio: [
    "estudio estudios estudiar clases colegio universidad uni escuela tareas virtuales",
    "office word excel documentos oficina trabajo negocio zoom internet",
    "programar programación navegar videollamadas trabajos escolares",
    "ofimática casa niños escritorio contabilidad ofimatica"
  ],
  gaming: [
    "gaming gamer jugar juegos videojuegos competitivo esports online",
    "valorant fortnite dota lol league legends counter strike cs2 roblox minecraft",
    "gta warzone apex overwatch fc fifa free fire rocket pubg steam jugar juegos fortnite fornite valo",
    "fps juegos jugar gaming full hd 1080p 1440p cyberpunk red dead"
  ],
  rendimiento: [
    "edición editar videos video fotos fotografía contenido youtube premiere davinci",
    "render renderizar blender 3d autocad arquitectura modelado solidworks diseño profesional",
    "photoshop illustrator after effects adobe animación producción música edición",
    "streaming transmitir stream obs directo multitarea alto rendimiento renderizado"
  ],
  grafica: [
    "tarjeta gráfica suelta dedicada separado gpu video placa de video",
    "gráficas tarjetas gpus gráfica tarjeta gráfica",
    "gráfica tarjeta gpu sola"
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
    .replace(/\b(?:rtx|gtx|rx|ryzen(?:\s*[3579]\b)?(?:\s+pro)?|i[3579])[\s-]*\d{3,5}\w*/g,"")
    .replace(/\b\d{3,4}\s*(?:w|watts|mhz|mt\/s)\b/g,"")
    .replace(/\b(?:dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\s+mil\b/g,m=>
      ["dos","tres","cuatro","cinco","seis","siete","ocho","nueve","diez"].indexOf(m.split(" ")[0])+2+"mil")
    .replace(/\b(?:1080|1440|2160)p\b/g,"")
    .replace(/\b(?:[1-9]\d{1,3})\s*(?:gb|hz|fps)\b/g,"");
  const match = clean.match(/\b(\d{1,2}(?:[.,]\d+)?\s*(?:mil|k)|\d{1,2}[., ]\d{3}|\d{3,5})\b/);
  if (!match) return null;
  if (/mil|k/.test(match[1])) return Math.round(parseFloat(match[1].replace(",","."))*1000);
  return Number(match[1].replace(/\D/g,""));
}
function requestType(text) {
  const normalized = slug(text);
  const gpu = normalized.match(/(?:rtx|gtx|rx)-?\d{3,4}(?:-?(?:ti|xt|super))?/)?.[0];
  let family = classify(text);
  const wantsPC = /(?:^|-)(?:pc|computadora|equipo|torre|compu)(?:-|$)/.test(normalized) && !/mi-pc|mi-computadora|solo-la|suelta/.test(normalized);
  if (wantsPC && (family === "grafica" || gpu && !family)) family = "gaming";
  if (!wantsPC && (gpu || /(?:^|-)(?:gpu|grafica|tarjeta-de-video)(?:-|$)/.test(normalized))) family="grafica";
  return {family,gpu,wantsPC};
}
function recommend(text, state) {
  const normalized = slug(text);
  const {family,gpu} = requestType(text);
  const cheaper=/barat|economic|menor|ahorr|menos-plata|mas-comod/.test(normalized);
  const previous=state.subject || state.last?.[0];
  if (family && state.intent!==family) {
    state.gpu=null;
    state.last=null;
  }
  if (family) state.intent = family;
  if (/sin-limite|sin-presupuesto/.test(normalized)) state.limit = null;
  else state.limit = readLimit(text) ?? state.limit;
  if (gpu || cheaper || /cualquier|otra-grafica/.test(normalized)) state.gpu = gpu;
  if (/sin-monitor/.test(normalized)) state.monitor = false;
  else if (/con-monitor|incluye-monitor|y-monitor/.test(normalized)) state.monitor = true;
  if (state.intent === "grafica") state.monitor = false;
  const budgetText = state.limit ? " hasta " + money(state.limit) : "";
  if (!state.intent && !state.limit) return {message:"Cuéntame un poco más. ¿Buscas una PC para estudiar, jugar, editar o mejorar tu equipo actual?"};
  if (!state.intent) return {message:`Genial, tenemos ${money(state.limit)} para empezar. ¿Qué quieres hacer con tu PC? Así puedo elegir dónde conviene invertir.`,choices:["Jugar","Estudiar","Editar videos","Solo una gráfica"]};
  const graphicsOnly = state.intent === "grafica";
  const monitor = state.monitor ? [...pieces.values()].find(item => item.key === "monitor" && tariffs.unit(item.name)) : null;
  const extra = monitor ? tariffs.unit(monitor.name) : 0;
  const available = (graphicsOnly ? [...pieces.values()].filter(it => it.key === "gpu") : computers)
    .filter(item => units(item) !== 0 && priceOf(item) != null &&
      (!state.gpu || fold((item.parts?.gpu || item.name).replace(/ \d+ GB$/,"")) === fold(state.gpu)));
  const kind = {estudio:"Estudio",gaming:"Gaming",rendimiento:"Alto rendimiento"}[state.intent];
  const suitable = available.filter(it => !kind || it.use === kind ||
    (kind === "Estudio" && it.use === "Trabajo de oficina"));
  const downgrade=cheaper && suitable.includes(previous);
  const options = suitable.filter(it => (!state.limit || priceOf(it)+extra <= state.limit) &&
    (!downgrade || priceOf(it)<priceOf(previous)));
  if (!options.length) {
    if (state.limit && !state.gpu && !graphicsOnly && state.intent!=="rendimiento" && (!state.monitor || monitor)) {
      const plan=budgetBuild(state.limit,monitor?{monitor:monitor.name}:{},state.intent==="gaming");
      if (plan && (!downgrade || plan.total<priceOf(previous)+extra)) {
        const gap=plan.total-state.limit;
        state.last=[]; state.subject=null; state.context=[];
        return {message:(gap>0?`Faltan ${money(gap)} para la opción básica de `:"Para ahorrar en la gráfica, te propongo un armado de ")+
          budgetSummary(plan,state.intent==="gaming"),plan:{parts:plan.parts,amount:state.limit,use:kind},
          choices:[state.monitor?"Sin monitor":"¿Y con monitor?","Armar una PC"]};
      }
    }
    const min = suitable.sort((a,b) => priceOf(a)-priceOf(b))[0];
    if (min && cheaper && min===previous) return {message:`${min.name} ya es la opción más económica de esa categoría. ¿Quieres que veamos un armado a medida?`,link:["#contacto/custom","Armar mi PC"]};
    return {message: min ? `No tengo una opción${budgetText} para ese uso. La más económica sale en ${money(priceOf(min)+extra)}${monitor ? " con monitor" : ""}. ¿Ajustamos el presupuesto?`
      : "No veo esa combinación en el catálogo. ¿Te muestro otras opciones o prefieres armarla pieza por pieza?",link:["#contacto/custom","Armar mi PC"]};
  }
  const affordable = downgrade ? /(?:lo|la|el)-mas-(?:barat|economic)/.test(normalized)
    : cheaper || state.intent === "estudio" || !state.limit;
  const sorted = options.sort((a,b) => (affordable ? 1 : -1)*(priceOf(a)-priceOf(b)));
  const best = sorted[0];
  const intro = downgrade
    ? `Con ${best.name} te ahorras ${money(priceOf(previous)-priceOf(best))} frente a ${previous.name}.`
    : `Yo elegiría ${best.name} por ${money(priceOf(best))}.`;
  const purpose = graphicsOnly ? `Tiene ${best.specs[1][1]} de memoria de video. Antes de elegir, revisemos tu fuente y el espacio del case.` :
    state.intent==="estudio" ? "Con los gráficos integrados puedes ahorrar en la tarjeta y dedicar más al resto del equipo." :
    state.intent==="rendimiento" ? `Sus ${best.parts.ram} te dan margen para editar y trabajar con varios programas.` :
    `Para jugar, priorizaría la ${best.parts.gpu} de este armado.`;
  const rest = state.limit-priceOf(best)-extra;
  const margin = state.limit && rest > 0 ? ` Te quedan ${money(rest)} antes del envío.` : "";
  const bundle = monitor ? ` Con ${monitor.name.toLowerCase()} por ${money(extra)}, el conjunto sale en ${money(priceOf(best)+extra)}. Las fichas muestran solo la torre.` : "";
  state.last=sorted.slice(0,2);
  const follow = !state.limit ? " ¿Cuál es tu presupuesto en soles?" : "";
  return {message:`${intro} ${purpose}`+bundle+margin+follow, items:state.last,monitor,build:!graphicsOnly,choices:[
    ...(state.last.length>1 ? ["Compara las dos"] : []),"Algo más barato", graphicsOnly ? "¿Es compatible?" : monitor ? "Sin monitor" : "¿Y con monitor?"
  ]};
}
// Las respuestas se forman con el catálogo y los textos comerciales de NOEXBY.
// No se reenvía el historial ni se usa un generador de respuestas libres.
function createAdvisor() {
  const state = {};
  const panel = element("div","","chat-panel");
  const log = element("div","","conversation");
  log.setAttribute("role","log");
  log.setAttribute("aria-label","Conversación con Nexo");
  const examples = element("div","","suggestions");
  const form = element("form");
  const field = document.createElement("input");
  field.setAttribute("aria-label","Consulta al asesor");
  field.maxLength=360;
  field.autocomplete="off";
  const submit = element("button","Enviar");
  submit.type="submit";
  form.append(field,submit);
  const fallback=["Quiero una PC","Comparar modelos","Envíos y pagos"];
  const handoff=sendLink("","Hablar con la tienda ↗");
  handoff.className="";
  function choices(values) {
    examples.replaceChildren(...values.map(value=>action(value,()=>ask(value))));
    const context=state.subject?.name ? " sobre "+state.subject.name : " para elegir un equipo";
    handoff.href=whatsapp+"?text="+encodeURIComponent("Hola NOEXBY, conversé con Nexo y quisiera asesoría"+context+".");
  }
  function introduction(item,reset) {
    if (reset) {
      photo.clear();
      online.clear();
      for (const key of Object.keys(state)) delete state[key];
      log.replaceChildren();
      field.value="";
    }
    if (item) {
      state.subject=item;
      state.context=[item];
      state.last=[item];
      state.intent=undefined;
      state.gpu=null;
      log.append(element("p",`${reset ? "¡Hola! Soy Nexo, el asesor virtual de NOEXBY. " : ""}Veo que estás mirando ${item.name}. ¿Qué te gustaría saber?`));
      choices(isExtra(item.key) ? ["¿Cuánto cuesta?","Ver periféricos","Ver monitores"] :
        item.key==="gpu" ? ["¿Cuánto cuesta?","¿Qué FPS da?","¿Es compatible?"] :
        item.parts ? ["¿Qué trae?","¿Incluye monitor?","Algo más barato"] : ["¿Es compatible?","¿Qué precio tiene?","Armar una PC"]);
    } else {
      log.append(element("p","¡Hola! Soy Nexo, el asesor de NOEXBY. Dime tu presupuesto o toca «Foto» para buscar modelos en una captura o PCs con colores parecidos."));
      choices(["Estudio S/ 1500","Valorant S/ 2700","Edición S/ 4500","Gráfica S/ 1200","Envíos y pagos"]);
    }
  }
  const ask = text => {
    if (submit.disabled) return;
    if (photo.active()) {
      if (!privateInquiry(text,slug(text)) && !/^(?:hola-)?(?:me-llamo-|mi-nombre-es-)/.test(slug(text))) return photo.send(text);
      photo.clear();
    }
    if (!text.trim()) return;
    if (/^(reiniciar|otra-consulta|empezar-de-nuevo|nueva-consulta)$/.test(slug(text))) {
      introduction(null,true);
      return;
    }
    field.value="";
    field.focus({preventScroll:true});
    reply(text,advisorAnswer(text,state));
  };
  function reply(text,result) {
    const turn = element("p",result.private ? "Mensaje privado omitido" : text,"question");
    log.append(turn,element("p",result.message));
    for (const item of result.items || []) {
      const card=tile(item);
      const live=result.live?.find(row=>row.item===item);
      if(live){
        const price=card.querySelector(".tile-price");
        if(price)price.textContent="Precio en línea: "+money(live.price+(result.liveMonitor?.price||0));
        card.append(element("small",(live.stock==null?"Stock por confirmar":live.stock+" unidades")+
          (result.liveMonitor?" · Incluye monitor de 22″":"")+
          " · La ficha usa la última publicación.","live-stock"));
      }
      log.append(card);
    }
    if (result.link) log.append(anchor(...result.link,"ai-link"));
    if (result.plan) {
      const open=anchor("#contacto/custom","Personalizar este armado →","ai-link");
      open.onclick=()=>{
        drafts.set("custom",result.plan);
        if (location.hash==="#contacto/custom") { model.value="custom"; loadDraft(); }
      };
      log.append(open);
    }
    if (result.part) {
      const use=anchor("#contacto/custom","Usar esta pieza en mi PC →","ai-link");
      use.onclick=event=>{
        if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && !event.button) addToBuild(result.part);
      };
      log.append(use);
    }
    if (result.build) {
      const best = result.items[0];
      const amount=state.limit || "";
      const custom = anchor("#contacto/"+best.id,"Personalizar "+best.name+" →","ai-link");
      if (result.monitor) custom.onclick = () => {
        drafts.set(best.id,{...best,parts:{...best.parts,monitor:result.monitor.name},amount});
      };
      log.append(custom);
    }
    choices(result.choices || fallback);
    log.scrollTop=turn.offsetTop;
  }
  const photo=setupPhoto(form,field,submit,examples,state,reply);
  const online=setupOnlineAdvisor(state,reply);
  form.onsubmit = event => { event.preventDefault(); ask(field.value); };
  const tools=element("div","","chat-tools");
  tools.append(action("Nueva conversación",()=>introduction(null,true)),handoff);
  panel.append(log,examples,photo.preview,form,online.section,tools,element("small","Solo consultas de NOEXBY · Fotos y chat local en tu dispositivo. Inventario en línea mediante n8n/Cloudflare. Precios sin envío."));
  let previousPage;
  return () => {
    const item=searchIndex.find(row=>row.item.url===location.hash)?.item;
    const first=!log.childElementCount;
    if (first || item && previousPage!==location.hash) introduction(item,first);
    previousPage=location.hash;
    showDetail("Nexo","commerce nx-chat",panel);
    byId("detail-title").prepend(brandIcon());
    byId("detail-title").append(element("span","Asesor IA"));
    log.scrollTop=log.scrollHeight;
    if (!mobile.matches) field.focus({preventScroll:true});
  };
}
const openAdvisor=createAdvisor();
byId("ask-ai").replaceChildren(brandIcon(),"Asesor IA");
byId("ask-ai").hidden = false;
byId("ask-ai").onclick = openAdvisor;
