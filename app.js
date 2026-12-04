/* PerpCast — simulated perps + prediction markets terminal.
   SIMULATION: all prices are a local random walk, all orders are paper
   trades against a local $10,000 USDC balance. Nothing here touches a
   chain or moves real funds. The math (leverage, liquidation, LMSR-style
   AMM pricing) mirrors the on-chain design specified in README.md. */
'use strict';

const $ = id => document.getElementById(id);
const fmt$ = (n, d = 2) => '$' + Number(n).toLocaleString('en-US',
  { minimumFractionDigits: d, maximumFractionDigits: d });
const fmtP = (n) => n >= 1000 ? fmt$(n, 2) : n >= 1 ? fmt$(n, 2)
  : n >= 0.01 ? '$' + n.toFixed(4) : '$' + n.toFixed(7);
const nowT = () => new Date().toLocaleTimeString('en-GB');
const LS_KEY = 'perpcast-v1';

/* ---------- simulated price feed ---------- */
const ASSETS = {
  SOL:  { price: 72.50, vol: 0.0016, dec: 2 },
  BTC:  { price: 90500, vol: 0.0011, dec: 2 },
  ETH:  { price: 3120,  vol: 0.0013, dec: 2 },
  JUP:  { price: 0.248, vol: 0.0022, dec: 4 },
  BONK: { price: 0.0000123, vol: 0.0030, dec: 7 },
};
const history = {};           // symbol -> last 120 prices
const prevPrice = {};
for (const s in ASSETS) {
  history[s] = Array.from({ length: 120 }, (_, i) =>
    ASSETS[s].price * (1 + (Math.random() - 0.5) * 0.004 * (120 - i) / 120));
  prevPrice[s] = ASSETS[s].price;
}
let selectedAsset = 'SOL';

function tick() {
  for (const s in ASSETS) {
    const a = ASSETS[s];
    const shock = (Math.random() - 0.5) * 2 * a.vol;
    a.price = Math.max(a.price * (1 + shock), a.price * 0.5);
    history[s].push(a.price);
    if (history[s].length > 120) history[s].shift();
  }
  checkLiquidations();
  renderAll();
}

/* ---------- state ---------- */
const DEFAULT_MARKETS = [
  { id: 'm1', q: 'Will SOL close above $80 by Dec 15, 2026?', cat: 'Crypto',
    closes: 'Dec 15, 2026', qy: 100, qn: 100, ref: 'sol80' },
  { id: 'm2', q: 'Will BTC close above $100,000 by Dec 31, 2026?', cat: 'Crypto',
    closes: 'Dec 31, 2026', qy: 100, qn: 140, ref: 'btc100k' },
  { id: 'm3', q: 'Will ETH flip $3,500 before Jan 1, 2027?', cat: 'Crypto',
    closes: 'Jan 1, 2027', qy: 90, qn: 110, ref: 'eth3500' },
  { id: 'm4', q: 'Will Solana daily DEX volume beat Ethereum this week?', cat: 'DeFi',
    closes: 'Dec 8, 2026', qy: 130, qn: 90, ref: 'dexflip' },
  { id: 'm5', q: 'Will JUP trade above $0.30 by Dec 20, 2026?', cat: 'Crypto',
    closes: 'Dec 20, 2026', qy: 80, qn: 120, ref: 'jup30' },
  { id: 'm6', q: 'Will a Solana ETF see net inflows 5 days in a row?', cat: 'TradFi',
    closes: 'Dec 12, 2026', qy: 110, qn: 100, ref: 'etf5' },
  { id: 'm7', q: 'Will BONK flip $0.00002 before Christmas?', cat: 'Memes',
    closes: 'Dec 25, 2026', qy: 70, qn: 130, ref: 'bonk2' },
  { id: 'm8', q: 'Will the perps hackathon crown a prediction-market winner?', cat: 'Meta',
    closes: 'Dec 15, 2026', qy: 140, qn: 80, ref: 'meta' },
];
const B = 100; // LMSR liquidity parameter

function freshState() {
  return {
    balance: 10000, positions: [], shares: {}, // shares: "m1-YES" -> {qty, avg}
    markets: JSON.parse(JSON.stringify(DEFAULT_MARKETS)),
    resolved: {}, // marketId -> 'YES' | 'NO'
    log: [],
  };
}
let state = freshState();
try {
  const saved = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
  if (saved && typeof saved.balance === 'number') state = saved;
} catch (e) { /* corrupted save: start fresh */ }
function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {} }

