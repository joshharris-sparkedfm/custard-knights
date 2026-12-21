"""Recheck the two Embers private archives and link them to the recorded QA."""
from pathlib import Path
from datetime import datetime,timezone
import hashlib,json,collections,zipfile,sys
root=Path('build/Steam-chapel')
e=root.parent/'chapel'
def read(p):
    return p.read_bytes().decode('utf-8-sig')
def report(n):
    a=json.loads(read(e/(n+'.json')))
    assert not a.get('errors') and not a.get('consoleErrors'),n
    return a
def sha(p):
    h=hashlib.sha256()
    with p.open('rb') as stream:
        for chunk in iter(lambda:stream.read(1048576),b''):h.update(chunk)
    return h.hexdigest()
result={'version':'0.3.0-beta.83','audience':'Private Windows playtest','steam':'Hold'}
for key,manifest,extract in [('game','manifest.json','extracted/Custard Knights-win32-x64'),('viewer','review-manifest.json','review-extracted/Custard Knights Review')]:
    m=json.loads(read(root/manifest))
    archive=root/m['filename']
    assert archive.stat().st_size==m['bytes'] and sha(archive)==m['sha256']
    sums={k:v['sha256'] for k,v in m['files'].items()} if key=='game' else m['checks']
    assert len(sums)==(73 if key=='game' else 717)
    if key=='game':
        assert m['version']==result['version']
        assert sums['resources/app.asar']==json.loads(read(root/'embers83.json'))['archiveSha256']
        assert 'DESKTOP_RESTART_PASS' in read(root/'extracted-check.log')
    assert set(sums)=={f.relative_to(root/extract).as_posix() for f in (root/extract).rglob('*') if f.is_file()}
    for file,expected in sums.items():assert sha(root/extract/file)==expected,file
    with zipfile.ZipFile(archive) as z:
        assert len(z.infolist())==len(sums) and z.testzip() is None
    result[key]=dict(filename=m['filename'],bytes=m['bytes'],sha256=m['sha256'],files=len(sums))
assert all(s in read(e/'unit83d.log') for s in ['# tests 532','# pass 532','# fail 0'])
result['unitTests']=532
for n in ['final83','final83soft','active83','active83soft']:
    t=report(n+'/rounds')
    assert t['packaged'] and t['active']==n.startswith('active')
    rows=t['finished']
    assert len(rows)==len(set((r['mode'],r['map']) for r in rows))==48
    assert all(r['over'] and r['finite'] for r in rows)
    result[n]=len(rows)
for n in ['halls83','halls83soft']:
    t=report(n+'/transitions')
    assert t['packaged'] and len(t['results'])==144 and all(r['home'] for r in t['results'])
    result[n]=len(t['results'])
for n in ['choice83','boss83','cinema83']:
    a=report(n+'/journey')
    assert a['packaged'] and a['brawl']['saved']==a['brawl']['active']
    assert a['log'][-1]['id']=='homecoming' and all(r['house']=='custardia' for r in a['log'])
    assert sum(r['status']=='won' for r in a['log'])==8
    result[n]={'encounters':8,'unskipped':len(a['scenes']),'brawl':a['brawl']['saved']}
assert result['cinema83']['unskipped']==17
for n in ['party83','party83soft']:
    rows=report(n+'/party')['rows']
    bosses={r['wave']:r['boss'] for r in rows if r.get('boss')}
    assert bosses=={5:'Sergeant Peck',10:'The Siege Coop',15:'Motherclukka'}
    end=rows[-1]
    assert end['phase']=='won' and min(end['work'])>0
    result[n]={'bosses':bosses,'jobs':end['work'],'kills':end['kills'],'repairs':end['repairs'],'builds':end['builds']}
t=report('broods83/tour')
assert len(t['runs'])==30
result['fastBuildSimulations']=dict(collections.Counter(r['tactic']+' '+r['rows'][-1]['phase'] for r in t['runs']))
for n in ['pad83d','disconnected83c']:
    a=report(n+'/report')
    assert all(c['pass'] for c in a['checks'])
    result[n]=len(a['checks'])
