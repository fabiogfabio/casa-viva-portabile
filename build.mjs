import {readFile, writeFile} from 'node:fs/promises';

const file = name => new URL(name,import.meta.url);
const [editor,card,catalog] = await Promise.all(
  ['editor-piantine.html','src/card.js','assets/furniture-catalog.js'].map(name=>readFile(file(name),'utf8'))
);
const bundledEditor = editor.replace(
  '<script src="assets/furniture-catalog.js"></script>',
  () => '<script>'+catalog+'</script>'
);
await writeFile(file('casa-viva-portabile.js'),'const editorHtml = '+JSON.stringify(bundledEditor)+';\n'+card);
