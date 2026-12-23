#!/bin/bash
# cmp.sh <rounds> name=dir ... : main-thread CPU% (ThreadTime) per build, calm and stress, throttle 1
R=$1; shift
kc(){ powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='chrome.exe'\" | Where-Object { \$_.CommandLine -match 'remote-debugging-port=9333' } | ForEach-Object { taskkill /PID \$_.ProcessId /T /F | Out-Null }" >/dev/null 2>&1; sleep 3; }
rm -f out/cmp.txt; kc
for i in $(seq 1 $R); do for sc in calm stress; do for nd in "$@"; do n=${nd%%=*}; d=${nd#*=}
  if [ $sc = stress ]; then st="STRESS=8,3,300"; else st="X=0"; fi
  env BUILD=$d $st NOPROF=1 timeout 150 ./rr.sh measure.js 1 42 "?perf${QX}" c_$n | grep '^{' | python -c "
import sys,json
rows=[json.loads(l) for l in sys.stdin]
r=[x for x in rows if x['t']>=12 and x.get('cpuPct') is not None]
n=len(r)
if n: print('$n $sc %.1f %.1f'%(sum(x['cpuPct'] for x in r)/n, sum(x['frame']['n'] for x in r)/(n*10.5)))" >> out/cmp.txt
  kc; done; done; done
python - <<'PY'
import collections
d=collections.defaultdict(list)
for l in open('out/cmp.txt'):
    n,sc,c,f=l.split(); d[(sc,n)].append((float(c),float(f)))
for k in sorted(d): x=d[k]; print(k,'cpu%% %.1f'%(sum(a for a,_ in x)/len(x)),[a for a,_ in x],'rAF/s %.0f'%(sum(b for _,b in x)/len(x)))
PY