t=report('../Steam-highhall/trials/83/timing/report')
assert t['local'] and t['jitter'] and len(t['events'])==3 and all(r['rejoined'] for r in t['events'])
result['sameMachineOnly']={'actors':[r['count'] for r in t['events']],'inputHz':[round(r['hz'],2) for r in t['inputs']],'maxGapMs':round(max(max(r['gapsMs']) for r in t['inputs']),2)}
result['checkpointCases']=len(report('warm83d/recovery')['rows'])
assert result['checkpointCases']==8
assert 'RECOVERED_OVEN [ 6, 18, 28, 7, true, false ]' in read(e/'forced83d.log')
lost=report('stress83/series')['rounds']
assert len(lost)==6 and all(r['after']['cast']==r['after']['scenery']=='webgl2' for r in lost)
result['injectedFailures']={'graphics':6,'renderer':1,'restoredWave':6}
assert 'checks: 6048, hidden: 0, faint: 0, clipped: 0' in read(e/'blade83.log')
result['sampledSwordPoses']=6048
for n in ['review83','offline83']:
    log=read(e/(n+'.log'))
    for label in ['pairs: 341','sheets: 30','photos: 13']:assert log.count(label+', overflow: 0')==2
result['visual']={'comparisonPairs':341,'widths':[390,1280],'manual':'sampled','wardrobeSheetsFrom82':30}
from subprocess import check_output
result['films']={}
for title,frames in [('Embers-Tour',1800),('Two-Bakers',1080)]:
    clip=root/(title+'.mp4')
    video=json.loads(check_output(['ffprobe','-v','error','-show_entries','stream=codec_name,nb_frames,duration','-of','json',str(clip)]))['streams']
    assert int(video[0]['nb_frames'])==frames and video[1]['codec_name']=='aac'
    result['films'][title]={'frames':frames,'seconds':float(video[0]['duration']),'sha256':sha(clip)}
assert report('workshop83/party')['rows'][-1]['phase']=='won'
a=json.loads(read(e/'grid-check83.json'))
assert len(a)==30 and all(not sheet['issues'] for sheet in a)
result['visual'].update(repeated83=sum(r['count'] for r in a),maxMarginOpacity=max(r['edgeMax']for r in a))
r=report('extractedPause83/repaints')['cases']
assert all(b['before']==b['after'] and not b['clockDelta'] for b in r)
f=report('extractedFront83/battles')['rows']
assert len(f)==3 and all(b['moved']>0 for b in f)
assert report('extractedParty83/party')['rows'][-1]['phase']=='won'
a=report('extractedStory83/journey')
assert a['log'][-1]['id']=='homecoming' and a['brawl']['active']=='rice'
result['extractedRerun']={'brawlHouse':'rice','completedWaves':15,'front':[b['mode'] for b in f],
 'frozenCases':len(r),'cameraChecks':len(report('extractedFocus83/camera')['rows']),
 'checkpointChecks':len(report('extractedRecover83/recovery')['rows'])}
soak=report('soak83/soak-status')
last=soak['samples'][-1]
result['realtime']={k:soak.get(k) for k in ['status','startedAt','finishedAt','coveredPairs']}
result['realtime'].update(matches=len(soak['completedMatches']),frames=last['frames'],peakFrameIntervalMs=round(last['maxFrameGapMs'],2),reportedStalls=len(last['stalls']),contextLost=last['lost'])
assert all(not x['errors'] and x['voices']<=64 and x['renderer']['renderer']=='webgl2' for x in soak['samples'])
result['notVerified']=['Cause of original intermittent crash','Separate networks','Physical controllers','Minimum hardware','Human balance','Every outfit by eye','Store release clearance']
result['verifiedUTC']=datetime.now(timezone.utc).isoformat()
print(result['realtime'],result['sameMachineOnly'])
if '--preview' not in sys.argv:
    assert soak['status']=='passed'
    (root/'checks.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
    print('EMBERS_ARCHIVE_AND_EVIDENCE_PASS')
