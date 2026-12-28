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

## Inventory – snabbjustering och redigering

- `src/pages/Inventory.jsx` – klickbara lagerstatuskort, sökning, filter, sortering, sidindelning och växling mellan kort och lista. Vy och sortering sparas lokalt i webbläsaren.
- `src/components/inventory/InventoryCard.jsx` – produktbild, saldoknappar (−1, +1, +10) och status.
- `src/components/inventory/InventoryEditDialog.jsx` – redigera alla befintliga fält och byt produktbild.
- `src/components/inventory/inventoryUtils.js` – gräns för lågt lager (5), filtrering, sortering och ändrade fält.
- `src/components/inventory/inventoryApi.js` och `server/routes/inventory.js` – nya saldoanrop och uppdateringar som bara ändrar valda fält.

Ingen ny databaskolumn behövs. Snabbjustering räknar mot aktuellt saldo i PostgreSQL; vid manuell ändring av antal kontrolleras att saldot inte ändrats sedan redigeringsrutan öppnades. Bildbyte använder befintlig Cloudinary-uppladdning. Tidigare uppladdade bilder raderas inte automatiskt. Försäljning matchas fortfarande på produktnamn (inte lager-ID).

## Försäljning och lager

### Välja från Inventory i försäljningsformuläret

- **Välj från Inventory** öppnar en sökbar bildlista med pris, maker och lagersaldo. När en produkt väljs fylls namn, pris och maker i; betalsätt och registrering görs fortfarande som vanligt. Pris och maker kan justeras för en enskild försäljning. **Skriv själv** lämnar bildvalet.
- `src/components/sales/SalesInventoryPicker.jsx` – bildväljare med sökning, makerfilter, sidindelning och slutsålda produkter.
- `src/components/sales/SalesForm.jsx` – vald produkt, förifyllning och frivilligt `inventoryId` i POST-anropet.
- `server/routes/products.js` – vald lagerrad minskas atomärt via ID i samma transaktion som försäljningen. En slutsåld, borttagen eller omdöpt produkt stoppas; manuella försäljningar behåller tidigare namnbaserade beteende.

Ingen ny databaskolumn behövs. ID:t används för lagerjusteringen vid köpet, medan historiken fortfarande sparar produktnamn, pris, betalning och maker. Borttagning av en redan registrerad försäljning återställer inte saldot automatiskt, precis som tidigare.


- `src/components/sales/SalesLayout.jsx` – meny, logotyp, knappar och gemensamma färger.
- `src/SalesTracker.jsx` – placering av formulär, lista, summeringar och lagringsdialog.
- `src/components/sales/` – SalesForm registrerar, SalesList filtrerar, SalesSummary och PaymentSummary visar summor. Beräkningarna finns i salesUtils.js.
- `src/pages/SalesArchive.jsx` och `SalesDetail.jsx` – konvent och historik.
- `src/pages/Inventory.jsx` och `src/components/inventory/` – lagerfilter, kort och redigering.

Kör testerna från repots rot med `node --test client/scripts/*.test.mjs server/tests/*.cjs` i ett skal som expanderar jokertecken.

## Inventory – produktgrupper och varianter

- Skapa en tom grupp med **Ny grupp** eller skapa den från ett befintligt produktkort med **Varianter**.
- Öppna gruppkortet för att lägga till nya varianter eller koppla redan registrerade produkter. Alla varianter behåller egna produktnamn, bilder, priser, maker och lagersaldon.
- I redigeringsrutan kan du byta grupp eller välja **Ingen grupp (fristående)**. Tar du bort en produktgrupp finns dess produkter kvar. En produkt raderas endast via produktens vanliga Ta bort-knapp.
- `src/components/inventory/InventoryGroupCard.jsx` – samlat kort och sammanräkning av matchande varianter.
- `src/components/inventory/InventoryGroupDetail.jsx` – gruppens detaljvy och befintliga produkter.
- `src/components/inventory/InventoryGroupDialog.jsx` – skapa och döp om grupp.
- `src/pages/AddInvItem.jsx` – skapa en ny variant; `inventoryApi.js`, `server/routes/inventory.js` – grupp-API.

**Före driftsättning:** kör SQL-filen `server/migrations/002_inventory_groups.sql` i PostgreSQL. Den skapar tabellen `inventory_groups` och den valfria kolumnen `inventory.group_id`. Befintliga produkter behåller sina data och börjar som fristående. Ingen migrering krävs i demoläget.

Registrering av försäljning är oförändrad: lagret matchas fortfarande via det exakta produktnamnet, inte gruppnamnet. Använd särskiljbara namn (t.ex. Eevee Sticker och Vaporeon Sticker) för varje variant. Gruppnamnet används bara i Inventory.

## Commissions – specialbeställningar

- **Ny commission:** namn, valfri beskrivning, pris i kronor och ansvarig T, M eller T-M.
- **Pågående:** sök, filtrera, sortera, redigera och markera färdiga beställningar med **Klar & lagra**.
- **Lagrade:** historik med detaljvy och möjlighet att återställa till Pågående. Endast pågående beställningar kan raderas, efter bekräftelse.
- Summeringarna visar beställningsvärde, inte betalningar. T-M delas lika (eventuellt udda öre till T), precis som i försäljningen. Inga försäljningar registreras automatiskt och inget lagersaldo ändras.

**Före driftsättning:** kör SQL-filen `server/migrations/003_commissions.sql` från repots rot i rätt PostgreSQL-databas. Den skapar en separat tabell `commissions`; inga befintliga tabeller ändras. `archived_at` är NULL för pågående commissions, annars finns datumet när de lagrades. Versionen hindrar två användare från att skriva över varandras ändringar. Migreringen körs inte automatiskt.

Demoläget kräver ingen databas. Kör `node scripts/mock-sales-api.mjs` och `npm run dev -- --mode sales-demo` i två terminaler i client.

### Hitta i koden

- `src/pages/Commissions.jsx` – lista, vyer, summeringar, filter och API-anrop.
- `src/components/commissions/CommissionCard.jsx` – beställningskort.
- `src/components/commissions/CommissionDialogs.jsx` – formulär, detaljvy och bekräftelser.
- `src/components/commissions/commissionApi.js` och `commissionUtils.js` – API-adresser, beräkningar och filtrering.
- `server/routes/commissions.js` – validering och PostgreSQL-frågor.
