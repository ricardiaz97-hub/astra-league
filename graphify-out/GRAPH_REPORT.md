# Graph Report - astra-league  (2026-11-30)

## Corpus Check
- 163 files · ~141,144 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 1033 file(s) not represented in the graph (top: .bin 371, .gltf 371, .glb 201)
- WARNING: 1033 of 3562 files seen (29%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 71 nodes · 97 edges · 7 communities (4 shown, 3 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e7b83b6d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- bvh2anim.py
- glb-merge.js
- serve.py
- anim-recv.js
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
- None detected - all connections are within the same source files.

## Import Cycles
- None detected.

## Communities (7 total, 3 thin omitted)

### Community 0 - "bvh2anim.py"
Cohesion: 0.30
Nodes (10): clamp_twist(), clean(), convert(), nrm(), parse(), qaxis(), qmul(), qrot() (+2 more)

### Community 2 - "glb-merge.js"
Cohesion: 0.10
Nodes (13): binBuf, binPad, boxes, chunks, crypto, fs, G, head (+5 more)

### Community 5 - "anim-recv.js"
Cohesion: 0.29
Nodes (3): fs, http, path

### Community 8 - "cube2png.js"
Cohesion: 0.22
Nodes (8): ch(), crc(), fs, ih, raw, [src,out], v, zlib

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Should `glb-merge.js` be split into smaller, more focused modules?**
  _Cohesion score 0.09523809523809523 - nodes in this community are weakly interconnected._