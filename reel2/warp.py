import re, json
P = "/data/data/com.termux/files/home/.hermes/cache/scratch/boxrepo/reel2/index.html"
s = open(P, encoding="utf-8").read()

T = json.load(open("/data/data/com.termux/files/home/.hermes/cache/scratch/boxrepo/voice/timeline2.json"))
cues = T["cues"]
new_st = [c["start"] for c in cues]

# old scene starts, in order (from the original 39.052s cut)
old_st = [0.180, 4.040, 7.708, 10.776, 15.956, 20.344, 25.236, 28.808, 34.012]
assert len(old_st) == 9

# per-scene time warp: old-local -> new-local, same animation beats
warp = []
for i in range(9):
    o0 = old_st[i]
    o1 = old_st[i+1] if i < 8 else 39.052
    n0 = new_st[i]
    n1 = new_st[i+1] if i < 8 else T["total"]
    warp.append((o0, o1, n0, n1))

lines = "".join(
    f"  [{o0:.3f},{o1:.3f},{n0:.3f},{n1:.3f}],\n" for o0, o1, n0, n1 in warp)

inject = f"""
/* ── clock warp: every anim beat keeps its scene-local position, but the
   scene itself now lives on the new VO timeline. Nothing is re-authored. */
const WARP=[
{lines}];
function wt(t){{
  if(t<=WARP[0][0]) return WARP[0][2]+(t-WARP[0][0]);
  for(let i=0;i<WARP.length;i++){{
    const [o0,o1,n0,n1]=WARP[i];
    if(t>=o0&&t<=o1){{
      const p=(t-o0)/Math.max(o1-o0,1e-4);
      return n0+p*(n1-n0);
    }}
  }}
  const L=WARP[WARP.length-1];
  return L[3]+(t-L[1]);
}}

function liveAt(rt){{
  const t=wt(rt);
"""

assert s.count("function liveAt(t){") == 1
s = s.replace("function liveAt(t){", inject, 1)

open(P, "w", encoding="utf-8").write(s)
print("warp injected")
for o0,o1,n0,n1 in warp:
    print(f"  {o0:6.3f}-{o1:6.3f}  ->  {n0:6.3f}-{n1:6.3f}  (x{(n1-n0)/(o1-o0):.2f})")
