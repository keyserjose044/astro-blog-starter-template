// Optional, explicit publication of the authored full textbook pack.
// Do not copy anything from the private LifeLoggerz archive.
import {readFile,mkdir,writeFile,mkdtemp,rename,rm,stat} from 'node:fs/promises';
import path from 'node:path';
import {openPack,verifyPack} from '../public/french-app/course-pack.js';
import {makeDiscoveryIndex} from '../public/french-app/discovery.js';
const source=path.resolve('course-content/LLZ_French_Academy_v1.0_Content_Pack.zip');
const dest=path.resolve('public/french-data');
let file;
try{file=await readFile(source);}catch(e){if(e.code!=='ENOENT')throw e;console.log('No hosted French ZIP supplied; retaining preview or existing local content.');process.exit(0);}
const pack=await openPack(new Blob([file]));await verifyPack(pack);
const m=pack.manifest;
const allowed=new Set(['manifest.json',...m.chapters.map(x=>x.path),...m.references.map(x=>x.path),...Object.values(m.datasets),...Object.values(m.additionalDatasets||{}),...pack.paths.filter(p=>/^Audio\/[\w.-]+\.mp3$/.test(p))]);
for(const p of allowed){if(!/^(manifest\.json|(?:chapters|reference|datasets)\/[\w./-]+\.json|Audio\/[\w.-]+\.mp3)$/.test(p))throw Error('Unexpected public course asset: '+p);}
const tmp=await mkdtemp(path.join(path.dirname(dest),'.french-data-'));
try{
 for(const p of allowed){const target=path.join(tmp,p);await mkdir(path.dirname(target),{recursive:true});await writeFile(target,new Uint8Array(await (await pack.blob(p,'application/octet-stream')).arrayBuffer()));}
 const index=await makeDiscoveryIndex(m,p=>pack.json(p));
 await writeFile(path.join(tmp,'discovery-index.json'),JSON.stringify(index));
 console.log('Discovery index: '+index.documents.length+' documents, '+index.documents.reduce((n,r)=>n+r.headings.length,0)+' section headings');
 await writeFile(path.join(tmp,'.generated-from-course-pack'),'Generated from the explicitly supplied French course ZIP.\n');
 let exists=false;try{exists=(await stat(dest)).isDirectory();}catch(e){if(e.code!=='ENOENT')throw e;}
 if(exists){try{await stat(path.join(dest,'.generated-from-course-pack'));}catch{throw Error('Refusing to overwrite existing manually installed public/french-data. Move it aside first.');}await rm(dest,{recursive:true,force:true});}
 await rename(tmp,dest);console.log('Hosted French course prepared: '+allowed.size+' assets, '+m.edition);
}catch(e){await rm(tmp,{recursive:true,force:true});throw e;}
