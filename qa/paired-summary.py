"""Summarise a numbered set of isolated Faction Front trials from qa/paired-front.cjs."""
import json,sys,statistics,math
from pathlib import Path

folder=Path(sys.argv[1])
reruns=[]
modes={'brawl':8,'ctf':40,'siege':100}
for filename in ('checks.txt','lifetime.txt'):
    for line in (folder/filename).read_text(encoding='utf-8-sig').splitlines():
        if not line.strip():continue
        trial,code,passed,warnings,when=line.split()
        path=folder/trial
        log=(folder/(trial+'.log')).read_text(encoding='utf-8-sig',errors='replace')
        report=list(path.glob('*/report.json'))
        problems=[]
        if len(report)!=1 or code!='0' or passed!='3':problems.append('runner')
        data=json.loads(report[0].read_text()) if report else {}
        if data.get('errors') or not data.get('local'):problems.append('client')
        events={e['mode']:e for e in data.get('events',[])}
        release={}
        for mode,count in modes.items():
            e=events.get(mode,{})
            if e.get('count')!=count or len(e.get('actions',[]))!=7 or not e.get('rejoined') or e['old']['resync']>=e['after']['resync']:
                problems.append(mode)
                continue
            samples=json.loads((report[0].parent/(mode+'-release.json')).read_text())
            release[mode]=next((x['ms'] for x in samples if x.get('attack')=='heavy'),None)
        phase='game'
        warningAt=[]
        for entry in log.splitlines():
            if entry.startswith('PASS siege'):phase='after siege'
            elif entry.startswith('LIFETIME '):phase=entry.split()[1]
            if 'ERROR:gpu' in entry:warningAt.append(phase)
        lifetime=list(path.glob('*/lifetime.json'))
        trace=json.loads(lifetime[0].read_text()) if lifetime else {}
        if int(trial)>16 and (not trace or trace.get('errors') or trace['phases'][-1]['windows']!=0):problems.append('lifetime')
        reruns.append(dict(trial=int(trial),jitter=data.get('jitter'),issues=problems,release=release,warningAt=warningAt,drain=trace.get('drain'),end=when))
groups=[]
for variable in [False,True]:
    rows=[r for r in reruns if r['jitter'] is variable]
    times=[v for r in rows for v in r['release'].values() if v is not None]
    if not times:continue
    groups.append(dict(jitter=variable,runs=len(rows),serverSampleCount=len(times),medianMs=statistics.median(times),p95Ms=sorted(times)[math.ceil(.95*len(times))-1],maxMs=max(times)))
life=[]
for k in [None,False,True]:
    rows=[r for r in reruns if r['drain'] is k]
    life.append(dict(trace=k is not None,drain=k,total=len(rows),warnings=[(r['trial'],r['warningAt']) for r in rows if r['warningAt']]))
report=dict(trials=len(reruns),passed=sum(not r['issues'] for r in reruns),releaseTiming=groups,process=life,
    definition='First observed heavy attack on the local server after initiating key release. Polls target 20 ms. Excludes display latency. The two clients, proxy and server all share one PC.',records=reruns)
(folder/'summary.json').write_text(json.dumps(report,indent=2))
print(json.dumps({k:v for k,v in report.items() if k not in ('records','definition')}))
assert len(set(r['trial'] for r in reruns))==len(reruns) and report['passed']==len(reruns)