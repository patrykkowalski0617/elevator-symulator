#!/bin/bash
# tvm.sh <build> <label> [css] : crowd trace at 6x on the Redmi screen (MOBILE), a summary per thread: the GPU process is the stand-in for the phone's graphics
export CSS="$3" MOBILE=1; BUILD=out/build_$1 STRESS=${STRESS:-8,4,300} node trace.js 6 ${WARM:-20} 6 "?perf" $2 </dev/null >/dev/null 2>&1; echo "$2 $(node tsum.js out/trace_$2.json)"; rm -f out/trace_$2.json
