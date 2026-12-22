# Casa Viva Portabile

Scheda Home Assistant per creare una mappa interattiva a partire da immagini. Il progetto parte vuoto. Puoi caricare piantine, arredi e icone, creare aree interattive e disegnare strisce LED.

![Demo nel soggiorno: piantina adattiva, sfondi, arredi di catalogo ed etichette con temperatura e umidità](https://raw.githubusercontent.com/fabiogfabio/casa-viva-portabile/main/docs/anteprima.gif)

## Home Assistant

[![Apri in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=fabiogfabio&repository=casa-viva-portabile&category=plugin)

1. Aggiungi questo repository in HACS come repository personalizzato di tipo **Dashboard**, oppure carica `casa-viva-portabile.js` nella cartella `www` della configurazione Home Assistant e registra `/local/casa-viva-portabile.js` come risorsa **Modulo JavaScript**.
2. Ricarica la dashboard, scegli **Aggiungi scheda** e cerca **Casa Viva Portabile**.
3. Salva la scheda nella dashboard, poi premi **Modifica pianta** direttamente sulla mappa. Carica una nuova piantina oppure apri il JSON esportato dall’editor.
4. Trascina gli elementi sulla piantina e premi **Salva pianta**. L’editor diretto richiede un account amministratore e una dashboard modificabile dall’interfaccia di Home Assistant.

Premi **Crea pagina intera** sulla scheda con un account amministratore. Casa Viva usa una vista **Pannello** di Home Assistant. Se la scheda è l’unica della vista, occupa quella stessa pagina. Se la vista contiene altre schede, viene creata una nuova pagina Casa Viva con la piantina. La mappa si adatta allo spazio disponibile e mantiene le proporzioni.

## Layout, stanze e comandi

- In **Modifica pianta → Layout della pagina** scegli i pannelli a destra, a sinistra, sopra o sotto. Con **Personalizzato** puoi assegnare una posizione a ogni pannello, cambiarne l’ordine o nasconderlo.
- In **Stanze** disegna un rettangolo con due tocchi oppure traccia un contorno libero. Selezionando la stanza sulla plancia puoi evidenziarla e filtrare i dispositivi collocati nell’area.
- In **Entità della piantina** collega temperatura, umidità, termostato, consumo e persone. Le luci e i dispositivi si ricavano dai punti già associati alle entità. I dettagli dei dispositivi aprono i controlli di Home Assistant.

Per mostrare temperatura, umidità o altri stati sulla mappa, seleziona un’entità nell’editor e scegli **Etichetta con valore**. Per duplicare un elemento grafico, selezionalo e premi **Clona arredo**. Con **Specchia in orizzontale** e **Specchia in verticale** puoi ribaltare un arredo mantenendo la rotazione e la posizione.

### Pannello per piantina

- Apri **Modifica pianta → Pannello della piantina → Personalizza pannello**. Aggiungi anche più blocchi dello stesso tipo, riordinali e scegli dove mostrarli. Puoi usare blocchi di stanze, arredi, etichette, dispositivi, luci, clima, energia e presenze oppure creare gruppi con elementi diversi.
- Per ogni blocco puoi impostare il titolo, scegliere gli elementi, filtrarli per stanza, cambiarne l’ordine e decidere cosa succede al tocco. Puoi anche impostare la larghezza della colonna destra e scegliere quali blocchi si aprono già chiusi.
- Da **Stanze** puoi aggiungere, rinominare, ridisegnare o eliminare una stanza. Da **Arredi ed etichette** puoi aggiungere o importare un arredo, creare un’etichetta di testo o collegata a un’entità e modificare o eliminare gli elementi. Nella plancia, se sei amministratore, i blocchi configurati offrono collegamenti diretti all’editor.
- Il pannello si salva per la piantina corrente e si esporta insieme al progetto. Con **Usa layout della pagina** puoi tornare alla disposizione condivisa.

## Mappa su telefono

Nelle viste **Pannello** la piantina si apre intera automaticamente su schermi piccoli. Si adatta al passaggio da verticale a orizzontale e resta visibile senza scorrere. **Riduci** torna ai pannelli; nelle altre viste puoi aprirla con **Piantina intera**. Per aprirla avviando Home Assistant, imposta come predefinita la dashboard che contiene la vista Pannello.

## Tapparelle animate

1. In **Modifica pianta** aggiungi o seleziona un’entità `cover.*`.
2. In **Forma** scegli **Tapparella animata**, trascinala sul vetro e regola larghezza, altezza e rotazione per adattarla alla finestra.
3. Salva la pianta. Le lamelle seguono la posizione inviata da Home Assistant durante l’apertura e la chiusura. Tocca la tapparella per aprire i comandi nativi.

## Sfondo della piantina

Apri **Modifica pianta → Piantine → Sfondo**. Puoi scegliere una tinta unita, un pattern colorato o una texture. Con **Importa sfondo** puoi caricare un’immagine e impostarla come trama ripetuta o come sfondo a copertura. Ogni piantina conserva il suo sfondo nel progetto. Una piantina con trasparenza lascia vedere lo sfondo anche tra le stanze.

Le piantine e le immagini importate vengono memorizzate nella configurazione della scheda. Il modulo JavaScript distribuito contiene l’editor e la scheda e parte da un progetto vuoto.

## Catalogo arredi

In **Modifica pianta → Catalogo arredi** trovi 85 arredi tra tavoli, sedie, divani, letti, mobili contenitori e piante. I 25 arredi ispirati a modelli IKEA sono nelle rispettive categorie e iniziano con **IKEA**. Scegli un arredo per aggiungerlo al centro della pianta e poi trascinalo nella posizione desiderata. Per usare immagini tue, scegli **Importa arredi**.

Nella categoria **Porte e finestre** trovi una finestra e tre tipi di porta. Posizionali sulla piantina, poi usa i controlli dell’elemento per regolarne dimensione e rotazione.

Seleziona un arredo sulla piantina e usa **Colore arredo** per cambiarne la tinta. **Ripristina colore originale** rimuove la modifica. Il JSON esportato conserva la tinta insieme all’immagine originale.

[Guida per creare arredi con l’IA](https://github.com/fabiogfabio/casa-viva-portabile/blob/main/docs/arredi-con-ia.md)

## Editor offline

Apri `editor-piantine.html` dalla cartella del repository. Il catalogo è incluso nella cartella `assets`. Puoi esportare un unico JSON che contiene le immagini e le posizioni. Le entità inserite tramite ID diventano interattive quando il progetto è importato nella scheda Home Assistant.

## Build e aggiornamenti

Esegui `node build.mjs` per ricreare `casa-viva-portabile.js`. Per pubblicare un aggiornamento, includi il file generato nel commit e allegalo a una release GitHub con un tag di versione. HACS può quindi proporre la nuova versione come aggiornamento.

[Risorse Lovelace](https://contributors.home-assistant.io/frontend/custom-ui/resources/) · [Distribuzione tramite HACS](https://hacs.xyz/docs/publish/plugin/)
