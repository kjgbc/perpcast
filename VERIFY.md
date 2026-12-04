# VERIFY.md — Solana Perps and Prediction Markets Hackathon

Verified: 2026-12-04 (CST), by reading the official page
https://hackathons.solana.com/hackathons/perps-and-prediction-markets
(page crawled 2026-12-03 19:40 UTC) and cross-checked against
Crypto Briefing / Solana Compass / solanahub.de coverage of the same event.

## (a) Prize payout method — USDC to a Solana wallet?

**NOT explicitly stated on the official page.** The page says only:
"Winners are contacted through the site about payout."
No currency, no chain, no wallet field is shown on the public page.
Secondary coverage (Crypto Briefing, Solana Compass) also does not state
a payout currency. The Long Tail hackathon on the same hub explicitly says
"$25,000 USDC", but this hackathon's page does NOT say USDC.

- Main track: $50,000 from the Solana Foundation, 6 places:
  1st $9,900 · 2nd $9,000 · 3rd $8,500 · 4th $8,000 · 5th $7,500 · 6th $7,100.
- Sponsor bounty: $1,000 from PREDICT Spark — explicitly **an investment,
  not a grant**, plus support to raise up to $25,000 on Backable.
- Total advertised pool: $51,000 ($50,000 + $1,000).
- Free infra (not prizes): OrbitFlare Developer RPC free 1 week;
  Helius Developer plan free 1 month.
- Payout therefore CANNOT be confirmed as "USDC to a Solana wallet" from
  public sources. It is a Solana Foundation hackathon, so a Solana-wallet
  USDC payout is plausible, but it is **unverified** — the payout step
  happens after winning, via contact through the site.
- Honest status: prize money is real and large, but the exact payout rail
  is unknown until winners are contacted. Do NOT promise kjg a USDC
  payout for this one.

## (b) Submission requirements

- Register on hackathons.solana.com, then **Submit Project** before the deadline.
- Include **at least one link: GitHub, live demo, or video**.
- Teammates can be invited from the submit form.
- Edits allowed until submissions close.
- If building on an existing project, the description must say what was
  added during the hackathon.
- No entry fee mentioned anywhere ($0 entry).
- No video is strictly required (a GitHub link alone satisfies "at least
  one link"), but a demo video strengthens it.

## (c) Tracks / categories and judging criteria

Categories ("What to build"):
- Perpetuals: perp DEXs and order books, margin and risk engines,
  liquidations and keepers.
- Prediction markets: new market designs, AMMs and market makers,
  resolution and oracles, tools for creating markets.
- Trading: terminals, aggregators and routers, bots and agents, mobile trading.
- Infrastructure: price feeds, data and analytics, risk dashboards, settlement.
- Consumer: social and copy trading, markets inside apps people already use.

Main-track judging — one question: **"could this be a real product that
people will actually use?"** Judges look for:
1. a real user and problem,
2. a working end-to-end demo,
3. a reason it belongs on Solana,
4. quality of execution.
Judges/partners: Phoenix Trade, World, Solflare.

PREDICT Spark pm-AMM bounty judging (separate, $1,000 investment):
pm-AMM must be a CORE part of the product (not a side feature or a mock);
working code + public repo + short demo; biggest weight = TRACTION
(real on-chain users, trades, volume, fees on the pm-AMM). If no
submission meets the bar, no winner is selected. This bounty is NOT
realistically winnable with a simulated demo in one session — target the
main track instead. Our entry notes the pm-AMM as a future integration
path, honestly labelled as not yet on-chain.

## (d) Eligibility

- Individuals AND teams welcome; **one submission per team**.
- New projects and new features on existing projects both welcome, as long
  as the submitted work was **built during the hackathon** (1–8 Dec 2026).
- Open-source components are fine if disclosed.
- No region restriction stated on the page. (Standard Solana Foundation
  terms may apply at payout; not visible on the public page.)

## Key dates

- Build window: 1–8 December 2026.
- **Submissions close: Tuesday 8 December 2026, 4:00pm ET
  = Wednesday 9 December 2026, 05:00 CST (Asia/Shanghai).**
- Judging through 15 December 2026; winners announced on the hackathon page.

## Entry strategy (this build)

Product: **PerpCast** — one terminal that combines both halves of the
hackathon brief: a perpetuals trading terminal (long/short, leverage,
margin, liquidation price, live PnL) AND a prediction-market board
(YES/NO shares priced by an AMM-style curve) sharing one paper USDC
balance. Fully client-side static web app, runnable from any static host,
with honest "simulated demo" labelling throughout. Submission package:
public GitHub repo + live demo link + README pitch.
