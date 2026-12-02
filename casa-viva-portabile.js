const editorHtml = "<!doctype html>\n<html lang=\"it\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<title>Editor piantine</title>\n<style>\n:root{color-scheme:light;font:15px/1.45 system-ui,sans-serif;color:#23372e;background:#f2f0e9;--line:#d5d9cd}\n*{box-sizing:border-box}\nbody{margin:0}\nheader{background:#203c31;color:#f8f6ee;padding:16px clamp(14px,4vw,48px);display:flex;align-items:center;gap:14px;flex-wrap:wrap}\nh1{font-size:clamp(20px,3vw,27px);margin:0 auto 0 0}\nh2{font-size:16px;margin:0 0 10px}\nbutton,input,select{font:inherit}\nbutton{color:inherit;background:#fcfbf7;border:1px solid var(--line);border-radius:7px;padding:8px 11px;cursor:pointer;text-align:left}\nbutton:disabled{opacity:.55;cursor:default}\nheader button{color:#f8f6ee;background:transparent;border-color:#96ab9e}\nheader button.primary,.primary{background:#e8bc78;color:#242b24;border-color:#e8bc78;font-weight:650}\n:focus-visible{outline:2px solid #aa5a27;outline-offset:3px}\nmain{display:grid;grid-template-columns:270px minmax(0,1fr);gap:20px;padding:20px clamp(14px,4vw,48px);max-width:1700px;margin:auto}\naside{display:grid;gap:12px;align-content:start}\nsection.controls{padding:14px;background:#fffdf7;border:1px solid var(--line);border-radius:10px}\n.controls button{margin-top:8px}\nlabel{display:grid;gap:3px;margin-top:8px;font-size:13px;font-weight:560}\ninput:not([type=file]),select{width:100%;padding:7px 8px;border:1px solid var(--line);border-radius:6px;color:inherit;background:#fff;min-width:0}\n.row{display:grid;grid-template-columns:1fr 1fr;gap:8px}\n#selection{margin:0;font-size:13px;color:#516456}\n#status{font-size:13px;margin:0 0 0 2px;color:#485d50}\n#status.error{color:#9e291c}\n#workspace{min-width:0;min-height:320px;align-self:start;display:grid;place-items:start center;padding:16px;border:1px solid var(--line);border-radius:10px;background-color:#e5e9dd;background-image:radial-gradient(#87998355 1px,transparent 1px);background-size:16px 16px}\n#empty{margin:32px auto;text-align:center;padding:18px;background:#fffdf7;border-radius:10px;max-width:32ch}\n#stage{position:relative;width:min(100%,1100px);line-height:0;isolation:isolate;overflow:hidden}\n#led-map{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2}\n#led-map path{fill:none;stroke:#e3a459;stroke-width:4;stroke-linecap:round;vector-effect:non-scaling-stroke}\n#led-map path.draft{stroke:#b75c22;stroke-dasharray:3 3}\n#stage[data-drawing] .sprite{pointer-events:none}\n#led-list{display:grid}\n#floor{width:100%;height:auto;pointer-events:none;user-select:none;display:block}\n.sprite{position:absolute;display:block;touch-action:none;transform:translate(-50%,-50%) rotate(var(--angle));padding:0;background:none;border:0;border-radius:2px;box-shadow:none;line-height:0;cursor:grab}\n.sprite:active{cursor:grabbing}\n.sprite.entity{aspect-ratio:1;display:grid;place-items:center;min-height:0}\n.sprite.entity span{display:grid;place-items:center;font-size:clamp(13px,3vw,26px);border-radius:100%;background:#fffaf0;color:#203c31;line-height:1;width:90%;height:90%}\n.sprite.entity img{height:100%;object-fit:contain}\n.sprite.entity[data-shape=circle],.sprite.entity[data-shape=rectangle]{outline:2px dashed #bb672e;outline-offset:-2px;background:#ffe0a32e}\n.sprite.entity[data-shape=circle]{border-radius:50%}\n.sprite.entity[data-shape=rectangle]{aspect-ratio:1.6}\n.sprite.entity[data-shape]:not([data-shape=icon]) span{display:none}\n.sprite[aria-pressed=true]{outline:2px solid #b75c22;outline-offset:2px;z-index:1}\n.sprite img{display:block;width:100%;height:auto;pointer-events:none;user-select:none;filter:drop-shadow(0 1px 1px #19281e60)}\n[hidden]{display:none!important}\n@media(max-width:720px){main{grid-template-columns:minmax(0,1fr);gap:12px}aside{grid-template-columns:repeat(auto-fit,minmax(170px,1fr))}#status{grid-column:1/-1}#workspace{min-height:230px;padding:8px}}\n</style>\n</head>\n<body>\n<header>\n  <h1>Editor piantine</h1>\n  <button id=\"open-project\">Apri progetto</button>\n  <button id=\"save-project\" class=\"primary\" disabled>Esporta progetto</button>\n  <button id=\"apply-project\" class=\"primary\" hidden disabled>Applica alla scheda</button>\n  <input id=\"project-file\" type=\"file\" accept=\".json,application/json\" hidden>\n</header>\n<main>\n  <aside aria-label=\"Strumenti\">\n    <section class=\"controls\">\n      <h2>Piantine</h2>\n      <label id=\"plan-picker\" hidden>Piantina attiva<select id=\"plans\"></select></label>\n      <button id=\"add-plan\">Aggiungi piantina</button>\n      <input id=\"plan-file\" type=\"file\" accept=\"image/png,image/jpeg,image/webp,image/gif\" hidden>\n      <label id=\"plan-name-field\" hidden>Nome<input id=\"plan-name\" maxlength=\"80\"></label>\n      <button id=\"remove-plan\" hidden>Elimina piantina</button>\n    </section>\n    <section class=\"controls\">\n      <h2>Arredi</h2>\n      <button id=\"add-item\" disabled>Aggiungi arredo</button>\n      <button id=\"add-entity\" disabled>Aggiungi entità</button>\n      <input id=\"item-file\" type=\"file\" accept=\"image/png,image/jpeg,image/webp,image/gif\" multiple hidden>\n      <div id=\"item-controls\" hidden>\n        <div id=\"entity-controls\" hidden>\n          <label>Entità Home Assistant<input id=\"entity-id\" list=\"ha-entities\" placeholder=\"light.sala\" autocomplete=\"off\"></label>\n          <datalist id=\"ha-entities\"></datalist>\n          <label>Forma<select id=\"entity-shape\">\n            <option value=\"icon\">Icona originale</option>\n            <option value=\"circle\">Area tonda invisibile</option>\n            <option value=\"rectangle\">Area rettangolare invisibile</option>\n          </select></label>\n          <button id=\"choose-icon\">Scegli immagine</button>\n          <button id=\"clear-icon\" hidden>Ripristina icona originale</button>\n          <input id=\"icon-file\" type=\"file\" accept=\"image/png,image/jpeg,image/webp,image/gif\" hidden>\n        </div>\n        <label>Nome<input id=\"item-name\" maxlength=\"80\"></label>\n        <div class=\"row\">\n          <label>Larghezza (%)<input id=\"item-width\" type=\"number\" min=\"1\" max=\"100\" step=\"0.5\"></label>\n          <label>Rotazione (°)<input id=\"item-angle\" type=\"number\" step=\"any\"></label>\n        </div>\n        <label>Angolo<input id=\"angle-slider\" aria-label=\"Angolo di rotazione\" type=\"range\" min=\"0\" max=\"359.9\" step=\"0.1\"></label>\n        <button id=\"remove-item\">Elimina arredo</button>\n      </div>\n    </section>\n    <section class=\"controls\" id=\"led-editor\" hidden>\n      <h2>Strisce LED</h2>\n      <label>Luce o interruttore<input id=\"led-entity\" list=\"ha-entities\" placeholder=\"light.sala\" autocomplete=\"off\"></label>\n      <label>Tratto<select id=\"led-mode\"><option value=\"line\">Dritto</option><option value=\"curve\">Curva</option></select></label>\n      <button id=\"led-start\">Disegna striscia</button>\n      <button id=\"led-end\" hidden>Termina tracciato</button>\n      <button id=\"led-undo\" hidden>Annulla punto</button>\n      <button id=\"led-cancel\" hidden>Annulla tracciato</button>\n      <div id=\"led-list\"></div>\n    </section>\n    <p id=\"status\" role=\"status\" aria-live=\"polite\"></p>\n  </aside>\n  <section id=\"workspace\" aria-label=\"Area di lavoro\">\n    <div id=\"empty\">Aggiungi un’immagine della piantina per iniziare.</div>\n    <div id=\"stage\" hidden>\n      <img id=\"floor\" alt=\"\" draggable=\"false\">\n      <svg id=\"led-map\" viewBox=\"0 0 1000 1000\" preserveAspectRatio=\"none\" aria-hidden=\"true\"></svg>\n    </div>\n  </section>\n</main>\n<script>\n'use strict';\n\nconst $ = id => document.getElementById(id);\nconst type = 'editor-piantine';\nconst version = 1;\nconst imageData = /^data:image\\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/;\nconst newProject = () => ({type, version, plans:[]});\nconst id = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2);\nconst clamp = (value,min,max) => Math.min(max,Math.max(min,value));\nconst angle = value => value % 360 < 0 ? 360 + value % 360 : value % 360;\nconst shapes = new Set(['icon','circle','rectangle']);\nconst entityId = /^[a-z0-9_]+\\.[a-z0-9_]+$/;\nconst embedded = window.parent !== window;\nconst svg = 'http://www.w3.org/2000/svg';\nconst ledEntity = /^(light|switch)\\.[a-z0-9_]+$/;\nconst vector = coordinates => coordinates.map(value=>value*10).join(' ');\nfunction linePath({start,segments,control}) {\n  if (!start) return '';\n  const traces = segments.map(segment=>segment.control ?\n    'Q '+vector(segment.control)+' '+vector(segment.end) : 'L '+vector(segment.end));\n  if (control) traces.push('L '+vector(control));\n  return 'M '+vector(start)+' '+traces.join(' ');\n}\nconst stage = $('stage');\nlet project = newProject();\nlet planId, selectedId, drag, database, saveTimer, drawing;\n\nconst activePlan = () => project.plans.find(plan => plan.id === planId);\nconst selectedItem = () => activePlan()?.items.find(item => item.id === selectedId);\nconst nameFrom = file => file.name.replace(/\\.[^.]+$/, '').slice(0,80) || 'Senza nome';\n\nfunction status(message, error=false) {\n  $('status').textContent = message;\n  $('status').classList.toggle('error',error);\n}\n\nfunction openStorage() {\n  return new Promise((resolve,reject) => {\n    const request = indexedDB.open('editor-piantine',1);\n    request.onupgradeneeded = () => request.result.createObjectStore('projects');\n    request.onsuccess = () => resolve(request.result);\n    request.onerror = () => reject(request.error);\n  });\n}\n\nfunction restore() {\n  return new Promise((resolve,reject) => {\n    const request = database.transaction('projects').objectStore('projects').get('current');\n    request.onsuccess = () => resolve(request.result);\n    request.onerror = () => reject(request.error);\n  });\n}\n\nfunction saveLocal() {\n  if (!database) return;\n  const transaction = database.transaction('projects','readwrite');\n  transaction.objectStore('projects').put(project,'current');\n  transaction.onerror = () => status('Salvataggio locale non riuscito. Esporta il progetto per conservarlo.',true);\n}\n\nfunction changed() {\n  clearTimeout(saveTimer);\n  saveTimer = setTimeout(saveLocal,250);\n}\n\nfunction validate(data) {\n  const validImage = value => typeof value === 'string' && imageData.test(value);\n  const numberIn = (v,min,max) => Number.isFinite(v) && v >= min && v <= max;\n  const validEntries = (list, test) => Array.isArray(list) && list.every(entry =>\n    typeof entry?.id === 'string' && typeof entry.name === 'string' && test(entry)) &&\n    new Set(list.map(entry => entry.id)).size === list.length;\n  if (data?.type !== type || data.version !== version ||\n      !validEntries(data.plans,plan => validImage(plan.image) &&\n        (plan.strips === undefined || validEntries(plan.strips,strip => {\n          const point = value => Array.isArray(value) && value.length===2 && value.every(n=>numberIn(n,0,100));\n          return ledEntity.test(strip.entity) && point(strip.start) && Array.isArray(strip.segments) &&\n            strip.segments.length>0 && strip.segments.every(segment=>point(segment?.end) &&\n              (segment.control == null || point(segment.control)));\n        })) &&\n        validEntries(plan.items,item => (item.kind === 'entity' ?\n          typeof item.entity === 'string' && (!item.entity || entityId.test(item.entity)) &&\n          shapes.has(item.shape) && (item.image == null || validImage(item.image)) : validImage(item.image)) &&\n          numberIn(item.x,0,100) && numberIn(item.y,0,100) &&\n          numberIn(item.width,1,100) && numberIn(item.angle,0,360)))) {\n    throw Error('Il file non è un progetto valido di Editor piantine.');\n  }\n  return data;\n}\n\nasync function prepareImage(file, maxSize) {\n  if (!/^image\\/(?:png|jpeg|webp|gif)$/.test(file.type)) {\n    throw Error('Usa un’immagine PNG, JPEG, WebP o GIF.');\n  }\n  const bitmap = await createImageBitmap(file);\n  try {\n    const scale = Math.min(1,maxSize / Math.max(bitmap.width,bitmap.height));\n    const canvas = document.createElement('canvas');\n    canvas.width = Math.max(1,Math.round(bitmap.width*scale));\n    canvas.height = Math.max(1,Math.round(bitmap.height*scale));\n    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);\n    return canvas.toDataURL('image/webp',.94);\n  } finally {\n    bitmap.close();\n  }\n}\n\nfunction position(node,item) {\n  node.style.left = item.x+'%';\n  node.style.top = item.y+'%';\n  node.style.width = item.width+'%';\n  node.style.setProperty('--angle',item.angle+'deg');\n}\n\nfunction markSelection() {\n  const item = selectedItem();\n  for (const node of stage.querySelectorAll('.sprite')) {\n    node.setAttribute('aria-pressed',String(node.dataset.id === selectedId));\n  }\n  $('item-controls').hidden = !item;\n  if (!item) return;\n  $('item-name').value = item.name;\n  $('item-width').value = item.width;\n  $('item-angle').value = item.angle;\n  $('angle-slider').value = item.angle;\n  const entity = item.kind === 'entity';\n  $('entity-controls').hidden = !entity;\n  if (entity) {\n    $('entity-id').value = item.entity;\n    $('entity-shape').value = item.shape;\n    $('clear-icon').hidden = !item.image;\n  }\n}\n\nfunction drawLeds() {\n  const plan = activePlan();\n  $('led-editor').hidden = !plan;\n  stage.toggleAttribute('data-drawing',Boolean(drawing));\n  for (const control of ['led-end','led-undo','led-cancel']) $(control).hidden = !drawing;\n  $('led-start').hidden = Boolean(drawing);\n  $('led-end').disabled = !drawing?.segments.length || Boolean(drawing.control);\n  $('led-undo').disabled = !drawing?.start;\n  $('led-map').replaceChildren();\n  $('led-list').replaceChildren();\n  for (const strip of [...(plan?.strips || []),...(drawing ? [drawing] : [])]) {\n    const path = document.createElementNS(svg,'path');\n    path.setAttribute('d',linePath(strip));\n    path.classList.toggle('draft',strip===drawing);\n    $('led-map').append(path);\n    if (strip===drawing) continue;\n    const remove = document.createElement('button');\n    remove.type = 'button';\n    remove.textContent = 'Elimina '+strip.name;\n    remove.onclick = () => {\n      plan.strips = plan.strips.filter(item=>item!==strip);\n      drawLeds();\n      changed();\n    };\n    $('led-list').append(remove);\n  }\n}\n\nfunction ledHint() {\n  if (!drawing.start) status('Tocca il punto iniziale della striscia.');\n  else if ($('led-mode').value==='curve' && !drawing.control) status('Tocca il punto verso cui deve piegare la curva.');\n  else status('Tocca il punto finale del tratto oppure termina il tracciato.');\n}\n\n$('led-start').onclick = () => {\n  const entity = $('led-entity').value.trim();\n  if (!ledEntity.test(entity)) return status('Inserisci l’ID di una luce o un interruttore.',true);\n  drawing = {id:id(),name:entity,entity,start:null,segments:[]};\n  selectedId = null;\n  markSelection();\n  drawLeds();\n  ledHint();\n};\n$('led-end').onclick = () => {\n  const plan = activePlan();\n  if (!plan || !drawing?.segments.length || drawing.control) return;\n  plan.strips ||= [];\n  plan.strips.push(drawing);\n  drawing = null;\n  drawLeds();\n  changed();\n  status('Striscia LED aggiunta.');\n};\n$('led-undo').onclick = () => {\n  if (!drawing) return;\n  if (drawing.control) drawing.control = null;\n  else if (drawing.segments.length) drawing.segments.pop();\n  else drawing.start = null;\n  drawLeds();\n  ledHint();\n};\n$('led-cancel').onclick = () => {drawing=null;drawLeds();status('Tracciato annullato.');};\n$('led-mode').onchange = () => {\n  if (!drawing) return;\n  drawing.control = null;\n  drawLeds();\n  ledHint();\n};\nstage.addEventListener('click',event => {\n  if (!drawing || !event.detail) return;\n  const rect = stage.getBoundingClientRect();\n  const point = [100*(event.clientX-rect.left)/rect.width,100*(event.clientY-rect.top)/rect.height];\n  if (!drawing.start) drawing.start = point;\n  else if ($('led-mode').value==='curve' && !drawing.control) drawing.control = point;\n  else {\n    drawing.segments.push({end:point,...(drawing.control ? {control:drawing.control} : {})});\n    drawing.control = null;\n  }\n  drawLeds();\n  ledHint();\n});\n\nfunction render() {\n  const plan = activePlan();\n  $('plans').replaceChildren(...project.plans.map(value => new Option(value.name,value.id)));\n  $('plans').value = planId || '';\n  for (const field of ['plan-picker','plan-name-field','remove-plan']) $(field).hidden = !plan;\n  $('add-item').disabled = !plan;\n  $('add-entity').disabled = !plan;\n  $('apply-project').disabled = !project.plans.length;\n  $('save-project').disabled = !project.plans.length;\n  $('empty').hidden = Boolean(plan);\n  stage.hidden = !plan;\n  stage.querySelectorAll('.sprite').forEach(node => node.remove());\n  if (plan) {\n    $('plan-name').value = plan.name;\n    $('floor').src = plan.image;\n    $('floor').alt = plan.name;\n    for (const item of plan.items) {\n      const node = document.createElement('button');\n      node.type = 'button';\n      node.className = 'sprite';\n      node.dataset.id = item.id;\n      node.setAttribute('aria-label',item.name);\n      if (item.kind === 'entity') {\n        node.classList.add('entity');\n        node.dataset.shape = item.shape;\n      }\n      if (item.image) {\n        const artwork = document.createElement('img');\n        artwork.src = item.image;\n        artwork.alt = '';\n        artwork.draggable = false;\n        node.append(artwork);\n      } else {\n        const placeholder = document.createElement('span');\n        placeholder.textContent = item.entity.startsWith('light.') ? '☼' : '⏻';\n        placeholder.setAttribute('aria-hidden','true');\n        node.append(placeholder);\n      }\n      position(node,item);\n      stage.append(node);\n    }\n  } else {\n    $('floor').removeAttribute('src');\n  }\n  markSelection();\n  drawLeds();\n}\n\nfunction numberControl(event,field) {\n  const item = selectedItem();\n  const value = event.currentTarget.valueAsNumber;\n  if (!item || !Number.isFinite(value)) return;\n  item[field] = field==='angle' ? angle(value) : clamp(value,1,100);\n  const node = stage.querySelector('.sprite[aria-pressed=\"true\"]');\n  position(node,item);\n  if (field==='angle') {\n    const other = event.currentTarget.id==='item-angle' ? $('angle-slider') : $('item-angle');\n    other.value = item.angle;\n  }\n  changed();\n}\n\n$('open-project').onclick = () => $('project-file').click();\n$('add-plan').onclick = () => $('plan-file').click();\n$('add-item').onclick = () => $('item-file').click();\n$('add-entity').onclick = () => {\n  const plan = activePlan();\n  if (!plan) return;\n  const item = {id:id(),kind:'entity',name:'Entità',entity:'',shape:'icon',image:null,x:50,y:50,width:5,angle:0};\n  plan.items.push(item);\n  selectedId = item.id;\n  render();\n  $('entity-id').focus();\n  changed();\n};\n$('entity-id').onchange = event => {\n  const item = selectedItem();\n  if (item?.kind !== 'entity') return;\n  const value = event.target.value.trim();\n  if (value && !entityId.test(value)) {\n    status('Usa un ID entità, per esempio light.sala.',true);\n    event.target.value = item.entity;\n    return;\n  }\n  item.entity = value;\n  render();\n  changed();\n};\n$('entity-shape').onchange = event => {\n  const item = selectedItem();\n  if (item?.kind !== 'entity') return;\n  item.shape = event.target.value;\n  render();\n  changed();\n};\n$('choose-icon').onclick = () => $('icon-file').click();\n$('clear-icon').onclick = () => {\n  const item = selectedItem();\n  if (item?.kind !== 'entity') return;\n  item.image = null;\n  render();\n  changed();\n};\n$('icon-file').onchange = async event => {\n  const item = selectedItem();\n  const plan = activePlan();\n  const [file] = event.target.files;\n  event.target.value = '';\n  if (item?.kind !== 'entity' || !file) return;\n  try {\n    const image = await prepareImage(file,240);\n    if (!project.plans.includes(plan) || !plan.items.includes(item)) return;\n    item.image = image;\n    render();\n    changed();\n  } catch (error) {\n    status(error.message,true);\n  }\n};\n$('plans').onchange = event => {\n  drawing = null;\n  planId = event.target.value;\n  selectedId = null;\n  render();\n};\n\n$('plan-file').onchange = async event => {\n  const [file] = event.target.files;\n  event.target.value = '';\n  if (!file) return;\n  try {\n    const image = await prepareImage(file,2800);\n    const plan = {id:id(),name:nameFrom(file),image,items:[]};\n    drawing = null;\n    project.plans.push(plan);\n    planId = plan.id;\n    selectedId = null;\n    render();\n    changed();\n    status('Piantina aggiunta. Ora puoi aggiungere gli arredi.');\n  } catch (error) {\n    status(error.message,true);\n  }\n};\n\n$('item-file').onchange = async event => {\n  const files = [...event.target.files];\n  event.target.value = '';\n  const plan = activePlan();\n  if (!plan || !files.length) return;\n  const results = await Promise.allSettled(files.map(async (file,index) => ({\n    id:id(),name:nameFrom(file),image:await prepareImage(file,900),\n    x:45+(index%5)*3,y:45+(index%5)*3,width:12,angle:0\n  })));\n  if (!project.plans.includes(plan)) return;\n  const items = results.filter(result => result.status==='fulfilled').map(result => result.value);\n  plan.items.push(...items);\n  if (activePlan()===plan && items.length) selectedId = items.at(-1).id;\n  render();\n  changed();\n  const failures = files.length-items.length;\n  status(failures ? items.length+' arredi aggiunti. Immagini non lette: '+failures+'.' :\n    'Trascina un arredo sulla piantina per posizionarlo.',Boolean(failures));\n};\n\n$('plan-name').oninput = event => {\n  const plan = activePlan();\n  if (!plan) return;\n  plan.name = event.target.value.trim() || 'Piantina';\n  $('plans').selectedOptions[0].text = plan.name;\n  $('floor').alt = plan.name;\n  changed();\n};\n\n$('item-name').oninput = event => {\n  const item = selectedItem();\n  if (!item) return;\n  item.name = event.target.value.trim() || 'Arredo';\n  stage.querySelector('.sprite[aria-pressed=\"true\"]').setAttribute('aria-label',item.name);\n  changed();\n};\n\nfor (const [element,field] of [['item-angle','angle'],['angle-slider','angle'],['item-width','width']]) {\n  $(element).addEventListener('input',event => numberControl(event,field));\n  $(element).addEventListener('change',markSelection);\n}\n\n$('remove-item').onclick = () => {\n  const plan = activePlan();\n  if (!selectedItem()) return;\n  plan.items = plan.items.filter(item => item.id !== selectedId);\n  selectedId = null;\n  render();\n  changed();\n};\n\n$('remove-plan').onclick = () => {\n  const plan = activePlan();\n  if (!plan || !confirm('Eliminare questa piantina e i suoi arredi?')) return;\n  drawing = null;\n  project.plans = project.plans.filter(item => item !== plan);\n  planId = project.plans[0]?.id;\n  selectedId = null;\n  render();\n  changed();\n};\n\nstage.addEventListener('focusin',event => {\n  const node = event.target.closest('.sprite');\n  if (node) {\n    selectedId = node.dataset.id;\n    markSelection();\n  }\n});\n\nstage.addEventListener('pointerdown',event => {\n  if (drawing || !event.isPrimary || event.button!==0) return;\n  const node = event.target.closest('.sprite');\n  if (!node) {\n    selectedId = null;\n    markSelection();\n    return;\n  }\n  selectedId = node.dataset.id;\n  const item = selectedItem();\n  const rect = stage.getBoundingClientRect();\n  const startX = (event.clientX-rect.left)*100/rect.width;\n  const startY = (event.clientY-rect.top)*100/rect.height;\n  drag = {pointer:event.pointerId,node,item,rect,dx:item.x-startX,dy:item.y-startY};\n  markSelection();\n  node.setPointerCapture(event.pointerId);\n});\n\nstage.addEventListener('pointermove',event => {\n  if (drag?.pointer !== event.pointerId) return;\n  const {item,node,rect,dx,dy} = drag;\n  item.x = clamp((event.clientX-rect.left)*100/rect.width+dx,0,100);\n  item.y = clamp((event.clientY-rect.top)*100/rect.height+dy,0,100);\n  position(node,item);\n});\n\nfor (const eventName of ['pointerup','pointercancel','lostpointercapture']) {\n  stage.addEventListener(eventName,event => {\n    if (drag?.pointer !== event.pointerId) return;\n    drag = null;\n    changed();\n  });\n}\n\nstage.addEventListener('keydown',event => {\n  const node = event.target.closest('.sprite');\n  const direction = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];\n  if (!node || !direction) return;\n  event.preventDefault();\n  selectedId = node.dataset.id;\n  const item = selectedItem();\n  const amount = event.shiftKey ? 3 : .5;\n  item.x = clamp(item.x+direction[0]*amount,0,100);\n  item.y = clamp(item.y+direction[1]*amount,0,100);\n  position(node,item);\n  changed();\n});\n\n$('save-project').onclick = () => {\n  const blob = new Blob([JSON.stringify(project)],{type:'application/json'});\n  const url = URL.createObjectURL(blob);\n  const link = document.createElement('a');\n  link.href = url;\n  link.download = 'piantine-'+new Date().toISOString().slice(0,10)+'.json';\n  link.click();\n  setTimeout(() => URL.revokeObjectURL(url),2000);\n  status('Progetto esportato con piantine e immagini.');\n};\n\n$('project-file').onchange = async event => {\n  const [file] = event.target.files;\n  event.target.value = '';\n  if (!file) return;\n  try {\n    const imported = validate(JSON.parse(await file.text()));\n    if (!embedded && project.plans.length && !confirm('Aprire questo progetto al posto di quello corrente?')) return;\n    drawing = null;\n    project = imported;\n    planId = project.plans[0]?.id;\n    selectedId = null;\n    render();\n    changed();\n    status('Progetto aperto.');\n  } catch (error) {\n    status(error instanceof SyntaxError ? 'Il file JSON non è leggibile.' : error.message,true);\n  }\n};\n\nif (embedded) {\n  $('apply-project').hidden = false;\n  $('apply-project').onclick = () => {\n    window.parent.postMessage({type:'casa-viva-project',project},'*');\n    status('Modifiche applicate. Salva la scheda in Home Assistant.');\n  };\n  window.addEventListener('message',event => {\n    if (event.source !== window.parent) return;\n    if (event.data?.type === 'casa-viva-load') {\n      drawing = null;\n      project = event.data.project ? validate(event.data.project) : newProject();\n      planId = project.plans[0]?.id;\n      selectedId = null;\n      render();\n    }\n    if (event.data?.type === 'casa-viva-entities' && Array.isArray(event.data.entities)) {\n      $('ha-entities').replaceChildren(...event.data.entities.map(([id,label]) => new Option(label,id)));\n    }\n  });\n  window.parent.postMessage({type:'casa-viva-ready'},'*');\n}\ndocument.addEventListener('visibilitychange',() => {\n  if (document.visibilityState==='hidden') saveLocal();\n});\n\n(async () => {\n  if (embedded) return render();\n  try {\n    database = await openStorage();\n    const saved = await restore();\n    if (saved && !project.plans.length) {\n      project = validate(saved);\n      planId = project.plans[0]?.id;\n    }\n  } catch {\n    status('Salvataggio locale non disponibile. Esporta il progetto per conservarlo.',true);\n  }\n  render();\n})();\n</script>\n</body>\n</html>\n";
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
