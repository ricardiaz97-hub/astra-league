# Graph Report - astra-league  (2026-11-29)

## Corpus Check
- 113 files · ~127,232 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 146 file(s) not represented in the graph (top: .fbx 78, .glb 58, .tsv 5)

## Summary
- 63 nodes · 82 edges · 9 communities (5 shown, 4 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `55ea30e9`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- bvh2anim.py
- glb-merge.js
- serve.py
- anim-recv.js
- convert
- clean
- cube2png.js

## God Nodes (most connected - your core abstractions)
1. `convert()` - 9 edges
2. `clean()` - 7 edges
3. `clamp_twist()` - 5 edges
4. `nrm()` - 5 edges
5. `qmul()` - 5 edges
6. `slerp()` - 5 edges
7. `NoCache` - 3 edges
8. `qaxis()` - 3 edges
9. `qrot()` - 3 edges
10. `restdirs()` - 3 edges

## Surprising Connections (you probably didn't know these)
- `clamp_twist()` --calls--> `math`  [EXTRACTED]
  tools/bvh2anim.py →   _Bridges community 7 → community 6_
- `convert()` --calls--> `parse()`  [EXTRACTED]
  tools/bvh2anim.py → tools/bvh2anim.py  _Bridges community 6 → community 0_
- `qrot()` --calls--> `qmul()`  [EXTRACTED]
  tools/bvh2anim.py → tools/bvh2anim.py  _Bridges community 7 → community 0_

## Import Cycles
- None detected.

## Communities (9 total, 4 thin omitted)

### Community 2 - "glb-merge.js"
Cohesion: 0.10
Nodes (13): binBuf, binPad, boxes, chunks, crypto, fs, G, head (+5 more)

### Community 5 - "anim-recv.js"
Cohesion: 0.29
Nodes (3): fs, http, path

### Community 6 - "convert"
Cohesion: 0.70
Nodes (4): convert(), qaxis(), restdirs(), slerp()

### Community 7 - "clean"
Cohesion: 0.60
Nodes (4): clamp_twist(), clean(), nrm(), qmul()

### Community 8 - "cube2png.js"
Cohesion: 0.22
Nodes (8): ch(), crc(), fs, ih, raw, [src,out], v, zlib

## Knowledge Gaps
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `clean()` connect `clean` to `bvh2anim.py`, `convert`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Should `glb-merge.js` be split into smaller, more focused modules?**
  _Cohesion score 0.09523809523809523 - nodes in this community are weakly interconnected._
- **Why does `convert()` connect `convert` to `bvh2anim.py`, `clean`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._