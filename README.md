# Token Radar — token-radar-01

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
