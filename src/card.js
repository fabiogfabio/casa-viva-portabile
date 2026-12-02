const cardTag = 'casa-viva-portabile';
const editorTag = cardTag + '-editor';
const imageData = /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/;
const entityId = /^[a-z0-9_]+\.[a-z0-9_]+$/;
const shapes = new Set(['icon','circle','rectangle']);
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
  return {type:project.type,version:project.version,plans:cleanEntries(project.plans,plan => {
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
    return {image:plan.image,strips,items:cleanEntries(plan.items,item => {
      const {x,y,width,angle,image} = item;
      if (!inRange(x,0,100) || !inRange(y,0,100) || !inRange(width,1,100) || !inRange(angle,0,360)) {
        throw Error('Posizione o dimensione di un elemento non valida.');
      }
      if (item.kind === 'entity') {
        if (typeof item.entity !== 'string' || (item.entity && !entityId.test(item.entity)) ||
            !shapes.has(item.shape) || (image != null && !hasImage(image))) {
          throw Error('Configurazione di un’entità non valida.');
        }
        return {x,y,width,angle,image:image || null,kind:'entity',entity:item.entity,shape:item.shape};
      }
      if (!hasImage(image)) throw Error('Immagine di un arredo non valida.');
      return {x,y,width,angle,image};
    })};
  })};
}

