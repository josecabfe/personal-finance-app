// Packs app/ into the two files people paste when installing: install/Codigo.gs and install/Index.html.
// Run:  node scripts/build-install.js
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
const leer = f => fs.readFileSync(path.join(raiz, f), 'utf8').replace(/\r\n/g, '\n');

// Kept in both files because people paste them on their own, away from the LICENSE file
const CREDITO = 'Hecho por José Cabral Ferraro · Licencia MIT · github.com/josecabfe/personal-finance-app';

function armar() {
  const cambiar = (texto, de, a) => {
    if (texto.split(de).length !== 2) throw new Error('Expected exactly once: ' + de);
    return texto.replace(de, () => a);
  };
  // The time zone comes from the Google project, so there is one less thing to fill in
  const config = cambiar(leer('app/Config.js'), "const TZ = 'America/Asuncion';",
    '// Zona horaria: la del proyecto (se cambia en Configuración del proyecto)\nconst TZ = Session.getScriptTimeZone();');
  const codigo = '// ' + CREDITO + '\n// COMPLETÁ SOLO ESTOS DOS DATOS: PLANILLA_ID y MI_MAIL / FILL IN ONLY THESE TWO VALUES\n\n' +
    [config, ...['Api', 'Suscripciones', 'Recordatorio', 'Setup'].map(f => leer('app/' + f + '.js'))].join('\n');
  let html = cambiar(leer('app/Index.html'), '<!DOCTYPE html>', '<!DOCTYPE html>\n<!-- ' + CREDITO + ' -->');
  html = cambiar(html, "<?!= incluir_('Estilos') ?>", leer('app/Estilos.html'));
  html = cambiar(html, "<?!= incluir_('App') ?>", leer('app/App.html'));
  if (html.includes('<?')) throw new Error('There are template tags left.');
  return { 'install/Codigo.gs': codigo, 'install/Index.html': html };
}
module.exports = armar;

if (require.main === module) {
  fs.mkdirSync(path.join(raiz, 'install'), { recursive: true });
  const archivos = armar();
  Object.keys(archivos).forEach(f => fs.writeFileSync(path.join(raiz, f), archivos[f]));
  console.log(Object.keys(archivos).join(' and ') + ' are ready.');
}
