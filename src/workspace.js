class PortableWorkspace {
  constructor(card,plan,layout) {
    this.card=card;
    this.plan=plan;
    this.panel=casaVivaWorkspace.panelBlocks(plan.panel,layout);
    this.room='';
    this.theme='auto';
    this.controls=new Map();
    this.body=document.createElement('div');
    this.body.className='workspace';
    if (plan.panel) this.body.style.setProperty('--right-panel-width',this.panel.width+'px');
    this.regions={};
    for (const zone of ['top','left','center','right','bottom']) {
      const area=document.createElement(zone==='left'||zone==='right'?'aside':'div');
      area.className='region '+zone;
      this.regions[zone]=area;
      this.body.append(area);
    }
  }

  mount(frame,map) {
    this.frame=frame;
    this.map=map;
    this.regions.center.append(frame);
    for (const block of this.panel.blocks) {
      const {id,zone,type}=block;
      if (zone==='hidden') continue;
      const section=document.createElement(this.plan.panel?'details':'section');
      section.className='module '+type;
      if (this.plan.panel) section.open=!block.collapsed;
      const title=document.createElement(this.plan.panel?'summary':'h2');
      title.textContent=block.title || casaVivaWorkspace.blockTitles[type];
      const content=document.createElement('div');
      content.className='module-content';
      section.append(title,content);
      this.regions[zone].append(section);
      this.controls.set(id,{section,content,block});
    }
    this.manage=this.button('Configura pannello',()=>this.card.editPanel({kind:'panel'}));
    this.manage.className='panel-manage';
    this.regions.right.append(this.manage);
    this.update();
  }

  format(id,state) {
    if (!state || ['unknown','unavailable'].includes(state.state)) return 'Non disponibile';
    const unit=state.attributes?.unit_of_measurement;
    return this.card.homeAssistant?.formatEntityState?.(state) || (unit ? state.state+' '+unit : state.state);
  }

  button(label,action) {
    const element=document.createElement('button');
    element.type='button';
    element.textContent=label;
    element.onclick=action;
    return element;
  }

  entityButton(id,label,state,action) {
    const button=this.button(label,action);
    const value=document.createElement('strong');
    value.textContent=this.format(id,state);
    button.append(value);
    button.title=label+' · '+value.textContent;
    return button;
  }

  setRoom(id) {
    const active=this.body.getRootNode().activeElement;
    const control=[...this.controls.values()].find(({block,content})=>block.type==='rooms'&&content.contains(active));
    this.room=id;
    this.update();
    control?.content.querySelector('[aria-pressed=true]')?.focus();
  }

  locate(item) {
    const node=this.map.querySelector('[data-object-id="'+CSS.escape(item.id)+'"]');
    if (!node) return;
    this.map.querySelector('[data-panel-selected]')?.removeAttribute('data-panel-selected');
    node.setAttribute('data-panel-selected','');
  }

  entries(block,rows,items,states) {
    const {type}=block;
    const room=block.room==='selected'?this.room:block.room;
    const scope=this.plan.rooms.find(entry=>entry.id===room);
    const inScope=item=>!scope || casaVivaWorkspace.inside(scope,item.x??item.start?.[0],item.y??item.start?.[1]);
    const roomRows=this.plan.rooms.map(item=>({key:'room:'+item.id,kind:'room',item,label:item.name}));
    const mapRows=this.plan.items.map(item=>({key:'item:'+item.id,kind:'item',item,entity:item.entity,
      label:item.name==='Entità'?states[item.entity]?.attributes?.friendly_name||item.entity||item.name:item.name}));
    const entityRow=(entity,label)=>({key:'entity:'+entity,kind:'entity',item:items.find(item=>item.entity===entity),
      entity,label:label||states[entity]?.attributes?.friendly_name||entity});
    let entries;
    if (type==='rooms') entries=roomRows;
    else if (type==='furniture') entries=mapRows.filter(({item})=>!item.kind);
    else if (type==='labels') entries=mapRows.filter(({item})=>item.kind==='text'||item.shape==='label');
    else if (type==='custom') {
      const pool=new Map([...roomRows,...mapRows].map(row=>[row.key,row]));
      entries=(block.entries||[]).map(key=>pool.get(key) ||
        (/^entity:[a-z0-9_]+\.[a-z0-9_]+$/.test(key) ? entityRow(key.slice(7)) : null)).filter(Boolean);
    } else entries=rows[type].filter(([entity])=>entity).map(([entity,label])=>entityRow(entity,label));
    if (type!=='custom' && block.entries) {
      const available=new Map(entries.map(row=>[row.key,row]));
      const entityList=['climate','devices','lights','energy','people'].includes(type);
      entries=block.entries.map(key=>available.get(key) ||
        (entityList && /^entity:[a-z0-9_]+\.[a-z0-9_]+$/.test(key) ? entityRow(key.slice(7)) : null)).filter(Boolean);
    }
    if (['furniture','labels','devices','lights','custom'].includes(type)) {
      entries=entries.filter(row=>row.kind==='room'||!row.item||inScope(row.item));
    }
    if (block.order!=='plan') entries.sort((a,b)=>a.label.localeCompare(b.label,undefined,{numeric:true})*(block.order==='reverse'?-1:1));
    return entries;
  }

  renderBlock(block,control,entries,states,admin) {
    const {type}=block;
    const {section,content}=control;
    const add={rooms:'room',furniture:'furniture',labels:'label'};
    section.hidden=!entries.length && !(admin && this.plan.panel && add[type]);
    const signature=JSON.stringify([admin,this.room,this.theme,...entries.map(({key,label,entity})=>{
      const state=states[entity];
      return [key,label,state?.state,state?.attributes?.temperature,state?.attributes?.current_temperature,state?.attributes?.unit_of_measurement];
    })]);
    if (control.signature===signature) return;
    control.signature=signature;
    const nodes=[];
    if (type==='rooms' && entries.length) {
      const all=this.button('Tutte',()=>this.setRoom(''));
      all.setAttribute('aria-pressed',String(!this.room));
      nodes.push(all);
    }
    for (const entry of entries) {
      const {kind,item,entity,label}=entry;
      const state=states[entity];
      const action=()=>{
        if (kind==='room') this.setRoom(item.id);
        else if (block.action==='locate' && item) this.locate(item);
        else if (entity && (block.action==='details' || block.action==='default' && !['devices','lights'].includes(type) && kind==='entity')) this.card.moreInfo(entity);
        else if (entity && (block.action==='toggle' || block.action==='default' && ['devices','lights'].includes(type))) this.card.activate(item||{entity});
        else if (item) this.locate(item);
        else if (entity) this.card.moreInfo(entity);
      };
      const button=entity&&block.showState ? this.entityButton(entity,label,state,action) : this.button(label,action);
      if (state?.state==='on') button.classList.add('on');
      if (kind==='room') button.setAttribute('aria-pressed',String(item.id===this.room));
      if (type==='climate' && block.showState && entity?.startsWith('climate.') && Number.isFinite(state?.attributes?.temperature)) {
        const row=document.createElement('div'); row.className='thermostat';
        const change=offset=>this.card.temperature(entity,offset);
        const lower=this.button('−',()=>change(-1)); lower.setAttribute('aria-label','Abbassa la temperatura');
        const higher=this.button('+',()=>change(1)); higher.setAttribute('aria-label','Alza la temperatura');
        const target=document.createElement('small'); target.textContent='Obiettivo '+state.attributes.temperature+'°';
        row.append(button,lower,target,higher);
        nodes.push(row);
      } else if (admin && this.plan.panel && (kind==='room'||kind==='item')) {
        const row=document.createElement('div');row.className='panel-entry';
        const edit=this.button('Modifica',()=>this.card.editPanel({kind,id:item.id}));
        edit.setAttribute('aria-label','Modifica '+label);
        row.append(button,edit);
        nodes.push(row);
      } else nodes.push(button);
    }
    if (type==='lights' && entries.length) {
      nodes.push(this.button({auto:'Luce automatica',day:'Giorno',night:'Notte'}[this.theme],()=>{
        this.theme={auto:'day',day:'night',night:'auto'}[this.theme];this.update();content.lastElementChild?.focus();
      }));
    }
    if (admin && this.plan.panel && add[type]) {
      const labels={rooms:'Aggiungi stanza',furniture:'Aggiungi arredo',labels:'Aggiungi etichetta'};
      nodes.push(this.button(labels[type],()=>this.card.editPanel({kind:add[type]})));
    }
    content.replaceChildren(...nodes);
  }

  update() {
    const states=this.card.homeAssistant?.states || {};
    const linked=this.plan.entityLinks;
    const selected=this.plan.rooms.find(room=>room.id===this.room);
    const items=[...new Map([...this.plan.items,...this.plan.strips].filter(item=>item.entity).map(item=>[item.entity,item])).values()];
    const inRoom=item=>!selected || casaVivaWorkspace.inside(selected,item.x??item.start?.[0],item.y??item.start?.[1]);
    const period=this.theme==='auto' ? (states['sun.sun']?.state==='below_horizon'?'night':'day') : this.theme;
    this.frame.dataset.period=period;
    const activeLights=items.filter(item=>item.entity.startsWith('light.')&&states[item.entity]?.state==='on');
    const lighting=JSON.stringify([period,...activeLights.map(item=>[item.entity,states[item.entity].attributes?.rgb_color])]);
    if (lighting!==this.lighting) {
      this.lighting=lighting;
      this.map.querySelectorAll('.room-light').forEach(element=>element.remove());
      if (period==='night') for (const room of this.plan.rooms) {
        const source=activeLights.find(item=>casaVivaWorkspace.inside(room,item.x??item.start?.[0],item.y??item.start?.[1]));
        if (!source) continue;
        const rgb=states[source.entity].attributes?.rgb_color;
        const color=Array.isArray(rgb)&&rgb.length===3&&rgb.every(channel=>Number.isFinite(channel)&&channel>=0&&channel<=255)?rgb:[255,190,88];
        const glow=document.createElement('div');glow.className='room-light';
        glow.style.setProperty('--room-light','rgb('+color.join(' ')+' / .35)');
        casaVivaWorkspace.outline(glow,room);
        this.map.append(glow);
      }
    }
    for (const {node,item} of this.card.markers) {
      node.classList.toggle('outside-room',!inRoom(item));
      node.classList.toggle('map-lamp',item.entity.startsWith('light.'));
    }
    if (this.outlined!==selected?.id) {
      this.outlined=selected?.id;
      this.map.querySelector('.room-outline')?.remove();
    }
    if (selected && !this.map.querySelector('.room-outline')) {
      const border=document.createElement('div');
      border.className='room-outline';
      casaVivaWorkspace.outline(border,selected);
      this.map.append(border);
    }
    const infer=(key,deviceClass,domain='sensor.')=>linked[key]||items.find(item=>item.entity.startsWith(domain)&&(!deviceClass||states[item.entity]?.attributes?.device_class===deviceClass))?.entity;
    const rows={
      climate:[[infer('temperature','temperature'),'Temperatura'],[infer('humidity','humidity'),'Umidità'],[infer('thermostat',null,'climate.'),'Termostato']],
      energy:[[linked.energy||infer('energy','power')||infer('energy','energy'),'Consumo']],
      people:(linked.people?.length?linked.people:items.map(item=>item.entity).filter(id=>id.startsWith('person.'))).map(id=>[id,states[id]?.attributes?.friendly_name||id.split('.')[1]]),
      devices:items.map(item=>[item.entity,item.name==='Entità'?states[item.entity]?.attributes?.friendly_name||item.entity:item.name]),
      lights:items.filter(item=>item.entity.startsWith('light.')).map(item=>[item.entity,item.name==='Entità'?states[item.entity]?.attributes?.friendly_name||item.entity:item.name])
    };
    const admin=Boolean(this.card.homeAssistant?.user?.is_admin);
    this.manage.hidden=!admin;
    for (const control of this.controls.values()) {
      const {block}=control;
      this.renderBlock(block,control,this.entries(block,rows,items,states),states,admin);
    }
    const destination=[...this.regions.right.children].some(child=>child!==this.manage&&!child.hidden)
      ? this.regions.right : this.regions.top;
    if (this.manage.parentElement!==destination) destination.append(this.manage);
    this.body.classList.toggle('has-left',[...this.regions.left.children].some(child=>!child.hidden));
    this.body.classList.toggle('has-right',[...this.regions.right.children].some(child=>!child.hidden));
  }
}
