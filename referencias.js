// El texto de una foto solo se usa para buscar referencias del catálogo. Nunca
// se interpreta como consulta, presupuesto, instrucción ni información de contacto.
function photoModels(text) {
  const items=new Set();
  for (const line of text.split(/\r?\n/).slice(0,80)) {
    const words=slug(line.replace(/×/g,"x"));
    if (!words) continue;
    for (const item of mentionedProducts(words)) {
      if (item.key==="cpu" && /^\d+$/.test(item.name.split(" ").at(-1)) && !/ryzen|cpu|procesador/.test(words)) continue;
      if (item.key==="mouse" && !/shark|mouse/.test(words)) continue;
      if (item.key==="gpu") {
        const vram=words.match(/(?:rtx|gtx|rx)-?\d+(?:-?(?:ti|xt|super|2048sp))?-(\d+)-?gb/)?.[1];
        if (vram && !item.name.endsWith(` ${vram} GB`)) continue;
      }
      items.add(item);
    }
    if (items.size>=6) break;
  }
  return [...items].slice(0,6);
}

// Comparación visual aproximada con las propias fotos de la vitrina.
// El histograma separa tonos de iluminación y zonas blancas, grises o negras.
function colorProfile(image) {
  const sample=element("canvas");
  sample.width=sample.height=48;
  const ctx=sample.getContext("2d");
  ctx.drawImage(image,0,0,48,48);
  const pixels=ctx.getImageData(0,0,48,48).data;
  const bins=new Float32Array(15);
  let weight=0;
  for (let i=0;i<pixels.length;i+=4) {
    const r=pixels[i], g=pixels[i+1], b=pixels[i+2];
    const high=Math.max(r,g,b), delta=high-Math.min(r,g,b);
    if (pixels[i+3]<128 || high<24) continue;
    let bin=high>185 ? 14 : high>85 ? 13 : 12;
    if (delta>32 && delta>high*.24) {
      const hue=high===r ? (g-b)/delta : high===g ? 2+(b-r)/delta : 4+(r-g)/delta;
      bin=(Math.round(hue*2)+12)%12;
    }
    const contribution=bin<12 ? 1+delta/60 : .6;
    bins[bin]+=contribution;
    weight+=contribution;
  }
  return bins.map(n=>n/(weight || 1));
}
async function similarPCs(photo,limit,signal) {
  const colors=colorProfile(photo);
  const ranked=[];
  for (const pc of orders) {
    if (signal.aborted) return [];
    if (units(pc)===0 || limit && (!priceOf(pc) || priceOf(pc)>limit)) continue;
    // Las tarjetas fuera del área visible esperan al desplazamiento con loading=lazy.
    const sample=new Image();
    sample.src=pc.photo.src;
    try { await sample.decode(); } catch { continue; }
    const palette=colorProfile(sample);
    const score=colors.reduce((s,c,i)=>s+Math.min(c,palette[i]),0);
    if (score>0) ranked.push({pc,score});
  }
  return ranked.sort((a,b)=>b.score-a.score).slice(0,2).map(row=>row.pc);
}
function readPhoto(canvas,signal) {
  return new Promise((resolve,reject)=>{
    const worker=new Worker("assets/ocr/lector.js");
    const timeout=setTimeout(fail,45000);
    function stop() {
      worker.terminate();
      clearTimeout(timeout);
      signal.removeEventListener("abort",fail);
    }
    function fail() { stop(); reject(Error("Lectura cancelada")); }
    signal.addEventListener("abort",fail,{once:true});
    worker.onerror=fail;
    worker.onmessage=({data})=>{
      stop();
      if (data.error) return fail();
      resolve(photoModels(data.text));
    };
    canvas.toBlob(async blob=>{
      if (!blob) return fail();
      const bytes=await blob.arrayBuffer();
      if (!signal.aborted) worker.postMessage(bytes,[bytes]);
    },"image/png");
  });
}
function photoAdvice(items,visual,caption,state) {
  if (!items.length) return {message:visual ?
    "No encontré una PC para esa referencia y presupuesto. Prueba otra foto de la torre o ajusta el monto." :
    "No pude leer un modelo del catálogo. Prueba una foto más cercana de la etiqueta, escribe el modelo o elige «PC por colores» si buscas un estilo parecido.",
    choices:["Ver gráficas","Quiero una PC","Ver monitores"]};
  const first=items[0];
  state.last=state.context=items;
  state.subject=first;
  state.intent=first.card?.dataset.family || (first.key==="gpu" ? "grafica" : null);
  state.gpu=null;
  state.offerMonitor=state.waitingForParts=false;
  const limit=readLimit(caption);
  if (limit) state.limit=limit;
  if (visual) return {message:"Estas son las opciones más cercanas por color. Confirma el case y la iluminación al cotizar.",
    items,build:true,choices:items.length===2 ? ["La primera","Compara las dos","¿Incluye monitor?"] : ["¿Qué trae?","¿Incluye monitor?"]};
  const q=slug(caption);
  const confirmation="Encontré posibles coincidencias en NOEXBY. Confirma el modelo en la ficha antes de cotizar. ";
  if (/compatib|funciona-con|le-hace|sirve-con/.test(q)) {
    return {message:confirmation+compatibility([...items,...mentionedProducts(q)],q),items,link:["#contacto/custom","Revisar en el cotizador"]};
  }
  if (items.length===1) {
    if (/fps|cuadros-por-segundo/.test(q)) {
      const answer=advisorAnswer(caption,state);
      return {...answer,message:`Posible coincidencia: ${first.name}. `+answer.message,items};
    }
    const result=productAdvice(first,q);
    return {...result,message:"Posible coincidencia de la foto: "+result.message,part:first.parts ? null : first};
  }
  const same=items.length===2 && first.key===items[1].key;
  if (same && /compara|diferencia/.test(q)) {
    const result=compareAdvice(items);
    return {...result,message:confirmation+result.message};
  }
  return {message:confirmation+(same ? "¿Cuál de las dos te interesa?" : "Puedes revisar cada pieza y añadirla a tu PC."),
    items,choices:same ? ["La primera","La segunda","Compara las dos"] : ["¿Son compatibles?","Armar una PC"],
    link:["#contacto/custom","Abrir cotizador"]};
}

