// Los datos del cliente solo existen en el formulario y en su copia del PDF.
const clientFields = [
  ["nombre","Nombre o razón social","text",64], ["correo","Correo","email",72],
  ["documento","DNI / RUC","text",16], ["direccion","Dirección","text",90],
  ["telefono","Teléfono","tel",25], ["referencia","Referencia","text",70]
];
function quoteCustomer(lines,fromCart=false) {
  const form = element("form","","client-form");
  form.autocomplete = "off";
  form.append(element("small",summaryOf(lines)),
    element("p","Todos los datos son opcionales. Solo aparecerán en tu PDF. Puedes descargarlo sin completar los campos."));
  for (const [key,label,type,max] of clientFields) {
    const field = element("label",label);
    const input = document.createElement("input");
    input.name=key;
    input.maxLength=max;
    input.type=type;
    if (key==="documento") input.inputMode="numeric";
    field.append(input);
    form.append(field);
  }
  const save = element("button","Descargar PDF","button primary");
  save.type="submit";
  form.append(save,action(fromCart ? "Volver al carrito" : "Volver al cotizador",fromCart ? openCart : () => dialog.close(),"continue"));
  form.onsubmit = async event => {
    event.preventDefault();
    save.disabled=true;
    const done=await downloadPDF(lines,Object.fromEntries(new FormData(form)));
    save.disabled=false;
    if (done && form.isConnected) dialog.close();
  };
  showDetail("Tu cotización","commerce",form);
}

