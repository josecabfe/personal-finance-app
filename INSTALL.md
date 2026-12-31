# How to install the app, step by step

No coding needed: you copy, paste and fill in two values. You need a Google account and a computer. The phone comes in at the end.

**The app lives in your own account. Your expenses are saved in a spreadsheet in your own Drive** and never pass through me.

*The pictures are drawings to guide you. Buttons may look slightly different on your screen. The app itself is in Spanish.*

[Versión en español](INSTALAR.md) · [Back to the project](README.md)

## 1. Create the spreadsheet

Go to [sheets.new](https://sheets.new). A blank spreadsheet opens, and that is where your expenses will be saved.

Look at the address bar. The part between `/d/` and `/edit` is the **ID** of your spreadsheet: copy it and keep it handy. Then open **Extensions → Apps Script**.

![The ID is in the spreadsheet address, between /d/ and /edit](assets/install/en-1.png)

## 2. Paste the code into Apps Script

A tab opens with **Apps Script**, the Google editor where the app’s code goes. Paste these two files there. To copy each one, open the link and click the copy button (two small squares, at the top right of the code).

1. **[Codigo.gs](install/Codigo.gs):** delete what is in `Code.gs` and paste it there.
2. **[Index.html](install/Index.html):** click the **+** next to *Files*, choose **HTML** and type `Index`, with a capital I and without `.html`. Delete what appears and paste it.

![Where each file goes in the editor](assets/install/en-2.png)

## 3. Fill in your two values

Go back to `Code.gs`. At the top there are two sample texts. Replace them with yours and **keep the quotes**:

- `PLANILLA_ID`: the ID you copied in step 1.
- `MI_MAIL`: the email of the Google account you are using, in lowercase.

Save with **Ctrl + S** (**Cmd + S** on a Mac).

![The two values to change](assets/install/en-3.png)

### Optional: change the currency

The app comes set to Paraguayan guaraníes (Gs.), with no decimals. If you use another currency, also change these two lines, right below:

```js
const MONEDA = 'Gs.';
const DECIMALES = 0;
```

| Currency | `MONEDA` | `DECIMALES` |
|---|---|---|
| Paraguayan guaraníes | `'Gs.'` | `0` |
| US dollars | `'$'` | `2` |
| Euros | `'€'` | `2` |
| Pounds | `'£'` | `2` |
| Japanese yen | `'¥'` | `0` |

With 2 decimals, you type amounts without a point: to enter 12.50, type `1250`.

## 4. Prepare the spreadsheet

In the top bar, choose the function `crearEstructura` and click **Run**. This creates the tabs and the categories.

![Choose crearEstructura and click Run](assets/install/en-4.png)

The first time, Google asks for permission and will probably show a warning. It appears because you have just created this app and Google hasn't reviewed it. Check that the email shown is yours, click **Advanced** and then **Go to…**. Review the permissions and accept.

![How to continue when the Google warning appears](assets/install/en-5.png)

**What are the permissions for?** To read and write your spreadsheets, know which account is signed in, email you the reminders and schedule them.

### Optional: turn on the email reminders

The app can email you 2 days before a subscription is charged. If you don't need that, go straight to step 5.

To turn it on, stay on the same screen:

1. Click where it says `crearEstructura`, next to **Run**. A list opens.
2. Choose `activarRecordatorio`.
3. Click **Run** and wait until it says *Execution completed* at the bottom.

![Choose activarRecordatorio from the list and click Run](assets/install/en-8.png)

You only do this once. From then on, the app checks every day at around 8 in the morning and emails you only if there is a charge in 2 days.

## 5. Publish the app just for you

At the top right, click **Deploy → New deployment** and fill it in like this:

![How to fill in the new deployment](assets/install/en-6.png)

Make sure it says **Only myself**, so nobody else can get in. At the end you get a link ending in `/exec`: that is your app. Send it to your phone.

## 6. Put it on your phone

Open the link on your phone with the same Google account and add it to the home screen.

![How to add the app to the home screen on Android and iPhone](assets/install/en-7.png)

Done. Save a test expense and check that it shows up in the `Movimientos` tab. You can delete that row afterwards.

## Using it

- **Change the categories:** in the `Categorías` tab, type a new one or untick *Activa* on the ones you don't use. You can put an emoji in `Ícono`.
- **Add a subscription:** fill in a row in `Suscripciones` with name, amount, frequency, next charge and status `Activa`. The app adds the ID.
- **Fix or delete something:** do it directly in the spreadsheet.
- **Important:** don't change the tab names or the column order.

## If something doesn't work

| What happens | What to check |
|---|---|
| It says "Acceso no autorizado" (not authorized) | The email in `MI_MAIL` must be the account you signed in with, all in lowercase. |
| It says "Falta la pestaña" (missing tab) | Run `crearEstructura` again. It doesn't delete anything. |
| It can't find the spreadsheet | Check that `PLANILLA_ID` is complete, inside quotes and without spaces. |
| The link doesn't open and you have several Google accounts | Try an incognito window, signed in only with the app's account. |
| Dates or times are off | In Apps Script, open **Project Settings**, choose your time zone and run `crearEstructura` again. |
| I changed the code and nothing happens | Go to **Deploy → Manage deployments**, click the pencil and choose **New version**. The link stays the same. |

## Changing the currency later

1. In your spreadsheet, open **Extensions → Apps Script**. In `Code.gs`, change `MONEDA` and `DECIMALES`, and save with **Ctrl + S**.

   ![The two currency lines, with euros as an example](assets/install/en-9.png)

2. Choose `crearEstructura` and click **Run**, as in step 4. It doesn't delete anything: it only updates the format of the amounts.

3. Click **Deploy → Manage deployments** and publish a new version. Your app's link stays the same.

   ![Click the pencil, choose New version and click Deploy](assets/install/en-10.png)

Amounts you have already saved are not converted: only the way they look changes.

Whether numbers use a point or a comma depends on your spreadsheet's country. Change it in the spreadsheet, under **File → Settings**.
