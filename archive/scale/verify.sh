#!/bin/sh
set -eu
dir=archive/scale
out=build/scale/replay
mkdir -p "$out"
node archive/admission/build.mjs --check
node "$dir/build.mjs" --check
node --test "$dir/scale-tests.mjs"
node "$dir/register.mjs"
node "$dir/compare.mjs"
python3 "$dir/evidence.py" >"$out/table.json"
cmp "$dir/results/table.json" "$out/table.json"
compare(){
 name=$1
 script=$2
 shift 2
 node "$dir/$script.mjs" "$@" >"$out/$name.json"
 cmp "$out/$name.json" "$dir/results/$name.json"
 echo "$name verified"
}
compare 6 replay 6 --profile
if [ "${1:-}" = --full ]; then
 compare 25 replay 25 --profile
 compare 55 replay 55 --profile
 compare short replay 55 --profile --shortcut
 compare blocks replay 6 --profile --blocks
 compare serial replay 6 --profile --serial
fi
if [ "${1:-}" = --pdp ]; then
 compare driver driver
 compare stagger driver --stagger
 compare small driver --stagger --small
fi