function log(msg) {
  state.log.unshift({ t: nowT(), msg });
  if (state.log.length > 60) state.log.length = 60;
}

/* ---------- LMSR pricing for prediction markets ---------- */
function lmsrCost(m) {
  return B * Math.log(Math.exp(m.qy / B) + Math.exp(m.qn / B));
}
function yesPrice(m) {
  const ey = Math.exp(m.qy / B), en = Math.exp(m.qn / B);
  return ey / (ey + en);
}
function buyShares(m, outcome, usd) {
  // Binary-search the share quantity whose LMSR cost equals `usd`.
  let lo = 0, hi = usd / Math.max(yesPrice(m), 0.01) * 3 + 10;
  const c0 = lmsrCost(m);
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const m2 = { qy: m.qy + (outcome === 'YES' ? mid : 0),
                 qn: m.qn + (outcome === 'NO' ? mid : 0) };
    const cost = lmsrCost(m2) - c0;
    if (cost < usd) lo = mid; else hi = mid;
  }
  const qty = lo;
  if (outcome === 'YES') m.qy += qty; else m.qn += qty;
  return qty;
}

/* ---------- perps ---------- */
let side = 'LONG';
function liqOf(p) {
  const e = p.entry;
  return p.side === 'LONG'
    ? e * (1 - 1 / p.lev + 0.005)
    : e * (1 + 1 / p.lev - 0.005);
}
function pnlOf(p) {
  const mark = ASSETS[p.asset].price;
  const dir = p.side === 'LONG' ? 1 : -1;
  return (mark - p.entry) / p.entry * dir * p.size;
}
function checkLiquidations() {
  state.positions = state.positions.filter(p => {
    const mark = ASSETS[p.asset].price;
    const liq = liqOf(p);
    const dead = (p.side === 'LONG' && mark <= liq) ||
                 (p.side === 'SHORT' && mark >= liq);
    if (dead) {
      log(`LIQUIDATED ${p.side} ${fmt$(p.size, 0)} ${p.asset}-PERP @ ${fmtP(mark)} — margin ${fmt$(p.margin)} lost.`);
    }
    return !dead;
  });
}
function openPosition() {
  const asset = $('perpAsset').value;
  const size = Math.max(10, Number($('perpSize').value) || 0);
  const lev = Number($('perpLev').value);
  const margin = size / lev;
  const fee = size * 0.0004;
  const need = margin + fee;
  if (need > state.balance) {
    alert(`Not enough balance. Need ${fmt$(need)} (margin ${fmt$(margin)} + fee ${fmt$(fee)}), you have ${fmt$(state.balance)}.`);
    return;
  }
  state.balance -= need;
  state.positions.push({
    id: Date.now(), asset, side, size, lev,
    entry: ASSETS[asset].price, margin, fee,
  });
  log(`Opened ${side} ${fmt$(size, 0)} ${asset}-PERP @ ${lev}× — margin ${fmt$(margin)}, fee ${fmt$(fee)}.`);
  save(); renderAll();
}
function closePosition(id) {
  const i = state.positions.findIndex(p => p.id === id);
  if (i < 0) return;
  const p = state.positions[i];
  const pnl = pnlOf(p);
  const fee = p.size * 0.0004;
  state.balance += p.margin + pnl - fee;
  log(`Closed ${p.side} ${fmt$(p.size, 0)} ${p.asset}-PERP — PnL ${pnl >= 0 ? '+' : ''}${fmt$(pnl)} (fee ${fmt$(fee)}).`);
  state.positions.splice(i, 1);
  save(); renderAll();
}

