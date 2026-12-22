const cardTag = 'casa-viva-portabile';
const editorTag = cardTag + '-editor';
const imageData = /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/;
const entityId = /^[a-z0-9_]+\.[a-z0-9_]+$/;
const shapes = new Set(['icon','custom-icon','label','circle','rectangle','shutter']);
const coverId = /^cover\.[a-z0-9_]+$/;
const compactMapQuery = '(max-width:760px), (max-width:1100px) and (max-height:620px) and (orientation:landscape)';
const hasImage = value => typeof value === 'string' && imageData.test(value);
const inRange = (value,min,max) => Number.isFinite(value) && value>=min && value<=max;
const svg = 'http://www.w3.org/2000/svg';
const ledEntity = /^(light|switch)\.[a-z0-9_]+$/;
const vector = coordinates => coordinates.map(value=>value*10).join(' ');
const canToggle = id => /^(light|switch|fan|humidifier)\./.test(id);

function validate(project) {
  if (project?.type !== 'editor-piantine' || project.version !== 1 || !Array.isArray(project.plans)) {
    throw Error('Seleziona un progetto esportato da Editor piantine.');
  }
  const cleanEntries = (entries,parse) => {
    if (!Array.isArray(entries)) throw Error('Formato del progetto non valido.');
    const ids = new Set();
    return entries.map(value => {
      if (typeof value?.id !== 'string' || typeof value.name !== 'string' || ids.has(value.id)) {
        throw Error('Nome o identificatore del progetto non valido.');
      }
      ids.add(value.id);
      return {id:value.id,name:value.name,...parse(value)};
    });
  };
  return {type:project.type,version:project.version,layout:casaVivaWorkspace.layout(project.layout),plans:cleanEntries(project.plans,plan => {
    if (!hasImage(plan.image)) throw Error('Immagine della piantina non valida.');
    const point = value => {
      if (!Array.isArray(value) || value.length!==2 || value.some(n=>!inRange(n,0,100))) {
        throw Error('Coordinate LED non valide.');
      }
      return value;
    };
    const strips = cleanEntries(plan.strips ?? [],strip => {
      if (!ledEntity.test(strip.entity) || !Array.isArray(strip.segments) || !strip.segments.length) {
        throw Error('Tracciato LED non valido.');
      }
      return {entity:strip.entity,start:point(strip.start),segments:strip.segments.map(segment=>({
        end:point(segment?.end),...(segment.control == null ? {} : {control:point(segment.control)})
      }))};
    });
    const background = casaVivaBackgrounds.normalize(plan.background);
    return {image:plan.image,strips,...casaVivaWorkspace.plan(plan),...(background ? {background} : {}),items:cleanEntries(plan.items,item => {
      const {x,y,width,angle,image} = item;
      if (!inRange(x,0,100) || !inRange(y,0,100) || !inRange(width,1,100) || !inRange(angle,0,360)) {
        throw Error('Posizione o dimensione di un elemento non valida.');
      }
      if (item.kind === 'entity') {
        if (typeof item.entity !== 'string' || (item.entity && !entityId.test(item.entity)) ||
            !shapes.has(item.shape) || (image != null && !hasImage(image))) {
          throw Error('Configurazione di un’entità non valida.');
        }
        if (item.shape === 'shutter' && ((item.entity && !coverId.test(item.entity)) ||
            (item.shutterHeight != null && !inRange(item.shutterHeight,10,500)))) {
          throw Error('Configurazione della tapparella non valida.');
        }
        const tap=['toggle','more-info'].includes(item.tap)?item.tap:undefined;
        const shape = item.shape==='icon' && image ? 'custom-icon' : item.shape;
        return {x,y,width,angle,image:image || null,kind:'entity',entity:item.entity,shape,
          ...(item.shape==='shutter' && item.shutterHeight != null ? {shutterHeight:item.shutterHeight} : {}),
          ...(tap?{tap}:{})};
      }
      if (item.kind==='text') return {x,y,width,angle,kind:'text'};
      if (!hasImage(image)) throw Error('Immagine di un arredo non valida.');
      return {x,y,width,angle,image,...(item.mirrorX===true?{mirrorX:true}:{}),...(item.mirrorY===true?{mirrorY:true}:{}),
        ...(casaVivaFurnitureColor.valid(item.color)?{color:item.color}:{})};
    })};
  })};
}

