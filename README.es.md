# Cómo hice mi propia app de finanzas con Google Sheets

**Una app privada y sin costo para el celular. Anoto un gasto en segundos, veo en qué se me va la plata y me llega un mail antes de que me cobren una suscripción.**

### [▶ Ver el proyecto y probar el demo](https://josecabfe.github.io/personal-finance-app/?lang=es) · [English version](README.md)

[![El demo: la app a la izquierda y, a la derecha, las filas que escribe en la planilla](assets/dashboard-es.png)](https://josecabfe.github.io/personal-finance-app/?lang=es)

*Así se ve el demo. Usa el código real de la app con una planilla simulada y datos inventados, todo dentro de tu navegador.*

---

## El problema

Las apps que encontré tenían publicidad o eran pagas. Y si anotar un gasto lleva más de unos segundos, uno deja de hacerlo.

Además, quería tener los datos en un lugar mío, donde pudiera corregirlos sin vueltas. Para eso una planilla es ideal, pero cargarla desde el celular es incómodo.

## La solución

Hice una web app chica que lee y escribe en una planilla de Google. En la app hago lo de todos los días. Si tengo que corregir algo, borrarlo o agregar una categoría, voy a la planilla.

![Las tres pantallas: cargar un gasto, resumen del mes y suscripciones](assets/screens-es.png)

| Pantalla | Para qué sirve |
|---|---|
| **Gasto** | Pongo el importe, elijo la categoría y guardo. Primero aparecen las categorías que más usé en los últimos 90 días. |
| **Ingresos** | Muestra el balance del mes, los gastos por categoría y el historial completo, mes por mes. |
| **Suscripciones** | Tiene un calendario con los próximos cobros. Al marcar uno como pagado, se anota el gasto y se calcula la fecha siguiente. |

Una vez por día la app revisa las suscripciones y, si falta poco para un cobro, manda un solo mail 2 días antes.

## Algunas decisiones

- **Para editar uso la planilla.** Ya sirve para corregir y borrar, así que no hice pantallas para eso.
- **Se puede tocar la planilla a mano.** Si una fila está incompleta, la app la saltea. Si falta un ID, lo completa.
- **Un cobro no se anota dos veces**, aunque toque dos veces el botón o la pantalla haya quedado desactualizada.
- **La fecha es siempre la de hoy.** El celular deja las apps abiertas en segundo plano. Si la abría al día siguiente, podía seguir mostrando el día anterior y guardar el gasto con esa fecha. Por eso ahora se recarga cuando cambia el día.

## Privacidad y seguridad

- La app está publicada para **una sola cuenta de Google** (`access: MYSELF`).
- Por las dudas, cada función que se puede llamar desde la pantalla también revisa el mail de quien entró.
- El servidor vuelve a controlar importes, fechas y categorías. Si llegan dos guardados juntos, los hace de a uno.
- En este repositorio no hay datos reales. El ID y el mail de `app/Config.js` son de ejemplo, y `.clasp.json` queda afuera.

## Cómo está hecha

```
Celular (HTML + CSS + JavaScript, Chart.js)
   │  google.script.run
Google Apps Script  ──  activador diario → mail de aviso
   │
Planilla de Google (4 pestañas = la base de datos)
```

```
app/        la app: backend (.js) y pantallas (.html)
demo/       el demo en español e inglés, generado a partir de app/
install/    los dos archivos para instalar, generados a partir de app/
scripts/    generador del demo, datos inventados, reemplazo de los servicios de Google y pruebas
index.html  página del proyecto
```

Las pruebas se corren con `node scripts/test.js` y el demo se vuelve a generar con `node scripts/build-demo.js`. Los archivos de `install/` se generan con `node scripts/build-install.js`. Solo hace falta tener Node.

## Cómo instalar la tuya

Son dos archivos para pegar y dos datos para completar. No hace falta saber programar.

La app queda en tu cuenta. Tus gastos se guardan en una planilla en tu propio Drive.

### [📖 Guía paso a paso, con imágenes](INSTALAR.md)

*Si ya trabajás con [clasp](https://github.com/google/clasp), también podés subir la carpeta `app/`. En ese caso, completá los datos en `app/Config.js`.*

### Las 4 pestañas

La app se guía por la posición de las columnas, así que no les cambies el orden.

| Pestaña | Columnas |
|---|---|
| `Movimientos` | ID · Fecha · Tipo · Categoría · Descripción · Importe (PYG) · Creado |
| `Categorías` | Categoría · Tipo · Activa (casilla) · Ícono (emoji opcional) |
| `Suscripciones` | ID · Nombre · Importe (PYG) · Frecuencia · Próximo cobro · Estado · Medio de pago · Categoría · Notas |
| `Pagos de suscripciones` | ID · Fecha de pago · ID suscripción · Suscripción · Importe (PYG) · Vencimiento cubierto · ID movimiento · Creado |

`Tipo` puede ser `Gasto` o `Ingreso`. `Frecuencia`, `Mensual` o `Anual`. `Estado`, `Activa`, `Pausada` o `Cancelada`.

## Herramientas

Google Apps Script (JavaScript) · Google Sheets · HTML/CSS/JS · Chart.js · clasp · git

---

*Esta app la uso yo. Los datos que se ven acá son inventados y las categorías son genéricas.*

*Hecha por José Cabral Ferraro · [LinkedIn](https://www.linkedin.com/in/jose-cabral-ferraro/)*
