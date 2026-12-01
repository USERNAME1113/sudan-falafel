import {readFile,mkdir,writeFile,cp,readdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const assets={};for(const f of await readdir(new URL('./public/',import.meta.url))){const ext=f.slice(f.lastIndexOf('.'));if(types[ext])assets['/'+f]={body:await readFile(new URL('./public/'+f,import.meta.url),'utf8'),type:types[ext]}}
const source=await readFile(new URL('./worker/index.js',import.meta.url),'utf8');
await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});
await writeFile('dist/server/index.js',source.replace('__SITE_ASSETS__',JSON.stringify(assets)));
await cp('.openai/hosting.json','dist/.openai/hosting.json');await cp('drizzle','dist/.openai/drizzle',{recursive:true});
console.log('Worker built with embedded order site, admin dashboard, and D1 migrations.');
