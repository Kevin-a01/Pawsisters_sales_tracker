# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript and enable type-aware lint rules. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.


## Testa den nya Sales Tracker-designen

Vanlig utveckling: starta din befintliga backend på port 5000 och kör
`npm run dev` i client. Använd en separat testdatabas eftersom en Git-branch
inte skiljer databaser åt.

För att prova försäljningsvyerna, kalendern och Inventory utan databas:

1. I client, kör `node scripts/mock-sales-api.mjs`.
2. I en annan terminal i client, kör `npm run dev -- --mode sales-demo`.
3. Öppna /sales-tracker, / för kalendern eller /inventory. Demoläget använder
   endast lokal testdata för alla tre vyerna.
   Testdatan återställs när mockservern startas om.

Inga nya backend-endpoints har införts. Den befintliga backend har ingen
uppdateringsroute för enskilda produkter. Därför finns inte redigering i den
nya listan; registrering, borttagning och arkivering finns kvar. Flera valda
betalsätt sparas som tidigare och summeras separat för att inte räkna samma
pris flera gånger. T-M delas 50/50 (ett eventuellt udda öre läggs på T).

Observera att arkiveringsendpointen raderar alla aktiva produkter. Frontend
kontrollerar före arkivering att produkterna motsvarar hela den aktiva listan
och låter användaren välja ett enda målkonvent. Kontrollen är inte en
transaktion i databasen; en atomicitetslösning kräver en backendändring.

Inventory-demot stöder produktbilder (JPG/PNG), skapande, pris- och antaländring
samt borttagning. Bilder sparas tillfälligt i testserverns minne, inte i Cloudinary.
Lagersaldot minskar vid en demoförsäljning med matchande produktnamn, som i den
befintliga backend.
