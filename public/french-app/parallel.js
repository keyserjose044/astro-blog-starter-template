import { mountActiveReading } from './active-reading.js';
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
 ]},
 {id:'river',level:'B1',genre:'Poetry',title:'Au bord de l’eau',es:'A orillas del agua',en:'Beside the water',rows:[
 ['Le jour s’efface au bord de l’eau,','El día se desvanece a orillas del agua,','The day fades beside the water,',[['s’efface','se desvanece','fades','S’effacer can figuratively mean to fade or disappear.'],['au bord de','a orillas de','beside','Bord denotes an edge or bank.']]],
 ['Et le vent emporte mes paroles.','Y el viento se lleva mis palabras.','And the wind carries my words away.',[['emporte','se lleva','carries away','Emporter implies taking something away.']]],
 ['Demain, peut-être, un chant nouveau','Mañana, quizá, un canto nuevo','Tomorrow, perhaps, a new song',[['peut-être','quizá','perhaps','Fixed adverb expressing possibility.']]],
 ['Naîtra sous les branches du saule.','Nacerá bajo las ramas del sauce.','Will be born beneath the willow branches.',[['Naîtra','Nacerá','Will be born','Future of naître; irregular stem naîtr-.'],['saule','sauce','willow','Spanish sauce here is a tree, not the English word sauce.']]]
 ]},
 {id:'knowledge',level:'C1',genre:'Essay',title:'Les limites du savoir',es:'Los límites del saber',en:'The limits of knowledge',rows:[
 ['Si étendues que soient nos connaissances, elles ne sauraient nous dispenser de remettre en question nos propres convictions.','Por extensos que sean nuestros conocimientos, no pueden eximirnos de cuestionar nuestras propias convicciones.','However extensive our knowledge may be, it cannot exempt us from questioning our own convictions.',[['Si étendues que soient','Por extensos que sean','However extensive ... may be','Concessive construction with the subjunctive and inversion.'],['ne sauraient','no pueden','cannot','Conditional of savoir used to express impossibility in a formal register.'],['remettre en question','cuestionar','question','Fixed expression: to challenge or reconsider.']]],
 ['Il arrive que l’on confonde la cohérence d’un raisonnement avec la justesse de ses prémisses.','Ocurre que se confunde la coherencia de un razonamiento con la validez de sus premisas.','Sometimes we confuse the coherence of an argument with the soundness of its premises.',[['Il arrive que','Ocurre que','Sometimes','This impersonal expression takes the subjunctive.'],['justesse','validez','soundness','Here justesse refers to correctness, not justice.']]],
 ['Encore convient-il de distinguer ce dont nous sommes certains de ce que nous tenons simplement pour vrai.','Aun así, conviene distinguir aquello de lo que estamos seguros de lo que simplemente damos por cierto.','We must also distinguish what we are certain of from what we merely take to be true.',[['Encore convient-il','Aun así, conviene','We must also','Formal inversion introducing a qualification.'],['ce dont','aquello de lo que','what ... of','Dont supplies the de required by certain de.'],['tenons simplement pour vrai','simplemente damos por cierto','merely take to be true','Tenir pour + adjective means to regard as.']]],
 ['Faute d’une telle distinction, le doute risque de céder la place à une assurance que rien ne justifie.','A falta de tal distinción, la duda corre el riesgo de ceder el paso a una seguridad que nada justifica.','Without such a distinction, doubt may give way to unwarranted certainty.',[['Faute d’une','A falta de una','Without a','Faute de expresses absence or insufficiency.'],['céder la place','ceder el paso','give way','Idiomatic expression with a close Spanish equivalent.']]]
 ]},
 {id:'memory',level:'C2',genre:'Literary prose',title:'Ce que la mémoire retient',es:'Lo que la memoria conserva',en:'What memory retains',rows:[
 ['Il est des souvenirs dont l’éclat tient moins à ce que nous avons vécu qu’à la lumière dont, après coup, nous les nimbons.','Hay recuerdos cuyo brillo se debe menos a lo que vivimos que a la luz con que, a posteriori, los envolvemos.','There are memories whose radiance owes less to what we experienced than to the light with which we later surround them.',[['Il est des','Hay','There are','Literary equivalent of il y a des.'],['tient moins à','se debe menos a','owes less to','Tenir à can express the cause or source of something.'],['après coup','a posteriori','after the fact','Refers to retrospective understanding.'],['nimbons','envolvemos','surround with light','Nimber means to surround with a halo; a figurative literary verb.']]],
 ['Que l’on s’avise de les examiner de près, et voilà que leur apparente fidélité se lézarde.','Basta con que se nos ocurra examinarlos de cerca para que su aparente fidelidad se resquebraje.','Should we venture to examine them closely, their apparent fidelity begins to crack.',[['Que l’on s’avise de','Basta con que se nos ocurra','Should we venture to','Independent subjunctive introducing a hypothetical condition.'],['et voilà que','para que','and suddenly','Presents a sudden consequence.'],['se lézarde','se resquebraje','begins to crack','Literal cracking of a wall, used figuratively here.']]],
 ['Ce n’est point tant le passé qui nous échappe que la part de nous-mêmes que nous y avions déposée.','No es tanto el pasado lo que se nos escapa como la parte de nosotros mismos que habíamos depositado en él.','It is not so much the past that eludes us as the part of ourselves we had placed within it.',[['Ce n’est point tant','No es tanto','It is not so much','Point is a literary negative marker; tant... que sets up a contrast.'],['nous échappe','se nos escapa','eludes us','Échapper takes an indirect object.'],['y avions déposée','habíamos depositado en él','had placed within it','Y refers to the past; déposée agrees with preceding direct object la part.']]],
 ['Aussi serait-il vain de prétendre restituer intact ce que le temps, à notre insu, a remanié.','Por ello, sería inútil pretender restituir intacto lo que el tiempo, sin que lo supiéramos, ha transformado.','It would therefore be futile to claim we could restore intact what time, unbeknownst to us, has reshaped.',[['Aussi serait-il','Por ello, sería','It would therefore be','Sentence-initial aussi expressing consequence often triggers inversion in formal prose.'],['à notre insu','sin que lo supiéramos','unbeknownst to us','Fixed expression meaning without our knowledge.'],['remanié','transformado','reshaped','Remanier means to rework or rearrange.']]]
 ]}
];
export function segment(text,notes){
 const spans=notes.map(note=>({note,start:text.indexOf(note[0])})).filter(x=>x.start>=0).sort((a,b)=>a.start-b.start);
 const out=[];let end=0;
 for(const {note,start} of spans){if(start<end)continue;if(start>end)out.push({text:text.slice(end,start)});out.push({text:note[0],note});end=start+note[0].length;}
 if(end<text.length)out.push({text:text.slice(end)});return out;
}
export function glossary(p){return p.rows.flatMap((row,index)=>row[3].map(note=>({note,row:index+1})));}
export function normalizeSearch(value){return value.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase().trim();}
export function filterGlossary(p,query){const q=normalizeSearch(query);return glossary(p).filter(x=>!q||x.note.some(t=>normalizeSearch(t).includes(q)));}
export function renderParallel({view,id,registerCleanup,getProgress,change}){
 const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
 const link=(text,href)=>{const a=el('a',text);a.href=href;return a;};
 const panel=()=>el('section','','panel');
 const button=(text,fn)=>{const b=el('button',text);b.type='button';b.addEventListener('click',fn);return b;};
 const p=passages.find(x=>x.id===id);
 view.append(el('h1','Trilingual reading library'),el('p','Read original short texts in French, Spanish and English. Compare natural translations line by line; tap the underlined French expressions for contextual insights. Available independently of the textbook ZIP.','muted'));
 const links=el('div','','row');links.append(link('My reading dashboard →','#reading-progress'),link('Practise saved expressions →','#reading-review'));view.append(links);
 if(!p){
  const select=el('select');select.setAttribute('aria-label','Filter reading level');
  for(const level of ['All levels','A1','A2','B1','B2','C1','C2']){const o=el('option',level);o.value=level;select.append(o);}
  const genre=el('select');genre.setAttribute('aria-label','Filter reading genre');for(const g of ['All genres',...new Set(passages.map(x=>x.genre))]){const o=el('option',g);o.value=g;genre.append(o);}
  const results=el('div','','list');
  const draw=()=>{results.replaceChildren();for(const x of passages.filter(x=>(select.value==='All levels'||x.level===select.value)&&(genre.value==='All genres'||x.genre===genre.value))){const a=link(x.title,'#readings/'+x.id);a.append(el('small',x.level+' · '+x.genre+' · '+x.en+(getProgress()[x.id]?.completed?' · Completed':'')+(getProgress()[x.id]?.bookmarked?' · Bookmarked':'')));results.append(a);}};
  select.addEventListener('change',draw);genre.addEventListener('change',draw);const filters=el('div','','row');filters.append(select,genre);view.append(filters,results);draw();return;
 }
 change(p.id,'visit');
 view.append(link('← All readings','#readings'));
 const intro=panel();intro.append(el('div',p.level+' · '+p.genre,'eyebrow'),el('h2',p.title,'fr'),el('p',p.es,'es'),el('p',p.en,'en'));const personal=el('div','','row');for(const [action,label] of [['bookmarked','Bookmark reading'],['completed','Mark reading complete']]){const b=button(label,()=>{change(p.id,action,null,!getProgress()[p.id]?.[action]);refresh();});const refresh=()=>{const on=!!getProgress()[p.id]?.[action];b.textContent=(on?'✓ ':'')+label;b.setAttribute('aria-pressed',String(on));};refresh();personal.append(b);}intro.append(personal);view.append(intro);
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
    const b=button(part.text,()=>{if(active===b){detail.hidden=true;b.setAttribute('aria-expanded','false');active=null;return;}if(active)active.setAttribute('aria-expanded','false');active=b;b.setAttribute('aria-expanded','true');const [term,sp,eng,explanation]=part.note;const key=Array.from(rows.children).indexOf(row)+':'+notes.indexOf(part.note);const saveWord=button('Save expression',()=>{change(p.id,'saved',key,!getProgress()[p.id]?.saved[key]);refresh();});const refresh=()=>{const on=!!getProgress()[p.id]?.saved[key];saveWord.textContent=on?'✓ Save expression':'Save expression';saveWord.setAttribute('aria-pressed',String(on));};refresh();detail.replaceChildren(el('strong',term,'fr'),el('p',sp+' · '+eng),el('p',explanation),saveWord);detail.hidden=false;});
    b.className='parallel-word';b.setAttribute('aria-expanded','false');line.append(b);
   }else line.textContent=value;
   cell.append(line);grid.append(cell);
  }
  row.append(grid,detail);rows.append(row);
 }
 mountActiveReading({view,p,registerCleanup,record:(action,key,value)=>change(p.id,action,key,value)});
 const bank=panel();bank.append(el('h2','Reading glossary'),el('p','Search the curated vocabulary in any of the three languages. Select a term to return to its paragraph.','muted'));
 const search=el('input');search.type='search';search.placeholder='Search French, Spanish or English';search.setAttribute('aria-label','Search reading glossary');
 const entries=el('div','','list');
 const drawGlossary=()=>{entries.replaceChildren();for(const {note,row} of filterGlossary(p,search.value)){const b=button(note[0]+' · '+note[1]+' · '+note[2],()=>{const target=rows.children[row-1];const term=[...target.querySelectorAll('.parallel-word')].find(x=>x.textContent===note[0]);if(term){if(term.getAttribute('aria-expanded')!=='true')term.click();term.focus({preventScroll:true});term.scrollIntoView({block:'center'});}});b.append(el('small',note[3]));entries.append(b);}if(!entries.childElementCount)entries.append(el('p','No matching glossary entries.','muted'));};
 search.addEventListener('input',drawGlossary);bank.append(search,entries);view.append(bank);drawGlossary();
 const next=passages[passages.indexOf(p)+1];view.append(next?link('Next reading: '+next.title+' →','#readings/'+next.id):link('Return to reading library','#readings'));
}
