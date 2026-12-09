# Token Radar — token-radar-01

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/Ryuxyz/token-launch-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/Ryuxyz/token-launch-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Entered on [make.fun](https://make.fun/bounty/token-radar-01) — "Build the best token launch radar", $1,325 in USDC.

The best token launch radar: a board of the pre-token protocols in the sealed
DefiLlama snapshot, ranked by an implied value the model derives from the
snapshot's own figures, with a farm plan for every row.

## The model (radar-2)

`implied = round(tvl_usd × multiple × growth × maturity)`, where the multiple is
the median market-cap-to-TVL ratio across the snapshot's live-token protocols,
computed at run time — not a hardcoded guess. Growth is the seven-day TVL change
clamped to [-60, +120]%; maturity rises with how long the protocol has run with
no token. No protocol name is special-cased.

The board is the whole rankable universe of the snapshot (198 rows): the 40
watchlist protocols, the 20 rankable protocols above the $50M floor the watchlist
leaves out, and every rankable one below it. Wrapped, staked and bridged products
of tokens that already trade are left out entirely — a wrapped token is not a
launch. Live-token protocols are set aside with their market caps shown.

## Featured pick

Sentora Curator, re-checked live on 2026-12-09: $2.53B TVL, -8.5% over seven
days — the largest pre-token TVL of the three curator giants and the steadiest
of them. The model ranks it #2 (Steakhouse Financial #1, on age); the pick is a
judgement call on the live trend, not the model's rank, and the dashboard says so.

## Reading the board

Every row carries the same six facts: rank, TVL, seven-day growth, age with
no token, implied value, and a farm plan. The detail view (select any row)
recomputes the row from the snapshot figures in the page and checks the number
against board.json, then shows a sensitivity grid: the implied value when the
base multiple moves ×0.75 and ×1.25 and when growth counts for nothing, half,
or everything. A row that barely moves across the weights earns its rank on
TVL and age alone; a row that collapses at weight 0 earns it on a hot week.

The board exports as CSV (the filtered rows, in the order the table shows
them) and walks by keyboard: arrow keys move between rows, Enter or Space
opens the detail view, Escape closes it. Print styles keep the board and hide
the controls.

## Stability

The multiple is the model's one estimated input, so the run reports whether
the top three keep their order when it is scaled by 0.75 and 1.25, and the
pick's implied value as a range across the sensitivity grid rather than a
single number. The board itself is the point estimate; the range is the
honest error bar. Categories are also grouped by total implied value so the
reader sees where the launch value concentrates.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <kit>/input/snapshot.json
```

Node 22.18 or later, standard library only. Reads `/input/snapshot.json` by
default, writes `board.json`, `data.js`, `dashboard/`, `screenshots/` and
`dossier.json` to the output directory. Two runs write the same bytes.

## Files

- `main.ts` — the entrypoint: reads the snapshot, scores the board, writes the outputs.
- `lib/model.ts` — the model, the board builder, the farm plans, the snapshot parser.
- `vendor/makefun-board.ts` — make.fun's dossier library (house-provided, copied verbatim).
- `dashboard/` — the page: `index.html`, `app.css`, `app.js`. No network, no framework.
- `screenshots/` — three captures of the dashboard: the board, a detail view, a filtered view.

Snapshot: DefiLlama `https://api.llama.fi/protocols`, fetched 2026-11-14T01:18:33Z.
License: MIT.

---

<sub>Entered on [make.fun](https://make.fun/?ref=rapid-sparrow&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