const styles = String.raw`
  :host {display:block;min-width:0}
  ha-card {overflow:hidden; display:block; min-width:0}
  :host([data-panel]) ha-card {width:100%;border:0;border-radius:0;min-height:calc(100dvh - 112px)}
  :host([data-panel]) casa-viva-portabile-editor {--casa-viva-editor-height:max(380px,calc(100dvh - 170px))}
  .workspace {display:grid;grid-template-columns:0 minmax(0,1fr) 0;grid-template-areas:"top top top" "left center right" "bottom bottom bottom";
    align-items:start;gap:12px;padding:0 clamp(8px,2vw,24px) 20px;box-sizing:border-box}
  .workspace.has-left {grid-template-columns:minmax(160px,24%) minmax(0,1fr) 0}
  .workspace.has-right {grid-template-columns:0 minmax(0,1fr) minmax(160px,min(var(--right-panel-width,24%),45%))}
  .workspace.has-left.has-right {grid-template-columns:minmax(150px,21%) minmax(0,1fr) minmax(150px,min(var(--right-panel-width,21%),42%))}
  .region {min-width:0;display:grid;gap:10px;align-content:start}
  .region.top {grid-area:top}.region.left {grid-area:left}.region.center {grid-area:center}
  .region.right {grid-area:right}.region.bottom {grid-area:bottom}
  @media(min-width:761px) {
    :host([data-panel]) .region:is(.left,.right) {max-height:var(--workspace-side-height,70dvh);overflow-y:auto}
  }
  .region:is(.top,.bottom) {grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr))}
  .region:not(:has(> :not([hidden]))) {display:none}
  .module {padding:10px;background:var(--card-background-color,#fff);color:var(--primary-text-color,#202124);
    border:1px solid var(--divider-color,#d7e0d9);border-radius:11px;min-width:0}
  .module[hidden] {display:none}
  .module h2 {font:600 14px/1.3 system-ui,sans-serif;margin:0 0 7px}
  .module summary {font-weight:600;cursor:pointer}
  .module[open] summary {margin-bottom:8px}
  .panel-entry {display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px}
  .panel-manage {padding:8px;border:1px solid var(--divider-color,#cdd6d0);border-radius:8px;
    background:var(--card-background-color,#fff);color:inherit;cursor:pointer}
  .module-content {display:grid;gap:5px}
  .region:is(.top,.bottom) .module-content,.rooms .module-content {display:flex;flex-wrap:wrap}
  .module button {border:1px solid var(--divider-color,#cdd6d0);border-radius:7px;background:transparent;
    color:inherit;padding:5px 8px;display:flex;align-items:center;justify-content:space-between;gap:6px;min-height:34px;
    text-align:left;overflow-wrap:anywhere;cursor:pointer}
  .module button strong {color:var(--secondary-text-color,currentColor);text-align:right}
  .module button.on,.module button[aria-pressed=true] {border-color:var(--primary-color,#297b58);color:var(--primary-color,#297b58)}
  .thermostat {display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:4px;text-align:center}
  .thermostat button:first-child {grid-column:1/-1}
  .room-outline {position:absolute;box-sizing:border-box;border:2px solid #ffc96e;background:#ffc96e18;pointer-events:none;z-index:5}
  .room-light {position:absolute;pointer-events:none;z-index:1;background:radial-gradient(ellipse at center,var(--room-light),transparent 74%)}
  .outside-room {opacity:.25}
  .map-frame[data-period=night] > .map > img {filter:brightness(.78)}
  .map-frame[data-period=night] .map-lamp.on {filter:drop-shadow(0 0 7px #ffc578)}
  :host(:not([data-panel])) .workspace {gap:6px;padding-inline:8px;grid-template-columns:minmax(0,1fr)!important;
    grid-template-areas:"top" "center" "left" "right" "bottom"}
  @media(max-width:760px) {
    .workspace {gap:8px;grid-template-columns:minmax(0,1fr)!important;grid-template-areas:"top" "center" "left" "right" "bottom"}
    .region:is(.left,.right,.bottom) {grid-template-columns:repeat(auto-fit,minmax(min(100%,155px),1fr))}
    .region.top .module-content {flex-wrap:nowrap;overflow-x:auto}
    .region.top .module-content > * {flex:none}
  }
  .map-frame {display:grid; justify-items:center; min-width:0}
  .map-frame[data-zoomed] {display:block;overflow:auto;max-height:var(--map-available-height,65dvh)}
  .map-frame[data-zoomed] .map {width:calc(100% * var(--map-zoom,1))}
  .map-frame[data-plan-background] {padding:clamp(6px,1.5vw,16px)}
  .map {width:min(100%,calc(var(--map-available-height,max(140px,100dvh - 10rem)) * var(--plan-ratio,1)))}
  header {padding:10px 12px; display:flex; flex-wrap:wrap; gap:8px}
  ha-card[data-plan-background] > header {background:var(--card-background-color,#fff);color:var(--primary-text-color,#202124);border-bottom:1px solid var(--divider-color,#d7e0d9);margin-bottom:10px}
  header h1 {margin:0 auto 0 0;align-self:center;font:650 clamp(16px,2.4vw,25px)/1.15 system-ui,sans-serif}
  header[hidden] {display:none}
  header button {font:inherit; color:inherit; padding:6px 12px; border:1px solid var(--divider-color,#aaa);
    border-radius:8px; background:transparent; cursor:pointer}
  header button[aria-pressed=true] {border-color:var(--primary-color); color:var(--primary-color)}
  header .edit {margin-inline-start:auto}
  p {padding:12px 16px}
  .led-map {position:absolute; inset:0; width:100%; height:100%; pointer-events:none;z-index:3}
  .led-map path {fill:none; stroke-linecap:round; vector-effect:non-scaling-stroke}
  .led-rail {stroke:#d9ceaa; stroke-width:2; stroke-dasharray:1 5}
  .led-strip.on .led-rail {stroke:var(--led-color,#ffe3a3); stroke-width:3; filter:drop-shadow(0 0 3px var(--led-color,#ffe3a3))}
  .led-hit {stroke:transparent; stroke-width:18; pointer-events:stroke; cursor:pointer}
  .led-strip:focus-visible .led-rail {stroke-width:5}
  .map {position:relative; isolation:isolate; overflow:hidden}
  img {display:block; width:100%; height:auto}
  .object {position:absolute; transform:translate(-50%,-50%) rotate(var(--angle)); padding:0;
    border:0; background:none; color:inherit;z-index:2}
  .object img {transform:scale(var(--mirror-x,1),var(--mirror-y,1));filter:var(--furniture-color-filter,none)}
  .object[data-panel-selected] {outline:2px solid var(--primary-color,#1475aa);outline-offset:3px;z-index:6}
  .object.map-text {width:max-content!important;max-width:var(--label-max,12rem);padding:3px 6px;border-radius:4px;
    background:var(--card-background-color,#fff);color:var(--primary-text-color,#202020);
    overflow-wrap:anywhere;font:600 12px/1.2 system-ui,sans-serif;text-align:center}
  button.object {cursor:pointer; display:grid; place-items:center; aspect-ratio:1}
  button.object[aria-disabled=true] {cursor:default}
  button.object img {height:100%; object-fit:contain; pointer-events:none}
  button.object[data-shape=circle] {clip-path:circle(50%)}
  button.object[data-shape=rectangle] {aspect-ratio:1.6}
  button.object:focus-visible {outline:0; box-shadow:inset 0 0 0 2px var(--primary-color,#1475aa)}
  button.object[data-shape=icon] ha-state-icon {display:grid; place-items:center; width:100%; height:100%;
    background:transparent; color:var(--primary-text-color,#202020); pointer-events:none}
  button.object[data-shape=icon].on ha-state-icon {color:var(--state-light-active-color,#dc8a00)}
  button.object[data-shape=label] {width:max-content!important; max-width:9rem; min-height:24px;
    aspect-ratio:auto; padding:3px 6px; border:1px solid var(--divider-color,#aaa); border-radius:4px;
    background:var(--card-background-color,#fff); color:var(--primary-text-color,#202020);
    font:600 12px/1.2 system-ui,sans-serif; text-align:center}
  button.object[data-shape=shutter] {
    aspect-ratio:var(--shutter-ratio,.77); padding:0; overflow:hidden; border:1px solid #53697c;
    background:linear-gradient(145deg,#8fb8c8a8,#3c6685a8);
  }
  .shutter-slats {
    position:absolute; inset:0 0 auto; height:var(--shutter-closed,0%); overflow:hidden; pointer-events:none;
    background:repeating-linear-gradient(#53697c 0 3px,#c0d0da 3px 4px); transition:height 220ms linear;
  }
  .shutter-slats::after {content:"";position:absolute;inset:auto 0 0;height:2px;background:#dce7ed}
  button.object[data-moving] .shutter-slats {transition-duration:850ms}
  button.object[data-shape=shutter][aria-disabled=true] .shutter-slats {visibility:hidden}
  @media(prefers-reduced-motion:reduce) {.shutter-slats {transition:none}}
  .map-focus {position:fixed;inset:0;width:100dvw;max-width:none;height:100dvh;max-height:none;
    border:0;margin:0;padding:0;box-sizing:border-box;overflow:clip;
    color:var(--primary-text-color,#202124);background:var(--card-background-color,#fff)}
  .map-focus[open] {display:grid;grid-template-rows:auto minmax(0,1fr)}
  .map-focus > header {justify-content:space-between;padding:8px max(8px,env(safe-area-inset-right)) 0 max(8px,env(safe-area-inset-left));padding-top:max(8px,env(safe-area-inset-top))}
  .map-focus > header > div {display:flex;flex-wrap:wrap;gap:4px}
  .map-focus button {min-height:44px}
  .map-focus > .map-frame {display:grid;place-items:center;overflow:clip;box-sizing:border-box;padding-bottom:max(6px,env(safe-area-inset-bottom))}
  :host([data-compact-map]) button[data-zoom-step] {display:none}
  :host(:not([data-compact-map])) button[data-open-map] {display:none}
  @media(orientation:landscape) {
    .map-focus[open] {grid-template-rows:minmax(0,1fr)}
    .map-focus header {position:absolute;inset:0 0 auto;z-index:5;pointer-events:none}
    .map-focus header button {pointer-events:auto}
    .map-focus > .map-frame {padding-top:max(8px,env(safe-area-inset-top))}
  }
  .value {max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; pointer-events:none}
`;

