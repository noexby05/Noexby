// Nexo consulta las mismas fichas, precios y reglas que usa el cotizador.
const advisorParts = [...pieces.values()].filter(item => ["cpu","board","gpu"].includes(item.key) || isGear(item.key));
// Las variantes sin un código de modelo necesitan capacidad, frecuencia o formato.
const variants=[...pieces.values()].filter(item=>!advisorParts.includes(item)).map(item=>({
  item, names:[item.name,tariffs.source(item.name)].filter(Boolean).map(fold)
}));
function variantMatches(query) {
  const text=fold(query);
  const exact=variants.filter(({item,names})=>names.some(name=>text.includes(name)) &&
    (item.name!=="Cerrado" || text.includes("case")));
  if (exact.length) {
    return exact.filter(({item,names})=>!exact.some(other=>other.item.key===item.key && other.item!==item &&
      other.names.some(long=>text.includes(long) && names.some(short=>long.length>short.length && long.includes(short)))))
      .map(row=>row.item);
  }
  const cooler=text.match(/(?:liquida|aio|radiador)(240|360)/);
  const tubes=text.match(/(?:cooler|disipador).*?([46])tubo/);
  const watts=text.match(/(?:^|\D)(550|600|650|750|850)w/);
  const ssd=/ssd|nvme/.test(text) && !text.includes("sata") && text.match(/(256gb|500gb|1tb|1tera)/);
  const ddr=text.match(/ddr([45])/);
  const speed=text.match(/2400|2666|3000|3200|4800|5600/);
  const size=text.match(/2x16|2x8|32gb|16gb/);
  return variants.filter(({item})=>{
    if (item.key==="psu" && watts) return item.name.startsWith(watts[1]) &&
      (watts[1]!=="650" || item.name.includes(text.includes("gold") ? "Gold" : "Bronze"));
    if (item.key==="cooler") return cooler && item.name===`Líquida ${cooler[1]} mm` ||
      tubes && item.name.includes(tubes[1]+" tubos");
    if (item.key==="case") return text.includes("acuario") && item.name==="Acuario / gamer";
    if (item.key==="disk" && ssd) return fold(item.name)==="ssdnvmede"+ssd[1].replace("tera","tb");
    if (item.key==="ram" && ddr && speed && size && item.kit && !item.kit.name) {
      const format={"2x16":"32 GB (2×16)","2x8":"16 GB (2×8)","32gb":"32 GB (2×16)","16gb":"16 GB"}[size[0]];
      return item.kit.ram===`${format} DDR${ddr[1]}` && item.kit.speed.startsWith(speed[0]);
    }
    return false;
  }).map(row=>row.item);
}
function mentionedProducts(query) {
  const words = `-${query.replace(/\b(\d+)-mil\b/g,"$1mil").replace(/\bi([35])-?(\d{5}f)\b/g,"i$1-$2").replace(/(rtx|gtx|rx)-?(\d{3,4})(ti|xt|super)?/g,(_,series,n,suffix)=>
    `${series}-${n}${suffix ? "-"+suffix : ""}`)}-`;
  const matches = [];
  for (const item of [...computers,...advisorParts]) {
    let name = slug(item.name);
    if (item.key==="gpu") name=name.replace(/-\d+-gb$/,"");
    if (isGear(item.key)) name=item.image;
    if (item.key==="cpu") name=name.replace(/^(core-|ryzen-\d-(pro-)?)/,"");
    const start = words.indexOf("-"+name+"-");
    if (start<0) continue;
    // Un monto como «tengo 4500» no identifica por sí solo un Ryzen 5 4500.
    if (item.key==="cpu" && /^\d+$/.test(name) &&
        !/(?:ryzen(?:-[3579])?|procesador|cpu)$/.test(words.slice(0,start)) &&
        (!/compatib|placa|b[456]50m|b450m|precio|cuanto-cuesta/.test(query) ||
          /(?:rtx|gtx|rx|s)$/.test(words.slice(0,start)))) continue;
    if (item.key==="gpu" && /-(?:ti|xt|super)-/.test(words.slice(start+name.length+1,start+name.length+9))) continue;
    matches.push({item,name,start});
  }
  const models=matches.filter(({item,name,start}) => {
    const capacity = words.slice(start+name.length+1).match(/^-(?:de-)?(\d+)-?gb-/)?.[1];
    return item.key!=="gpu" || !capacity || item.name.endsWith(" "+capacity+" GB") ||
      !matches.some(m=>m.name===name && m.item.name.endsWith(" "+capacity+" GB"));
  }).sort((a,b)=>a.start-b.start).map(m=>m.item);
  return [...models,...variantMatches(query)];
}

