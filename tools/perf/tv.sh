#!/bin/bash
# tv.sh <build> <label> [css] : crowd trace at 6x, a summary line per thread
export CSS="$3"; BUILD=out/build_$1 STRESS=${STRESS:-8,4,300} node trace.js 6 ${WARM:-22} 6 "?perf" $2 </dev/null >/dev/null 2>&1; echo "$2 $(node tsum.js out/trace_$2.json)"; rm -f out/trace_$2.json
