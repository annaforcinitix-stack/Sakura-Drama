# Sakura Universe 🌸

App web in italiano dedicata ai drama asiatici: catalogo, liste personali,
tracciamento episodi, calendario delle uscite, OST, news e Community fan.
È una PWA installabile su telefono e desktop.

## Stack

- **React 19 + TypeScript + Vite** (nessun router, nessuna libreria UI)
- **TMDb API** per catalogo, dettagli, cast, recensioni e disponibilità
- **Firebase** (Auth + Realtime Database) per account, sincronizzazione
  profilo e Community
- **Vercel** per hosting e anteprime delle pull request

## Comandi

```bash
npm install     # installa le dipendenze
npm run dev     # sviluppo locale
npm test        # test delle regole di raccomandazione
npm run lint    # oxlint
npm run build   # typecheck + build di produzione in dist/
npm run preview # anteprima locale della build
```

Prima di aprire una pull request, `npm test`, `npm run lint` e
`npm run build` devono passare. Ogni PR riceve un'anteprima Vercel:
controllala prima di unire in `main`.

## Struttura

`src/App.tsx` è solo l'orchestrazione (stato globale e composizione delle
sezioni). La logica e l'interfaccia vivono in moduli dedicati:

| Area | File principali |
| --- | --- |
| Tipi e costanti condivise | `appTypes.ts` |
| Catalogo e dati TMDb | `catalogData.ts`, `DramaCatalog.tsx` |
| Home e Scegli per me | `SakuraHome.tsx`, `DramaPicker.tsx`, `useHomeCalendarData.ts` |
| Regole di raccomandazione | `recommendationRules.ts` (+ test) |
| Scheda drama / attore | `DramaPanel.tsx`, `ActorPanel.tsx`, `useDramaActorDetail.ts` |
| Liste e tracker episodi | `SakuraLists.tsx`, `ListsPanel.tsx`, `useListsTracker.ts` |
| Account e profilo | `useAccountActions.ts`, `useProfileSync.ts`, `ProfilePanel.tsx` |
| Community | `CommunityPanel.tsx`, `useCommunityState.ts`, `useCommunityActions.ts` |
| News / OST / Calendario | `SakuraNews.tsx`, `SakuraOst.tsx`, `CalendarPanel.tsx` |
| Import, backup, condivisione | `useCollectionTools.ts`, `CollectionBackup.tsx` |
| Navigazione e pulsante indietro | `useAppNavigation.ts` |
| Installazione PWA | `useInstallApp.ts` |

## PWA

I file PWA serviti in produzione stanno **solo** in `public/`:

- `public/manifest.json` — nome, colori e icone dell'app installata
- `public/sw.js` — service worker (network-first con fallback in cache
  per le richieste same-origin)
- icone `public/sakura-su-*.png`

Il service worker viene registrato in `index.html`. L'invito
all'installazione è gestito da `useInstallApp.ts` (prompt su Android,
istruzioni Condividi → Aggiungi alla schermata Home su iPhone).

## Sicurezza e chiavi API

Le chiavi TMDb e Firebase sono nel codice client, come è normale per
un'app web senza backend: **non sono segreti** e chiunque può leggerle
nel bundle. La protezione vera sta nelle restrizioni lato servizio:

1. **Firebase / Google Cloud**: limita la chiave API per referrer HTTP
   ai domini dell'app (produzione + anteprime Vercel) e verifica le
   regole del Realtime Database: ogni utente deve poter leggere/scrivere
   solo i propri dati privati; la directory pubblica deve contenere solo
   ciò che è pensato per essere pubblico.
2. **TMDb**: la chiave è di sola lettura; se viene abusata, rigenerala
   dal pannello TMDb.
3. Non committare mai password, token GitHub o file `.env` reali
   (sono già esclusi da `.gitignore`). Vedi `.env.example` per i nomi
   delle variabili previste se in futuro le chiavi passeranno da
   variabili d'ambiente Vite (`VITE_*`): ricorda che anche quelle
   finiscono nel bundle client, quindi servono solo a tenere le chiavi
   fuori dal repository, non a renderle segrete. Un vero segreto
   richiede un proxy/backend.

## Dati e contenuti

I dati su drama, cast e disponibilità provengono da TMDb: verifica
attribuzione e condizioni d'uso prima di un eventuale uso commerciale.
Le disponibilità sulle piattaforme italiane possono cambiare: l'app
mostra la fonte e invita a verificare sul servizio.
