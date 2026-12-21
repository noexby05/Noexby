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
  function total(p) {
    const ram = p.ram?.match(/^(\d+) GB(?: \((\d+)×(\d+)\))? (DDR[45])$/);
    const drives = p.disk?.match(/^(2 )?SSD NVMe de (\d+) (GB|TB)$/);
    if (!ram || !drives || p.ramModel || p.cooler || !p.speed) return null;
    const size = ram[2] ? ram[2] + "X" + ram[3] : ram[1];
    const capacity = drives[2] + (drives[3] === "TB" ? " TERA" : "GB");
    const disk = unit(`SSD/NVME ${capacity} ${p.condition || "Nuevo"}`);
    const bundled = p.case?.endsWith("con fuente");
    const values = [
      unit(p.cpu), unit(p.board), unit(`${ram[4]} ${size}GB ${parseInt(p.speed)}MHZ`),
      disk, unit(boxes[p.case]), bundled ? 0 : unit(p.psu),
      p.gpu === "Radeon integrados" ? 0 : unit(p.gpu), p.monitor ? unit(p.monitor) : 0
    ];
    if (drives[1]) values.push(disk);
    if (!values.every(Number.isFinite)) return null;
    return Math.round(values.reduce((sum,n) => sum+n, 0)*100)/100;
  }
  return {unit, total};
}
if (typeof module !== "undefined") module.exports = crearTarifas;
