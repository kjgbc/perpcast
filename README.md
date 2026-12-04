# PerpCast — Perps + Prediction Markets in One Terminal

**Solana Perps and Prediction Markets Hackathon (Dec 1–8, 2026)**
$51,000 prize pool · Submissions close Tue Dec 8, 4:00pm ET (Wed Dec 9, 05:00 CST)
· Submit at https://hackathons.solana.com/hackathons/perps-and-prediction-markets

## The idea

Perps and prediction markets are the same trade in two costumes: a view on
the future, priced continuously, settled in USDC. PerpCast puts both behind
**one margin account and one USDC balance**:

- **Perpetuals terminal** — SOL / BTC / ETH / JUP / BONK perps, long/short,
  1–50× leverage, margin, liquidation price, live unrealised PnL, taker fee.
- **Prediction markets** — 8 YES/NO markets priced by an LMSR-style AMM
  curve (the same family as the PREDICT pm-AMM), shares pay $1.00 at
  resolution, prices move with every trade.
- **One balance** — paper $10,000 USDC shared across perps and markets,
  so collateral does real work in both products.

## Run it (zero install)

```bash
cd solana-perps-hackathon
python3 -m http.server 8000
# open http://localhost:8000
```

Or just open `index.html` directly in a browser. No build step, no
dependencies, no accounts, no wallet. State persists in `localStorage`;
"Reset demo" restores the $10,000 balance.

## What is simulated vs. what the on-chain design would be

| Feature | In this demo | On-chain design |
|---|---|---|
| Prices | Local random walk, 1s ticks | Pyth / Switchboard oracle feeds |
| Perp fills | Instant paper fills at mark | Phoenix-style order book or AMM; program-enforced margin checks |
| Leverage / liquidation | Same math: liq ≈ entry ∓ entry/lev + 0.5% maintenance margin | On-chain risk engine + keeper bots liquidate |
| Prediction AMM | LMSR curve, B=100, computed in JS | pm-AMM program (PREDICT Spark) holding outcome-token pools |
| Resolution | Reference-price rule or demo coin-flip, labelled in-app | Oracle / governance resolution, then program settles $1/share |
| Collateral | One local paper balance | One USDC vault, cross-margin across perps + markets |
| Fees | 0.04% taker fee on perps | Same, split to LPs / insurance fund |

Everything labelled "simulated" in the UI is simulated. Nothing here moves
real funds or touches a chain.

## How to use

1. Pick an asset, choose LONG/SHORT, set size and leverage, open a position.
   Watch mark price, liquidation price and PnL update every second. Close
   any time — or get liquidated if the mark crosses your liq price.
2. On a prediction market, enter a USDC amount and Buy YES or NO. The price
   moves against you as you buy (AMM slippage is real here). Sell any time
   before resolution, or hold to settlement: winning shares pay $1.00 each.
3. "Resolve now (demo)" settles a market immediately at its reference price
   so settlement can be seen end-to-end.

## Files

- `index.html` — the terminal UI
- `styles.css` — dark trading-terminal theme
- `app.js` — price engine, perp risk engine, LMSR market maker, settlement
- `VERIFY.md` — hackathon verification notes (prizes, rules, eligibility)
- `SESSION.md` — build log

## Submission package

- GitHub repo: `kjgbc/perpcast-solana` (see SESSION.md for push status)
- Live demo: serve `index.html` from any static host
- Prize payout wallet (company wallet for this entry):
  `CAkUtiNjF7ER7zKc27xmTLqx1L3LKfB1MsRQvnhLDtnG` (Solana).
  Note: the hackathon page does not state the payout currency/rail —
  winners are contacted through the site about payout (see VERIFY.md).
- Pitch: "One terminal, one balance: leveraged perps and AMM prediction
  markets sharing a single USDC margin account on Solana — the two products
  this hackathon is about, built as one product people would actually use."

Built 2026-12-04 during the hackathon window. Not financial advice.