function makeQuotePDF(lines,customer) {
  const pdf = new window.jspdf.jsPDF({unit:"mm",format:"a4",compress:true,putOnlyUsedFonts:true});
  const now = new Date();
  const format = new Intl.DateTimeFormat("es-PE",{timeZone:"America/Lima",day:"2-digit",month:"2-digit",year:"numeric"});
  const date = format.format(now);
  const expires = format.format(new Date(now.getTime()+shop.validez*86400000));
  // Referencia local, no es una serie fiscal ni una secuencia compartida.
  const number = String(crypto.getRandomValues(new Uint32Array(1))[0]%100000000).padStart(8,"0");
  pdf.setProperties({title:"Cotización NOEXBY "+number,author:"NOEXBY PC"});
  const ink="#10182f", night="#050a14", violet="#5721ba", white="#ffffff";
  const aqua="#55e8f9", mint="#4af6bf", line="#d4ddea", light="#f3f6fc";
  const soles = value => value==null ? "A cotizar" : "S/ "+value.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  const clean = s => String(s ?? "").replace(/″/g,'"').replace(/[–—]/g,"-").replace(/[^\x20-\xff]/g," ").trim();
  const font = (size,bold) => pdf.setFont("helvetica",bold ? "bold" : "normal").setFontSize(size);
  function text(value,x,y,size=8,bold=false,color=ink,align="left",width=190) {
    const str=clean(value);
    font(size,bold);
    const length=pdf.getTextWidth(str);
    const scale=Math.min(1,width/(length || 1));
    const shift=align==="right" ? 1 : align==="center" ? .5 : 0;
    pdf.setTextColor(color).text(str,x-shift*length*scale,y,{horizontalScale:scale});
  }
  function box(x,y,w,h,fill,border,r=0) {
    if (fill) pdf.setFillColor(fill);
    if (border) pdf.setDrawColor(border).setLineWidth(.25);
    const style=border ? fill ? "FD" : "S" : "F";
    if (r) pdf.roundedRect(x,y,w,h,r,r,style);
    else pdf.rect(x,y,w,h,style);
  }
  function rule(x1,y1,x2,y2,color=line,weight=.22) {
    pdf.setDrawColor(color).setLineWidth(weight).line(x1,y1,x2,y2);
  }
  function canvas(w,h,paint) {
    const c=document.createElement("canvas");
    c.width=w;c.height=h;
    paint(c.getContext("2d"));
    return c.toDataURL("image/png");
  }
  const gradient=canvas(512,4,ctx=>{
    const g=ctx.createLinearGradient(0,0,512,0);
    ["#6520c6","#8b32ed","#267ef6","#15d8d7","#40f4a8"].forEach((color,i)=>g.addColorStop(i/4,color));
    ctx.fillStyle=g;ctx.fillRect(0,0,512,4);
  });
  const strip=(x,y,w)=>pdf.addImage(gradient,"PNG",x,y,w,.85,"spectrum");
  const logo = document.querySelector(".topbar .brand img");
  const mark=canvas(192,160,ctx=>ctx.drawImage(logo,0,0,192,160));
  const word=canvas(880,126,ctx=>{
    ctx.scale(6,6);ctx.fillStyle="white";
    for(const path of byId("marca").querySelectorAll("path")) {
      ctx.fill(new Path2D(path.getAttribute("d")),"evenodd");
    }
  });
  const symbols = {
    pin:"M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
    calendar:"M3 5h18v16H3zM3 10h18M8 2v6m8-6v6M7 14h2m3 0h2m3 0h1M7 18h2m3 0h2",
    clock:"M21 13a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 8v5l4 2M9 1h6",
    shield:"M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6",
    truck:"M2 5h13v12H9m-6 0H2v-6m13-3h4l3 5v4h-2m-5 0h-1M1 8h7M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0m11 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
    card:"M2 5h20v14H2zM2 10h20M6 15h4",
    notes:"M5 4h14v17H5zM9 2v5m6-5v5M8 11h8m-8 4h6",
    monitor:"M2 4h20v13H2zM12 17v4m-6 0h12",
    gift:"M2 8h20v5H2zM4 13v8h16v-8M12 8v13M12 8Q3 8 6 3 10 0 12 8q9 0 6-5-4-3-6 5",
    wallet:"M20 8V5L4 8v13h17V8H4m17 5h-6v4h6",
    star:"M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"
  };
  const icons=new Map();
  function drawIcon(id,x,y,size,color=violet) {
    const key=id+color;
    if (!icons.has(key)) icons.set(key,canvas(96,96,ctx=>{
      ctx.scale(4,4);ctx.lineWidth=1.8;ctx.lineJoin=ctx.lineCap="round";
      ctx.strokeStyle=color;ctx.stroke(new Path2D(symbols[id]));
    }));
    pdf.addImage(icons.get(key),"PNG",x,y,size,size,key);
  }
  function circuit(x,y,dx,dy) {
    for (const [i,color] of ["#2587ae","#6233be","#248b89"].entries()) {
      const a=x+dx*(6+i*2), b=y+dy*(5+i*1.7);
      rule(x,y+dy*i*1.7,a,y+dy*i*1.7,color);
      rule(a,y+dy*i*1.7,a+dx*5,b,color);
      rule(a+dx*5,b,a+dx*(18-i*3),b,color);
      pdf.circle(a+dx*(18-i*3),b,.52,"S");
    }
  }
  function header(first) {
    const h=first ? 46 : 24;
    box(0,0,210,h,night);
    strip(0,h-.85,210);
    circuit(0,2,1,1);circuit(210,h-3,-1,-1);
    if (!first) {
      pdf.addImage(mark,"PNG",11,4,17,14,"logo");
      pdf.addImage(word,"PNG",31,8,42,6,"brand");
      text("COTIZACIÓN    Nº "+number,198,13,12,true,white,"right");
      return;
    }
    circuit(0,h-3,1,-1);circuit(210,2,-1,1);
    pdf.addImage(mark,"PNG",13,8,35,29.2,"logo");
    pdf.addImage(word,"PNG",53,11,70,10,"brand");
    pdf.setCharSpace(.95);
    text("TECH & PERFORMANCE",54,26.5,10,true,aqua);
    pdf.setCharSpace(0);
    if (shop.ubicacion) {
      drawIcon("pin",53.5,32,4.6,aqua);
      text(shop.ubicacion,60,35.6,8.6,false,white,"left",74);
    }
    rule(137,8,137,38,"#293654");
    const contacts=[
      ["WA",direct.getAttribute("aria-label").split(", ").pop(),mint],
      ["IG",shop.instagram,"#ff90d9"],["FB",shop.facebook,"#72aaff"],
      ["TT",shop.tiktok,aqua],["@",shop.correo,"#b69aff"]
    ].filter(row=>row[1]);
    contacts.forEach(([label,value,color],i)=>{
      const y=23+(i-(contacts.length-1)/2)*7;
      box(143,y-2.6,5.6,5.6,color,null,1.6);
      text(label,145.8,y+1,6.6,true,night,"center");
      text(value,151,y+1.3,9,false,white,"left",47);
    });
    text("COTIZACIÓN",11,62,29,true,ink,"left",65);
    box(80,51.7,50,11.4,night);
    box(80,51.7,14,11.4,violet);
    pdf.setFillColor(violet).triangle(94,51.7,97,51.7,94,63.1,"F");
    text("Nº",87,59.5,14,true,white,"center");
    text(number,112,59.5,14,true,white,"center");
    for (const [i,key] of ["FECHA","VÁLIDA HASTA"].entries()) {
      const y=55+i*7.2;
      drawIcon(i ? "clock":"calendar",139,y-4.3,5.4);
      text(key,147,y,7.8,true);
      text(i ? expires : date,198,y,9.5,true,ink,"right");
    }
    rule(10,67,200,67);
  }
  function client() {
    box(10,71,133,30,light,line,2.4);
    box(10,71,51,6.7,ink,null,1.6);
    text("DATOS DEL CLIENTE",14,75.7,8.3,true,white);
    strip(11,77,49);
    for (const [i,[key,label]] of clientFields.entries()) {
      const x=i%2 ? 77 : 13;
      const y=83.5+Math.floor(i/2)*7;
      text(i===0 ? "NOMBRE" : label.toUpperCase(),x,y,6.8,true,ink,"left",18);
      const value = clean(customer[key]) || (i===0 ? "Cliente NOEXBY" : "-");
      font(8,false);
      const long = pdf.getTextWidth(value)>43;
      const rows = long ? pdf.splitTextToSize(value,43) : [value];
      const display = rows.length>2 ? [rows[0],rows.slice(1).join(" ")] : rows;
      display.forEach((part,n)=>text(part,x+19,y+(long ? n*2.8-1.4 : 0),long ? 6.7 : 8,false,ink,"left",43));
      rule(x+19,y+2.3,x+62,y+2.3);
    }
    box(146,71,54,30,night,null,2.6);
    drawIcon("notes",150,75,5,mint);
    text("PROPUESTA",157,79,9,true,white);
    text("Gracias por confiar en NOEXBY.",150,85.5,7.8,false,aqua);
    text("Esta es tu configuración",150,90.5,7.8,false,white);
    text("personalizada en soles.",150,95,7.8,false,white);
    circuit(200,99,-.65,-.65);
  }
  const widths=[14,33,64,29,25,25];
  const categories={cpu:"Procesador",board:"Placa madre",ram:"Memoria RAM",disk:"Almacenamiento",gpu:"Tarjeta gráfica",psu:"Fuente de poder",case:"Case",cooler:"Refrigeración",monitor:"Monitor",keyboard:"Teclado",mouse:"Mouse"};
  function series(key,name) {
    if (key==="cpu") return /Ryzen/.test(name) ? "AMD" : /Core/.test(name) ? "Intel" : "-";
    if (key==="gpu") return /RTX|GTX/.test(name) ? "NVIDIA" : /Radeon|RX/.test(name) ? "AMD" : "-";
    if (key==="board") return name.match(/ASUS|MSI/)?.[0] || "Por confirmar";
    if (key==="ram") return name.match(/Kingston|JUHOR|DDR[45]/)?.[0] || "-";
    if (key==="disk") return name.match(/NVMe|SATA/)?.[0] || "-";
    if (key==="psu") return name.match(/80\+ \w+/)?.[0] || "-";
    if (isGear(key)) return name.match(/^(ATTACK SHARK|AULA|AJAZZ)/)?.[0] || "-";
    return "Por confirmar";
  }
  function cells(values,y,h,head=false) {
    let x=10;
    values.forEach((value,i)=>{
      const w=widths[i], align=head || i===0 || i===3 ? "center" : i>3 ? "right" : "left";
      if (i) rule(x,y,x,y+h);
      const pos=align==="center" ? x+w/2 : align==="right" ? x+w-2 : x+2;
      text(value,pos,y+h/2+1.05,head ? 7.1 : i===1 ? 7.5 : 8.2,head || i===5,ink,align,w-3.8);
      x+=w;
    });
  }
  function table(y) {
    box(10,y,190,9.4,night,null,2);
    box(10,y+6,190,3.5,night);
    drawIcon("monitor",14,y+2,5.6,aqua);
    text("DETALLE DE COMPONENTES",22,y+6.1,9.6,true,aqua);
    circuit(200,y+1,-1,.8);
    strip(10,y+9,190);
    box(10,y+10,190,7.8,"#e8edf6",line);
    cells(["CANT.","CATEGORÍA","COMPONENTE","MARCA / TIPO","P. UNITARIO","IMPORTE"],y+10,7.8,true);
    return y+17.8;
  }
  function foot() {
    box(10,272,190,19,night,null,2.4);
    circuit(10,289,1,-1);circuit(200,289,-1,-1);
    text("¡GRACIAS POR ELEGIR",58,280.4,9,false,white,"center");
    text("NOEXBY!",58,285.3,10,true,mint,"center");
    drawIcon("star",86,278,7,white);
    rule(105,275,105,288,"#3d7787");
    rule(123,281,175,281,white);
    text("FIRMA Y SELLO",149,286,7,true,white,"center");
    text(`Pág. ${pdf.getNumberOfPages()}`,199,295,6.8,false,ink,"right");
  }
  function totals() {
    const {total:amount,subtotal}=quoteAmounts(lines);
    const pendingExtras=amount==null && subtotal!=null;
    const watermark=canvas(420,126,ctx=>{
      ctx.globalAlpha=.085;ctx.drawImage(logo,20,-122,360,300);
    });
    pdf.addImage(watermark,"PNG",10,204,99,29.7);
    if (lines.some(({item})=>item.parts)) {
      drawIcon("gift",14,208,7,violet);
      text("Teclado y mouse de regalo · Extras aparte",24,213,9,true,violet);
    }
    text(pendingExtras ? "El subtotal no incluye periféricos por cotizar." : "Cotización referencial. No reserva stock ni constituye",14,223,8);
    text(pendingExtras ? "No reserva stock ni constituye comprobante de pago." : "un comprobante de pago.",14,227.5,8);
    strip(10,233,99);
    for (const [i,key] of ["SUBTOTAL","ENVÍO"].entries()) {
      const y=204+i*8.6;
      box(113,y,87,7.7,white,line,1.4);
      box(113,y,40,7.7,ink,null,1.4);
      text(key,116,y+5.2,8,true,white);
      text(i ? "No incluido" : soles(subtotal),197,y+5.2,9,true,ink,"right");
    }
    box(113,221.4,87,12.5,night,"#1ed8bc",2.8);
    drawIcon("wallet",116,224,6.5,mint);
    text("TOTAL ESTIMADO",125,229,8.4,true,white);
    text(soles(amount),197,229.7,14.8,true,mint,"right",39);
    box(10,239,190,28,white,line,2.5);
    const info=[
      ["shield","GARANTÍA",shop.garantia || "Según el componente."],
      ["truck","ENTREGA",shop.envios || "Sujeta a stock y coordinación."],
      ["card","FORMA DE PAGO",shop.pagos.join(" / ") || "A coordinar con el cliente."],
      ["notes","OBSERVACIONES","Precios sujetos a confirmación."]
    ];
    info.forEach(([id,title,value],i)=>{
      const x=10+i*47.5;
      if (i) rule(x,243,x,263);
      drawIcon(id,x+3,243,6.5);
      text(title,x+11,247.7,7.8,true);
      font(8,false);
      let rows=pdf.splitTextToSize(clean(value),40);
      if (rows.length>3) rows=pdf.splitTextToSize("Consulta las condiciones con NOEXBY.",40);
      rows.forEach((s,j)=>text(s,x+4,254+j*4,8));
    });
  }
  header(true);
  client();
  let y=table(105);
  function nextPage() {
    foot();
    pdf.addPage();
    header(false);
    y=table(30);
  }
  for (const [index,{item,qty}] of lines.entries()) {
    const rows=item.parts ? tariffs.breakdown(item.parts) : [{key:"gpu",name:item.name,price:priceOf(item)}];
    font(7.6,false);
    const note=[item.amount ? "Presupuesto: "+soles(Number(item.amount)) : "",clean(item.notes)].filter(Boolean).join(" · ");
    const notes=note ? pdf.splitTextToSize(note,180) : [];
    const fixedHeight=7+notes.length*3.6+(notes.length ? 2 : 0);
    const last=index===lines.length-1;
    const limit=last ? 201 : 267;
    if (index && y+fixedHeight+rows.length*7>limit) nextPage();
    const rowHeight=Math.max(4.8,Math.min(7,(limit-y-fixedHeight)/rows.length));
    box(10,y,190,7,"#e7e7fe",line);
    text(`${qty} x ${item.name}`,13,y+4.8,8.5,true,violet,"left",125);
    const price=priceOf(item);
    text(soles(price==null ? null : price*qty),197,y+4.8,8.5,true,violet,"right");
    y+=7;
    rows.forEach((row,i)=>{
      const count=qty*(row.qty || 1);
      const name=row.name || "Por recomendar";
      box(10,y,190,rowHeight,i%2 ? light : white,line);
      cells([count,categories[row.key],name,series(row.key,name),row.price===0 ? (name.startsWith("Sin fuente") ? "No incluida" : "Incluido") : soles(row.price),
        soles(row.price==null ? null : count*row.price)],y,rowHeight);
      y+=rowHeight;
    });
    if (notes.length) {
      y+=2;
      for (const s of notes) {text(s,13,y+2.7,7.6);y+=3.6;}
    }
    y+=2;
  }
  if (y>204) { foot(); pdf.addPage(); header(false); }
  totals();
  foot();
  return {pdf,number};
}