/* ---------- prediction markets ---------- */
function buyMarket(id, outcome) {
  const m = state.markets.find(x => x.id === id);
  if (!m || state.resolved[id]) return;
  const input = $(`amt-${id}`);
  const usd = Math.max(1, Number(input.value) || 0);
  if (usd > state.balance) { alert(`Not enough balance — you have ${fmt$(state.balance)}.`); return; }
  const priceBefore = outcome === 'YES' ? yesPrice(m) : 1 - yesPrice(m);
  const qty = buyShares(m, outcome, usd);
  if (qty <= 0.01) { alert('Trade too small at current price.'); return; }
  state.balance -= usd;
  const key = `${id}-${outcome}`;
  const h = state.shares[key] || { qty: 0, avg: 0 };
  h.avg = (h.avg * h.qty + usd) / (h.qty + qty);
  h.qty += qty;
  state.shares[key] = h;
  log(`Bought ${qty.toFixed(1)} ${outcome} shares on "${m.q}" @ ${priceBefore.toFixed(3)} for ${fmt$(usd)}.`);
  save(); renderAll();
}
function resolveOutcome(m) {
  // Reference prices make resolution checkable, not random.
  switch (m.ref) {
    case 'sol80': return ASSETS.SOL.price > 80 ? 'YES' : 'NO';
    case 'btc100k': return ASSETS.BTC.price > 100000 ? 'YES' : 'NO';
    case 'eth3500': return ASSETS.ETH.price > 3500 ? 'YES' : 'NO';
    case 'jup30': return ASSETS.JUP.price > 0.30 ? 'YES' : 'NO';
    case 'bonk2': return ASSETS.BONK.price > 0.00002 ? 'YES' : 'NO';
    case 'dexflip': return Math.random() < 0.45 ? 'YES' : 'NO';
    case 'etf5': return Math.random() < 0.5 ? 'YES' : 'NO';
    default: return Math.random() < 0.5 ? 'YES' : 'NO';
  }
}
function resolveMarket(id) {
  const m = state.markets.find(x => x.id === id);
  if (!m || state.resolved[id]) return;
  const outcome = resolveOutcome(m);
  state.resolved[id] = outcome;
  let payout = 0, losers = 0;
  for (const key of Object.keys(state.shares)) {
    const [mid, oc] = key.split('-');
    if (mid !== id) continue;
    const h = state.shares[key];
    if (oc === outcome) payout += h.qty * 1.0; else losers += h.qty;
    delete state.shares[key];
  }
  state.balance += payout;
  log(`RESOLVED "${m.q}" → ${outcome}. Winning shares paid ${fmt$(payout)}${losers ? `; ${losers.toFixed(1)} losing shares expired worthless` : ''}.`);
  save(); renderAll();
}
function sellShares(key) {
  const [mid, oc] = key.split('-');
  const m = state.markets.find(x => x.id === mid);
  const h = state.shares[key];
  if (!m || !h || state.resolved[mid]) return;
  const price = oc === 'YES' ? yesPrice(m) : 1 - yesPrice(m);
  const value = h.qty * price;
  // Selling removes shares from the LMSR quantities (approx. by reversing).
  if (oc === 'YES') m.qy = Math.max(1, m.qy - h.qty);
  else m.qn = Math.max(1, m.qn - h.qty);
  state.balance += value;
  log(`Sold ${h.qty.toFixed(1)} ${oc} shares on "${m.q}" @ ${price.toFixed(3)} for ${fmt$(value)}.`);
  delete state.shares[key];
  save(); renderAll();
}

