// Immutable asset directory shared by the build and Astro page.
// A new content digest prevents old cached modules mixing with new HTML.
import {createHash} from 'node:crypto';
import {readdir,readFile,mkdir,cp,stat} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const publicDir=path.resolve('public'),source=path.join(publicDir,'french-app');
async function walk(dir,relative=''){
 const entries=await readdir(dir,{withFileTypes:true}),files=[];
 entries.sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
 for(const e of entries){
  const name=relative?relative+'/'+e.name:e.name,full=path.join(dir,e.name);
  if(e.isDirectory())files.push(...await walk(full,name));
  else if(e.isFile())files.push(name);
  else throw Error('Unexpected French app asset type: '+name);
 }
 return files;
}
export async function frenchAssetDirectory(){
 const h=createHash('sha256');
 for(const file of await walk(source)){
  const content=await readFile(path.join(source,file));
  h.update(JSON.stringify([file,content.length]));h.update(content);
 }
 return 'french-app-'+h.digest('hex').slice(0,16);
}
export async function prepareFrenchAssets(){
 const name=await frenchAssetDirectory(),target=path.join(publicDir,name);
 await mkdir(target,{recursive:true});
 await cp(source,target,{recursive:true,force:true});
 if(!(await stat(path.join(target,'academy.js'))).isFile())throw Error('Missing versioned academy entry point');
 console.log('Prepared immutable French assets: '+name);
 return name;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)await prepareFrenchAssets();
