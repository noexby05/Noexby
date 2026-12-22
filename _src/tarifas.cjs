// Compartido por el panel y la tienda. Los precios son de venta, en soles.
function crearTarifas(ventas) {
  const key = value => value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const prices = new Map(Object.entries(ventas).map(([name, value]) => {
    let id = name.replace(/ \d+\/\d+$/, "").replace(/^(\d+W) .+$/, "$1");
    return [key(id), value];
  }));
  const boxes = {
    "Cerrado":"CASE CERRADO", "Cerrado con fuente":"CASE CERRADO CON FUENTE",
    "Mesh de 1 ventilador":"CASE 1 FAN MESH", "Mesh con fuente":"CASE 1 FAN MESH CON FUENTE",
    "3 ventiladores ARGB":"CASE 3/4 FANS ARGB", "4 ventiladores ARGB":"CASE 3/4 FANS ARGB"
  };
  function unit(name) {
    if (!name) return null;
    const id = name.replace(/^Core /,"").replace(" PRO "," ").replace(/^Monitor de /,"Monitor ")
      .replace(/^(\d+) W .+$/, "$1W");
    return prices.get(key(id)) ?? null;
  }
  function breakdown(p) {
    const ram = p.ram?.match(/^(\d+) GB(?: \((\d+)×(\d+)\))? (DDR[45])$/);
    const drives = p.disk?.match(/^(2 )?SSD NVMe de (\d+) (GB|TB)$/);
    const size = ram?.[2] ? ram[2] + "X" + ram[3] : ram?.[1];
    const memory = ram && !p.ramModel && p.speed ? unit(`${ram[4]} ${size}GB ${parseInt(p.speed)}MHZ`) : null;
    const capacity = drives && drives[2] + (drives[3] === "TB" ? " TERA" : "GB");
    const disk = drives ? unit(`SSD/NVME ${capacity} ${p.condition || "Nuevo"}`) : null;
    const bundled = p.case?.endsWith("con fuente");
    const rows = [
      {key:"cpu",name:p.cpu,price:unit(p.cpu)},
      {key:"board",name:p.board,price:unit(p.board)},
      {key:"ram",name:p.ramModel || [p.ram,p.speed].filter(Boolean).join(" · "),price:memory},
      {key:"disk",name:[drives?.[1] ? "SSD NVMe de 1 TB" : p.disk, p.condition || (drives ? "Nuevo" : "")].filter(Boolean).join(" · "),
        price:disk,qty:drives?.[1] ? 2 : 1},
      {key:"gpu",name:p.gpu,price:p.gpu === "Radeon integrados" ? 0 : unit(p.gpu)},
      {key:"psu",name:bundled ? "Incluida en el case" : p.psu,price:bundled ? 0 : unit(p.psu)},
      {key:"case",name:p.case,price:unit(boxes[p.case])}
    ];
    if (p.cooler) rows.push({key:"cooler",name:p.cooler,price:unit(p.cooler)});
    if (p.monitor) rows.push({key:"monitor",name:p.monitor,price:unit(p.monitor)});
    return rows;
  }
  function total(p) {
    const rows = breakdown(p);
    if (rows.some(row => row.price == null)) return null;
    return rows.reduce((sum,row) => sum + Math.round(row.price*100)*(row.qty || 1),0)/100;
  }
  return {unit, total, breakdown};
}
if (typeof module !== "undefined") module.exports = crearTarifas;
