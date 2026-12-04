# Casa Viva Portabile

Scheda Home Assistant per creare una mappa interattiva a partire da immagini. Il progetto parte vuoto. Puoi caricare piantine, arredi e icone, creare aree interattive e disegnare strisce LED.

![Demo nel soggiorno: modifica sulla piantina, clonazione, catalogo arredi ed etichette con temperatura e umidità](https://raw.githubusercontent.com/fabiogfabio/casa-viva-portabile/main/docs/anteprima.gif)

## Home Assistant

[![Apri in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=fabiogfabio&repository=casa-viva-portabile&category=plugin)

1. Aggiungi questo repository in HACS come repository personalizzato di tipo **Dashboard**, oppure carica `casa-viva-portabile.js` nella cartella `www` della configurazione Home Assistant e registra `/local/casa-viva-portabile.js` come risorsa **Modulo JavaScript**.
2. Ricarica la dashboard, scegli **Aggiungi scheda** e cerca **Casa Viva Portabile**.
3. Salva la scheda nella dashboard, poi premi **Modifica pianta** direttamente sulla mappa. Carica una nuova piantina oppure apri il JSON esportato dall’editor.
4. Trascina gli elementi sulla piantina e premi **Salva pianta**. L’editor diretto richiede un account amministratore e una dashboard modificabile dall’interfaccia di Home Assistant.

Premi **Schermo intero** dalla scheda per ingrandire la piantina. Puoi usare lo stesso pulsante mentre modifichi la pianta. Per tornare alla dashboard, premi **Esci da schermo intero**.

Per dedicare stabilmente una vista alla piantina, crea una vista di tipo **Pannello** e aggiungi **Casa Viva Portabile** come unica scheda.

Per mostrare temperatura, umidità o altri stati sulla mappa, seleziona un’entità nell’editor e scegli **Etichetta con valore**. Per duplicare un elemento grafico, selezionalo e premi **Clona arredo**. Puoi riposizionare la copia indipendentemente.

Le piantine e le immagini importate vengono memorizzate nella configurazione della scheda. Il modulo JavaScript distribuito contiene l’editor e la scheda e parte da un progetto vuoto.

## Catalogo arredi

In **Modifica pianta → Catalogo arredi** trovi tavoli, sedie, divani, letti, mobili contenitori e piante, con dieci varianti per categoria. Scegli un arredo per aggiungerlo al centro della pianta e poi trascinalo nella posizione desiderata. Per usare immagini tue, scegli **Importa arredi**.

[Guida per creare arredi con l’IA](https://github.com/fabiogfabio/casa-viva-portabile/blob/main/docs/arredi-con-ia.md)

## Editor offline

Apri `editor-piantine.html` dalla cartella del repository. Il catalogo è incluso nella cartella `assets`. Puoi esportare un unico JSON che contiene le immagini e le posizioni. Le entità inserite tramite ID diventano interattive quando il progetto è importato nella scheda Home Assistant.

## Build e aggiornamenti

Esegui `node build.mjs` per ricreare `casa-viva-portabile.js`. Per pubblicare un aggiornamento, includi il file generato nel commit e allegalo a una release GitHub con un tag di versione. HACS può quindi proporre la nuova versione come aggiornamento.

[Risorse Lovelace](https://contributors.home-assistant.io/frontend/custom-ui/resources/) · [Distribuzione tramite HACS](https://hacs.xyz/docs/publish/plugin/)
