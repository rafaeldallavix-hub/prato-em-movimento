import {mkdir, readFile, writeFile} from 'node:fs/promises';
const paths = [
  ['/', 'index.html', 'text/html'],
  ['/app.js', 'app.js', 'text/javascript'],
  ['/alimentos.js', 'alimentos.js', 'text/javascript'],
  ['/diario.js', 'diario.js', 'text/javascript'],
];
const assets = Object.fromEntries(await Promise.all(paths.map(async ([path,file,type]) =>
  [path,[await readFile(new URL('../web/'+file,import.meta.url),'utf8'), type]]
)));
const worker = await readFile(new URL('../worker/index.mjs',import.meta.url),'utf8');
const output = new URL('../dist/server/',import.meta.url);
await mkdir(output,{recursive:true});
await writeFile(new URL('index.js',output), 'const assets = '+JSON.stringify(assets)+';\n'+worker);
