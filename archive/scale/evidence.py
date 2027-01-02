"""Check the percentages on Noethe scan 133 without imputing corrections."""
import json
from pathlib import Path
# First line per group only. Membership, general, specific, edit, compile, run, other.
rows = [
 [10,16,30,1,7,3,43],
 [6,65,0,0,0,0,35],
 [7,7,17,0,4,25,47],
 [1,0,0,100,0,0,0],
 [6,9,6,64,11,3,8],
 [18,8,5,39,11,8,29],
 [29,5,14,19,16,14,31],
 [4,52,6,17,6,0,20],
 [4,3,0,22,32,7,37],
 [12,13,4,0,32,14,47],
 [1,0,0,0,50,50,0],
 [2,7,0,0,93,0,0],
]
totals=[sum(r[1:]) for r in rows]
assert sum(r[0] for r in rows)==100
assert [i+1 for i,x in enumerate(totals) if abs(x-100)>3]==[10]
# Unnormalised membership-weighted means. These are not command frequencies.
print(json.dumps(dict(rowSums=totals,weighted=[sum(r[0]*r[i] for r in rows)/100 for i in range(1,7)]),indent=2))
