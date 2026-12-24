#!/bin/bash
# expts.sh : what each kind of drawing costs, measured as a paired A/B on the same build (B gets a style that switches that kind off)
B=${BUILD:-C:/Users/patry/elevator-symulator/tools/perf/out/build_s2n}
run(){ echo "== $1"; CSSB="$2" WARM=10 timeout 400 node abpair.js ${R:-2} stress $B $B 6 20 </dev/null 2>&1 | grep -E "^round|MEDIAN"; }
run "person animations off" '[data-person] *, [data-person]{animation:none!important}'
run "transitions off" '*,*::before,*::after{transition:none!important}'
run "xmas hidden" '[class*="Xmas__"]{display:none!important}'
run "landscape+weather hidden" '[class*="Landscape__"],[class*="WeatherLayers__"],[class*="BuildingWeather__"],[class*="BuildingSky__"]{display:none!important}'
run "shadows+filters off" '*,*::before,*::after{box-shadow:none!important;filter:none!important;text-shadow:none!important}'
run "all animations off" '*,*::before,*::after{animation:none!important}'
