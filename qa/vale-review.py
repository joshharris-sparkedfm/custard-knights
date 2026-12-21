"""Assemble the local Windows review after all Vale captures have finished."""
import json, shutil, hashlib
from pathlib import Path
from html import escape
root=Path(__file__).resolve().parents[1]
stage=root/'build/vale'
out=root/'build/Steam-vale'
old=root/'build/Steam-hearth'
evidence=out/'evidence'
evidence.mkdir(parents=True,exist_ok=True)
def read(f):return json.loads(f.read_text('utf-8-sig'))
def copy(src,dst):
 dst.parent.mkdir(exist_ok=True,parents=True)
 shutil.copy2(src,dst)
def digest(f):
 with f.open('rb') as h:return hashlib.file_digest(h,'sha256').hexdigest()
def log(name):return (stage/(name+'.log')).read_text('utf-8-sig')
meta=read(out/'manifest.json')
assert digest(out/meta['file'])==meta['sha256']
for name,sha in meta['files'].items():assert digest(root/'dist'/name)==sha
for folder in ['front','stable','media']:
 notes=read(out/folder/'CAPTURE-NOTES.json')
 assert notes['indexSha256']==digest(root/'index.html')
 for k,v in notes.get('battleFiles',{}).items():assert digest(root/k)==v
for name in ['Blender/knight-poses.blend','Blender/bakery-cast.blend','Blender/story-props.blend','Blender/custardia-valley.blend','Blender/lantern.blend','Blender/harvest.blend','Blender/company.blend','Blender/guild-gate.glb','Blender/supper-bell.glb','Blender/court.blend','Blender/theft.blend','Blender/palfrey.blend','return.mp4','The-Doorstep.mp4','Halfway-scored.mp4','halfway.mp4','theft.mp4','supper.mp4','inspection.png','lilita-one-latin-400-normal.woff2','nunito-latin-800-normal.woff2']:
 if (old/name).exists():copy(old/name,out/name)
copy(stage/'vale.blend',out/'Blender/vale.blend')
copy(root/'game/vale.png',out/'vale.png')
for name in ['menu','map','halfway','theft','doorstep','supper']:
 copy(stage/'validated'/(name+'.png'),out/(name+'.png'))
copy(stage/'probe/setup.png',out/'setup.png')
copy(stage/'horsemanship/siege0.png',out/'ride-siege0.png')
copy(stage/'simulations.json',out/'simulations.json')
copy(stage/'stress.json',evidence/'stress.json')
for name in ['matrix','storyshots','horsemanship']:
 shutil.copytree(stage/name,out/name,dirs_exist_ok=True)
for name in ['asar','accept','smoke','stress','longplay','realtime','cinema','npm','unit','matrix','anim','validated','ridden','honours','open','closed','native.txt','long','filmroute']:
 copy(stage/(name if name.endswith('.txt') else name+'.log'),evidence/(name if name.endswith('.txt') else name+'.log'))
assert 'DESKTOP_RESTART_PASS' in log('accept') and 'smoke 0' in log('smoke')
assert log('stress').count('Complete sweep')==12
assert '# pass 376' in log('npm') and 'pass 376' in log('unit')
assert 'Runtime errors []' in log('matrix') and len(list((stage/'matrix').glob('*.png')))==48
assert 'FACTION_DESKTOP_PASS' in read(root/'qa/results/vale-faction-desktop/result.json')['stdout']
reports={}
for name in ['arena-size','home-navigation','channel-support','bakery-story','bowl-diversion','charge-guidance','homecoming','pause-controller','rind-rescue','soundtrack-packaged','steve-route','story-presentation','story-transitions','couch']:
 path=root/'qa/results'/('vale-'+name)/'report.json'
 data=read(path)
 assert data.get('stableSources')!=False and not data.get('errors') and not data.get('consoleErrors') and all(c['pass'] for c in data['checks']),name
 for k,v in data.get('sourceHashes',{}).items():
  if (root/k).is_file():assert digest(root/k)==v,k
 reports[name]=len(data['checks'])
 copy(path,evidence/(name+'.json'))
