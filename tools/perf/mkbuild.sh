#!/bin/bash
# mkbuild.sh <name> : builds the current working tree in a mirror folder (the shared build/ is left alone) into tools/perf/out/build_<name>
set -e
N=${1:?name}; R=C:/Users/patry/elevator-symulator; M=${MIRROR:-C:/Users/patry/AppData/Local/Temp/claude/s/065099427768/scratchpad/mirror}
mkdir -p "$M"
rm -rf "$M/src" "$M/public"; cp -r "$R/src" "$R/public" "$M/"; cp "$R/package.json" "$R/tsconfig.json" "$M/"
# MACRO=1: styled-components/macro, so that the class names carry the component names (for diagnosis only)
[ -n "$MACRO" ] && grep -rl 'from "styled-components"' "$M/src" | xargs sed -i 's#from "styled-components"#from "styled-components/macro"#'
[ -e "$M/node_modules" ] || cmd //c mklink //J "$(cygpath -w "$M/node_modules")" "$(cygpath -w "$R/node_modules")" >/dev/null
cd "$M" && NODE_OPTIONS=--openssl-legacy-provider CI=${STRICT:-} GENERATE_SOURCEMAP=${MAP:-false} node_modules/.bin/react-scripts build > "$M/../build_$N.log" 2>&1 || { tail -30 "$M/../build_$N.log"; exit 1; }
rm -rf "$R/tools/perf/out/build_$N"; mv "$M/build" "$R/tools/perf/out/build_$N"; echo "built $R/tools/perf/out/build_$N"
