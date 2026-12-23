#!/bin/bash
# q.sh label throttle [env...]: calm start (no stress), prints fps and main-thread load
l=$1; t=$2; shift 2
env "$@" NOPROF=1 timeout 170 ./rr.sh measure.js $t 40 "?perf$QX" $l | grep '^{' | python -c "
import sys,json
rows=[json.loads(l) for l in sys.stdin]
r=[x for x in rows if x['t']>=12]
print('$l fps~%.1f'%(sum(x['frame']['n'] for x in r)/(len(r)*10.5)),'p50',[x['frame']['p50'] for x in r],'p95',[x['frame']['p95'] for x in r],'cpu%',[x.get('cpuPct') for x in r],'style%',[x['stylePct'] for x in r],'anims',[x['anims'] for x in r])"
powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='chrome.exe'\" | Where-Object { \$_.CommandLine -match 'remote-debugging-port=9333' } | ForEach-Object { taskkill /PID \$_.ProcessId /T /F | Out-Null }" >/dev/null 2>&1; sleep 3
