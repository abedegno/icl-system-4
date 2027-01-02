#!/bin/sh
# Run from the repository root. Keep all experimental packs local.
set -eu
out=build/figure7
dir=archive/figure7
mkdir -p "$out"
for p in residency figure7 pool; do
 node archive/781a/cold/build.mjs --"$p"
 node archive/781a/cold/build.mjs --"$p" --check
done
node archive/installation/site.mjs --check
node "$dir/register.mjs"
node "$dir/analysis.mjs" | cmp - "$dir/results/analysis.json"
node --test "$dir/pool-tests.mjs"
if [ "${1:-}" != "--full" ]; then exit 0; fi
probe(){
 script=$1
 result=$2
 shift 2
 node "$dir/$script.mjs" "$@" >"$out/$result"
 cmp "$out/$result" "$dir/results/$result"
}
probe columns columns.txt
probe check pool.txt
probe read missing.txt --control
probe read read.txt
for name in scale large demand fast; do probe "$name" "$name.jsonl"; done
probe mix mix.json
probe mix advance.json --advance
probe mix tail.json --tail
probe mix fixed.json --tail --fixed
EMAS_POOL=1 node --test --test-concurrency=2 archive/session/*tests.mjs 781a-day-tests.mjs 781a-day-reader-tests.mjs 781a-day-restart-tests.mjs 781a-day-accounts-tests.mjs
EMAS_POOL=1 node archive/session/night.mjs
node archive/native/rebuild.mjs --pool --tracks
