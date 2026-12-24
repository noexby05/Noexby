// Consulta opcional. No enviar el texto del chat, fotos ni datos de contacto.
function setupOnlineAdvisor(state,reply){
  const section=element("details","","nexo-online");
  section.append(element("summary","Consultar inventario en línea"));
  const info=element("p","Servicio en prueba: consulta los equipos y precios guardados por NOEXBY. Solo se envían uso, presupuesto y monitor. Si no hay conexión, el chat local sigue disponible.");
  const form=element("form");
  const use=element("select");
  use.setAttribute("aria-label","Uso de la PC para consulta en línea");
  for(const [value,label] of [["gaming","Jugar"],["estudio","Estudiar y trabajar"],["rendimiento","Edición y alto rendimiento"]])use.add(new Option(label,value));
  const amount=element("input");
  amount.type="number";amount.min="100";amount.max="100000";amount.step="1";amount.required=true;
  amount.placeholder="Presupuesto en soles";
  amount.setAttribute("aria-label","Presupuesto en soles para consulta en línea");
  const monitor=element("select");
  monitor.setAttribute("aria-label","Monitor para consulta en línea");
  monitor.add(new Option("Sin monitor","false"));
  monitor.add(new Option("Con monitor de 22″","true"));
  const send=element("button","Consultar stock");
  send.type="submit";
  const status=element("small","","nexo-status");
  status.setAttribute("role","status");
  form.append(use,amount,monitor,send);
  section.append(info,form,status);
  let job;
  const clear=()=>{
    job?.abort();job=null;send.disabled=false;status.textContent="";
  };
  section.addEventListener("toggle",()=>{
    if(section.open){
      if(["gaming","estudio","rendimiento"].includes(state.intent))use.value=state.intent;
      if(state.limit)amount.value=state.limit;
      monitor.value=String(Boolean(state.monitor));
    }
  });
  form.onsubmit=async event=>{
    event.preventDefault();
    clear();
    let endpoint;
    try{
      endpoint=new URL(shop.nexoEndpoint);
      if(endpoint.protocol!=="https:"||endpoint.username||endpoint.password||endpoint.pathname!=="/api/propuesta"||endpoint.search||endpoint.hash)throw Error();
    }catch{
      status.textContent="La consulta en línea no está configurada. Puedes seguir con Nexo local.";
      return;
    }
    const request={uso:use.value,presupuesto:Number(amount.value),monitor:monitor.value==="true"};
    if(!Number.isInteger(request.presupuesto)||request.presupuesto<100||request.presupuesto>100000)return;
    const task=job=new AbortController();
    const timeout=setTimeout(()=>task.abort(),9000);
    send.disabled=true;
    status.textContent="Consultando el inventario de NOEXBY…";
    try{
      const response=await fetch(endpoint.href,{method:"POST",mode:"cors",credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",
        headers:{"Content-Type":"application/json"},body:JSON.stringify(request),signal:task.signal});
      if(!response.ok)throw Error();
      const raw=await response.text();
      if(raw.length>32000)throw Error();
      const data=JSON.parse(raw);
      if(data.mode!=="prueba-local"||!Array.isArray(data.items)||data.items.length>2)throw Error();
      const items=data.items.map(row=>({
        item:orders.find(pc=>pc.id===row.id),price:row.price,stock:row.stock,
      }));
      if(items.some(row=>!row.item||!Number.isFinite(row.price)||row.price<=0||row.price>100000||
        !(row.stock==null||Number.isInteger(row.stock)&&row.stock>0)))throw Error();
      const screen=data.monitor;
      if(Boolean(screen)!==request.monitor||screen&&(!Number.isFinite(screen.price)||screen.price<0||screen.price>100000))throw Error();
      if(items.some(row=>row.price+(screen?.price||0)>request.presupuesto))throw Error();
      if(job!==task)return;
      state.intent=request.uso;state.limit=request.presupuesto;state.monitor=request.monitor;state.gpu=null;
      if(items.length){state.last=state.context=items.map(row=>row.item);state.subject=items[0].item}
      const message=items.length ? "Consulta de inventario en línea. Estas opciones encajan en tu presupuesto. No reservan stock; confirma el precio final y la entrega." :
        "No encontré una PC disponible de ese uso dentro del monto. Prueba otro presupuesto o consulta un armado a medida.";
      reply(`Inventario en línea · ${money(request.presupuesto)}${request.monitor?" con monitor":""}`,
        {message,items:items.map(row=>row.item),live:items,liveMonitor:screen,
          choices:["Armar una PC","Envíos y pagos"],link:["#contacto/custom","Preparar mi cotización"]});
      status.textContent="✓ Inventario consultado ahora. Las fichas de la web pueden reflejar la última publicación.";
    }catch{
      if(job===task)status.textContent="Sin conexión al inventario en línea. Puedes seguir usando Nexo local; confirma stock y precios por WhatsApp.";
    }finally{
      clearTimeout(timeout);
      if(job===task){job=null;send.disabled=false}
    }
  };
  dialog.addEventListener("close",()=>{if(!dialog.open)clear()});
  return {section,clear};
}
