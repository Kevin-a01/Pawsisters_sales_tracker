# Pawsisters – hitta i koden

## Testa utan Railway

Öppna två terminaler i `client` efter att du installerat beroendena.

1. Kör `node scripts/mock-sales-api.mjs` i första terminalen.
2. Kör `npm run dev -- --mode sales-demo` i andra terminalen.
3. Öppna adressen som Vite skriver ut, normalt http://localhost:3000.

Testdata ligger i minnet och återställs när du startar om demoservern.
Vanlig `npm run dev` använder Express på port 5000. Den kan vara ansluten till den riktiga databasen.

## Kalendern

- `src/components/Calender.jsx` – byt vy, välj datum och ändra utseende på dagarna.
- `src/components/calendar/UpcomingEvents.jsx` – de tre närmaste eventen från idag.
- `src/components/calendar/calendarUtils.js` – datum, veckor och nedräkning.
- `src/components/calendar/calendarApi.js` – anrop till Express eller demoservern.
- `src/pages/CalendarDetailPage.jsx` – dagens event, uppgifter och avbockning.
- `src/pages/AddEvent.jsx` – skapa och redigera. Flyttar du ett event ligger checklistan kvar på ursprungsdagen.
- `src/pages/AddTask.jsx` och `src/components/calendar/OwnerSelect.jsx` – välj T, M, T-M eller ej tilldelad.
- `server/routes/calendar.js` och `server/routes/tasks.js` i repots rot – SQL och API.

### Innan uppgiftsansvar används med PostgreSQL

Kör SQL-filen `server/migrations/001_task_assignee.sql` från repots rot i rätt databas före driftsättning. Filen körs inte automatiskt. Den lägger till den valfria kolumnen `tasks.assignee`. Befintliga uppgifter är ej tilldelade tills någon väljer ansvarig. Demoläget behöver ingen migrering.

## Försäljning och lager

- `src/components/sales/SalesLayout.jsx` – meny, logotyp, knappar och gemensamma färger.
- `src/SalesTracker.jsx` – placering av formulär, lista, summeringar och lagringsdialog.
- `src/components/sales/` – SalesForm registrerar, SalesList filtrerar, SalesSummary och PaymentSummary visar summor. Beräkningarna finns i salesUtils.js.
- `src/pages/SalesArchive.jsx` och `SalesDetail.jsx` – konvent och historik.
- `src/pages/Inventory.jsx` och `src/components/inventory/` – lagerfilter, kort och redigering.

Kör testerna från repots rot med `node --test client/scripts/*.test.mjs server/tests/*.cjs` i ett skal som expanderar jokertecken.
