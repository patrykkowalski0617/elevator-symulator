#!/bin/bash
# abgate.sh <rounds> <scenario> nameA=dirA nameB=dirB ... : the gate's scenario, interleaved per round (the machine's other load hits every build alike);
# prints the median of fps, p95, slow %, main-thread task % and rules/min per build
R=$1; SC=$2; shift 2; OUT=out/abgate_$SC.txt; rm -f $OUT
for i in $(seq 1 $R); do for nd in "$@"; do n=${nd%%=*}; d=${nd#*=}
  BUILD=$d LABEL=ab_$n WARM=${WARM:-12} node gate.js ${T:-6} $SC ${SECS:-25} 2>/dev/null | grep '^{' | sed "s/^{/{\"build\":\"$n\",/" >> $OUT
done; done
python - "$OUT" <<'PY'
import sys,json,statistics as st,collections
d=collections.defaultdict(list)
for l in open(sys.argv[1]): r=json.loads(l); d[r['build']].append(r)
for b,rs in d.items():
    m=lambda k: st.median([r[k] for r in rs])
    print(b, 'runs',len(rs),'fps %.1f p95 %.0f slow %.1f%% task %.0f%% script %.0f%% style %.0f%% rules/min %.0f people %.0f cpuMs/s %s' % (m('fps'),m('p95'),m('slowPct'),m('task'),m('script'),m('style'),m('rulesPerMin'),m('people'),m('cpuMs') if 'cpuMs' in rs[0] else '-'), [r['fps'] for r in rs])
PY
