import {readFile, writeFile} from 'node:fs/promises';

const file = name => new URL(name,import.meta.url);
const [editor,card] = await Promise.all(['editor-piantine.html','src/card.js'].map(name=>readFile(file(name),'utf8')));
await writeFile(file('casa-viva-portabile.js'),'const editorHtml = '+JSON.stringify(editor)+';\n'+card);
