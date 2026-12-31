// ===== Web app =====
function doGet() {
  exigirDueno_();
  return HtmlService.createTemplateFromFile('Index').evaluate()
    .setTitle('Finanzas')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1');
}

// Para armar Index con Estilos y App
function incluir_(archivo) {
  return HtmlService.createHtmlOutputFromFile(archivo).getContent();
}

// ===== Funciones públicas (las llama la app) =====

// Todo lo que la app necesita al abrir, en una sola llamada.
function obtenerDatosIniciales() {
  const email = exigirDueno_();
  const movs = leerMovimientos_();
  const hoy = fechaTexto_(new Date());
  return {
    usuario: email,
    hoy: hoy,
    moneda: { simbolo: MONEDA, decimales: DECIMALES, region: region_() },
    categorias: leerCategorias_(movs),
    mes: movs.filter(function (m) { return m.fecha.slice(0, 7) === hoy.slice(0, 7); }),
    ultimos: movs.slice(-10).reverse(),
    suscripciones: leerSuscripciones_().map(function (s) { delete s.fila; return s; }),
    pagos: leerPagos_(),
    planillaUrl: 'https://docs.google.com/spreadsheets/d/' + PLANILLA_ID + '/edit'
  };
}

// Movimientos de un mes ("2026-10"), para navegar el historial.
function obtenerMes(mes) {
  exigirDueno_();
  if (!/^\d{4}-\d{2}$/.test(String(mes))) throw new Error('Mes inválido.');
  return leerMovimientos_().filter(function (m) { return m.fecha.slice(0, 7) === mes; });
}

function guardarMovimiento(datos) {
  exigirDueno_();
  const tipo = datos && datos.tipo;
  if (tipo !== 'Gasto' && tipo !== 'Ingreso') throw new Error('Tipo inválido.');
  const importe = redondear_(datos.importe);
  if (!(importe > 0)) throw new Error('El importe tiene que ser mayor a 0.');
  const categoria = String(datos.categoria || '').trim();
  const validas = leerCategorias_([]).filter(function (c) { return c.tipo === tipo; })
    .map(function (c) { return c.nombre; });
  if (validas.indexOf(categoria) < 0) throw new Error('Categoría inválida.');
  const fecha = fechaDesdeTexto_(datos.fecha);
  const descripcion = String(datos.descripcion || '').trim().slice(0, 200);

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const id = nuevoId_();
    hoja_(HOJAS.MOV).appendRow([id, fecha, tipo, categoria, descripcion, importe, new Date()]);
    return { id: id, fecha: fechaTexto_(fecha), tipo: tipo, categoria: categoria, descripcion: descripcion, importe: importe };
  } finally {
    lock.releaseLock();
  }
}

// ===== Lectura =====

// Lee Movimientos tolerando ediciones a mano: saltea filas vacías y completa IDs faltantes.
function leerMovimientos_() {
  const h = hoja_(HOJAS.MOV);
  const n = h.getLastRow() - 1;
  if (n < 1) return [];
  const valores = h.getRange(2, 1, n, 6).getValues();
  const out = [];
  let idsNuevos = false;
  valores.forEach(function (f) {
    if (!(f[1] instanceof Date) || !f[5]) return;
    if (!f[0]) { f[0] = nuevoId_(); idsNuevos = true; }
    out.push({
      id: String(f[0]), fecha: fechaTexto_(f[1]), tipo: String(f[2]),
      categoria: String(f[3]).trim(), descripcion: String(f[4]), importe: Number(f[5])
    });
  });
  if (idsNuevos) h.getRange(2, 1, n, 1).setValues(valores.map(function (f) { return [f[0]]; }));
  return out.sort(function (a, b) { return a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0; });
}

// Categorías activas; las de gasto ordenadas por uso en los últimos 90 días.
function leerCategorias_(movs) {
  const h = hoja_(HOJAS.CAT);
  const n = h.getLastRow() - 1;
  if (n < 1) return [];
  const desde = new Date(); desde.setDate(desde.getDate() - 90);
  const limite = fechaTexto_(desde);
  const usos = {};
  movs.forEach(function (m) {
    if (m.fecha >= limite) usos[m.tipo + '|' + m.categoria] = (usos[m.tipo + '|' + m.categoria] || 0) + 1;
  });
  // Columna D (opcional): ícono propio para la categoría
  return h.getRange(2, 1, n, 4).getValues()
    .filter(function (f) { return f[0] && f[2] === true; })
    .map(function (f, i) {
      return { nombre: String(f[0]).trim(), tipo: String(f[1]), icono: String(f[3] || '').trim(), usos: usos[f[1] + '|' + String(f[0]).trim()] || 0, orden: i };
    })
    .sort(function (a, b) { return (b.usos - a.usos) || (a.orden - b.orden); });
}
