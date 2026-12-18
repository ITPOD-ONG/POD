# Usage: bash cmp3.sh [regex] [chromium|webkit] — reference goldens vs the new app (4301), map scenarios; prints the
# differing ones.
export PATH="/c/Program Files/nodejs:$PATH"
R="${1:-^map-}"
E="${2:-chromium}"
SUF=""; [ "$E" = webkit ] && SUF="-webkit"
D="$(cd "$(dirname "$0")" && pwd)"
N="$D/out/new3"; mkdir -p "$N"; rm -f "$N"/*.txt
node --experimental-strip-types "$D/map-golden.mjs" "" "" "$R" "$E" 2>&1 | tail -1
node --experimental-strip-types "$D/map-golden.mjs" http://localhost:4301/map "$N" "$R" "$E" 2>&1 | tail -1
G="$D/../../e2e/map/golden$SUF"
node --experimental-strip-types "$D/compare.mjs" "$G" "$N" "$R" 2>&1 | grep "^DIFF"
