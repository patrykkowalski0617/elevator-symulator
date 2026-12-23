#!/bin/bash
# ab.sh <rounds> <throttle> <dirA> <dirB> : interleaved A/B, calm and stress, prints mean fps / p95 / main-thread load per variant
R=$1; T=$2; A=$3; B=$4; QXX="${QX:-}"
kc(){ powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='chrome.exe'\" | Where-Object { \$_.CommandLine -match 'remote-debugging-port=9333' } | ForEach-Object { taskkill /PID \$_.ProcessId /T /F | Out-Null }" >/dev/null 2>&1; sleep 3; }
run(){ # variant dir scenario(calm|stress)
  if [ "$3" = stress ]; then st="STRESS=8,3,300"; else st="X=0"; fi
  env BUILD=$2 $st NOPROF=1 timeout 170 ./rr.sh measure.js $T 42 "?perf$QXX" ab_$1 | grep '^{' | python -c "
import sys,json
rows=[json.loads(l) for l in sys.stdin]
r=[x for x in rows if x['t']>=12]
n=len(r) or 1
print('$1 $3', '%.1f'%(sum(x['frame']['n'] for x in r)/(n*10.5)), '%.0f'%(sum(x['frame']['p95'] for x in r)/n), '%.0f'%(sum(x['taskPct'] for x in r)/n))" >> out/ab_results.txt
  kc
}
rm -f out/ab_results.txt; kc
for i in $(seq 1 $R); do for sc in calm stress; do run A $A $sc; run B $B $sc; done; done
python - <<'PY'
import collections
d=collections.defaultdict(list)
for l in open('out/ab_results.txt'):
    v,sc,fps,p95,task=l.split(); d[(sc,v)].append((float(fps),float(p95),float(task)))
for k in sorted(d):
    x=d[k]; n=len(x)
    print(k,'runs',n,'fps %.1f'%(sum(a for a,_,_ in x)/n),'p95 %.0f'%(sum(b for _,b,_ in x)/n),'task%% %.0f'%(sum(c for _,_,c in x)/n), [a for a,_,_ in x])
PY
