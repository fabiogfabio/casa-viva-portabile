class PortableWorkspace {
  constructor(card,plan,layout) {
    this.card=card;
    this.plan=plan;
    this.layout=casaVivaWorkspace.layout(layout);
    this.room='';
    this.theme='auto';
    this.controls=new Map();
    this.body=document.createElement('div');
    this.body.className='workspace';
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
    for (const {id,zone} of this.layout.modules) {
      if (zone==='hidden') continue;
      const section=document.createElement('section');
      section.className='module '+id;
      const title=document.createElement('h2');
      title.textContent=casaVivaWorkspace.titles[id];
      const content=document.createElement('div');
      content.className='module-content';
      section.append(title,content);
      this.regions[zone].append(section);
      this.controls.set(id,{section,content});
    }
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
    this.room=id;
    this.update();
    this.controls.get('rooms')?.content.querySelector('[aria-pressed=true]')?.focus();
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
      devices:items.filter(inRoom).map(item=>[item.entity,item.name==='Entità'?states[item.entity]?.attributes?.friendly_name||item.entity:item.name]),
      lights:items.filter(item=>item.entity.startsWith('light.')&&inRoom(item)).map(item=>[item.entity,item.name==='Entità'?states[item.entity]?.attributes?.friendly_name||item.entity:item.name])
    };
    for (const [id,control] of this.controls) {
      const {section,content}=control;
      const entries=id==='rooms' ? this.plan.rooms : rows[id].filter(([entity])=>entity);
      section.hidden=entries.length===0;
      if (!entries.length) continue;
      const signature=id==='rooms'?this.room:JSON.stringify(entries.map(([entity,label])=>[entity,label,states[entity]?.state,states[entity]?.attributes?.temperature,states[entity]?.attributes?.current_temperature,states[entity]?.attributes?.unit_of_measurement]).concat(id==='lights'?[[this.theme]]:[]));
      if(control.signature===signature) continue;
      control.signature=signature;
      if (id==='rooms') {
        content.replaceChildren(...[{id:'',name:'Tutte'},...entries].map(room=>{
          const button=this.button(room.name,()=>this.setRoom(room.id));
          button.setAttribute('aria-pressed',String(room.id===this.room));
          return button;
        }));
        continue;
      }
      content.replaceChildren(...entries.map(([entity,label])=>{
        const state=states[entity];
        const button=this.entityButton(entity,label,state,()=>id==='devices'||id==='lights'?this.card.activate({entity}):this.card.moreInfo(entity));
        if (state?.state==='on') button.classList.add('on');
        if (id==='climate' && entity.startsWith('climate.') && Number.isFinite(state?.attributes?.temperature)) {
          const row=document.createElement('div'); row.className='thermostat';
          const change=offset=>this.card.temperature(entity,offset);
          const lower=this.button('−',()=>change(-1)); lower.setAttribute('aria-label','Abbassa la temperatura');
          const higher=this.button('+',()=>change(1)); higher.setAttribute('aria-label','Alza la temperatura');
          const target=document.createElement('small'); target.textContent='Obiettivo '+state.attributes.temperature+'°';
          row.append(button,lower,target,higher);
          return row;
        }
        return button;
      }));
      if (id==='lights') {
        const button=this.button({auto:'Luce automatica',day:'Giorno',night:'Notte'}[this.theme],()=>{
          this.theme={auto:'day',day:'night',night:'auto'}[this.theme];this.update();this.controls.get('lights').content.lastElementChild?.focus();
        });
        content.append(button);
      }
    }
    this.body.classList.toggle('has-left',[...this.regions.left.children].some(child=>!child.hidden));
    this.body.classList.toggle('has-right',[...this.regions.right.children].some(child=>!child.hidden));
  }
}