function setupPhoto(form,field,submit,examples,state,reply) {
  const file=element("input");
  file.type="file";
  file.accept="image/*";
  file.hidden=true;
  const attach=action("Foto",()=>file.click(),"photo-button");
  attach.prepend(icon("camera"));
  attach.setAttribute("aria-label","Adjuntar foto de referencia");
  const preview=element("div","","photo-preview");
  const mode=element("select");
  mode.setAttribute("aria-label","Cómo usar la referencia");
  mode.add(new Option("Leer modelos","models"));
  mode.add(new Option("PC por colores","colors"));
  const status=element("small");
  status.setAttribute("role","status");
  const remove=action("Quitar",clear);
  const canvas=element("canvas");
  canvas.setAttribute("aria-label","Vista previa de la referencia");
  const options=element("div");
  options.append(mode,status);
  preview.append(canvas,options,remove);
  form.prepend(attach);
  form.append(file);
  let job;
  function busy(on) {
    field.disabled=submit.disabled=attach.disabled=mode.disabled=on;
    remove.textContent=on ? "Cancelar" : "Quitar";
  }
  function clear() {
    job?.abort();
    job=null;
    canvas.width=canvas.height=0;
    file.value="";
    field.placeholder="Ej. Fortnite con 2800 soles";
    preview.hidden=true;
    examples.hidden=false;
    busy(false);
  }
  function error(message) {
    clear();
    preview.hidden=false;
    canvas.hidden=mode.hidden=true;
    status.textContent=message;
  }
  async function prepare(image) {
    clear();
    if (!image) return;
    if (!/^image\/(png|jpeg|webp|heic|heif)$/i.test(image.type) || image.size>12*1024*1024) {
      return error("Elige una imagen JPG, PNG o WebP de hasta 12 MB.");
    }
    const task=job=new AbortController();
    const url=URL.createObjectURL(image);
    const source=new Image();
    source.src=url;
    busy(true);
    try {
      await source.decode();
      if (task.signal.aborted) return;
      const w=source.naturalWidth, h=source.naturalHeight;
      if (!w || !h || w*h>50000000) throw Error();
      const scale=Math.min(1.6,1536/Math.max(w,h));
      canvas.width=Math.max(1,Math.round(w*scale));
      canvas.height=Math.max(1,Math.round(h*scale));
      const ctx=canvas.getContext("2d",{alpha:false});
      ctx.fillStyle="#fff";
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(source,0,0,canvas.width,canvas.height);
      preview.hidden=canvas.hidden=mode.hidden=false;
      examples.hidden=true;
      field.placeholder="Pregunta opcional";
      mode.value="models";
      status.textContent="Se analiza aquí. Evita datos personales.";
      busy(false);
    } catch {
      if (!task.signal.aborted) error("No pude abrir la foto. Prueba con una captura en JPG o PNG.");
    } finally {
      URL.revokeObjectURL(url);
      source.removeAttribute("src");
    }
  }
  file.onchange=()=>prepare(file.files[0]);
  form.addEventListener("paste",event=>{
    const image=event.clipboardData?.files[0];
    if (image && !submit.disabled) { event.preventDefault(); prepare(image); }
  });
  dialog.addEventListener("close",()=>{if (!dialog.open) clear();});
  clear();
  async function send(text) {
    const {signal}=job;
    const visual=mode.value==="colors";
    busy(true);
    status.textContent=visual ? "Comparando colores…" : "Leyendo la foto en tu equipo…";
    try {
      const items=visual ? await similarPCs(canvas,readLimit(text),signal) : await readPhoto(canvas,signal);
      if (signal.aborted) return;
      const result=photoAdvice(items,visual,text,state);
      clear();
      field.value="";
      reply(visual ? "Foto · PC por colores" : "Foto · Leer modelos",result);
    } catch {
      if (!signal.aborted) error("No pude iniciar la lectura. Revisa tu conexión o escribe el modelo para buscarlo.");
    }
  }
  return {preview,clear,send,active:()=>Boolean(job)};
}
