// ===== Instalación: ejecutar crearEstructura() una vez desde el editor =====
const COLUMNAS = {
  'Movimientos': ['ID', 'Fecha', 'Tipo', 'Categoría', 'Descripción', 'Importe (PYG)', 'Creado'],
  'Categorías': ['Categoría', 'Tipo', 'Activa', 'Ícono'],
  'Suscripciones': ['ID', 'Nombre', 'Importe (PYG)', 'Frecuencia', 'Próximo cobro', 'Estado', 'Medio de pago', 'Categoría', 'Notas'],
  'Pagos de suscripciones': ['ID', 'Fecha de pago', 'ID suscripción', 'Suscripción', 'Importe (PYG)', 'Vencimiento cubierto', 'ID movimiento', 'Creado']
};

const CATEGORIAS_INICIALES = {
  Gasto: ['Comida afuera', 'Delivery', 'Entretenimiento', 'Estudios', 'Gastos Varios', 'Inversión',
    'Mascota', 'Regalos', 'Salidas/juntadas', 'Salud', 'Supermercado', 'Transporte'],
  Ingreso: ['Sueldo', 'Otros', 'Reintegros']
};

// Crea las pestañas, encabezados, formatos y categorías iniciales.
// Se puede ejecutar de nuevo sin riesgo: nunca borra ni pisa datos existentes.
function crearEstructura() {
  exigirDueno_();
  const ss = libro_();
  ss.setSpreadsheetTimeZone(TZ);
  ss.setSpreadsheetLocale('es_PY');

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
  const monto = '#,##0';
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
