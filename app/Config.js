// ===== Configuración general =====
// ID de tu planilla: lo que va entre /d/ y /edit en su dirección
const PLANILLA_ID = 'ID_DE_TU_PLANILLA';
// El único mail que puede usar la app (en minúsculas). También recibe los recordatorios.
const MI_MAIL = 'tu-mail@example.com';
// Moneda: el símbolo que se muestra ('$', '€', 'US$'...) y cuántos decimales usa (0 o 2)
const MONEDA = 'Gs.';
const DECIMALES = 0;
const TZ = 'America/Asuncion';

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
