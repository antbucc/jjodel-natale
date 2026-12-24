# Natale con Jjodel

Gioco di auguri per la comunità [Jjodel](https://jjodel.io/): tre mini-giochi sulla metamodellazione, con soprannome e classifica. Testi in italiano e in inglese.

| Mini-gioco | Tema Jjodel | Come si gioca |
| --- | --- | --- |
| Conforme a Natale | Validazione | Ogni regalo è un oggetto del modello: si decide a tempo se è conforme al metamodello, che cambia a ogni livello (tipi, enumerazione e vincolo, riferimento). |
| Sintassi gemelle | Modelli come testo | Memory di sedici carte: si abbina il diagramma al testo dello stesso elemento. |
| Slitta a stati | Simulazione | La slitta è una macchina a stati: si eseguono a mente gli eventi e si indica lo stato finale. |

In classifica conta la somma dei punteggi migliori nei tre giochi.

## Avvio in locale

Serve Node 20 o successivo.

```bash
npm install
npm start
```

Il gioco è su http://localhost:3000. Senza `DATABASE_URL` il server usa PGlite, un Postgres che gira dentro Node e salva i dati in `data/pg`: non c'è nessun database da installare. Per azzerare la classifica locale basta cancellare la cartella `data`.

## Deploy su Railway

1. Pubblica il repository su GitHub.
2. Su Railway crea un progetto con **Deploy from GitHub repo** e scegli il repository.
3. Nel progetto aggiungi un database: **New → Database → PostgreSQL**.
4. Nel servizio del gioco, in **Variables**, aggiungi `DATABASE_URL` con valore `${{Postgres.DATABASE_URL}}`.
5. In **Settings → Networking** genera il dominio pubblico.

`railway.json` indica già il comando di avvio e il controllo di salute (`/api/health`). Le tabelle si creano da sole al primo avvio. Railway imposta `PORT` da solo.

## Struttura

```
server.js          server HTTP senza framework: file statici e API
db.js              connessione (Postgres o PGlite) e schema
public/index.html  pagina
public/style.css   stile
public/js/app.js       pagina iniziale, soprannome, classifica, fine partita
public/js/audio.js     suoni e musica di sottofondo (Web Audio, nessun file audio)
public/js/conform.js   Conforme a Natale
public/js/memory.js    Sintassi gemelle
public/js/states.js    Slitta a stati
public/img/jjodel-logo.png   logo Jjodel (il cappello è un SVG nella pagina)
```

Per aggiungere un mini-gioco: un nuovo file in `public/js` che chiama `App.register(id, { name, tag, blurb, start })`, il tag `<script>` in `index.html` e il punteggio massimo in `GAMES` dentro `server.js`.

## API

| Metodo e percorso | Corpo | Risposta |
| --- | --- | --- |
| `POST /api/players` | `{ name }` | `{ id, token, name }` |
| `POST /api/scores` | `{ id, token, game, score }` | `{ record, total, rank, bests }` |
| `GET /api/leaderboard?game=all\|conform\|memory\|states&id=…` | | `{ top: [{ name, score, me }], me }` |
| `GET /api/health` | | `{ ok: true }` |

## Dati salvati

Di ogni giocatore il database tiene solo il soprannome, l'impronta del token e, per ogni mini-gioco, il punteggio migliore e il numero di partite finite. Il token resta nel browser di chi gioca (`localStorage`) e serve a inviare i punteggi: chi cancella i dati del browser deve scegliere un nuovo soprannome.

I punteggi sono calcolati nel browser. Il server li accetta solo entro il massimo di ogni gioco e limita le scritture a 60 al minuto per indirizzo, ma non può verificare che una partita sia stata giocata davvero: va bene per un gioco di auguri, non per una gara con premi.

## Musica

Il sottofondo è un carillon sintetizzato a basso volume che alterna due canti tradizionali di pubblico dominio. Parte al primo clic e si spegne con il pulsante «Musica» in alto.
