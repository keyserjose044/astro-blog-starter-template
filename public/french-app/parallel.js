// Original short parallel texts; not excerpts from the textbook or third-party articles.
export const passages=[
 {id:'morning',level:'A1',genre:'Everyday life',title:'Un nouveau jour',es:'Un nuevo día',en:'A new day',rows:[
 ['Je me lève tôt et j’ouvre la fenêtre.','Me levanto temprano y abro la ventana.','I get up early and open the window.',[['me lève','me levanto','get up','Se lever is reflexive, like levantarse.'],['tôt','temprano','early','An adverb; contrast tard (late).']]],
 ['Il fait frais, mais le ciel est clair.','Hace fresco, pero el cielo está despejado.','It is cool, but the sky is clear.',[['Il fait frais','Hace fresco','It is cool','French and Spanish use faire/hacer in many weather expressions.']]],
 ['Avant de partir, je prends un café et je prépare mon sac.','Antes de salir, tomo un café y preparo mi mochila.','Before leaving, I have a coffee and pack my bag.',[['Avant de partir','Antes de salir','Before leaving','Avant de + infinitive parallels antes de + infinitive.'],['je prends','tomo','I have','Prendre can mean to have food or drink.']]]
 ]},
 {id:'station',level:'A2',genre:'Dialogue',title:'À la gare',es:'En la estación',en:'At the station',rows:[
 ['— Excusez-moi, à quelle heure part le prochain train ?','— Disculpe, ¿a qué hora sale el próximo tren?','— Excuse me, what time does the next train leave?', [['à quelle heure','a qué hora','what time','The preposition à is required here, just like Spanish a.'],['prochain','próximo','next','Adjective placed before train in this expression.']]],
 ['— Il part dans vingt minutes, du quai numéro trois.','— Sale dentro de veinte minutos, del andén número tres.','— It leaves in twenty minutes, from platform three.',[['dans vingt minutes','dentro de veinte minutos','in twenty minutes','Dans marks time until an event; not duration.'],['quai','andén','platform','In this context, quai means railway platform.']]],
 ['— Merci ! Est-ce que je peux acheter mon billet ici ?','— ¡Gracias! ¿Puedo comprar mi billete aquí?','— Thank you! Can I buy my ticket here?',[['Est-ce que','(marca de pregunta)','(question marker)','Introduces a yes/no question without subject–verb inversion.'],['billet','billete','ticket','Billet can mean ticket or banknote, depending on context.']]]
 ]},
 {id:'garden',level:'B1',genre:'Short story',title:'Le jardin oublié',es:'El jardín olvidado',en:'The forgotten garden',rows:[
 ['Lorsque nous étions enfants, nous passions nos étés dans le jardin de notre grand-mère.','Cuando éramos niños, pasábamos los veranos en el jardín de nuestra abuela.','When we were children, we spent our summers in our grandmother’s garden.',[['étions','éramos','were','Imparfait describes a past state, like the Spanish imperfect.'],['passions','pasábamos','used to spend','Imparfait also describes habitual past actions.']]],
 ['Un jour, je suis revenu et j’ai découvert que les arbres avaient grandi.','Un día volví y descubrí que los árboles habían crecido.','One day I returned and discovered that the trees had grown.',[['je suis revenu','volví','I returned','Revenir uses être in the passé composé.'],['avaient grandi','habían crecido','had grown','Plus-que-parfait marks an event before another past event.']]],
 ['Bien que le jardin ait changé, j’y ai retrouvé quelque chose de mon enfance.','Aunque el jardín había cambiado, reencontré allí algo de mi infancia.','Although the garden had changed, I rediscovered something of my childhood there.',[['Bien que','Aunque','Although','Bien que normally requires the subjunctive.'],['ait changé','había cambiado','had changed','Past subjunctive after bien que; the natural Spanish version uses the indicative here.'],['j’y','allí','there','Y refers back to the garden.']]]
 ]},
 {id:'attention',level:'B2',genre:'Reflection',title:'Le prix de l’attention',es:'El precio de la atención',en:'The price of attention',rows:[
 ['À force de vouloir tout faire, on risque de ne rien faire avec soin.','De tanto querer hacerlo todo, corremos el riesgo de no hacer nada con cuidado.','By trying to do everything, we risk doing nothing carefully.',[['À force de','De tanto','By repeatedly','Introduces a cause through repetition or intensity.'],['on risque de','corremos el riesgo de','we risk','On often means we in everyday French.']]],
 ['Il ne s’agit pas de remplir chaque minute, mais de choisir ce qui mérite notre attention.','No se trata de llenar cada minuto, sino de elegir lo que merece nuestra atención.','The point is not to fill every minute, but to choose what deserves our attention.',[['Il ne s’agit pas de','No se trata de','The point is not to','Impersonal construction closely parallels Spanish se trata de.'],['ce qui','lo que','what','Ce qui introduces a relative clause where it acts as the subject.']]],
 ['Encore faut-il accepter que certaines possibilités nous échappent.','Aun así, hay que aceptar que algunas posibilidades se nos escapen.','We still have to accept that some possibilities will slip away from us.',[['Encore faut-il','Aun así, hay que','We still have to','Literary inversion adds a qualification to the preceding statement.'],['nous échappent','se nos escapen','slip away from us','Échapper à quelqu’un: the person is an indirect object.']]]
 ]}
];
export function segment(text,notes){
 const spans=notes.map(note=>({note,start:text.indexOf(note[0])})).filter(x=>x.start>=0).sort((a,b)=>a.start-b.start);
 const out=[];let end=0;
 for(const {note,start} of spans){if(start<end)continue;if(start>end)out.push({text:text.slice(end,start)});out.push({text:note[0],note});end=start+note[0].length;}
 if(end<text.length)out.push({text:text.slice(end)});return out;
}
export function renderParallel({view,id}){
 const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
 const link=(text,href)=>{const a=el('a',text);a.href=href;return a;};
 const panel=()=>el('section','','panel');
 const button=(text,fn)=>{const b=el('button',text);b.type='button';b.addEventListener('click',fn);return b;};
 const p=passages.find(x=>x.id===id);
 view.append(el('h1','Trilingual reading library'),el('p','Read original short texts in French, Spanish and English. Compare natural translations line by line; tap the underlined French expressions for contextual insights. Available independently of the textbook ZIP.','muted'));
 if(!p){
  const select=el('select');select.setAttribute('aria-label','Filter reading level');
  for(const level of ['All levels','A1','A2','B1','B2']){const o=el('option',level);o.value=level;select.append(o);}
  const results=el('div','','list');
  const draw=()=>{results.replaceChildren();for(const x of passages.filter(x=>select.value==='All levels'||x.level===select.value)){const a=link(x.title,'#readings/'+x.id);a.append(el('small',x.level+' · '+x.genre+' · '+x.en));results.append(a);}};
  select.addEventListener('change',draw);view.append(select,results);draw();return;
 }
 view.append(link('← All readings','#readings'));
 const intro=panel();intro.append(el('div',p.level+' · '+p.genre,'eyebrow'),el('h2',p.title,'fr'),el('p',p.es,'es'),el('p',p.en,'en'));view.append(intro);
 const controls=el('div','','row parallel-controls'),rows=el('div','','parallel-rows');
 for(const [code,label] of [['es','Spanish'],['en','English']]){
  const l=el('label'),c=el('input');c.type='checkbox';c.checked=true;
  c.addEventListener('change',()=>{for(const cell of rows.querySelectorAll('[data-language="'+code+'"]'))cell.hidden=!c.checked;rows.classList.toggle('hide-'+code,!c.checked);});
  l.append(c,document.createTextNode(' '+label));controls.append(l);
 }
 view.append(controls,el('p','Hide a comparison language to practise recall. Underlined expressions have curated notes; other words are plain text.','muted'),rows);
 for(const [fr,es,en,notes] of p.rows){
  const row=panel();row.classList.add('parallel-row');const grid=el('div','','parallel-grid'),detail=el('div','','parallel-note');detail.hidden=true;detail.setAttribute('role','status');
  let active=null;
  for(const [code,label,value] of [['fr','French',fr],['es','Spanish',es],['en','English',en]]){
   const cell=el('div','','parallel-cell');cell.dataset.language=code;cell.append(el('span',label,'lang-label'));const line=el('p','',code);line.lang=code;
   if(code==='fr')for(const part of segment(value,notes)){
    if(!part.note){line.append(document.createTextNode(part.text));continue;}
    const b=button(part.text,()=>{if(active===b){detail.hidden=true;b.setAttribute('aria-expanded','false');active=null;return;}if(active)active.setAttribute('aria-expanded','false');active=b;b.setAttribute('aria-expanded','true');const [term,sp,eng,explanation]=part.note;detail.replaceChildren(el('strong',term,'fr'),el('p',sp+' · '+eng),el('p',explanation));detail.hidden=false;});
    b.className='parallel-word';b.setAttribute('aria-expanded','false');line.append(b);
   }else line.textContent=value;
   cell.append(line);grid.append(cell);
  }
  row.append(grid,detail);rows.append(row);
 }
 const next=passages[passages.indexOf(p)+1];view.append(next?link('Next reading: '+next.title+' →','#readings/'+next.id):link('Return to reading library','#readings'));
}