/* ---------- rendering ---------- */
function renderTicker() {
  $('ticker').innerHTML = Object.keys(ASSETS).map(s => {
    const a = ASSETS[s], prev = prevPrice[s];
    const chg = (a.price - prev) / prev * 100;
    prevPrice[s] = a.price;
    const cls = chg >= 0 ? 'up' : 'down';
    return `<span class="tick"><b>${s}/USD</b><span class="${cls}">${fmtP(a.price)} (${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%)</span></span>`;
  }).join('') + `<span class="tick"><b>⏱ tick</b> 1s · simulated feed</span>`;
}
function drawChart() {
  const c = $('chart'), ctx = c.getContext('2d');
  const W = c.width, H = c.height;
  const data = history[selectedAsset];
  const min = Math.min(...data), max = Math.max(...data);
  const pad = (max - min) * 0.15 || 1;
  ctx.clearRect(0, 0, W, H);
  ctx.strokeStyle = '#232a3a'; ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(0, H * i / 4); ctx.lineTo(W, H * i / 4); ctx.stroke();
  }
  const up = data[data.length - 1] >= data[0];
  ctx.strokeStyle = up ? '#22c55e' : '#ef4444'; ctx.lineWidth = 2;
  ctx.beginPath();
  data.forEach((p, i) => {
    const x = i / (data.length - 1) * W;
    const y = H - ((p - min + pad) / (max - min + 2 * pad)) * H;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  });
  ctx.stroke();
  // last-price line
  const last = data[data.length - 1];
  const ly = H - ((last - min + pad) / (max - min + 2 * pad)) * H;
  ctx.setLineDash([5, 5]); ctx.strokeStyle = '#8b93a7'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(W, ly); ctx.stroke();
  ctx.setLineDash([]);
  const first = data[0];
  const chg = (last - first) / first * 100;
  $('chartTitle').textContent = `${selectedAsset}-PERP · live chart`;
  $('chartStats').innerHTML =
    `<span>Mark <b>${fmtP(last)}</b></span>` +
    `<span>120-tick change <b class="${chg >= 0 ? 'pos' : 'neg'}">${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%</b></span>` +
    `<span>High <b>${fmtP(max)}</b></span><span>Low <b>${fmtP(min)}</b></span>` +
    `<span class="muted">Simulated feed — 1s ticks, random walk</span>`;
}
function renderPerpForm() {
  const asset = $('perpAsset').value || selectedAsset;
  const size = Math.max(10, Number($('perpSize').value) || 0);
  const lev = Number($('perpLev').value);
  $('levLabel').textContent = lev + '×';
  const margin = size / lev, fee = size * 0.0004;
  const entry = ASSETS[asset].price;
  const liq = side === 'LONG'
    ? entry * (1 - 1 / lev + 0.005) : entry * (1 + 1 / lev - 0.005);
  $('orderSummary').innerHTML =
    `<span>Margin <b>${fmt$(margin)}</b></span>` +
    `<span>Fee (0.04%) <b>${fmt$(fee)}</b></span>` +
    `<span>Entry <b>${fmtP(entry)}</b></span>` +
    `<span>Liq. price <b>${fmtP(liq)}</b></span>` +
    `<span>Max loss <b>${fmt$(margin)}</b></span>`;
  $('openPosBtn').textContent = `Open ${side} · ${asset}-PERP`;
  $('longBtn').classList.toggle('active', side === 'LONG');
  $('shortBtn').classList.toggle('active', side === 'SHORT');
}
function renderPositions() {
  $('posCount').textContent = state.positions.length;
  const tb = $('posBody');
  if (!state.positions.length) {
    tb.innerHTML = '<tr class="empty"><td colspan="9">No open positions — open your first perp above.</td></tr>';
    return;
  }
  tb.innerHTML = state.positions.map(p => {
    const mark = ASSETS[p.asset].price, pnl = pnlOf(p);
    const roe = pnl / p.margin * 100;
    return `<tr><td><b>${p.asset}-PERP</b></td><td class="${p.side === 'LONG' ? 'pos' : 'neg'}">${p.side} ${p.lev}×</td>` +
      `<td>${fmt$(p.size, 0)}</td><td>${fmtP(p.entry)}</td><td>${fmtP(mark)}</td>` +
      `<td>${fmtP(liqOf(p))}</td>` +
      `<td class="${pnl >= 0 ? 'pos' : 'neg'}">${pnl >= 0 ? '+' : ''}${fmt$(pnl)}</td>` +
      `<td class="${roe >= 0 ? 'pos' : 'neg'}">${roe >= 0 ? '+' : ''}${roe.toFixed(1)}%</td>` +
      `<td><button class="mini-btn" onclick="closePosition(${p.id})">Close</button></td></tr>`;
  }).join('');
}
function renderMarkets() {
  $('markets').innerHTML = state.markets.map(m => {
    const yp = yesPrice(m), np = 1 - yp;
    const done = state.resolved[m.id];
    return `<div class="market${done ? ' resolved' : ''}">
      <h3>${m.q}</h3>
      <p class="meta">${m.cat} · resolves ${m.closes}${done ? ` · <b>RESOLVED: ${done}</b>` : ''}</p>
      <div class="price-row">
        <div class="price yes"><b>${yp.toFixed(3)}</b><span>YES · ${(yp * 100).toFixed(1)}¢</span></div>
        <div class="price no"><b>${np.toFixed(3)}</b><span>NO · ${(np * 100).toFixed(1)}¢</span></div>
      </div>
      ${done ? `<p class="muted">Settled at ${done}. Winning shares paid $1.00 each.</p>`
        : `<div class="buy-row">
            <input type="number" id="amt-${m.id}" min="1" step="1" value="10" aria-label="USDC amount">
            <button class="buy-yes" onclick="buyMarket('${m.id}','YES')">Buy YES</button>
            <button class="buy-no" onclick="buyMarket('${m.id}','NO')">Buy NO</button>
          </div>
          <button class="mini-btn resolve" onclick="resolveMarket('${m.id}')">Resolve now (demo)</button>`}
    </div>`;
  }).join('');
}
function renderShares() {
  const keys = Object.keys(state.shares);
  $('shareCount').textContent = keys.length;
  const tb = $('shareBody');
  if (!keys.length) {
    tb.innerHTML = '<tr class="empty"><td colspan="8">No shares yet — buy YES or NO on a market above.</td></tr>';
    return;
  }
  tb.innerHTML = keys.map(key => {
    const [mid, oc] = key.split('-');
    const m = state.markets.find(x => x.id === mid);
    const h = state.shares[key];
    const price = oc === 'YES' ? yesPrice(m) : 1 - yesPrice(m);
    const value = h.qty * price, pnl = value - h.qty * h.avg;
    return `<tr><td>${m.q}</td><td class="${oc === 'YES' ? 'pos' : 'neg'}"><b>${oc}</b></td>` +
      `<td>${h.qty.toFixed(1)}</td><td>${fmt$(h.avg, 3)}</td><td>${price.toFixed(3)}</td>` +
      `<td>${fmt$(value)}</td><td class="${pnl >= 0 ? 'pos' : 'neg'}">${pnl >= 0 ? '+' : ''}${fmt$(pnl)}</td>` +
      `<td><button class="mini-btn" onclick="sellShares('${key}')">Sell</button></td></tr>`;
  }).join('');
}
function renderLog() {
  $('log').innerHTML = state.log.length
    ? state.log.map(e => `<li><time>${e.t}</time>${e.msg}</li>`).join('')
    : '<li class="muted">No activity yet — open a perp or buy a YES/NO share.</li>';
}
function renderAll() {
  $('balance').textContent = fmt$(state.balance);
  renderTicker(); drawChart(); renderPerpForm(); renderPositions();
  renderMarkets(); renderShares(); renderLog();
}

