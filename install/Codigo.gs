// Hecho por José Cabral Ferraro · Licencia MIT · github.com/josecabfe/personal-finance-app
// COMPLETÁ SOLO ESTOS DOS DATOS: PLANILLA_ID y MI_MAIL / FILL IN ONLY THESE TWO VALUES

// ===== Configuración general =====
// ID de tu planilla: lo que va entre /d/ y /edit en su dirección
const PLANILLA_ID = 'ID_DE_TU_PLANILLA';
// El único mail que puede usar la app (en minúsculas). También recibe los recordatorios.
const MI_MAIL = 'tu-mail@example.com';
// Moneda: el símbolo que se muestra ('$', '€', 'US$'...) y cuántos decimales usa (0 o 2)
const MONEDA = 'Gs.';
const DECIMALES = 0;
// Zona horaria: la del proyecto (se cambia en Configuración del proyecto)
const TZ = Session.getScriptTimeZone();

const HOJAS = {
  MOV: 'Movimientos',
  CAT: 'Categorías',
  SUS: 'Suscripciones',
  PAG: 'Pagos de suscripciones'
};

// ===== Seguridad =====
// Segundo candado: aunque la implementación ya es "solo yo", cada función pública lo verifica.
function exigirDueno_() {
  const email = (Session.getActiveUser().getEmail() || '').toLowerCase();
  if (email !== MI_MAIL) throw new Error('Acceso no autorizado.');
  return email;
}

function libro_() {
  return SpreadsheetApp.openById(PLANILLA_ID);
}

// Punto o coma en los números: según el país de la planilla (Archivo > Configuración)
function region_() {
  return String(libro_().getSpreadsheetLocale() || 'es').replace('_', '-');
}

function redondear_(n) {
  const f = Math.pow(10, DECIMALES);
  return Math.round(Number(n) * f) / f;
}

function hoja_(nombre) {
  const h = libro_().getSheetByName(nombre);
  if (!h) throw new Error('Falta la pestaña "' + nombre + '".');
  return h;
}

function nuevoId_() {
  return Utilities.getUuid().split('-')[0];
}

function fechaTexto_(d) {
  return Utilities.formatDate(d, TZ, 'yyyy-MM-dd');
}

// "2026-10-11" -> Date al mediodía (evita corrimientos de día por zona horaria)
function fechaDesdeTexto_(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
  if (!m) throw new Error('Fecha inválida.');
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0);
}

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

// ===== Suscripciones =====

