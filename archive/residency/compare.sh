#!/bin/sh
set -eu
mkdir -p build/residency
measure(){
 name=$1
 shift
 node archive/session/measure.mjs --traffic --timing "$@" >"build/residency/$name.json"
}
measure harvest --residency --harvest
measure resident --residency
measure baseline --session
measure overlap --residency --overlap
measure spread --residency --stripe
measure arithmetic --residency --loop