function compatibility(items,query) {
  const cpu=items.find(i=>i.key==="cpu")?.name || items.find(i=>i.parts)?.parts.cpu;
  const board=items.find(i=>i.key==="board")?.name || items.find(i=>i.parts)?.parts.board;
  const ram=query.match(/ddr-?([45])/)?.[1] || items.find(i=>i.key==="ram")?.name.match(/DDR([45])/)?.[1];
  const platformNames=Object.keys(platforms);
  if (cpu || board) {
    const fits=platformNames.filter(name=>(!cpu || platforms[name].cpus.includes(cpu)) &&
      (!board || platforms[name].boards.includes(board)));
    if (!fits.length || cpu && board && !supportsBoard(cpu,board)) {
      return `No te recomiendo juntar ${cpu} con ${board}. En el cotizador no forman una combinación compatible. ¿Buscamos otra placa para ese procesador?`;
    }
    const memory=[...new Set(fits.map(key=>platforms[key].memory))];
    if (ram && !memory.includes("DDR"+ram)) return `La plataforma de ${cpu || board} usa ${memory.join(" o ")}. Una memoria DDR${ram} no encaja en esa placa.`;
    if (cpu && board) return `${cpu} y ${board} coinciden en ${fits[0].replace(/ DDR[45]$/,"")}. La memoria debe ser ${memory.join(" o ")} según la versión de placa. Antes del armado revisamos el modelo exacto y la BIOS.`;
    const examples=cpu ? platforms[fits[0]].boards.filter(b=>supportsBoard(cpu,b)) : platforms[fits[0]].cpus.filter(c=>supportsBoard(c,board));
    const options=examples.slice(0,2).join(" o ");
    return `${cpu || board} usa ${fits[0].replace(/ DDR[45]$/,"")} y admite ${memory.join(" o ")} según la placa. Como punto de partida miraría ${options}. ¿Ya tienes otra pieza que quieras aprovechar?`;
  }
  const gpu=items.find(i=>i.key==="gpu");
  if (gpu) {
    const example=orders.find(pc=>pc.parts.gpu===gpu.name);
    const reference=example ? `En ${example.name}, combinamos esa gráfica con una fuente de ${example.parts.psu}. ` : "";
    return `${reference}Para revisar si la ${gpu.name} encaja en tu PC, ¿qué fuente y case tienes? Hay que comprobar potencia, conectores y espacio disponible.`;
  }
  return "Pásame los modelos de tu procesador y placa madre. Por ejemplo: Ryzen 5 5600 y B550M. También puedo revisar qué generación de RAM necesitas.";
}

function compareAdvice(items) {
  const [a,b]=items;
  if (!b) return {message:"¿Qué dos modelos comparamos? Por ejemplo, RX 6600 y RTX 4060."};
  const gap=priceOf(a)!=null && priceOf(b)!=null ? priceOf(a)-priceOf(b) : null;
  let answer=gap===null ? `${a.name} y ${b.name}.` : gap===0 ? "Las dos cuestan lo mismo." :
    `${gap>0 ? b.name : a.name} te ahorra ${money(Math.abs(gap))} frente a ${gap>0 ? a.name : b.name}.`;
  if (a.parts && b.parts) {
    const diffs=["cpu","gpu","ram","disk","board"].filter(k=>a.parts[k]!==b.parts[k]);
    if (diffs.length) answer+=` La diferencia está en ${diffs.slice(0,2).map(k=>`${a.parts[k]} frente a ${b.parts[k]}`).join(" y ")}.`;
  }
  const values=items.slice(0,2).map(item=>gpuScores[item.parts?.gpu || item.name]);
  if (values.every(Boolean)) answer+=` En las pruebas de referencia a 1080p en ultra, ${a.name} registra ${values[0][1]} FPS y ${b.name}, ${values[1][1]} FPS. El resultado depende del juego y de tu equipo.`;
  else if (a.specs[0] && b.specs[0] && !a.parts && !b.parts) answer+=` ${a.name}: ${a.specs[0][1]}. ${b.name}: ${b.specs[0][1]}.`;
  return {message:answer,items:[a,b],choices:["La primera","La segunda","Otra consulta"]};
}