// Registra el pago de un vencimiento: fila en Pagos, gasto en Movimientos y corre el próximo cobro un mes.
// "vencimiento" tiene que coincidir con el Próximo cobro actual: así un doble toque no paga dos veces.
function marcarPagado(datos) {
  exigirDueno_();
  const importe = redondear_(datos && datos.importe);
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

// ===== Recordatorio por mail =====
const DIAS_AVISO = 2;

// La ejecuta un activador diario (~8 h). Manda un solo mail con lo que vence dentro de DIAS_AVISO días.
function enviarRecordatorios() {
  const objetivo = new Date();
  objetivo.setDate(objetivo.getDate() + DIAS_AVISO);
  const fecha = fechaTexto_(objetivo);
  const vencen = leerSuscripciones_().filter(function (s) { return s.estado === 'Activa' && s.proximo === fecha; });
  if (!vencen.length) return;

  const region = region_();
  const plata = function (n) {
    return MONEDA + ' ' + Number(n).toLocaleString(region, { minimumFractionDigits: DECIMALES, maximumFractionDigits: DECIMALES });
  };
  const total = vencen.reduce(function (t, s) { return t + s.importe; }, 0);
  const dia = Utilities.formatDate(objetivo, TZ, 'dd/MM');
  const filas = vencen.map(function (s) {
    return '<tr><td style="padding:6px 12px 6px 0"><b>' + s.nombre + '</b>' + (s.medio ? ' · ' + s.medio : '') +
      '</td><td style="padding:6px 0;text-align:right">' + plata(s.importe) + '</td></tr>';
  }).join('');

  MailApp.sendEmail({
    to: MI_MAIL,
    subject: 'Finanzas: ' + (vencen.length === 1 ? vencen[0].nombre + ' se cobra' : vencen.length + ' suscripciones se cobran') + ' el ' + dia,
    htmlBody: '<div style="font-family:sans-serif;color:#16231b">' +
      '<p>En ' + DIAS_AVISO + ' días (' + dia + ') se cobra:</p>' +
      '<table style="border-collapse:collapse">' + filas + '</table>' +
      (vencen.length > 1 ? '<p><b>Total: ' + plata(total) + '</b></p>' : '') +
      '<p style="color:#6f7a72">Cuando se cobre, marcalo como pagado en la app.</p></div>'
  });
}

// Ejecutar una vez para activar el aviso diario (borra activadores viejos para no duplicar).
function activarRecordatorio() {
  exigirDueno_();
  ScriptApp.getProjectTriggers()
    .filter(function (t) { return t.getHandlerFunction() === 'enviarRecordatorios'; })
    .forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('enviarRecordatorios').timeBased().everyDays(1).atHour(8).inTimezone(TZ).create();
  return 'Recordatorio activado: todos los días cerca de las 8, avisa ' + DIAS_AVISO + ' días antes.';
}

// ===== Instalación: ejecutar crearEstructura() una vez desde el editor =====
const COLUMNAS = {
  'Movimientos': ['ID', 'Fecha', 'Tipo', 'Categoría', 'Descripción', 'Importe', 'Creado'],
  'Categorías': ['Categoría', 'Tipo', 'Activa', 'Ícono'],
  'Suscripciones': ['ID', 'Nombre', 'Importe', 'Frecuencia', 'Próximo cobro', 'Estado', 'Medio de pago', 'Categoría', 'Notas'],
  'Pagos de suscripciones': ['ID', 'Fecha de pago', 'ID suscripción', 'Suscripción', 'Importe', 'Vencimiento cubierto', 'ID movimiento', 'Creado']
};

const CATEGORIAS_INICIALES = {
  Gasto: ['Comida afuera', 'Delivery', 'Ocio', 'Estudios', 'Gastos Varios', 'Inversión',
    'Mascota', 'Regalos', 'Salidas', 'Salud', 'Supermercado', 'Transporte'],
  Ingreso: ['Sueldo', 'Otros', 'Reintegros']
};

// Crea las pestañas, encabezados, formatos y categorías iniciales.
// Se puede ejecutar de nuevo sin riesgo: nunca borra ni pisa datos existentes.
function crearEstructura() {
  exigirDueno_();
  const ss = libro_();
  ss.setSpreadsheetTimeZone(TZ);

  Object.keys(COLUMNAS).forEach(function (nombre) {
    let h = ss.getSheetByName(nombre) || ss.insertSheet(nombre);
    const cols = COLUMNAS[nombre];
    if (h.getLastRow() === 0) {
      h.getRange(1, 1, 1, cols.length).setValues([cols]);
    }
    h.getRange(1, 1, 1, cols.length)
      .setFontWeight('bold').setBackground('#1e3a29').setFontColor('#c6f135');
    h.setFrozenRows(1);
  });

  // Categorías iniciales (solo si la pestaña está vacía)
  const cat = ss.getSheetByName(HOJAS.CAT);
  if (cat.getLastRow() < 2) {
    const filas = [];
    ['Gasto', 'Ingreso'].forEach(function (tipo) {
      CATEGORIAS_INICIALES[tipo].forEach(function (c) { filas.push([c, tipo, true]); });
    });
    cat.getRange(2, 1, filas.length, 3).setValues(filas);
  }

  aplicarFormatos_(ss);

  // Borra la hoja por defecto si quedó vacía
  ['Hoja 1', 'Hoja1', 'Sheet1'].forEach(function (n) {
    const h = ss.getSheetByName(n);
    if (h && h.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(h);
  });

  return 'Estructura lista.';
}

function aplicarFormatos_(ss) {
  const filas = 2000;
  const fecha = 'dd/mm/yyyy';
  const monto = '#,##0' + (DECIMALES ? '.' + '0'.repeat(DECIMALES) : '');
  const lista = function (valores) {
    return SpreadsheetApp.newDataValidation().requireValueInList(valores, true).setAllowInvalid(false).build();
  };
  const cat = ss.getSheetByName(HOJAS.CAT);
  const listaCategorias = SpreadsheetApp.newDataValidation()
    .requireValueInRange(cat.getRange('A2:A'), true).setAllowInvalid(false).build();

  // Movimientos
  const mov = ss.getSheetByName(HOJAS.MOV);
  mov.getRange(2, 2, filas).setNumberFormat(fecha);
  mov.getRange(2, 3, filas).setDataValidation(lista(['Gasto', 'Ingreso']));
  mov.getRange(2, 4, filas).setDataValidation(listaCategorias);
  mov.getRange(2, 6, filas).setNumberFormat(monto);
  mov.getRange(2, 7, filas).setNumberFormat('dd/mm/yyyy hh:mm');

  // Categorías
  cat.getRange(2, 2, 200).setDataValidation(lista(['Gasto', 'Ingreso']));
  cat.getRange(2, 3, 200).insertCheckboxes();

  // Suscripciones
  const sus = ss.getSheetByName(HOJAS.SUS);
  sus.getRange(2, 3, 200).setNumberFormat(monto);
  sus.getRange(2, 4, 200).setDataValidation(lista(['Mensual', 'Anual']));
  sus.getRange(2, 5, 200).setNumberFormat(fecha);
  sus.getRange(2, 6, 200).setDataValidation(lista(['Activa', 'Pausada', 'Cancelada']));
  sus.getRange(2, 8, 200).setDataValidation(listaCategorias);

  // Pagos de suscripciones
  const pag = ss.getSheetByName(HOJAS.PAG);
  pag.getRange(2, 2, filas).setNumberFormat(fecha);
  pag.getRange(2, 5, filas).setNumberFormat(monto);
  pag.getRange(2, 6, filas).setNumberFormat(fecha);
  pag.getRange(2, 8, filas).setNumberFormat('dd/mm/yyyy hh:mm');
}
