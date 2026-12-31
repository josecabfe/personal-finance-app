// In-memory stand-in for the Google services the app uses (Sheets, Session, Lock, Mail...).
// It lets the real backend code in app/ run in a browser (demo) or in Node (tests), with no account.
function crearGoogleFalso(email) {
  const hojas = {}, correos = [], activadores = [];

  function crearHoja(nombre) {
    const filas = [];
    const ultima = () => { let n = filas.length; while (n && !(filas[n - 1] || []).some(v => v !== '' && v != null)) n--; return n; };
    const poner = (f, c, v) => { while (filas.length < f) filas.push([]); filas[f - 1][c - 1] = v; };
    const hoja = {
      filas,
      getName: () => nombre,
      getLastRow: ultima,
      setFrozenRows() {},
      appendRow(fila) { const f = ultima() + 1; fila.forEach((v, i) => poner(f, i + 1, v)); },
      getRange(f, c, nf, nc) {
        const alto = nf || 1, ancho = nc || 1;
        const rango = {
          getValues: () => Array.from({ length: alto }, (_, i) => Array.from({ length: ancho }, (_, j) => {
            const v = (filas[f - 1 + i] || [])[c - 1 + j]; return v == null ? '' : v; })),
          setValues(m) {
            if (m.length !== alto || m.some(x => x.length !== ancho)) throw new Error('setValues: size mismatch');
            m.forEach((x, i) => x.forEach((v, j) => poner(f + i, c + j, v))); return rango; },
          setValue(v) { poner(f, c, v); return rango; }
        };
        ['setFontWeight', 'setBackground', 'setFontColor', 'setNumberFormat', 'setDataValidation', 'insertCheckboxes']
          .forEach(m => { rango[m] = () => rango; });
        return rango;
      }
    };
    return hoja;
  }

  const libro = {
    getSheetByName: n => hojas[n] || null,
    insertSheet: n => (hojas[n] = crearHoja(n)),
    getSheets: () => Object.values(hojas),
    deleteSheet: h => { delete hojas[h.getName()]; },
    setSpreadsheetTimeZone() {}, getSpreadsheetLocale: () => 'es_PY'
  };
  const validacion = { requireValueInList: () => validacion, requireValueInRange: () => validacion, setAllowInvalid: () => validacion, build: () => ({}) };
  const dos = n => String(n).padStart(2, '0');
  let serie = 0;

  return {
    hojas, correos, activadores,
    servicios: {
      SpreadsheetApp: { openById: () => libro, newDataValidation: () => validacion },
      Session: { getActiveUser: () => ({ getEmail: () => email }), getScriptTimeZone: () => 'America/Asuncion' },
      LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
      Utilities: {
        getUuid: () => (0x5a000000 + (++serie) * 0x9e37).toString(16) + '-demo',
        // Uses the visitor's own time zone, so "today" is right wherever the demo is opened
        formatDate: (d, tz, f) => f.replace('yyyy', d.getFullYear()).replace('MM', dos(d.getMonth() + 1)).replace('dd', dos(d.getDate()))
      },
      MailApp: { sendEmail: m => correos.push(m) },
      ScriptApp: {
        getProjectTriggers: () => activadores.slice(),
        deleteTrigger: t => activadores.splice(activadores.indexOf(t), 1),
        newTrigger(fn) {
          const t = { getHandlerFunction: () => fn };
          const b = { timeBased: () => b, everyDays: () => b, atHour: () => b, inTimezone: () => b, create: () => activadores.push(t) };
          return b;
        }
      },
      HtmlService: {}
    }
  };
}
if (typeof module !== 'undefined') module.exports = crearGoogleFalso;