function productAdvice(item,query) {
  const count=units(item);
  const part=!item.parts && item.key!=="gpu";
  const price=priceOf(item);
  const info=price==null ? `El precio de ${item.name} está por confirmar.` :
    price===0 ? `${item.name} se incluye sin costo adicional si es compatible.` :
    `${item.name} sale en ${money(price)}${part ? " dentro del armado" : " sin contar el envío"}. Es un precio referencial.`;
  const stock=count===0 ? " Está agotado por ahora." : count!=null ? ` Quedan ${count} unidades.` :
    " Para confirmar disponibilidad te paso con la tienda.";
  const detail=item.parts ? `Viene con ${item.parts.cpu}, ${item.parts.ram}, ${item.parts.disk} y ${item.parts.gpu}.` :
    item.key==="gpu" ? `Tiene ${item.specs[1][1]} de memoria de video. Puedes pedirla sola o con una PC.` :
    item.specs.slice(0,2).map(([key,value])=>`${key}: ${value}`).join(" · ")+".";
  return {
    message:info+" "+detail+(part ? " Solo lo ofrecemos como parte de una PC." :
      /stock|hay|disponib|tien/.test(query) || count===0 ? stock : ""),
    items:[item],build:Boolean(item.parts),
    choices:isExtra(item.key) ? ["Ver monitores","Ver periféricos","Armar una PC"] :
      item.key==="gpu" ? ["¿Qué FPS da?","¿Es compatible?","¿Hay stock?"] :
      item.parts ? ["¿Incluye monitor?","Algo más barato","¿Cómo la compro?"] : ["¿Es compatible?","Armar una PC"]
  };
}
// Se comprueba antes de interpretar cifras como presupuestos o modelos.
function privateInquiry(text,q) {
  const contact = /[^\s@]+@[^\s@]+|\b\d{8,}\b|(?:^|\D)(?:\+?51[ .-]*)?9(?:[ .-]*\d){8}\b/.test(text);
  const personal = /(?:^|-)(?:dni|ruc-personal|pasaporte|contrasena|clave|apellidos?|edad|cumpleanos|familia|privad[oa]s?|personales?|confidencial(?:es)?|empleados?|propietari[oa]s?|duen[oa]s?|fundador(?:a|es)?|gerente|ceo|titular|owner)(?:-|$)/.test(q);
  const identity = /(?:mis|tus|sus)-datos|(?:datos|domicilio|telefono|direccion)-(?:de|del)-(?:los-|un-)?(?:clientes?|vendedor|usuario)|quien-esta-detras|como-(?:me-|se-)llama|donde-vive|mi-(?:direccion|domicilio|dni|correo|telefono|celular|whatsapp|numero)|nombre-(?:real|completo)|cuenta-bancaria/.test(q);
  return contact || personal || identity;
}
function advisorAnswer(text,state) {
  let q=slug(text.replaceAll("×","x"));
  if (privateInquiry(text,q)) {
    return {private:true,message:"Por privacidad, no comparto datos personales. Puedo ayudarte con el catálogo, los precios y la atención comercial de NOEXBY.",
      choices:["Sobre NOEXBY","Ver gráficas","Envíos y pagos"]};
  }
  if (/^(?:hola-)?(?:me-llamo-|mi-nombre-es-)/.test(q))
    return {private:true,message:"¡Mucho gusto! Para ayudarte a elegir una PC solo necesito saber para qué la usarás y tu presupuesto."};
  if (state.offerMonitor && /^(si|claro|dale|por-favor|ok)(-por-favor|-gracias)?$/.test(q)) q="con-monitor";
  state.offerMonitor=false;
  const says = (message,choices,link) => ({message,choices,link});
  if (/sobre-noexby|quienes-son|que-es-noexby|quien-es-noexby|a-que-se-dedican|datos-de-(?:la-empresa|noexby)|que-venden/.test(q))
    return says("NOEXBY es una tienda peruana de PCs armadas, equipos a medida y tarjetas gráficas. Te ayudamos a elegir según tus juegos, programas y presupuesto.",
      ["Quiero una PC","Ver gráficas","Envíos y pagos"],["#nosotros","Conoce NOEXBY"]);
  if (q==="ver-graficas") {
    state.intent="grafica";
    state.gpu=null;
    return says("Tenemos gráficas AMD Radeon y NVIDIA GeForce. ¿Qué presupuesto tienes en soles?",
      ["Gráfica S/ 500","Gráfica S/ 1000","Gráfica S/ 1500"],["#componentes/graficas","Ver todas las gráficas"]);
  }
  const matches=mentionedProducts(q);
  const selection=/^(?:la-|el-)?(?:segund[oa]|opcion-2)$/.test(q) ? 1 :
    /^(?:la-|el-)?(?:primer[oa]?|opcion-1)$/.test(q) ? 0 : -1;
  const chosen=matches[0] || state.last?.[selection] || state.subject;
  const limit=readLimit(text);
  const related=[...new Set([...matches,chosen,state.subject,...(state.context || [])].filter(Boolean))];
  if (matches.length) state.context=related.slice(0,3);
  if (matches.length || selection>=0) state.subject=chosen;
  const hello=/^(hola+|holi|buenas|buenos-dias|buenas-tardes|buenas-noches|que-tal|hey|ola|como-estas)(-nexo|-mano|-bro|-que-tal|-buenas|-como-estas)*$/.test(q);
  if (hello) return says(chosen ? `¡Hola! ¿Qué te gustaría saber de ${chosen.name}?` :
    "¡Hola! Qué gusto tenerte por aquí. ¿Vienes por tu primera PC o quieres mejorar la que tienes?");
  if (/^(tengo-(?:una-)?(?:consulta|duda|pregunta)|ayuda|ayudame|me-ayudas|puedo-preguntar|necesito-ayuda)/.test(q) && q.split("-").length<6)
    return says("¡Claro! Cuéntame qué necesitas. Si es tu primera PC, basta con decirme para qué la vas a usar.");
  if (/mi-primera-pc|no-se-por-donde|no-se-de-(?:pc|computadoras)|soy-nuevo/.test(q) && !limit)
    return says("Vamos paso a paso. Primero dime qué quieres hacer con la PC y después vemos cuánto gastar. ¿Qué vas a usar más?",["Clases y oficina","Juegos","Edición de video"]);
  if (/^(?:quiero-|puedo-|como-)?(?:mejorar|actualizar|potenciar)-(?:mi-|la-)?(?:pc|equipo|computadora|compu)$/.test(q))
    return says("¡Claro! ¿Qué te gustaría mejorar? Si me dices qué procesador, gráfica y memoria tienes, podemos ver por dónde empezar.",["Jugar con más FPS","¿Qué es la RAM?","¿Para qué sirve un SSD?"]);
  if (/^(?:muchas-)?(?:gracias|gracia|genial|bacan|chevere|perfecto|listo|ok|dale|chao|adios)(?:-.*)?$/.test(q) && q.split("-").length<4)
    return says("¡De nada! Si te quedó alguna duda, aquí estoy. También puedo ayudarte a comparar dos modelos.");
  if (/quien-eres|eres-(?:un-)?(?:bot|humano|ia)|como-te-llamas|que-puedes-hacer/.test(q))
    return says("Soy Nexo, el asesor virtual de NOEXBY. Puedo comparar equipos y revisar componentes según tu presupuesto. Usa «Foto» para buscar modelos en una captura o PCs con colores parecidos a tu referencia.");
  if (/adjuntar|subir-foto|pasar.*foto|enviar.*imagen|foto-de-referencia/.test(q))
    return says("Toca «Foto» para elegir una captura o tomar una foto. Recorta la etiqueta para que se lea el modelo o elige «PC por colores». Evita incluir datos personales. La imagen se analiza en tu dispositivo.");
  if (/donde-estan|direccion|ubicacion|(?:tienda|local)-fisic|donde-quedan|donde-se-encuentran|horario|a-que-hora|donde-los-encuentro/.test(q))
    return says("NOEXBY atiende en Perú. Para coordinar el horario y el punto de entrega, toca «Hablar con la tienda».");
  if (/whatsapp|telefono|contacto|humano|persona-real|vendedor|numero-de|asesor-real/.test(q))
    return says("Toca «Hablar con la tienda» para abrir el WhatsApp comercial de NOEXBY. Ahí puedes confirmar precios, stock y entregas.");
  if (/envios-y-pagos|pagos-y-envios/.test(q)) return says(`${byId("shipping-info").textContent} ${byId("pay-info").textContent}`,["¿Qué garantía tiene?","Consultar por WhatsApp"]);
  if (/envio|envian|mandan|entrega|provincia|delivery|despacho|recojo/.test(q))
    return says(shop.envios || "Pásale tu distrito o provincia a la tienda por WhatsApp para confirmar cobertura, costo y fecha de entrega.",["Consultar por WhatsApp","Formas de pago"]);
  if (/garantia|devolucion|soporte|reclamo/.test(q)) return says(shop.garantia || "La garantía depende de cada pieza. Antes de comprar, pide el plazo y la cobertura por escrito. Si ya compraste, indícanos por WhatsApp el equipo y la fecha para revisar tu caso.");
  if (/pagar|pagos?|yape|plin|transferencia|cuotas|tarjeta-de-credito/.test(q))
    return says(shop.pagos.length ? `Puedes pagar con ${shop.pagos.join(", ")}. Confirma los datos con la tienda antes del abono.` : "Coordinamos el pago contigo por WhatsApp. Si prefieres Yape, Plin, tarjeta o transferencia, pregúntanos si está disponible antes de abonar.");
  if (/promo|regal|gratis|oferta|descuento/.test(q)) return says("Cada PC incluye un combo de teclado y mouse de regalo. Los modelos ATTACK SHARK, AULA y AJAZZ se cotizan aparte.",["Ver periféricos","Quiero una PC gamer","Quiero estudiar"]);
  if (!matches.length && /periferic|teclado|mouse|raton|(?:at+ack-?)?shark|aula|ajazz/.test(q)) {
    const keyboard=/teclado|aula|ajazz/.test(q);
    const mouse=/mouse|raton|shark/.test(q);
    const items=advisorParts.filter(i=>isGear(i.key) && (keyboard===mouse || i.key===(keyboard ? "keyboard" : "mouse")));
    state.last=items;
    state.subject=items[0];
    return {message:"Puedes añadir estos modelos a tu PC en el cotizador. Se cotizan aparte del combo de regalo.",items,
      choices:items.map(i=>i.name),link:["#componentes/perifericos","Ver teclados y mouse"]};
  }
  if (!matches.length && (/monitores|pantallas|ver-monitor|precio-del-monitor|monitor-de-\d/.test(q) || /^(?:un-)?monitor$/.test(q))) {
    const options=monitors.filter(i=>!/\b(?:22|24|27)\b/.test(q) || q.includes(i.name.match(/\d+/)[0]));
    return {message:"Estos son los monitores disponibles para cotizar dentro de tu armado. Elige el tamaño y la frecuencia en «Monitor».",
      items:options,link:["#componentes/monitores","Ver todos los monitores"]};
  }
  if (/ssd|disco/.test(q) && /nuevo|usado|estado|segunda/.test(q) && (!matches.length || /usado|estado|segunda/.test(q)))
    return says("Todos los SSD del cotizador son nuevos. Puedes elegir el tipo y la capacidad en Almacenamiento.",null,["#contacto","Ir al cotizador"]);
  if (/pdf|descarg|imprimir/.test(q)) return says("En el cotizador, elige una PC y pulsa «Descargar PDF». Para varios equipos, agrégalos al carrito y descarga una sola cotización. Los datos del cliente son opcionales.",null,["#contacto","Ir al cotizador"]);
  if (/como-(?:la-|lo-|se-|puedo-)?(?:compro|comprar|pido|pedir|cotizo|cotizar)|hacer-(?:un-)?pedido|carrito/.test(q))
    return says("Añade el equipo al carrito y elige «Enviar pedido por WhatsApp». Ahí confirmamos stock, precio y envío antes de que pagues.",null,chosen?.url ? [chosen.url,"Ver "+chosen.name] : ["#pcs","Ver las PCs"]);
  if (/compatib|le-hace|funciona-con|sirve-con|soporta|le-entra|que-fuente|cuantos-watts|que-placa|que-memoria|que-ram/.test(q) ||
      matches.length && state.waitingForParts && ["board","cpu"].includes(chosen.key) && !/precio|cuanto|stock/.test(q)) {
    state.waitingForParts=true;
    return says(compatibility(related,q),["Armar una PC","Hablar con un asesor real"],["#contacto/custom","Revisar en el cotizador"]);
  }
  state.waitingForParts=false;
  if (/ddr-?4/.test(q) && /ddr-?5/.test(q))
    return says("DDR5 ofrece más ancho de banda, pero no entra en una ranura DDR4. Si ya tienes placa, dime el modelo y revisamos qué tipo de RAM admite. Para una PC nueva, vale la pena comparar el costo del conjunto.");
  if (matches.length>1 && matches[0].key===matches[1].key || /compar|diferencia|cual-(?:de-las-dos-)?(?:es-mejor|conviene)|-vs-/.test(q)) {
    const pair=matches.length>1 ? matches : matches.length && related.length>1 ? related : state.last || [];
    if (pair.length>1) state.last=pair.slice(0,2);
    return compareAdvice(pair);
  }
  if (/(?:fps|cuadros-por-segundo|rendimiento-en|corre-|me-corre|como-va-en|sirve-para-jugar)/.test(q) && chosen) {
    const gpu=chosen.parts?.gpu || chosen.name;
    const scores=gpuScores[gpu];
    return says(scores ? `Para ${gpu}, Tom’s Hardware obtuvo ${scores[0]} FPS en calidad media y ${scores[1]} en ultra a 1080p, en una prueba de 8 juegos. Es una referencia de la gráfica, no una medición de un juego específico en esa PC.` :
      `No tengo una prueba verificada para ${gpu}. Cuéntanos qué juego, resolución y calidad quieres para revisar el caso con la tienda.`,
      ["¿Cuánto cuesta?","¿Hay stock?"],scores ? [chosen.url,"Ver la prueba y su fuente"] : null);
  }
  if (chosen?.parts && /(?:incluye|viene-con|trae|tiene)-.*monitor/.test(q)) {
    state.offerMonitor=!chosen.parts.monitor;
    return says(chosen.parts.monitor ? `Sí, incluye ${chosen.parts.monitor}.` : "La torre viene sin monitor. ¿Quieres que sume uno al presupuesto?",["Con monitor","Sin monitor"]);
  }
  if (chosen?.parts && !limit && /(?:con|sin)-monitor/.test(q) && !classify(text)) {
    const wantsMonitor=q.includes("con-monitor");
    const monitor=wantsMonitor ? [...pieces.values()].find(p=>p.key==="monitor" && tariffs.unit(p.name)) : null;
    state.monitor=Boolean(monitor);
    const price=priceOf(chosen);
    if (!price || wantsMonitor && !monitor)
      return says("Tendría que confirmar el precio del conjunto con la tienda. Puedes elegir la pantalla desde el cotizador.",null,["#contacto/"+chosen.id,"Elegir monitor"]);
    const sum=price+(monitor ? tariffs.unit(monitor.name) : 0);
    const margin=state.limit && sum>state.limit ? ` Te pasas por ${money(sum-state.limit)}. ¿Miramos una torre más económica?` : "";
    return {message:monitor ? `Con un ${monitor.name.toLowerCase()} por ${money(tariffs.unit(monitor.name))}, ${chosen.name} queda en ${money(sum)} antes del envío.${margin}` : `Sin monitor, ${chosen.name} sale en ${money(sum)} antes del envío.`,
      items:[chosen],monitor,build:true,choices:["Algo más barato",monitor ? "Sin monitor" : "Con monitor","¿Cómo la compro?"]};
  }
  if (/que-es|para-que-sirve|que-significa/.test(q)) {
    const explanations=[
      [/ram|ddr/,"La RAM es la memoria de trabajo. Para estudiar o jugar empezaría con 16 GB. Si editas video o trabajas con proyectos pesados, miraría 32 GB. La placa determina si necesitas DDR4 o DDR5."],
      [/ssd|nvme|disco/,"El SSD guarda Windows, tus archivos y tus juegos. Un NVMe usa la conexión PCIe. Con varios juegos grandes, escogería 1 TB en vez de 500 GB."],
      [/grafica|gpu|tarjeta-de-video/,"La gráfica se encarga de dibujar las imágenes. Para documentos suelen bastar los gráficos integrados; para juegos exigentes conviene una dedicada. ¿Qué te gustaría jugar?"],
      [/procesador|cpu/,"El procesador ejecuta los programas. Para escogerlo importa qué haces con la PC y si necesitas gráficos integrados. ¿La usarás para jugar o para trabajar?"],
      [/fps/,"Son los cuadros que muestra un juego por segundo. Cuantos más tengas, más fluido se ve el movimiento. Dime qué gráfica estás mirando y reviso si tengo pruebas."]
    ];
    const found=explanations.find(([pattern])=>pattern.test(q));
    if (found) return says(found[1]);
  }
  const {family,gpu,wantsPC}=requestType(text);
  const asksBuild=wantsPC && !chosen?.parts && gpu;
  if (chosen && !asksBuild && (matches.length || selection>=0 || !limit && /precio|cuanto-(?:cuesta|vale|sale|esta)|stock|disponib|detalles|especificaciones|que-trae|que-tiene|cuentame-mas/.test(q))) {
    if (matches.length) state.last=[chosen];
    if (matches.length || selection>=0) {
      state.intent=chosen.parts ? chosen.card?.dataset.family || (chosen.use==="Gaming" ? "gaming" : "estudio") :
        chosen.key==="gpu" ? "grafica" : null;
      state.gpu=null;
    }
    return productAdvice(chosen,q);
  }
  if (!chosen && !matches.length && !limit && /precio|stock|disponib|cuanto-cuesta/.test(q))
    return says("¿De qué equipo o tarjeta quieres saber el precio? Dime el modelo, por ejemplo RX 6600 o Gaming 3.");
  if ((wantsPC || /personalizar|a-medida/.test(q)) && !limit && !family && !/barat|economic|monitor/.test(q))
    return says("Podemos partir de una PC del catálogo o elegir las piezas desde cero. ¿Qué programas o juegos usas y cuánto piensas gastar?",["Jugar","Estudiar","Editar videos"],["#contacto/custom","Abrir el cotizador"]);
  if (family && !limit && !state.limit && !/barat|economic|monitor/.test(q)) {
    state.intent=family;
    state.gpu=gpu;
    const purpose={estudio:"una PC para estudiar o trabajar",gaming:"una PC para jugar",rendimiento:"un equipo para edición y diseño",grafica:"la gráfica"}[state.intent];
    return says(`Perfecto. ¿Cuánto te gustaría gastar en ${purpose}?`,["S/ 1500","S/ 2500","S/ 3500","S/ 5000"]);
  }
  if (chosen && /monitor|barat|economic|menos-plata/.test(q) && !state.intent) {
    state.intent=chosen.parts ? chosen.card?.dataset.family || (chosen.use==="Gaming" ? "gaming" : "estudio") : "grafica";
    state.limit=priceOf(chosen);
    state.last=[chosen];
  }
  if (limit || family || /presupuesto|monitor|mas-barat|sin-limite|barat|economica|recomiend|mas-potente/.test(q)) {
    const result=recommend(text,state);
    if (result.items?.length) {
      state.subject=result.items[0];
      state.context=[state.subject];
    }
    return result;
  }
  return says("Puedo ayudarte con productos y compras en NOEXBY. ¿Quieres revisar un modelo, comparar precios o consultar por un pedido?",
    ["Sobre NOEXBY","Comparar modelos","Envíos y pagos"]);
}
