# MyWorkout – Scheda Dave

Webapp statica (React + Vite) per spuntare ogni giorno gli esercizi/serie completati della scheda.

- **Allenamento**: scegli data e Scheda 1/2, spunta le singole serie (o tutto l'esercizio), timer di recupero, note.
- **Storico**: allenamenti passati con percentuale di completamento.
- **Massimali**: modifica BW e 1RM, tabella carichi calcolata, backup/ripristino dati.

I dati restano nel browser (localStorage) del dispositivo.

## Sviluppo

```bash
npm install
npm run dev      # sviluppo
npm run build    # genera la cartella docs/ servita da GitHub Pages
```

Dopo ogni modifica al codice esegui `npm run build` e committa anche `docs/`.
Per modificare gli esercizi: `src/data.js`.
