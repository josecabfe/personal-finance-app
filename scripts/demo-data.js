// Fictional data for the demo. Everything is invented and always relative to today.
function cargarDatosFicticios(srv, hojas) {
  srv.crearEstructura();
  let semilla = 20261;
  const azar = () => { semilla = (semilla * 48271) % 2147483647; return semilla / 2147483647; };
  const hoy = new Date(); hoy.setHours(12, 0, 0, 0);
  const dia = n => { const d = new Date(hoy); d.setDate(d.getDate() + n); return d; };
  const monto = (min, max) => Math.round((min + azar() * (max - min)) / 500) * 500;
  const mov = [], pag = [];
  let id = 0;
  const nuevo = p => p + String(++id).padStart(4, '0');
  const agregar = (fecha, tipo, cat, desc, imp) => { const i = nuevo('m'); mov.push([i, fecha, tipo, cat, desc, imp, fecha]); return i; };

  // [category, description, min, max, chance per day]
  const gastos = [
    ['Supermercado', 'Compra de la semana', 90000, 260000, .24],
    ['Delivery', 'Pizza', 55000, 95000, .14],
    ['Comida afuera', 'Almuerzo', 30000, 60000, .26],
    ['Transporte', 'Combustible', 80000, 150000, .11],
    ['Salidas/juntadas', 'Asado con amigos', 60000, 160000, .07],
    ['Mascota', 'Alimento', 90000, 180000, .05],
    ['Salud', 'Farmacia', 35000, 120000, .05],
    ['Gastos Varios', '', 10000, 60000, .08],
    ['Regalos', 'Cumpleaños', 80000, 200000, .025]
  ];
  for (let n = -130; n <= 0; n++) {
    const d = dia(n);
    if (d.getDate() === 1) agregar(d, 'Ingreso', 'Sueldo', '', 5200000);
    if (d.getDate() === 5) agregar(d, 'Gasto', 'Estudios', 'Curso de inglés', 350000);
    if (d.getDate() === 10) agregar(d, 'Gasto', 'Inversión', 'Ahorro del mes', 600000);
    if (d.getDate() === 18) agregar(d, 'Ingreso', 'Otros', 'Trabajo extra', monto(300000, 700000));
    gastos.forEach(g => { if (n < 0 && azar() < g[4]) agregar(d, 'Gasto', g[0], g[1], monto(g[2], g[3])); });
  }
  agregar(dia(0), 'Gasto', 'Comida afuera', 'Café', 18000);
  agregar(dia(0), 'Gasto', 'Transporte', 'Taxi', 27000);

  // [name, amount, frequency, days until next charge, status, payment method, category]
  const subs = [
    ['Series y películas', 55000, 'Mensual', 2, 'Activa', 'Tarjeta', 'Entretenimiento'],
    ['Gimnasio', 180000, 'Mensual', 0, 'Activa', 'Débito', 'Salud'],
    ['Música', 32000, 'Mensual', 24, 'Activa', 'Tarjeta', 'Entretenimiento'],
    ['Plataforma de cursos', 420000, 'Anual', 75, 'Activa', 'Tarjeta', 'Estudios'],
    ['Revista digital', 25000, 'Mensual', 12, 'Cancelada', 'Tarjeta', 'Gastos Varios']
  ];
  const filasSub = subs.map((s, i) => {
    const idSus = 's' + (i + 1), proximo = dia(s[3]);
    if (s[4] === 'Activa') for (let k = 3; k >= 1; k--) {
      if (s[2] === 'Anual') break;
      const v = new Date(proximo.getFullYear(), proximo.getMonth() - k, 1, 12);
      v.setDate(Math.min(proximo.getDate(), new Date(v.getFullYear(), v.getMonth() + 1, 0).getDate()));
      if (v > hoy) continue;
      const m = agregar(v, 'Gasto', s[6], 'Suscripción: ' + s[0], s[1]);
      pag.push([nuevo('p'), v, idSus, s[0], s[1], v, m, v]);
    }
    return [idSus, s[0], s[1], s[2], proximo, s[4], s[5], s[6], ''];
  });

  mov.sort((a, b) => a[1] - b[1]);
  const volcar = (nombre, filas) => filas.forEach(f => hojas[nombre].appendRow(f));
  volcar('Movimientos', mov); volcar('Suscripciones', filasSub); volcar('Pagos de suscripciones', pag);
}
if (typeof module !== 'undefined') module.exports = cargarDatosFicticios;
