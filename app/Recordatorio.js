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
