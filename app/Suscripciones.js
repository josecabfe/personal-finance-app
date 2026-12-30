// ===== Suscripciones =====

// Registra el pago de un vencimiento: fila en Pagos, gasto en Movimientos y corre el próximo cobro un mes.
// "vencimiento" tiene que coincidir con el Próximo cobro actual: así un doble toque no paga dos veces.
function marcarPagado(datos) {
  exigirDueno_();
  const importe = Math.round(Number(datos && datos.importe));
  if (!(importe > 0)) throw new Error('El importe tiene que ser mayor a 0.');
  const fechaPago = fechaDesdeTexto_(datos.fechaPago);

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sus = leerSuscripciones_().filter(function (s) { return s.id === String(datos.id); })[0];
    if (!sus) throw new Error('No encontré la suscripción (¿la borraste de la planilla?).');
    if (sus.estado !== 'Activa') throw new Error('La suscripción no está activa.');
    if (!sus.proximo) throw new Error('La suscripción no tiene fecha de próximo cobro.');
    if (sus.proximo !== datos.vencimiento) throw new Error('Ese vencimiento ya se registró. Actualizá la app.');
    const repetido = leerPagos_().some(function (p) { return p.idSus === sus.id && p.vencimiento === sus.proximo; });
    if (repetido) throw new Error('Ese vencimiento ya se registró.');

    const gastos = leerCategorias_([]).filter(function (c) { return c.tipo === 'Gasto'; }).map(function (c) { return c.nombre; });
    const categoria = gastos.indexOf(sus.categoria) >= 0 ? sus.categoria : 'Gastos Varios';
    const ahora = new Date();
    const idMov = nuevoId_();
    const descripcion = 'Suscripción: ' + sus.nombre;
    hoja_(HOJAS.MOV).appendRow([idMov, fechaPago, 'Gasto', categoria, descripcion, importe, ahora]);

    const idPago = nuevoId_();
    hoja_(HOJAS.PAG).appendRow([idPago, fechaPago, sus.id, sus.nombre, importe, fechaDesdeTexto_(sus.proximo), idMov, ahora]);

    const proximo = sumarPeriodo_(sus.proximo, sus.frecuencia);
    hoja_(HOJAS.SUS).getRange(sus.fila, 5).setValue(fechaDesdeTexto_(proximo));

    return {
      movimiento: { id: idMov, fecha: fechaTexto_(fechaPago), tipo: 'Gasto', categoria: categoria, descripcion: descripcion, importe: importe },
      pago: { idSus: sus.id, nombre: sus.nombre, importe: importe, fecha: fechaTexto_(fechaPago), vencimiento: sus.proximo },
      proximo: proximo
    };
  } finally {
    lock.releaseLock();
  }
}

// Lee Suscripciones tolerando ediciones a mano (completa IDs faltantes).
function leerSuscripciones_() {
  const h = hoja_(HOJAS.SUS);
  const n = h.getLastRow() - 1;
  if (n < 1) return [];
  const valores = h.getRange(2, 1, n, 9).getValues();
  const out = [];
  let idsNuevos = false;
  valores.forEach(function (f, i) {
    if (!String(f[1]).trim()) return;
    if (!f[0]) { f[0] = nuevoId_(); idsNuevos = true; }
    out.push({
      id: String(f[0]), nombre: String(f[1]).trim(), importe: Number(f[2]) || 0,
      frecuencia: String(f[3] || 'Mensual'), proximo: f[4] instanceof Date ? fechaTexto_(f[4]) : '',
      estado: String(f[5] || 'Activa'), medio: String(f[6] || ''), categoria: String(f[7] || ''),
      notas: String(f[8] || ''), fila: i + 2
    });
  });
  if (idsNuevos) h.getRange(2, 1, n, 1).setValues(valores.map(function (f) { return [f[0]]; }));
  return out;
}

function leerPagos_() {
  const h = hoja_(HOJAS.PAG);
  const n = h.getLastRow() - 1;
  if (n < 1) return [];
  return h.getRange(2, 1, n, 6).getValues()
    .filter(function (f) { return f[2] && f[5] instanceof Date; })
    .map(function (f) {
      return {
        idSus: String(f[2]), nombre: String(f[3]), importe: Number(f[4]) || 0,
        fecha: f[1] instanceof Date ? fechaTexto_(f[1]) : '', vencimiento: fechaTexto_(f[5])
      };
    });
}

// Suma 1 mes (Mensual) o 12 meses (Anual). "2026-01-31" + 1 mes -> "2026-02-28" (último día si el mes es más corto)
function sumarPeriodo_(s, frecuencia) {
  const meses = frecuencia === 'Anual' ? 12 : 1;
  const p = s.split('-').map(Number);
  const ultimo = new Date(p[0], p[1] - 1 + meses + 1, 0).getDate();
  const d = new Date(p[0], p[1] - 1 + meses, Math.min(p[2], ultimo), 12);
  return fechaTexto_(d);
}
