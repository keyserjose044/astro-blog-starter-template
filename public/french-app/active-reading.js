// Original reading exercises, independent of the textbook pack.
// Answer checking is a study aid, not an assessment of proficiency.
export const questions={
 morning:[
 ['Que fait la personne après s’être levée ?', ['Elle ouvre la fenêtre.','Elle ferme la porte.','Elle prend le train.'],0,'La première phrase indique qu’elle ouvre la fenêtre.'],
 ['Quel temps fait-il ?', ['Il neige.','Il fait frais et le ciel est clair.','Il fait très chaud.'],1,'Il fait frais, mais le ciel est clair.']],
 station:[
 ['Quand part le prochain train ?', ['Dans trois minutes.','Dans une heure.','Dans vingt minutes.'],2,'Il part dans vingt minutes.'],
 ['Que veut acheter le voyageur ?', ['Un café.','Un billet.','Un journal.'],1,'Il demande s’il peut acheter son billet ici.']],
 garden:[
 ['Où le narrateur passait-il ses étés ?', ['Dans le jardin de sa grand-mère.','À la gare.','Au bord de la mer.'],0,'Le jardin de sa grand-mère est le lieu des souvenirs.'],
 ['Que découvre-t-il en revenant ?', ['Le jardin a disparu.','Les arbres ont grandi.','La maison est neuve.'],1,'Il découvre que les arbres avaient grandi.']],
 attention:[
 ['Quel risque présente le désir de tout faire ?', ['De manquer de soin dans ce que l’on fait.','De ne jamais avoir de choix.','De perdre la mémoire.'],0,'Le texte oppose la quantité d’activités au soin qu’on leur accorde.'],
 ['Quelle attitude le texte préconise-t-il ?', ['Remplir chaque minute.','Refuser toute possibilité nouvelle.','Choisir ce qui mérite notre attention.'],2,'Il faut choisir et accepter que certaines possibilités nous échappent.']],
 river:[
 ['Qu’emporte le vent ?', ['Les branches du saule.','Les paroles du narrateur.','Le chant des oiseaux.'],1,'Le vent emporte mes paroles.'],
 ['Quelle possibilité évoque la fin du poème ?', ['La naissance d’un chant nouveau.','La disparition du saule.','La fin de toute espérance.'],0,'Le futur naîtra et peut-être expriment cette possibilité.']],
 knowledge:[
 ['De quelle confusion l’auteur nous met-il en garde ?', ['Confondre le doute avec la prudence.','Confondre les connaissances avec les souvenirs.','Confondre la cohérence d’un raisonnement avec la justesse de ses prémisses.'],2,'Un raisonnement peut être cohérent sans reposer sur des prémisses justes.'],
 ['Quel danger résulte du manque de distinction entre certitude et conviction ?', ['Une assurance injustifiée.','Une curiosité excessive.','Une perte de vocabulaire.'],0,'Le doute risque de céder la place à une assurance que rien ne justifie.']],
 memory:[
 ['D’où provient en partie l’éclat des souvenirs, selon le texte ?', ['De leur fidélité absolue.','De la lumière que nous leur prêtons rétrospectivement.','De la durée exacte des événements.'],1,'Le texte oppose l’expérience initiale à la lumière dont nous la nimbons après coup.'],
 ['Pourquoi serait-il vain de vouloir restituer intact le passé ?', ['Parce que le temps l’a remanié à notre insu.','Parce que le passé n’a jamais existé.','Parce que tout souvenir est nécessairement inventé.'],0,'Le temps transforme notre rapport aux souvenirs sans que nous en ayons forcément conscience.']]
};
export function normalizeAnswer(s){return s.normalize('NFC').toLocaleLowerCase('fr').replace(/[’‘]/g,"'").replace(/[.,;:!?«»—–]/g,' ').replace(/\s+/g,' ').trim();}
export function compareAnswer(input,model){return normalizeAnswer(input)===normalizeAnswer(model);}
export function mountActiveReading({view,p,registerCleanup=()=>{},record=()=>{}}){
 const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
 const btn=(text,fn)=>{const n=el('button',text);n.type='button';n.addEventListener('click',fn);return n;};
 const label=(text,control)=>{const l=el('label',text);l.append(control);return l;};
 const select=(choices,name)=>{const s=el('select');s.setAttribute('aria-label',name);for(const [value,text] of choices){const o=el('option',text);o.value=value;s.append(o);}return s;};
 const box=el('section','','panel active-reading');box.append(el('h2','Active reading laboratory'),el('p','Practise listening, comprehension and translation. Exercises are for self-study; they do not certify proficiency.','muted'));
 const speech=globalThis.speechSynthesis,available=!!(speech&&globalThis.SpeechSynthesisUtterance);
 let active=null,disposed=false;
 const status=el('p','','muted');status.setAttribute('role','status');
 const rate=select([['0.75','Slow (0.75×)'],['1','Natural (1×)'],['1.15','Fast (1.15×)']],'French speech rate');rate.value='1';
 const play=text=>{if(!available)return;const voice=speech.getVoices().find(v=>/^fr(?:-|_)/i.test(v.lang)&&v.localService);if(!voice){status.textContent='No on-device French voice found. Install one in your device speech settings, then try again.';return;}
  speech.cancel();const u=new SpeechSynthesisUtterance(text);active=u;u.lang=voice.lang;u.voice=voice;u.rate=Number(rate.value);status.textContent='Playing synthetic French speech…';
  u.onend=()=>{if(!disposed&&active===u){active=null;status.textContent='Playback complete.';}};u.onerror=()=>{if(!disposed&&active===u){active=null;status.textContent='Playback stopped or unavailable.';}};speech.speak(u);
 };
 const stop=()=>{active=null;if(available)speech.cancel();status.textContent='Playback stopped.';};
 registerCleanup(()=>{disposed=true;if(active&&available)speech.cancel();active=null;});
 const listen=el('details');listen.append(el('summary','1. Listening and dictation'),el('p','Choose a paragraph, listen without reading, and type what you hear. Playback uses an available on-device French voice; no audio recordings are bundled.','muted'));
 const index=select(p.rows.map((_,i)=>[String(i),'Paragraph '+(i+1)]),'Listening paragraph');
 const response=el('textarea');response.rows=3;response.lang='fr';response.setAttribute('aria-label','French dictation answer');
 const result=el('div','','active-feedback');result.setAttribute('role','status');
 const playButton=btn('Play paragraph',()=>play(p.rows[Number(index.value)][0]));const all=btn('Play full reading',()=>play(p.rows.map(r=>r[0]).join(' ')));const stopButton=btn('Stop audio',stop);
 for(const b of [playButton,all,stopButton])b.disabled=!available;
 if(!available)status.textContent='Speech synthesis is not supported by this browser.';
 index.addEventListener('change',()=>{stop();response.value='';result.replaceChildren();});
 const audioControls=el('div','','row');audioControls.append(index,rate,playButton,all,stopButton);listen.append(audioControls,status,label('Write what you hear',response),btn('Compare dictation',()=>{const model=p.rows[Number(index.value)][0];if(response.value.trim())record('dictation',index.value,compareAnswer(response.value,model));result.replaceChildren(el('p',compareAnswer(response.value,model)?'Matches the original text (ignoring punctuation and case).':'Compare your spelling, accents and wording with the original.'),el('p',model,'fr'));}),result);box.append(listen);
 const quiz=el('details');quiz.append(el('summary','2. Reading comprehension'));const qbank=questions[p.id]||[];const submitted=new Map(),score=el('p','0 of '+qbank.length+' questions answered.','muted');score.setAttribute('role','status');quiz.append(score);
 qbank.forEach(([prompt,options,correct,explanation],i)=>{
  const field=el('fieldset','','active-question');field.append(el('legend',prompt));const feedback=el('p','','active-feedback');feedback.setAttribute('role','status');
  const radios=options.map((option,j)=>{const r=el('input');r.type='radio';r.name='parallel-q-'+p.id+'-'+i;r.value=String(j);const l=el('label');l.append(r,document.createTextNode(' '+option));field.append(l);return r;});
  field.append(btn('Check answer',()=>{const chosen=radios.find(r=>r.checked);if(!chosen){feedback.textContent='Choose an answer first.';return;}const ok=Number(chosen.value)===correct;submitted.set(i,ok);record('quiz',String(i),ok);feedback.textContent=(ok?'Correct. ':'Not quite. ')+explanation;score.textContent=[...submitted.values()].filter(Boolean).length+' correct · '+submitted.size+' of '+qbank.length+' questions answered.';}),feedback);quiz.append(field);
 });box.append(quiz);
 const translate=el('details');translate.append(el('summary','3. Translate into French'),el('p','Choose Spanish or English as the prompt. Write your French version before revealing the model. Alternative translations may also be valid.','muted'));
 const source=select([['1','Spanish → French'],['2','English → French']],'Translation source language'),part=select(p.rows.map((_,i)=>[String(i),'Paragraph '+(i+1)]),'Translation paragraph');
 const prompt=el('p'),answer=el('textarea');answer.rows=4;answer.lang='fr';answer.setAttribute('aria-label','French translation answer');const feedback=el('div','','active-feedback');feedback.setAttribute('role','status');
 const refresh=()=>{const col=Number(source.value);prompt.textContent=p.rows[Number(part.value)][col];prompt.className=col===1?'es':'en';prompt.lang=col===1?'es':'en';answer.value='';feedback.replaceChildren();};source.addEventListener('change',refresh);part.addEventListener('change',refresh);refresh();
 const tools=el('div','','row');tools.append(source,part);
 translate.append(tools,prompt,label('Your French translation',answer),btn('Reveal model translation',()=>{const model=p.rows[Number(part.value)][0];if(answer.value.trim())record('translation',source.value+':'+part.value,compareAnswer(answer.value,model));feedback.replaceChildren(el('p',compareAnswer(answer.value,model)?'Matches the model (ignoring punctuation and case).':'Compare with the model; different natural translations may be correct.'),el('p',model,'fr'));}),feedback);box.append(translate);view.append(box);
}
