// Compartido por el panel y la tienda. Los precios son de venta, en soles.
function crearTarifas(ventas) {
  const key = value => value.normalize("NFD").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const prices = new Map(Object.entries(ventas).map(([name, value]) => {
    let id = name.replace(/ \d+\/\d+$/, "").replace(/^(\d+W) .+$/, "$1");
    return [key(id), {name,value}];
  }));
  const aliases = {
    "Cerrado":"CASE CERRADO", "Cerrado con fuente":"CASE CERRADO CON FUENTE",
    "Mesh de 1 ventilador":"CASE 1 FAN MESH", "Mesh con fuente":"CASE 1 FAN MESH CON FUENTE",
    "3 ventiladores ARGB":"CASE 3/4 FANS ARGB", "4 ventiladores ARGB":"CASE 3/4 FANS ARGB",
    "ARGB con fuente":"CASE 3/4 FANS ARGB CON FUENTE", "Acuario / gamer":"CASE ACUARIO / GAMER",
    "Cooler de aire · 4 tubos":"COOLER AIRE 4TUBO",
    "Cooler doble torre · 6 tubos":"COOLER DOBLE TORRE 6TUBO"
  };
  const cache=new Map();
  function rate(name) {
    if (!name) return null;
    if (cache.has(name)) return cache.get(name);
    const id = (Object.hasOwn(aliases,name) ? aliases[name] : name)
      .replace(/^Core /,"").replace(" PRO "," ").replace(/^Monitor de /,"Monitor ")
      .replace(/^(\d+)\s?W .+$/, "$1W").replace(/ \d+\/\d+$/, "")
      .replace(/^SSD NVMe de (\d+) (GB|TB)$/,(_,n,u)=>`SSD/NVME ${n}${u==="TB" ? " TERA" : "GB"} NUEVO`);
    const ram = id.match(/^(\d+) GB(?: \((\d+)×(\d+)\))? (DDR[45]) · (\d+) (?:MHz|MT\/s)$/);
    const size = ram?.[2] ? ram[2] + "X" + ram[3] : ram?.[1];
    const result=prices.get(key(ram ? `${ram[4]} ${size}GB ${ram[5]}MHZ` : id));
    cache.set(name,result);
    return result;
  }
  const source = name => rate(name)?.name;
  function unit(name) {
    if (name==="2 SSD NVMe de 1 TB") {
      const single=unit("SSD NVMe de 1 TB");
      return single==null ? null : 2*single;
    }
    return rate(name)?.value ?? null;
  }
  function breakdown(p) {
    const memory = p.ramModel || [p.ram,p.speed].filter(Boolean).join(" · ");
    const pair = p.disk === "2 SSD NVMe de 1 TB";
    const disk = pair ? "SSD NVMe de 1 TB" : p.disk;
    const bundled = p.case?.endsWith("con fuente");
    const rows = [
      {key:"cpu",name:p.cpu,price:unit(p.cpu)},
      {key:"board",name:p.board,price:unit(p.board)},
      {key:"ram",name:memory,price:unit(memory)},
      {key:"disk",name:disk,price:unit(disk),qty:pair ? 2 : 1},
      {key:"gpu",name:p.gpu,price:p.gpu === "Radeon integrados" ? 0 : unit(p.gpu)},
      {key:"psu",name:bundled ? "Incluida en el case" : p.psu,price:bundled || p.psu==="Sin fuente (ya tengo una)" ? 0 : unit(p.psu)},
      {key:"case",name:p.case,price:unit(p.case)}
    ];
    for (const key of ["cooler","monitor","keyboard","mouse"]) {
      if (p[key]) rows.push({key,name:p[key],price:unit(p[key])});
    }
    return rows;
  }
  function total(p) {
    const rows = breakdown(p);
    if (rows.some(row => row.price == null)) return null;
    return rows.reduce((sum,row) => sum + Math.round(row.price*100)*(row.qty || 1),0)/100;
  }
  return {unit, source, total, breakdown};
}
if (typeof module !== "undefined") module.exports = crearTarifas;
