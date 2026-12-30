#!/usr/bin/env python3
"""Build the French v1.0 static content pack. No third-party packages required."""
import argparse, csv, io, json, re, shutil, tempfile, zipfile
from pathlib import Path, PurePosixPath

BANKS = {
 'vocabulary': 'Trilingual Vocabulary.json', 'curriculum': 'Daily Curriculum.json',
 'exercises': 'Companion Exercises.csv', 'listening': 'Listening Speaking Units.json',
 'verbs': 'Verb Forms.json', 'grammar': 'Grammar Rules.csv',
 'idioms': 'Idiom and Slang Index.json', 'falseFriends': 'False Friends.json',
 'constructions': 'Distinctive Constructions.json', 'collocations': 'Collocations.json',
 'nuances': 'Synonyms and Nuances.json', 'assessments': 'Assessment Items.csv',
 'reviewQueue': 'Daily Review Queue.json', 'assignmentLinks': 'Curriculum Assignment Links.json',
 'lexicalEdges': 'Lexical Reference Edges.json', 'families': 'Word Families.json',
 'familyMembers': 'Word Family Members.json', 'patterns': 'Word Formation Patterns.json',
 'contrastTriads': 'English Spanish Contrast Triads.json', 'listeningLinks': 'Listening Curriculum Links.json',
 'objectivePractice': 'Objective Practice Items.json', 'idiomPractice': 'Idiom Practice Items.json',
 'falseFriendPractice': 'False Friend Practice Items.json', 'morphologyPractice': 'Word Formation Practice Items.json',
 'phrasebank': 'Comparative Phrasebank.csv', 'coverage': 'Objective Treatment Audit.json',
}
EXPECTED = {'chapters':66,'appendices':50,'vocabulary':11957,'days':730,'audio':72,'exercises':2371,'listening':24,'assessments':210,'verbs':26983,'idioms':2016,'falseFriends':888}

def put(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':'))+'\n', encoding='utf-8')

def load(z, name):
    text=z.read(name).decode('utf-8-sig')
    return json.loads(text) if name.endswith('.json') else list(csv.DictReader(io.StringIO(text)))