/* ---------- wiring ---------- */
$('assetTabs').innerHTML = Object.keys(ASSETS).map(s =>
  `<button data-a="${s}" class="${s === selectedAsset ? 'active' : ''}">${s}</button>`).join('');
$('assetTabs').addEventListener('click', e => {
  const b = e.target.closest('button[data-a]');
  if (!b) return;
  selectedAsset = b.dataset.a;
  $('perpAsset').value = selectedAsset;
  document.querySelectorAll('#assetTabs button').forEach(x =>
    x.classList.toggle('active', x.dataset.a === selectedAsset));
  renderAll();
});
$('perpAsset').innerHTML = Object.keys(ASSETS).map(s => `<option>${s}</option>`).join('');
$('perpAsset').value = selectedAsset;
$('perpAsset').addEventListener('change', () => {
  selectedAsset = $('perpAsset').value;
  document.querySelectorAll('#assetTabs button').forEach(x =>
    x.classList.toggle('active', x.dataset.a === selectedAsset));
  renderAll();
});
$('longBtn').addEventListener('click', () => { side = 'LONG'; renderPerpForm(); });
$('shortBtn').addEventListener('click', () => { side = 'SHORT'; renderPerpForm(); });
$('perpSize').addEventListener('input', renderPerpForm);
$('perpLev').addEventListener('input', renderPerpForm);
$('perpForm').addEventListener('submit', e => { e.preventDefault(); openPosition(); });
$('resetBtn').addEventListener('click', () => {
  if (!confirm('Reset the demo? Balance returns to $10,000 and all positions/shares are cleared.')) return;
  state = freshState(); save(); renderAll();
});
window.closePosition = closePosition;
window.buyMarket = buyMarket;
window.resolveMarket = resolveMarket;
window.sellShares = sellShares;

renderAll();
setInterval(tick, 1000);