function artwork(source,alt='') {
  const image = document.createElement('img');
  image.src = source;
  image.alt = alt;
  image.draggable = false;
  return image;
}

class PortableMap extends HTMLElement {
  #root = this.attachShadow({mode:'open'});
  #nodes = [];
  #editButton;
  #editor;
  #saving = false;
  #mapFrame;
  #workspace;
  #toolbar;
  #panelButton;
  #zoom=1;
  #focusMap;
  #mapOpener;
  #mapFocused=false;
  #autoFocusDone=false;
  #compact=matchMedia(compactMapQuery);
  #toolbarObserver = new ResizeObserver(()=>this.fitMap());

  static getConfigElement() { return document.createElement(editorTag); }
  static getStubConfig() { return {}; }

  setConfig(config) {
    if (this.#editor) return;
    this.config = config;
    this.project = config.project ? validate(config.project) : null;
    this.plans = this.project?.plans || [];
    if (!this.plans.some(plan => plan.id === this.selected)) this.selected = this.plans[0]?.id;
    this.render();
  }

  set hass(value) {
    this.homeAssistant = value;
    if (this.#editButton) this.#editButton.hidden = !value?.user?.is_admin;
    if (this.#panelButton) this.#panelButton.hidden = !value?.user?.is_admin || this.hasAttribute('data-panel');
    if (this.#editor) this.#editor.hass = value;
    this.updateEntities();
    this.#workspace?.update();
  }

  getCardSize() { return 7; }
  getGridOptions() { return {columns:'full',rows:'auto'}; }
  get markers() { return this.#nodes; }

  connectedCallback() {
    let node=this;
    while (node && node.localName!=='hui-panel-view') node=node.parentElement||node.getRootNode()?.host;
    this.toggleAttribute('data-panel',Boolean(node));
    if (this.#panelButton) this.#panelButton.hidden = Boolean(node) || !this.homeAssistant?.user?.is_admin;
    window.addEventListener('resize',this.fitMap);
    window.visualViewport?.addEventListener('resize',this.fitMap);
    this.#compact.addEventListener('change',this.fitMap);
    if (this.#toolbar) this.#toolbarObserver.observe(this.#toolbar);
    if (this.#workspace) this.#toolbarObserver.observe(this.#workspace.regions.top);
    this.fitMap();
  }

  disconnectedCallback() {
    window.removeEventListener('resize',this.fitMap);
    window.visualViewport?.removeEventListener('resize',this.fitMap);
    this.#compact.removeEventListener('change',this.fitMap);
    this.#toolbarObserver.disconnect();
  }

  fitMap = () => {
    const frame = this.#mapFrame;
    if (!frame?.isConnected) return;
    const compact=this.#compact.matches;
    this.toggleAttribute('data-compact-map',compact);
    if (!compact && this.#mapFocused) this.closeMap();
    if (compact && this.hasAttribute('data-panel') && !this.#autoFocusDone) this.openMap();
    if (this.#mapFocused) {
      const {paddingTop,paddingBottom}=getComputedStyle(frame);
      const frameHeight=frame.clientHeight-parseFloat(paddingTop)-parseFloat(paddingBottom);
      frame.style.setProperty('--map-available-height',Math.max(1,frameHeight)+'px');
      return;
    }
    const viewportHeight = window.innerHeight;
    const top = Math.min(Math.max(0,frame.getBoundingClientRect().top),viewportHeight*(this.hasAttribute('data-panel') ? .70 : .42));
    const style = getComputedStyle(frame);
    const padding = parseFloat(style.paddingTop)+parseFloat(style.paddingBottom);
    const available = Math.max(140,viewportHeight-top-padding-16);
    frame.style.setProperty('--map-available-height',available+'px');
    this.#workspace?.body.style.setProperty('--workspace-side-height',available+'px');
  };

  selectPlan(id) {
    if (id===this.selected) return;
    this.selected=id;
    this.#zoom=1;
    this.render();
  }

  openMap() {
    if (!this.#focusMap?.isConnected || !this.#mapFrame) return;
    this.#autoFocusDone=true;
    this.#mapFocused=true;
    this.#mapFrame.removeAttribute('data-zoomed');
    this.#focusMap.append(this.#mapFrame);
    if (!this.#focusMap.open) this.#focusMap.showModal();
    this.fitMap();
  }

  closeMap() {
    this.#mapFocused=false;
    if (this.#focusMap?.open) this.#focusMap.close();
    if (this.#mapFrame) {
      this.#workspace.regions.center.prepend(this.#mapFrame);
      this.#mapFrame.toggleAttribute('data-zoomed',this.#zoom>1);
    }
    this.#mapOpener?.focus({preventScroll:true});
  }

  createMapDialog() {
    const dialog=document.createElement('dialog');
    dialog.className='map-focus';
    dialog.setAttribute('aria-label','Piantina a schermo intero');
    const bar=document.createElement('header');
    const tabs=document.createElement('div');
    for (const plan of this.plans.length>1 ? this.plans : []) {
      const tab=document.createElement('button');
      tab.type='button';
      tab.textContent=plan.name;
      tab.setAttribute('aria-pressed',String(plan.id===this.selected));
      tab.onclick=()=>this.selectPlan(plan.id);
      tabs.append(tab);
    }
    const close=document.createElement('button');
    close.type='button';
    close.textContent='Riduci';
    close.autofocus=true;
    close.onclick=()=>{
      this.closeMap();
      this.fitMap();
    };
    dialog.addEventListener('cancel',event=>{
      event.preventDefault();
      close.click();
    });
    bar.append(tabs,close);
    dialog.append(bar);
    return dialog;
  }

  render() {
    const plan = this.plans.find(value => value.id === this.selected);
    this.#nodes = [];
    const style = document.createElement('style');
    style.textContent = styles;
    const card = document.createElement('ha-card');
    this.#toolbarObserver.disconnect();
    this.#mapFrame = undefined;
    this.#focusMap = undefined;
    this.#workspace = undefined;
    this.#root.replaceChildren(style,card);
    const header = document.createElement('header');
    this.#toolbar=header;
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'edit';
    edit.textContent = 'Modifica pianta';
    edit.hidden = !this.homeAssistant?.user?.is_admin;
    edit.onclick = () => this.openEditor(card,header);
    this.#editButton = edit;
    const panel=document.createElement('button');
    panel.type='button';
    panel.textContent='Crea pagina intera';
    panel.hidden=this.hasAttribute('data-panel')||!this.homeAssistant?.user?.is_admin;
    panel.onclick=()=>this.createPanel(panel);
    this.#panelButton=panel;
    if (!plan) {
      const hint = document.createElement('p');
      hint.textContent = 'Aggiungi una piantina o apri un progetto JSON.';
      header.append(edit,panel);
      card.append(header,hint);
      return;
    }
    if (this.plans.length===1) {
      const title=document.createElement('h1');
      title.textContent=plan.name;
      header.append(title);
    }
    for (const candidate of this.plans.length > 1 ? this.plans : []) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = candidate.name;
      button.setAttribute('aria-pressed',String(candidate===plan));
      button.onclick = () => this.selectPlan(candidate.id);
      header.append(button);
    }
    for (const [label,step,description] of [['−',-.25,'Riduci piantina'],['+',.25,'Ingrandisci piantina']]) {
      const zoom=document.createElement('button');
      zoom.type='button';
      zoom.textContent=label;
      zoom.dataset.zoomStep='';
      zoom.setAttribute('aria-label',description);
      zoom.onclick=()=>{
        this.#zoom=Math.max(1,Math.min(3,this.#zoom+step));
        frame.toggleAttribute('data-zoomed',this.#zoom>1);
        frame.style.setProperty('--map-zoom',this.#zoom);
      };
      header.append(zoom);
    }
    this.#mapOpener=document.createElement('button');
    this.#mapOpener.type='button';
    this.#mapOpener.dataset.openMap='';
    this.#mapOpener.textContent='Piantina intera';
    this.#mapOpener.onclick=()=>this.openMap();
    header.append(this.#mapOpener,edit,panel);
    const frame = document.createElement('div');
    frame.className = 'map-frame';
    casaVivaBackgrounds.apply(card,plan.background);
    frame.toggleAttribute('data-zoomed',this.#zoom>1);
    frame.style.setProperty('--map-zoom',this.#zoom);
    const map = document.createElement('div');
    map.className = 'map';
    const floor = artwork(plan.image,plan.name);
    const updateRatio = () => {
      if (floor.naturalHeight) map.style.setProperty('--plan-ratio',floor.naturalWidth/floor.naturalHeight);
    };
    floor.addEventListener('load',()=>{updateRatio();this.fitMap();},{once:true});
    updateRatio();
    map.append(floor);
    for (const item of plan.items) {
      const interactive = item.kind === 'entity' && Boolean(item.entity);
      if (item.kind === 'entity' && !interactive && !item.image) continue;
      const node = document.createElement(interactive ? 'button' : 'div');
      node.className = 'object';
      node.dataset.objectId = item.id;
      node.style.left = item.x + '%';
      node.style.top = item.y + '%';
      node.style.width = item.width + '%';
      node.style.setProperty('--angle',item.angle + 'deg');
      if (item.mirrorX) node.style.setProperty('--mirror-x','-1');
      if (item.mirrorY) node.style.setProperty('--mirror-y','-1');
      if (item.kind==='text') {
        node.classList.add('map-text');
        node.style.setProperty('--label-max',item.width+'%');
        node.textContent=item.name;
      }
      const shutter=item.kind==='entity' && item.shape==='shutter';
      if (item.image && item.shape !== 'label' && item.shape !== 'icon') {
        const image = artwork(item.image,interactive ? '' : item.name);
        if (item.color) casaVivaFurnitureColor.apply(image,item.color);
        node.append(image);
      }
      if (shutter) {
        node.style.setProperty('--shutter-ratio',100/(item.shutterHeight ?? 130));
        const slats=document.createElement('span');
        slats.className='shutter-slats';
        slats.setAttribute('aria-hidden','true');
        node.append(slats);
      }
      if (interactive) {
        node.type = 'button';
        node.dataset.shape = item.shape;
        const icon = item.shape === 'icon' ? document.createElement('ha-state-icon') : null;
        if (icon) {
          icon.setAttribute('aria-hidden','true');
          node.append(icon);
        }
        const label = item.shape === 'label' ? document.createElement('span') : null;
        if (label) {
          label.className = 'value';
          node.append(label);
        }
        node.onclick = () => this.activate(item);
        node.oncontextmenu = event => {event.preventDefault();this.moreInfo(item.entity);};
        this.#nodes.push({node,icon,item,label});
      }
      map.append(node);
    }
    if (plan.strips.length) {
      const layer = document.createElementNS(svg,'svg');
      layer.setAttribute('class','led-map');
      layer.setAttribute('viewBox','0 0 1000 1000');
      layer.setAttribute('preserveAspectRatio','none');
      for (const strip of plan.strips) {
        const node = document.createElementNS(svg,'g');
        node.dataset.objectId = strip.id;
        node.classList.add('led-strip');
        node.setAttribute('role','button');
        node.setAttribute('tabindex','0');
        const instructions = strip.segments.map(segment=>segment.control ?
          'Q '+vector(segment.control)+' '+vector(segment.end) : 'L '+vector(segment.end));
        for (const className of ['led-rail','led-hit']) {
          const path = document.createElementNS(svg,'path');
          path.setAttribute('class',className);
          path.setAttribute('d','M '+vector(strip.start)+' '+instructions.join(' '));
          node.append(path);
        }
        node.onclick = () => this.activate(strip);
        node.onkeydown = event => {
          if (!['Enter',' '].includes(event.key)) return;
          event.preventDefault();
          if (!event.repeat) this.activate(strip);
        };
        layer.append(node);
        this.#nodes.push({node,item:strip});
      }
      map.append(layer);
    }
    frame.append(map);
    this.#workspace=new PortableWorkspace(this,plan,this.project.layout);
    this.#workspace.mount(frame,map);
    this.#focusMap=this.createMapDialog();
    card.append(header,this.#workspace.body,this.#focusMap);
    this.#mapFrame = frame;
    if (this.#mapFocused && this.#compact.matches && this.isConnected) this.openMap();
    this.#toolbarObserver.observe(header);
    this.#toolbarObserver.observe(this.#workspace.regions.top);
    this.fitMap();
    this.updateEntities();
  }

  updateEntities() {
    for (const {node,icon,item,label} of this.#nodes) {
      const state = this.homeAssistant?.states?.[item.entity];
      const available = !!state && !['unknown','unavailable'].includes(state.state);
      const name = item.name === 'Entità' ? state?.attributes?.friendly_name || item.entity : item.name;
      if (label) {
        const unit = state?.attributes?.unit_of_measurement;
        const fallback = unit ? state.state+' '+unit : state?.state;
        const value = available ? this.homeAssistant?.formatEntityState?.(state) || fallback : 'Non disponibile';
        label.textContent = value;
        node.title = name+' · '+value;
      } else if (item.shape==='shutter') {
        const raw=state?.attributes?.current_position;
        const position=available && Number.isFinite(raw) ? Math.min(100,Math.max(0,raw)) :
          state?.state==='closed' ? 0 : state?.state==='open' ? 100 : null;
        node.toggleAttribute('data-moving',['opening','closing'].includes(state?.state));
        node.style.setProperty('--shutter-closed',position===null ? '0%' : (100-position)+'%');
        const status={open:'Aperta',closed:'Chiusa',opening:'In apertura',closing:'In chiusura'}[state?.state];
        node.title=name+(status?' · '+status:'')+(position===null?'':' · '+position+'%');
      } else node.title = name;
      node.setAttribute('aria-label',node.title);
      node.setAttribute('aria-disabled',String(!available));
      node.classList.toggle('on',state?.state==='on');
      if (canToggle(item.entity)) node.setAttribute('aria-pressed',String(state?.state==='on'));
      const color = state?.attributes?.rgb_color;
      if (node.classList.contains('led-strip')) {
        const hasColor = Array.isArray(color) && color.length===3 && color.every(channel=>inRange(channel,0,255));
        if (hasColor) node.style.setProperty('--led-color','rgb('+color.join(',')+')');
        else node.style.removeProperty('--led-color');
      }
      if (icon) {
        icon.stateObj = state;
        icon.icon = this.homeAssistant?.entities?.[item.entity]?.icon || undefined;
      }
    }
  }

  editPanel(target) {
    if (this.#toolbar?.parentElement) this.openEditor(this.#toolbar.parentElement,this.#toolbar,target);
  }

  openEditor(card,header,target) {
    if (!this.homeAssistant?.user?.is_admin || this.#editor) return;
    const editor = document.createElement(editorTag);
    editor.inline = true;
    editor.target = {...target,planId:this.selected};
    editor.setConfig(this.config);
    editor.hass = this.homeAssistant;
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.textContent = 'Annulla';
    cancel.onclick = () => {
      if (this.#saving) return;
      this.#editor = null;
      this.render();
      this.#editButton.focus();
    };
    editor.addEventListener('config-changed',async event => {
      if (this.#saving) return;
      this.#saving = true;
      cancel.disabled = true;
      editor.setBusy(true);
      try {
        await this.saveProject(event.detail.config.project);
        this.#editor = null;
        this.setConfig(event.detail.config);
        this.#editButton.focus();
      } catch (error) {
        editor.notice.textContent = error instanceof Error ? error.message : 'Home Assistant non ha salvato la pianta.';
      } finally {
        this.#saving = false;
        cancel.disabled = false;
        editor.setBusy(false);
      }
    });
    this.#editor = editor;
    this.#workspace = undefined;
    this.#mapFrame = undefined;
    this.#toolbarObserver.disconnect();
    header.replaceChildren(cancel);
    card.replaceChildren(header,editor);
    cancel.focus();
  }

  dashboardRoute() {
    const [dashboard='lovelace',viewPath] = location.pathname.split('/').filter(Boolean);
    return {dashboard,viewPath,url_path:dashboard==='lovelace'?null:dashboard};
  }

  async createPanel(button) {
    const {dashboard,viewPath,url_path}=this.dashboardRoute();
    button.disabled=true;
    try {
      const hass=this.homeAssistant;
      const config=await hass.callWS({type:'lovelace/config',url_path,force:true});
      const list=config.views??=[];
      const current=list.find(view=>view.path===viewPath)??(viewPath&&/^\d+$/.test(viewPath)?list[Number(viewPath)]:null);
      let next;
      if (current?.cards?.length===1 && current.cards[0].type==='custom:'+cardTag && !current.sections?.length) {
        current.type='panel';
        next=current.path||viewPath||'0';
      } else {
        next='casa-viva';
        let suffix=2;
        while (list.some(view=>view.path===next)) next='casa-viva-'+suffix++;
        list.push({type:'panel',title:'Casa Viva',path:next,icon:'mdi:floor-plan',cards:[this.config]});
      }
      await hass.callWS({type:'lovelace/config/save',url_path,config});
      location.assign('/'+dashboard+'/'+next);
    } catch {
      this.notice('Non riesco ad aprire una pagina intera. Controlla che la dashboard sia modificabile.');
      button.disabled=false;
    }
  }

  async saveProject(project) {
    const {viewPath,url_path}=this.dashboardRoute();
    const hass = this.homeAssistant;
    const config = await hass.callWS({type:'lovelace/config',url_path,force:true});
    const expected = this.config.project ? JSON.stringify(validate(this.config.project)) : undefined;
    const matches = [];
    function find(items) {
      for (const item of items ?? []) {
        if (item.type === 'custom:'+cardTag) {
          try {
            const current = item.project ? JSON.stringify(validate(item.project)) : undefined;
            if (current === expected) matches.push(item);
          } catch {}
        }
        find(item.cards);
        find(item.sections);
        if (item.card) find([item.card]);
      }
    }
    const views = config.views ?? [];
    const currentView = views.find(view => view.path === viewPath) ??
      (viewPath && /^\d+$/.test(viewPath) ? views[Number(viewPath)] : undefined);
    find(currentView ? [currentView] : views);
    if (matches.length !== 1) {
      throw new Error('Piantina modificata altrove o presente più volte. Ricarica la vista, oppure salva dalle impostazioni della scheda.');
    }
    matches[0].project = project;
    try {
      await hass.callWS({type:'lovelace/config/save',url_path,config});
    } catch {
      throw new Error('Home Assistant non ha salvato la pianta. Controlla che la dashboard sia modificabile.');
    }
  }

  async activate(item) {
    const state = this.homeAssistant?.states?.[item.entity];
    if (!state || ['unknown','unavailable'].includes(state.state)) return;
    if (item.tap!=='more-info' && (canToggle(item.entity)||item.tap==='toggle'&&/^(automation|input_boolean)\./.test(item.entity))) {
      try {
        await this.homeAssistant.callService(item.entity.split('.')[0],'toggle',{entity_id:item.entity});
      } catch {
        this.notice('Comando non riuscito per '+item.entity);
      }
    } else {
      this.moreInfo(item.entity);
    }
  }
  notice(message) {
    this.dispatchEvent(new CustomEvent('hass-notification',{bubbles:true,composed:true,detail:{message}}));
  }
  moreInfo(entityId) {
    this.dispatchEvent(new CustomEvent('hass-more-info',{bubbles:true,composed:true,detail:{entityId}}));
  }
  async temperature(entity,offset) {
    const {temperature,min_temp,max_temp,target_temp_step}=this.homeAssistant.states[entity]?.attributes || {};
    if (!Number.isFinite(temperature)) return;
    const next=Math.max(min_temp??-Infinity,Math.min(max_temp??Infinity,temperature+offset*(target_temp_step||1)));
    try { await this.homeAssistant.callService('climate','set_temperature',{entity_id:entity,temperature:next}); }
    catch { this.notice('Impossibile impostare la temperatura'); }
  }
}

class PortableConfig extends HTMLElement {
  #config = {};
  #ready = false;
  #entityKeys = '';
  #frame = document.createElement('iframe');
  #receive = event => {
    if (event.source !== this.#frame.contentWindow) return;
    if (event.data?.type === 'casa-viva-ready') {
      this.#ready = true;
      this.send('casa-viva-load',{project:this.#config.project,inline:this.inline,target:this.target});
      this.sendEntities(true);
    }
    if (event.data?.type === 'casa-viva-icon-request' && Array.isArray(event.data.entities)) {
      void this.sendIcons(event.data.entities);
    }
    if (event.data?.type === 'casa-viva-project') {
      try {
        const project = validate(event.data.project);
        const config = {...this.#config,project};
        if (!this.inline) this.#config = config;
        this.notice.textContent = '';
        this.dispatchEvent(new CustomEvent('config-changed',{
          bubbles:!this.inline,composed:!this.inline,detail:{config}
        }));
      } catch (error) {
        this.notice.textContent = error.message;
      }
    }
  };

  constructor() {
    super();
    const root = this.attachShadow({mode:'open'});
    this.#frame.title = 'Editor piantine';
    this.#frame.setAttribute('sandbox','allow-scripts allow-downloads');
    this.#frame.style.cssText = 'display:block;width:100%;height:var(--casa-viva-editor-height,min(75vh,840px));min-height:380px;border:0;border-radius:8px';
    this.notice = document.createElement('p');
    this.notice.setAttribute('role','status');
    root.append(this.notice,this.#frame);
  }

  connectedCallback() {
    window.addEventListener('message',this.#receive);
    this.#frame.srcdoc = editorHtml;
  }

  disconnectedCallback() {
    window.removeEventListener('message',this.#receive);
    this.#ready = false;
  }

  setConfig(config) {
    const changed = config.project !== this.#config.project &&
      JSON.stringify(config.project) !== JSON.stringify(this.#config.project);
    this.#config = config;
    if (changed) this.send('casa-viva-load',{project:config.project});
  }

  set hass(value) {
    this.homeAssistant = value;
    this.sendEntities();
  }

  send(type,values) {
    if (this.#ready) this.#frame.contentWindow.postMessage({type,...values},'*');
  }

  setBusy(busy) {
    this.send('casa-viva-busy',{busy});
  }

  async sendIcons(ids) {
    const icons = await Promise.all(ids.filter(id => typeof id === 'string' && entityId.test(id))
      .map(async id => {
        const hass = this.homeAssistant;
        const state = hass?.states?.[id];
        if (!state) return [id,null];
        const icon = document.createElement('ha-state-icon');
        icon.hidden = true;
        icon.stateObj = state;
        icon.icon = hass.entities?.[id]?.icon || undefined;
        this.shadowRoot.append(icon);
        try {
          for (let attempt=0; attempt<24; attempt++) {
            const root = icon.shadowRoot;
            const glyph = root?.querySelector('ha-svg-icon') ||
              root?.querySelector('ha-icon')?.shadowRoot?.querySelector('ha-svg-icon');
            if (glyph?.path) {
              return [id,{viewBox:glyph.viewBox || '0 0 24 24',paths:[glyph.path,glyph.secondaryPath].filter(Boolean)}];
            }
            await new Promise(resolve => setTimeout(resolve,40));
          }
          return [id,null];
        } finally {
          icon.remove();
        }
      }));
    this.send('casa-viva-icons',{icons});
  }

  sendEntities(force=false) {
    if (!this.#ready) return;
    const states = this.homeAssistant?.states || {};
    const keys = Object.keys(states).sort();
    const signature = keys.join('\n');
    if (!force && this.#entityKeys===signature) return;
    this.#entityKeys = signature;
    this.send('casa-viva-entities',{entities:keys.map(id => [id,states[id].attributes?.friendly_name || id])});
  }
}

if (!customElements.get(cardTag)) {
  customElements.define(editorTag,PortableConfig);
  customElements.define(cardTag,PortableMap);
  window.customCards = window.customCards || [];
  window.customCards.push({type:cardTag,name:'Casa Viva Portabile',description:'Piantine, arredi ed entità configurabili.'});
}
