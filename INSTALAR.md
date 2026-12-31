# Cómo instalar la app, paso a paso

No hace falta saber programar: es copiar, pegar y completar dos datos. Necesitás una cuenta de Google y una computadora. El celular recién se usa al final.

**La app queda en tu cuenta. Tus gastos se guardan en una planilla en tu propio Drive** y no pasan por mí.

*Las imágenes son dibujos para guiarte. En tu pantalla los botones pueden verse un poco distintos o tener otro nombre parecido.*

[English version](INSTALL.md) · [Volver al proyecto](README.es.md)

## 1. Creá la planilla

Entrá a [sheets.new](https://sheets.new). Se abre una planilla vacía, y ahí se van a guardar tus gastos.

Mirá la dirección, arriba. Lo que está entre `/d/` y `/edit` es el **ID** de tu planilla: copialo y dejalo a mano. Después abrí **Extensiones → Apps Script**.

![El ID está en la dirección de la planilla, entre /d/ y /edit](assets/install/es-1.png)

## 2. Pegá el código en Apps Script

Se abre una pestaña con **Apps Script**, el editor de Google donde va el código de la app. Ahí tenés que pegar estos dos archivos. Para copiar cada uno, abrí el link y tocá el botón de copiar (los dos cuadraditos, arriba a la derecha del código).

1. **[Codigo.gs](install/Codigo.gs):** borrá lo que haya en `Código.gs` y pegalo ahí.
2. **[Index.html](install/Index.html):** tocá el **+** que está al lado de *Archivos*, elegí **HTML** y escribí `Index`, con mayúscula y sin `.html`. Borrá lo que aparezca y pegalo.

![Dónde va cada archivo en el editor](assets/install/es-2.png)

## 3. Completá tus dos datos

Volvé a `Código.gs`. Arriba de todo vas a ver dos textos de ejemplo. Cambialos por los tuyos **sin borrar las comillas**:

- `PLANILLA_ID`: el ID que copiaste en el paso 1.
- `MI_MAIL`: el mail de la cuenta de Google que estás usando, en minúsculas.

Guardá con **Ctrl + S** (en Mac, **Cmd + S**).

![Los dos datos que hay que cambiar](assets/install/es-3.png)

### Opcional: cambiá la moneda

La app viene en guaraníes (Gs.), sin decimales. Si usás otra moneda, cambiá también estas dos líneas, que están justo abajo:

```js
const MONEDA = 'Gs.';
const DECIMALES = 0;
```

| Moneda | `MONEDA` | `DECIMALES` |
|---|---|---|
| Guaraníes | `'Gs.'` | `0` |
| Pesos chilenos | `'$'` | `0` |
| Pesos argentinos, mexicanos o uruguayos | `'$'` | `2` |
| Euros | `'€'` | `2` |
| Dólares | `'US$'` | `2` |

Con 2 decimales, los importes se escriben sin coma ni punto: para cargar 12,50 escribís `1250`.

## 4. Prepará la planilla

En la barra de arriba, elegí la función `crearEstructura` y tocá **Ejecutar**. Esto crea las pestañas y las categorías.

![Elegir crearEstructura y tocar Ejecutar](assets/install/es-4.png)

La primera vez, Google te pide permiso y es probable que muestre una advertencia. Aparece porque es una app que acabás de crear vos y Google no la revisó. Fijate que el mail que figura sea el tuyo, tocá **Configuración avanzada** y después **Ir a…**. Revisá los permisos y aceptá.

![Cómo seguir cuando aparece la advertencia de Google](assets/install/es-5.png)

**¿Para qué son los permisos?** Para leer y escribir en tus planillas, saber qué cuenta está entrando, mandarte los avisos por mail y programarlos.

### Opcional: activá los avisos por mail

La app te puede mandar un mail 2 días antes de que te cobren una suscripción. Si no te interesa, pasá directo al paso 5.

Para activarlo, quedate en la misma pantalla:

1. Tocá donde dice `crearEstructura`, al lado de **Ejecutar**. Se abre una lista.
2. Elegí `activarRecordatorio`.
3. Tocá **Ejecutar** y esperá a que abajo diga *Se completó la ejecución*.

![Elegir activarRecordatorio en la lista y tocar Ejecutar](assets/install/es-8.png)

Se hace una sola vez. Desde ahí, la app revisa todos los días cerca de las 8 de la mañana y te escribe solo si hay un cobro en 2 días.

## 5. Publicá la app solo para vos

Arriba a la derecha, tocá **Implementar → Nueva implementación** y completá así:

![Cómo completar la nueva implementación](assets/install/es-6.png)

Es importante que diga **Solo yo**, para que nadie más pueda entrar. Al final te da un link que termina en `/exec`: esa es tu app. Mandátelo al celular.

## 6. Ponela en el celular

Abrí el link en el celular con la misma cuenta de Google y agregalo a la pantalla de inicio.

![Cómo agregar la app a la pantalla de inicio en Android y en iPhone](assets/install/es-7.png)

Listo. Cargá un gasto de prueba y fijate que aparezca en la pestaña `Movimientos`. Después podés borrar esa fila.

## Para usarla

- **Cambiar las categorías:** en la pestaña `Categorías`, escribí una nueva o destildá *Activa* en las que no uses. En `Ícono` podés poner un emoji.
- **Agregar una suscripción:** completá una fila en `Suscripciones` con nombre, importe, frecuencia, próximo cobro y estado `Activa`. El ID lo pone la app.
- **Corregir o borrar algo:** hacelo directo en la planilla.
- **Importante:** no cambies los nombres de las pestañas ni el orden de las columnas.

## Si algo no anda

| Qué pasa | Qué revisar |
|---|---|
| Dice "Acceso no autorizado" | Lo que pusiste en `MI_MAIL` tiene que ser el mail de la cuenta con la que entraste, todo en minúsculas. |
| Dice que falta una pestaña | Volvé a ejecutar `crearEstructura`. No borra nada. |
| No encuentra la planilla | Revisá que `PLANILLA_ID` esté completo, entre comillas y sin espacios. |
| El link no abre y tenés varias cuentas de Google | Probá en una ventana de incógnito, entrando solo con la cuenta de la app. |
| Las fechas u horas están corridas | En Apps Script, entrá a **Configuración del proyecto**, elegí tu zona horaria y ejecutá `crearEstructura` otra vez. |
| Cambié el código y sigue todo igual | Andá a **Implementar → Gestionar implementaciones**, tocá el lápiz y elegí **Nueva versión**. El link no cambia. |

## Cambiar la moneda más adelante

1. En tu planilla, abrí **Extensiones → Apps Script**. En `Código.gs`, cambiá `MONEDA` y `DECIMALES`, y guardá con **Ctrl + S**.

   ![Las dos líneas de la moneda, con euros como ejemplo](assets/install/es-9.png)

2. Elegí `crearEstructura` y tocá **Ejecutar**, igual que en el paso 4. No borra nada: solo actualiza el formato de los importes.

3. Tocá **Implementar → Gestionar implementaciones** y publicá una versión nueva. El link de tu app no cambia.

   ![Tocar el lápiz, elegir Nueva versión y tocar Implementar](assets/install/es-10.png)

Los importes que ya cargaste no se convierten: solo cambia cómo se ven.

El punto o la coma de los números depende del país de tu planilla. Se cambia en la planilla, en **Archivo → Configuración**.