assert (stage/'realtime/journey.json').stat().st_mtime > (stage/'compiled.flag').stat().st_mtime,'Wait for final cinematic pass'
for route in ['realtime','cinema','fast']:
 path=stage/route/'journey.json'
 j=read(path)
 assert j['packaged']==(route!='cinema') and not j['errors']
 assert len(j['log'])==11 and j['log'][-1]['id']=='homecoming' and j['save']['sharedBun']
 assert len(j['save']['results'])==8 and all(r['spoons'][0] for r in j['save']['results'].values())
 if route!='fast':assert len(j['scenes'])==12
 copy(path,evidence/(route+'.json'))
copy(root/'qa/results/vale-rematch/local-rematch-banner.png',evidence/'rematch.png')
copy(stage/'completion/rounds.json',evidence/'rounds.json')
copy(stage/'cup.json',evidence/'cup.json')
cup=read(stage/'cup.json')
assert cup['packaged'] and len(cup['history'])==3 and cup['history'][-1]['status']=='complete'
rounds=read(stage/'completion/rounds.json')
assert rounds['packaged'] and rounds['active'] and not rounds['errors']
times={r['mode']+'-'+r['map']:r['seconds'] for r in rounds['finished'] if r['over'] and r['finite'] and r['actor']}
assert len(times)==48
battles=read(stage/'simulations.json')
assert len(battles)==9 and all(b['valid'] and b['status']=='finished' for b in battles)
motion=sorted((root/'qa/results').glob('*-animation-vale---visual'))[-1]
for name in ['animation-filmstrip.png','roster.png']:copy(motion/name,out/name)
route=read(evidence/'realtime.json')
summary=dict(windows=meta['file'],sha256=meta['sha256'],files=len(meta['files']),tests=376,reports=reports,checks=sum(reports.values()),cinematicTransitions=len(route['scenes']),spoons=sum(sum(q['spoons']) for q in route['save']['results'].values()),rounds=len(times),cup=len(cup['history']),battles=len(battles),automated=True,hold='Native access violation on unrestricted development processes. Independent hardware, real controllers and WAN remain open.')
print(summary)
(out/'checks.json').write_text(json.dumps(summary,indent=2))
html=(root/'release/vale-review.html').read_text('utf-8-sig')
def shot(path,caption):
 assert (out/path).exists(),path
 return f'<a href="{path}"><img loading="lazy" src="{path}" alt="{escape(caption)}">{escape(caption)}</a>'
index=''
for mode,title in [('ffa','Free-for-all'),('teams','Red vs Blue'),('lks','Last Knight Standing'),('kotp','King of the Pie'),('heist','Pie Heist'),('race','Chicken Racing'),('flags','Flag Frenzy'),('hotpie','Hot Pie')]:
 index+=f'<details><summary>{title}</summary><div class="grid">'
 for arena in ['courtyard','factory','frost','roof','bog','dungeon']:
  k=mode+'-'+arena
  index+=shot('matrix/'+k+'.png',f'{arena.title()} · {times[k]:.1f} s')
 index+='</div></details>'
screens=''.join(shot('storyshots/'+p.name,p.stem.replace('-',' · ').title()) for p in sorted((stage/'storyshots').glob('*.png')))
assert len(list((stage/'storyshots').glob('*.png')))==13
for name,src in [('map',old/'map.png'),('courtyard',root/'build/hearth/matrix/ffa-courtyard.png'),('siege',old/'ride-siege0.png')]:
 copy(src,out/('before-'+name+'.png'))
html=html.replace('@ARENAS@',index).replace('@CHAPTERS@',screens).replace('@ZIP@',meta['file']).replace('@CHECKS@',str(summary['checks'])).replace('@SPOONS@',str(summary['spoons']))
(out/'index.html').write_text(html,'utf8')
(out/'ART-TO-STEAM.md').write_text((root/'release/ART-TO-STEAM.md').read_text('utf8').replace('../build/Steam-vale/','./').replace('../build/remodel/','./Blender/'),'utf8')
