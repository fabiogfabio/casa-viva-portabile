import {readFile, writeFile} from 'node:fs/promises';

const file = name => new URL(name,import.meta.url);
const assets = ['assets/furniture-catalog.js','assets/background-textures.js','assets/plan-backgrounds.js','assets/workspace-settings.js','assets/furniture-color.js'];
const [editor,workspace,card,...scripts] = await Promise.all(
  ['editor-piantine.html','src/workspace.js','src/card.js',...assets].map(name=>readFile(file(name),'utf8'))
);
const bundledEditor = assets.reduce((html,path,index) => html.replace(
  '<script src="'+path+'"></script>', () => '<script>'+scripts[index]+'</script>'
),editor);
await writeFile(file('casa-viva-portabile.js'),
  'const editorHtml = '+JSON.stringify(bundledEditor)+';\n'+scripts.slice(1).join('\n')+workspace+card
);
