# Casa Viva Portabile

Scheda Home Assistant per creare una mappa interattiva a partire da immagini. Il progetto parte vuoto. Puoi caricare piantine, arredi e icone, creare aree interattive e disegnare strisce LED.

![Demo animata: arredi ed entità sulla piantina, disegno della striscia LED e accensione e spegnimento da Home Assistant](https://raw.githubusercontent.com/fabiogfabio/casa-viva-portabile/main/docs/anteprima.gif)

## Home Assistant

[![Apri in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=fabiogfabio&repository=casa-viva-portabile&category=plugin)

1. Aggiungi questo repository in HACS come repository personalizzato di tipo **Dashboard**, oppure carica `casa-viva-portabile.js` nella cartella `www` della configurazione Home Assistant e registra `/local/casa-viva-portabile.js` come risorsa **Modulo JavaScript**.
2. Ricarica la dashboard, scegli **Aggiungi scheda** e cerca **Casa Viva Portabile**.
3. Carica una nuova piantina oppure scegli **Apri progetto** e seleziona il JSON esportato dall’editor.
4. Scegli **Applica alla scheda** e salva la scheda.

Le piantine e le immagini importate vengono memorizzate nella configurazione della scheda. Il modulo JavaScript distribuito contiene l’editor e la scheda e parte da un progetto vuoto.

## Editor offline

Apri `editor-piantine.html` nel browser. Puoi esportare un unico JSON che contiene le immagini e le posizioni. Le entità inserite tramite ID diventano interattive quando il progetto è importato nella scheda Home Assistant.

## Build e aggiornamenti

Esegui `node build.mjs` per ricreare `casa-viva-portabile.js`. Per pubblicare un aggiornamento, includi il file generato nel commit e allegalo a una release GitHub con un tag di versione. HACS può quindi proporre la nuova versione come aggiornamento.

[Risorse Lovelace](https://contributors.home-assistant.io/frontend/custom-ui/resources/) · [Distribuzione tramite HACS](https://hacs.xyz/docs/publish/plugin/)
