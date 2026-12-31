// Checks the backend rules against the fake spreadsheet.  Run:  node scripts/test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const crearGoogleFalso = require('./fake-google.js'), cargarDatosFicticios = require('./demo-data.js');
const codigo = ['Config', 'Api', 'Suscripciones', 'Recordatorio', 'Setup']
  .map(f => fs.readFileSync(path.join(__dirname, '../app', f + '.js'), 'utf8')).join('\n');

function preparar(email, fuente = codigo) {
  const g = crearGoogleFalso(email);
  const n = Object.keys(g.servicios);
  const srv = new Function(...n, fuente + '\nreturn { obtenerDatosIniciales, obtenerMes, guardarMovimiento, marcarPagado, crearEstructura, activarRecordatorio, enviarRecordatorios, sumarPeriodo_, doGet };')(...n.map(k => g.servicios[k]));
  return { g, srv };
}
const pruebas = {
  'only the owner can use it'() {
    const { srv } = preparar('someone-else@example.com');
    ['doGet', 'obtenerDatosIniciales', 'obtenerMes', 'guardarMovimiento', 'marcarPagado', 'crearEstructura', 'activarRecordatorio']
      .forEach(f => assert.throws(() => srv[f]({}), /no autorizado/, f));
  },
  'setup creates the 4 tabs and can run twice'() {
    const { g, srv } = preparar('tu-mail@example.com');
    srv.crearEstructura(); srv.crearEstructura();
    assert.deepStrictEqual(Object.keys(g.hojas), ['Movimientos', 'Categorías', 'Suscripciones', 'Pagos de suscripciones']);
    assert.strictEqual(g.hojas['Categorías'].getLastRow(), 16);
    assert.strictEqual(srv.obtenerDatosIniciales().categorias.length, 15);
  },
  'saves an expense and rejects bad input'() {
    const { g, srv } = preparar('tu-mail@example.com'); srv.crearEstructura();
    const base = { tipo: 'Gasto', importe: 25000, categoria: 'Mascota', fecha: '2026-05-10', descripcion: 'x' };
    srv.guardarMovimiento(base);
    assert.strictEqual(g.hojas['Movimientos'].getLastRow(), 2);
    assert.strictEqual(srv.obtenerMes('2026-05')[0].importe, 25000);
    [{ importe: 0 }, { importe: 'abc' }, { categoria: 'Sueldo' }, { fecha: '10/05/2026' }, { tipo: 'Otro' }]
      .forEach(x => assert.throws(() => srv.guardarMovimiento({ ...base, ...x })));
    assert.strictEqual(g.hojas['Movimientos'].getLastRow(), 2);
  },
  'a charge is never paid twice'() {
    const { g, srv } = preparar('tu-mail@example.com'); cargarDatosFicticios(srv, g.hojas);
    const s = srv.obtenerDatosIniciales().suscripciones[0], antes = g.hojas['Movimientos'].getLastRow();
    const pago = { id: s.id, vencimiento: s.proximo, importe: s.importe, fechaPago: s.proximo };
    const r = srv.marcarPagado(pago);
    assert.strictEqual(r.proximo, srv.sumarPeriodo_(s.proximo, 'Mensual'));
    assert.throws(() => srv.marcarPagado(pago), /ya se registró/);
    assert.strictEqual(g.hojas['Movimientos'].getLastRow(), antes + 1);
  },
  'next charge respects short months'() {
    const { srv } = preparar('tu-mail@example.com');
    assert.strictEqual(srv.sumarPeriodo_('2026-01-31', 'Mensual'), '2026-02-28');
    assert.strictEqual(srv.sumarPeriodo_('2026-12-15', 'Mensual'), '2027-01-15');
    assert.strictEqual(srv.sumarPeriodo_('2028-02-29', 'Anual'), '2029-02-28');
  },
  'reminder: one email, 2 days before, one trigger'() {
    const { g, srv } = preparar('tu-mail@example.com'); cargarDatosFicticios(srv, g.hojas);
    srv.activarRecordatorio(); srv.activarRecordatorio(); srv.enviarRecordatorios();
    assert.strictEqual(g.activadores.length, 1);
    assert.strictEqual(g.correos.length, 1);
    assert.match(g.correos[0].subject, /Series y películas se cobra/);
  },
  'another currency: symbol, cents and rounding'() {
    const { g, srv } = preparar('tu-mail@example.com', codigo.replace("MONEDA = 'Gs.'", "MONEDA = '€'").replace('DECIMALES = 0', 'DECIMALES = 2'));
    cargarDatosFicticios(srv, g.hojas);
    assert.deepStrictEqual(srv.obtenerDatosIniciales().moneda, { simbolo: '€', decimales: 2, region: 'es-PY' });
    const base = { tipo: 'Gasto', categoria: 'Mascota', fecha: '2020-05-10', descripcion: '' };
    assert.strictEqual(srv.guardarMovimiento({ ...base, importe: 12.345 }).importe, 12.35);
    assert.throws(() => srv.guardarMovimiento({ ...base, importe: 0.001 }));
    srv.enviarRecordatorios();
    assert.match(g.correos[0].htmlBody, /€ 55\.000,00/);
  },
  'the two install files are up to date and work'() {
    const armado = require('./build-install.js')();
    Object.keys(armado).forEach(f => assert.strictEqual(
      fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n'), armado[f], f + ': run node scripts/build-install.js'));
    const { g, srv } = preparar('ana@example.com', armado['install/Codigo.gs'].replace('tu-mail@example.com', 'ana@example.com'));
    srv.crearEstructura(); srv.activarRecordatorio();
    srv.guardarMovimiento({ tipo: 'Gasto', importe: 5000, categoria: 'Mascota', fecha: '2026-05-10', descripcion: '' });
    assert.strictEqual(g.hojas['Movimientos'].getLastRow(), 2);
  }
};
let fallas = 0;
Object.entries(pruebas).forEach(([n, f]) => { try { f(); console.log('ok   ' + n); } catch (e) { fallas++; console.log('FAIL ' + n + '\n     ' + e.message); } });
process.exit(fallas ? 1 : 0);