def build(source, target):
    if target.exists(): raise SystemExit(f'Refusing to overwrite {target}. Move the old content pack first.')
    target.parent.mkdir(parents=True, exist_ok=True)
    temp=Path(tempfile.mkdtemp(prefix='.french-data-',dir=target.parent))
    try:
      with zipfile.ZipFile(source) as z:
        if z.testzip() is not None: raise ValueError('Archive CRC check failed.')
        names=z.namelist()
        roots={n.split('/Chapters/')[0] for n in names if '/Chapters/' in n and n.endswith('.md')}
        if len(roots)!=1: raise ValueError('Expected one chapter directory.')
        root=roots.pop()+'/'
        rp=root+'Reference/'
        chapters=[]; references=[]; datasets={}; loaded={}; inventory=[]
        for name in sorted(names):
          if not name.startswith(root): continue
          rel=name[len(root):];p=PurePosixPath(rel)
          if p.is_absolute() or '..' in p.parts: raise ValueError('Unsafe path: '+rel)
          if rel.startswith('Chapters/') and len(p.parts)==2 and p.suffix=='.md':
            m=re.match(r'^(\d+)([A-Z]?) - (.+)\.md$',p.name)
            if not m: raise ValueError('Unexpected chapter: '+p.name)
            id=str(int(m[1]))+m[2];title=m[1]+m[2]+' · '+m[3];dest=f'chapters/{id}.json'
            put(temp/dest,{'id':id,'title':title,'markdown':z.read(name).decode('utf-8-sig')})
            chapters.append({'id':id,'title':title,'path':dest});inventory.append(rel)
          elif rel.startswith('Reference/Appendix ') and len(p.parts)==2 and p.suffix=='.md':
            m=re.match(r'^Appendix ([A-Z]+\d+) - (.+)\.md$',p.name)
            if not m: raise ValueError('Unexpected appendix: '+p.name)
            id=m[1];title='Appendix '+id+' · '+m[2];dest=f'reference/{id}.json'
            put(temp/dest,{'id':id,'title':title,'markdown':z.read(name).decode('utf-8-sig')})
            references.append({'id':id,'title':title,'path':dest});inventory.append(rel)
          elif rel.startswith('Reference/Audio/') and len(p.parts)==3 and p.suffix=='.mp3':
            dest=temp/'Audio'/p.name;dest.parent.mkdir(exist_ok=True);dest.write_bytes(z.read(name));inventory.append(rel)
        chapters.sort(key=lambda r:(int(re.match(r'\d+',r['id'])[0]),r['id']))
        references.sort(key=lambda r:(re.match(r'[A-Z]+',r['id'])[0],int(re.search(r'\d+',r['id'])[0])))
        for key,filename in BANKS.items():
          name=rp+filename
          if name not in names:
            if key=='phrasebank':continue
            raise ValueError('Missing canonical dataset: '+filename)
          data=load(z,name);dest='datasets/'+key+'.json';put(temp/dest,data);datasets[key]=dest;loaded[key]=data;inventory.append('Reference/'+filename)
        allowed=('Sound Contrast','Phonetic','Comparative Phrase','Pronunciation','Verb Paradigm','Grammar Decision','Distinctive Construction','Word Family','Word Formation','Objective Practice','Idioms','Idiom','False Friend','Collocation','Synonym','Listening Audio','Weekly Study','Curriculum Resource')
        extra={}
        for name in sorted(names):
          if not name.startswith(rp):continue
          rel=name[len(rp):];p=PurePosixPath(rel)
          if len(p.parts)!=1 or not rel.startswith(allowed) or p.suffix not in ('.csv','.json') or 'Reference/'+rel in inventory:continue
          key=re.sub(r'[^a-z0-9]+','-',p.stem.lower()).strip('-')
          if key in extra:continue
          candidate=rp+p.stem+'.json';chosen=candidate if candidate in names else name
          dest='datasets/extra/'+key+'.json';put(temp/dest,load(z,chosen));extra[key]=dest;inventory.append('Reference/'+chosen[len(rp):])
        counts={'chapters':len(chapters),'appendices':len(references),'vocabulary':len(loaded['vocabulary']),'days':len(loaded['curriculum']['days']),'audio':len(list((temp/'Audio').glob('*.mp3'))),'exercises':len(loaded['exercises']),'listening':len(loaded['listening']),'assessments':len(loaded['assessments']),'verbs':len(loaded['verbs']),'idioms':len(loaded['idioms']),'falseFriends':len(loaded['falseFriends'])}
        if counts!=EXPECTED:raise ValueError(f'Unexpected v1.0 counts: {counts}')
        chapterids={x['id'] for x in chapters};vids={x['ID'] for x in loaded['vocabulary']};eids={x['ID'] for x in loaded['exercises']}
        if len(vids)!=counts['vocabulary'] or len(eids)!=counts['exercises']:raise ValueError('Duplicate record IDs.')
        for day in loaded['curriculum']['days']:
          for key,ids in [('chapter_ids',chapterids),('vocabulary_ids',vids),('recognition_vocabulary_ids',vids),('review_vocabulary_ids',vids),('exercise_ids',eids)]:
            missing=set(day.get(key,[]))-ids
            if missing:raise ValueError(f"{day['id']} {key}: unresolved {sorted(missing)[:10]}")
        for unit in loaded['listening']:
          for path in unit['audio'].values():
            p=PurePosixPath(path)
            if p.is_absolute() or '..' in p.parts or not (temp/path).is_file():raise ValueError('Unresolved audio: '+path)
        put(temp/'manifest.json',{'schema':1,'edition':'v1.0','chapters':chapters,'references':references,'datasets':datasets,'additionalDatasets':extra,'counts':counts,'sourceInventory':sorted(set(inventory)),'audioNotice':'Synthetic practice speech; independent pronunciation review pending.','reviewNotice':'First personal-learning edition; not commercially validated.'})
      temp.rename(target)
      print(json.dumps(counts,indent=2))
    except BaseException:
      shutil.rmtree(temp,ignore_errors=True)
      raise

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('source',type=Path);p.add_argument('target',type=Path);a=p.parse_args();build(a.source,a.target)
