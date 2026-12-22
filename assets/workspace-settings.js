const casaVivaWorkspace = (() => {
  const titles = {rooms:'Stanze',climate:'Clima',devices:'Dispositivi',lights:'Luci',energy:'Energia',people:'Presenze'};
  const blockTitles = {...titles,furniture:'Arredi',labels:'Etichette',custom:'Gruppo personalizzato'};
  const sides = {right:'A destra',left:'A sinistra',top:'Sopra',bottom:'Sotto',hidden:'Nascondi'};
  const entity = /^[a-z0-9_]+\.[a-z0-9_]+$/;
  const initial = Object.keys(titles);
  function inside(room,x,y) {
    if (!(x>=room.x && y>=room.y && x<=room.x+room.width && y<=room.y+room.height)) return false;
    if (!room.points) return true;
    let contained=false;
    for (let i=0,j=room.points.length-1;i<room.points.length;j=i++) {
      const [a,b]=room.points[i],[c,d]=room.points[j];
      if ((b>y)!==(d>y) && x<(c-a)*(y-b)/(d-b)+a) contained=!contained;
    }
    return contained;
  }

  function outline(element,room) {
    for (const [key,value] of Object.entries({left:room.x,top:room.y,width:room.width,height:room.height})) element.style[key]=value+'%';
    if (room.points) element.style.clipPath='polygon('+room.points.map(([x,y])=>
      (x-room.x)/room.width*100+'% '+(y-room.y)/room.height*100+'%').join(',')+')';
  }

  function layout(value) {
    const preset = Object.hasOwn(sides,value?.preset) && value.preset!=='hidden' ? value.preset : value?.preset==='custom' ? 'custom' : 'right';
    const assigned = new Set();
    const modules = [];
    if (preset==='custom' && Array.isArray(value.modules)) {
      for (const row of value.modules) {
        if (!Object.hasOwn(titles,row?.id) || !Object.hasOwn(sides,row?.zone) || assigned.has(row.id)) continue;
        assigned.add(row.id);
        modules.push({id:row.id,zone:row.zone});
      }
    }
    for (const id of initial) {
      if (!assigned.has(id)) modules.push({id,zone:id==='rooms'||id==='people' ? 'top' : preset==='custom' ? 'right' : preset});
    }
    return {preset,modules};
  }

  function panel(value) {
    if (!Array.isArray(value?.blocks)) return null;
    const seen=new Set(),blocks=[];
    for (const item of value.blocks) {
      if (typeof item?.id!=='string' || !item.id || seen.has(item.id) || !Object.hasOwn(blockTitles,item.type)) continue;
      seen.add(item.id);
      const entries=Array.isArray(item.entries)
        ? [...new Set(item.entries.filter(key=>typeof key==='string' && /^(room|item|entity):.+$/.test(key)))]
        : null;
      blocks.push({
        id:item.id,type:item.type,zone:Object.hasOwn(sides,item.zone)?item.zone:'right',
        title:typeof item.title==='string'?item.title.trim().slice(0,80):'',
        room:typeof item.room==='string'?item.room:'selected',
        order:['name','reverse'].includes(item.order)?item.order:'plan',
        action:['locate','details','toggle'].includes(item.action)?item.action:'default',
        showState:item.showState!==false,collapsed:item.collapsed===true,
        ...(entries===null?{}:{entries})
      });
    }
    const width=Number.isFinite(value.width)?Math.max(180,Math.min(460,Math.round(value.width))):300;
    return {width,blocks};
  }

  function panelBlocks(value, legacy) {
    return panel(value) || {
      width:300,blocks:layout(legacy).modules.map(({id,zone})=>({
        id,type:id,zone,title:'',room:'selected',order:'plan',action:'default',
        showState:true,collapsed:false
      }))
    };
  }

  function plan(value) {
    const entityLinks={};
    for (const id of ['temperature','humidity','thermostat','energy']) {
      if (typeof value?.entityLinks?.[id]==='string' && entity.test(value.entityLinks[id])) entityLinks[id]=value.entityLinks[id];
    }
    if (Array.isArray(value?.entityLinks?.people)) {
      entityLinks.people=[...new Set(value.entityLinks.people.filter(id=>typeof id==='string' && /^person\.[a-z0-9_]+$/.test(id)))];
    }
    const seen=new Set(), rooms=[];
    for (const room of Array.isArray(value?.rooms)?value.rooms:[]) {
      if (typeof room?.id!=='string' || seen.has(room.id) || typeof room.name!=='string') continue;
      const {x,y,width,height}=room;
      if (![x,y,width,height].every(Number.isFinite) || x<0 || y<0 || width<=0 || height<=0 || x+width>100.01 || y+height>100.01) continue;
      seen.add(room.id);
      const points=Array.isArray(room.points)&&room.points.length>=3&&room.points.length<=64 &&
        room.points.every(point=>Array.isArray(point)&&point.length===2&&point.every(n=>Number.isFinite(n)&&n>=0&&n<=100)) ? room.points : null;
      rooms.push({id:room.id,name:room.name.slice(0,80),x,y,width,height,...(points?{points}:{})});
    }
    const workspacePanel=panel(value?.panel);
    return {rooms,entityLinks,...(workspacePanel?{panel:workspacePanel}:{})};
  }

  return {titles,blockTitles,sides,layout,panel,panelBlocks,plan,inside,outline};
})();