const styles = String.raw`
  ha-card {overflow:hidden; display:block}
  header {padding:10px 12px; display:flex; flex-wrap:wrap; gap:8px}
  header[hidden] {display:none}
  header button {font:inherit; color:inherit; padding:6px 12px; border:1px solid var(--divider-color,#aaa);
    border-radius:8px; background:transparent; cursor:pointer}
  header button[aria-pressed=true] {border-color:var(--primary-color); color:var(--primary-color)}
  p {padding:12px 16px}
  .led-map {position:absolute; inset:0; width:100%; height:100%; pointer-events:none}
  .led-map path {fill:none; stroke-linecap:round; vector-effect:non-scaling-stroke}
  .led-rail {stroke:#d9ceaa; stroke-width:2; stroke-dasharray:1 5}
  .led-strip.on .led-rail {stroke:var(--led-color,#ffe3a3); stroke-width:3; filter:drop-shadow(0 0 3px var(--led-color,#ffe3a3))}
  .led-hit {stroke:transparent; stroke-width:18; pointer-events:stroke; cursor:pointer}
  .led-strip:focus-visible .led-rail {stroke-width:5}
  .map {position:relative; isolation:isolate; overflow:hidden}
  img {display:block; width:100%; height:auto}
  .object {position:absolute; transform:translate(-50%,-50%) rotate(var(--angle)); padding:0;
    border:0; background:none; color:inherit}
  button.object {cursor:pointer; display:grid; place-items:center; aspect-ratio:1}
  button.object[aria-disabled=true] {cursor:default}
  button.object img {height:100%; object-fit:contain; pointer-events:none}
  button.object[data-shape=circle] {clip-path:circle(50%)}
  button.object[data-shape=rectangle] {aspect-ratio:1.6}
  button.object:focus-visible {outline:0; box-shadow:inset 0 0 0 2px var(--primary-color,#1475aa)}
  button.object[data-shape=icon] ha-icon {width:100%; height:100%; color:var(--primary-text-color,#202020);
    border-radius:50%; background:var(--card-background-color,#fff); pointer-events:none}
  button.object[data-shape=icon].on ha-icon {color:var(--state-light-active-color,#dc8a00)}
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

  static getConfigElement() { return document.createElement(editorTag); }
  static getStubConfig() { return {}; }

  setConfig(config) {
    this.plans = config.project ? validate(config.project).plans : [];
    if (!this.plans.some(plan => plan.id === this.selected)) this.selected = this.plans[0]?.id;
    this.render();
  }

  set hass(value) {
    this.homeAssistant = value;
    this.updateEntities();
  }

  getCardSize() { return 7; }

  render() {
    const plan = this.plans.find(value => value.id === this.selected);
    this.#nodes = [];
    const style = document.createElement('style');
    style.textContent = styles;
    const card = document.createElement('ha-card');
    this.#root.replaceChildren(style,card);
    if (!plan) {
      const hint = document.createElement('p');
      hint.textContent = 'Modifica la scheda per aggiungere una piantina o aprire un progetto JSON.';
      card.append(hint);
      return;
    }
    const header = document.createElement('header');
    header.hidden = this.plans.length < 2;
    for (const candidate of this.plans) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = candidate.name;
      button.setAttribute('aria-pressed',String(candidate===plan));
      button.onclick = () => {this.selected=candidate.id;this.render();};
      header.append(button);
    }
    const map = document.createElement('div');
    map.className = 'map';
    map.append(artwork(plan.image,plan.name));
    for (const item of plan.items) {
      const interactive = item.kind === 'entity' && Boolean(item.entity);
      if (item.kind === 'entity' && !interactive && !item.image) continue;
      const node = document.createElement(interactive ? 'button' : 'div');
      node.className = 'object';
      node.style.left = item.x + '%';
      node.style.top = item.y + '%';
      node.style.width = item.width + '%';
      node.style.setProperty('--angle',item.angle + 'deg');
      if (item.image) node.append(artwork(item.image,interactive ? '' : item.name));
      if (interactive) {
        node.type = 'button';
        node.dataset.shape = item.shape;
        const icon = item.shape === 'icon' && !item.image ? document.createElement('ha-icon') : null;
        if (icon) node.append(icon);
        node.onclick = () => this.activate(item);
        this.#nodes.push({node,icon,item});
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
    card.append(header,map);
    this.updateEntities();
  }

  updateEntities() {
    for (const {node,icon,item} of this.#nodes) {
      const state = this.homeAssistant?.states?.[item.entity];
      const available = !!state && !['unknown','unavailable'].includes(state.state);
      const name = item.name === 'Entità' ? state?.attributes?.friendly_name || item.entity : item.name;
      node.title = name;
      node.setAttribute('aria-label',name);
      node.setAttribute('aria-disabled',String(!available));
      node.classList.toggle('on',state?.state==='on');
      if (canToggle(item.entity)) node.setAttribute('aria-pressed',String(state?.state==='on'));
      const color = state?.attributes?.rgb_color;
      if (node.classList.contains('led-strip')) {
        const hasColor = Array.isArray(color) && color.length===3 && color.every(channel=>inRange(channel,0,255));
        if (hasColor) node.style.setProperty('--led-color','rgb('+color.join(',')+')');
        else node.style.removeProperty('--led-color');
      }
      if (icon) icon.icon = state?.attributes?.icon ||
        (item.entity.startsWith('light.') ? 'mdi:lightbulb' : item.entity.startsWith('switch.') ? 'mdi:toggle-switch' : 'mdi:circle-outline');
    }
  }

  async activate(item) {
    const state = this.homeAssistant?.states?.[item.entity];
    if (!state || ['unknown','unavailable'].includes(state.state)) return;
    if (canToggle(item.entity)) {
      try {
        await this.homeAssistant.callService(item.entity.split('.')[0],'toggle',{entity_id:item.entity});
      } catch {
        this.dispatchEvent(new CustomEvent('hass-notification',{
          bubbles:true,composed:true,detail:{message:'Comando non riuscito per '+item.entity}
        }));
      }
    } else {
      this.dispatchEvent(new CustomEvent('hass-more-info',{
        bubbles:true,composed:true,detail:{entityId:item.entity}
      }));
    }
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
      this.send('casa-viva-load',{project:this.#config.project});
      this.sendEntities(true);
    }
    if (event.data?.type === 'casa-viva-project') {
      try {
        const project = validate(event.data.project);
        this.#config = {...this.#config,project};
        this.notice.textContent = '';
        this.dispatchEvent(new CustomEvent('config-changed',{
          bubbles:true,composed:true,detail:{config:this.#config}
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
    this.#frame.style.cssText = 'display:block;width:100%;height:min(75vh,840px);min-height:420px;border:0;border-radius:8px';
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
