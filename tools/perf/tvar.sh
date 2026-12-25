#!/bin/bash
# tvar.sh <build> <label> [css] : a crowd trace at 6x, the main lines only
B=$1; L=$2; export CSS="$3"
BUILD=out/build_$B STRESS=8,4,300 node trace.js 6 25 8 "?perf" $L </dev/null 2>&1 | grep -E "BeginMainFrame|UpdateLayoutTree|FireAnimationFrame|  Layerize|  Paint$|PrePaint|  Commit|LocalFrameView::layout|RunTask|OTHER" | sed "s/^/$L /"
