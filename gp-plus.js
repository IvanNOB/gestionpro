/* ==========================================================================
   GestiónPro Plus — mejoras de uso compartidas por la caja actual y Caja V2.
   Solo agrega herramientas de interfaz y consultas de lectura; no cambia la
   forma de los datos que ya existen.
     - GP.askCashReceived(total): "¿Con cuánto paga?" y cambio a devolver.
     - GP.data: ventas completas de un periodo (hoy, mes, mes anterior...) sin
       depender de las 200 ventas que carga la app, con caché para gastar pocas
       lecturas de Firebase.
     - Buscador rápido (Ctrl+K o "/"): ir a cualquier sección, vender o editar
       un producto, acciones frecuentes.
     - Resumen del día por WhatsApp.
   ========================================================================== */
(function () {
  'use strict';
  if (window.GP) return;

  // ---------- utilidades ----------
  const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const escH = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ESC_MAP[c]);
  const norm = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const money = n => (typeof window.formatCurrency === 'function')
    ? window.formatCurrency(Number(n) || 0)
    : '$' + Math.round(Number(n) || 0).toLocaleString('es-CO');
  const toast = (msg, type) => { if (typeof window.showToast === 'function') window.showToast(msg, type); };
  // Variables globales (let) de app.js / modules-extra.js, leídas sin eval
  const GLOBALS = {
    sales: () => (typeof sales !== 'undefined' ? sales : undefined),
    products: () => (typeof products !== 'undefined' ? products : undefined),
    clients: () => (typeof clients !== 'undefined' ? clients : undefined),
    expenses: () => (typeof expenses !== 'undefined' ? expenses : undefined),
    settings: () => (typeof settings !== 'undefined' ? settings : undefined),
    currentUser: () => (typeof currentUser !== 'undefined' ? currentUser : undefined),
    posCart: () => (typeof posCart !== 'undefined' ? posCart : undefined),
    salesLoadInfo: () => (typeof salesLoadInfo !== 'undefined' ? salesLoadInfo : undefined),
    userCollection: () => (typeof userCollection === 'function' ? userCollection : undefined)
  };
  const g = name => { try { return GLOBALS[name] ? GLOBALS[name]() : undefined; } catch (e) { return undefined; } };
  const role = () => { try { return sessionStorage.getItem('activeRole') || ''; } catch (e) { return ''; } };
  const isTyping = el => !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  const uidOf = () => { const u = g('currentUser'); return u && u.uid ? u.uid : ''; };

  function injectStyles() {
    if (document.getElementById('gp-plus-styles')) return;
    const css = `
.gp-layer{position:fixed;inset:0;z-index:100000;background:rgba(15,23,42,.55);display:flex;align-items:flex-start;justify-content:center;padding:8vh 14px 14px;backdrop-filter:blur(3px)}
.gp-layer.gp-center{align-items:center;padding-top:14px}
.gp-dialog{background:var(--card-bg,#fff);color:var(--text,#1e293b);border:1px solid var(--border,#e2e8f0);border-radius:16px;box-shadow:0 24px 60px rgba(0,0,0,.35);width:100%;max-width:420px;padding:18px;font-family:inherit}
.gp-dialog h3{margin:0;font-size:1.1rem}
.gp-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
.gp-x{border:none;background:transparent;color:var(--text-light,#64748b);font-size:1.2rem;cursor:pointer;width:34px;height:34px;border-radius:8px}
.gp-x:hover{background:var(--bg-alt,#f0f2f5)}
.gp-total{display:flex;justify-content:space-between;align-items:baseline;background:var(--bg-alt,#f0f2f5);border-radius:12px;padding:12px 14px;margin-bottom:14px}
.gp-total span{color:var(--text-light,#64748b);font-size:.85rem}
.gp-total strong{font-size:1.5rem}
.gp-label{display:block;font-size:.78rem;font-weight:700;color:var(--text-secondary,#475569);margin-bottom:6px;text-transform:uppercase;letter-spacing:.4px}
.gp-input{width:100%;box-sizing:border-box;border:2px solid var(--border,#e2e8f0);border-radius:12px;padding:12px 14px;font-size:1.05rem;background:var(--card-bg,#fff);color:var(--text,#1e293b);outline:none}
.gp-input:focus{border-color:var(--primary,#635bff)}
.gp-input-big{font-size:1.6rem;font-weight:800;text-align:right}
.gp-chips{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 14px}
.gp-chip{flex:1 1 auto;min-width:84px;border:1px solid var(--border,#e2e8f0);background:var(--card-bg,#fff);color:var(--text,#1e293b);border-radius:10px;padding:10px 8px;font-weight:700;cursor:pointer;font-size:.92rem}
.gp-chip:hover{border-color:var(--primary,#635bff);background:var(--primary-light,#eef2ff)}
.gp-change{border-radius:12px;padding:12px 14px;text-align:center;margin-bottom:14px;background:rgba(16,185,129,.12)}
.gp-change small{display:block;color:var(--text-light,#64748b);font-size:.78rem;font-weight:600}
.gp-change b{display:block;font-size:1.9rem;color:#059669}
.gp-change.gp-missing{background:rgba(239,68,68,.12)}
.gp-change.gp-missing b{color:#dc2626}
.gp-actions{display:flex;gap:10px}
.gp-btn{flex:1;border:1px solid var(--border,#e2e8f0);background:var(--card-bg,#fff);color:var(--text,#1e293b);border-radius:12px;padding:13px;font-weight:700;font-size:.95rem;cursor:pointer}
.gp-btn-primary{background:#059669;border-color:#059669;color:#fff}
.gp-btn-primary:disabled{opacity:.45;cursor:not-allowed}
.gp-pal{max-width:620px;padding:0;overflow:hidden}
.gp-pal-input{border:none;border-bottom:1px solid var(--border,#e2e8f0);border-radius:0;font-size:1.05rem;padding:16px 18px}
.gp-pal-list{max-height:min(60vh,520px);overflow-y:auto;padding:6px}
.gp-pal-group{font-size:.7rem;font-weight:800;color:var(--text-muted,#94a3b8);text-transform:uppercase;letter-spacing:.6px;padding:10px 12px 4px}
.gp-pal-item{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;cursor:pointer}
.gp-pal-item.gp-active{background:var(--primary-light,#eef2ff)}
.gp-pal-item .gp-ic{width:28px;text-align:center;font-size:1.1rem}
.gp-pal-item .gp-tx{flex:1;min-width:0}
.gp-pal-item .gp-tx b{display:block;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gp-pal-item .gp-tx small{color:var(--text-light,#64748b);font-size:.78rem}
.gp-pal-item .gp-side{font-size:.8rem;color:var(--text-secondary,#475569);white-space:nowrap}
.gp-pal-item .gp-mini{border:1px solid var(--border,#e2e8f0);background:transparent;color:var(--text,#1e293b);border-radius:8px;padding:4px 8px;font-size:.75rem;cursor:pointer}
.gp-pal-foot{border-top:1px solid var(--border,#e2e8f0);padding:8px 14px;font-size:.74rem;color:var(--text-muted,#94a3b8);display:flex;gap:14px;flex-wrap:wrap}
.gp-kbd{display:inline-block;border:1px solid var(--border,#e2e8f0);border-bottom-width:2px;border-radius:5px;padding:0 5px;font-size:.72rem;font-family:inherit;color:var(--text-secondary,#475569);background:var(--bg-alt,#f0f2f5)}
.gp-search-btn{display:flex;align-items:center;gap:8px;width:calc(100% - 32px);margin:6px 16px 10px;padding:9px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);color:#cbd5e1;font-size:.85rem;cursor:pointer;text-align:left}
.gp-search-btn:hover{background:rgba(255,255,255,.12)}
.gp-search-btn .gp-kbd{margin-left:auto;background:transparent;color:#94a3b8;border-color:rgba(255,255,255,.2)}
.gp-top-search{margin-left:auto;border:none;background:transparent;font-size:1.25rem;cursor:pointer;padding:6px 10px;color:inherit}
.gp-period{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 16px}
.gp-period button{border:1px solid var(--border,#e2e8f0);background:var(--card-bg,#fff);color:var(--text,#1e293b);border-radius:999px;padding:7px 14px;font-weight:600;font-size:.85rem;cursor:pointer}
.gp-period button.gp-on{background:var(--primary,#635bff);border-color:var(--primary,#635bff);color:#fff}
.gp-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:16px}
.gp-summary .gp-card{background:var(--card-bg,#fff);border:1px solid var(--border,#e2e8f0);border-radius:12px;padding:12px 14px}
.gp-summary .gp-card small{display:block;color:var(--text-light,#64748b);font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.4px}
.gp-summary .gp-card b{font-size:1.15rem}
.gp-note{font-size:.78rem;color:var(--text-light,#64748b);margin:-8px 0 14px}
@media (max-width:600px){.gp-layer{padding-top:4vh}.gp-input-big{font-size:1.4rem}}`;
    const st = document.createElement('style');
    st.id = 'gp-plus-styles';
    st.textContent = css;
    document.head.appendChild(st);
  }

  function layer(id, centered) {
    injectStyles();
    const old = document.getElementById(id);
    if (old) old.remove();
    const ov = document.createElement('div');
    ov.id = id;
    ov.className = 'gp-layer' + (centered ? ' gp-center' : '');
    document.body.appendChild(ov);
    return ov;
  }

  // ======================================================================
  // 1) COBRO EN EFECTIVO: ¿con cuánto paga? y cambio a devolver
  // ======================================================================
  function cashSuggestions(total) {
    const out = [total];
    [1000, 2000, 5000, 10000, 20000, 50000, 100000].forEach(step => {
      const v = Math.ceil(total / step) * step;
      if (v > total && !out.includes(v)) out.push(v);
    });
    return out.sort((a, b) => a - b).slice(0, 5);
  }
  const parseAmount = v => { const d = String(v == null ? '' : v).replace(/[^\d]/g, ''); return d ? Number(d) : NaN; };

  function askCashReceived(total) {
    total = Math.round(Number(total) || 0);
    return new Promise(resolve => {
      const ov = layer('gp-cash', true);
      ov.innerHTML = `
        <div class="gp-dialog" role="dialog" aria-modal="true" aria-labelledby="gp-cash-t">
          <div class="gp-head"><h3 id="gp-cash-t">💵 Pago en efectivo</h3><button type="button" class="gp-x" data-act="cancel" aria-label="Cerrar">✕</button></div>
          <div class="gp-total"><span>Total a cobrar</span><strong>${money(total)}</strong></div>
          <label class="gp-label" for="gp-cash-in">¿Con cuánto paga el cliente?</label>
          <input id="gp-cash-in" class="gp-input gp-input-big" inputmode="numeric" autocomplete="off" value="${total}">
          <div class="gp-chips">${cashSuggestions(total).map(v => `<button type="button" class="gp-chip" data-v="${v}">${v === total ? 'Exacto' : money(v)}</button>`).join('')}</div>
          <div class="gp-change" id="gp-cash-ch"><small>Cambio a devolver</small><b>${money(0)}</b></div>
          <div class="gp-actions"><button type="button" class="gp-btn" data-act="cancel">Cancelar</button><button type="button" class="gp-btn gp-btn-primary" data-act="ok">Confirmar cobro</button></div>
        </div>`;
      const inp = ov.querySelector('#gp-cash-in');
      const box = ov.querySelector('#gp-cash-ch');
      const ok = ov.querySelector('[data-act="ok"]');
      const update = () => {
        const r = parseAmount(inp.value);
        const valid = Number.isFinite(r) && r >= total;
        ok.disabled = !valid;
        box.classList.toggle('gp-missing', !valid);
        box.innerHTML = valid
          ? `<small>Cambio a devolver</small><b>${money(r - total)}</b>`
          : `<small>Falta por recibir</small><b>${money(Math.max(0, total - (Number.isFinite(r) ? r : 0)))}</b>`;
      };
      const done = v => { document.removeEventListener('keydown', onKey, true); ov.remove(); resolve(v); };
      const confirm = () => { const r = parseAmount(inp.value); if (!Number.isFinite(r) || r < total) return; done({ received: r, change: r - total }); };
      const onKey = e => {
        if (!document.body.contains(ov)) return;
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(null); }
        else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); confirm(); }
      };
      document.addEventListener('keydown', onKey, true);
      inp.addEventListener('input', update);
      ov.addEventListener('click', e => {
        const chip = e.target.closest('.gp-chip');
        if (chip) { inp.value = chip.dataset.v; update(); confirm(); return; }
        const act = e.target.closest('[data-act]');
        if (act) { if (act.dataset.act === 'ok') confirm(); else done(null); return; }
        if (e.target === ov) done(null);
      });
      update();
      setTimeout(() => { inp.focus(); inp.select(); }, 30);
    });
  }

  // ======================================================================
  // 2) DATOS COMPLETOS DE UN PERIODO
  //    La app carga solo las 200 ventas más recientes. Aquí se completa lo que
  //    falta del periodo con una consulta por rango de fecha, y se guarda en
  //    caché para no volver a leer lo mismo (el plan gratis de Firebase tiene
  //    un límite diario de lecturas compartido por todos los negocios).
  // ======================================================================
  const SALE_FIELDS = ['id', 'date', 'total', 'profit', 'quantity', 'productId', 'productName', 'method', 'soldBy', 'voided', 'cost', 'price', 'client', 'discountAmount'];
  const slim = s => { const o = {}; SALE_FIELDS.forEach(k => { if (s[k] !== undefined) o[k] = s[k]; }); return o; };
  const memo = new Map();
  const lsGet = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { pruneCache(); } };
  function pruneCache() { try { Object.keys(localStorage).filter(k => k.startsWith('gp:sales:')).forEach(k => localStorage.removeItem(k)); } catch (e) {} }

  const dayStart = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).toISOString();
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const monthStart = d => new Date(d.getFullYear(), d.getMonth(), 1).toISOString();
  const nextMonthStart = d => new Date(d.getFullYear(), d.getMonth() + 1, 1).toISOString();

  function periodBounds(key, now = new Date()) {
    switch (key) {
      case 'today': return { start: dayStart(now), end: dayStart(addDays(now, 1)), label: 'Hoy' };
      case 'yesterday': return { start: dayStart(addDays(now, -1)), end: dayStart(now), label: 'Ayer' };
      case 'week': return { start: dayStart(addDays(now, -6)), end: dayStart(addDays(now, 1)), label: 'Últimos 7 días' };
      case 'month': return { start: monthStart(now), end: nextMonthStart(now), label: 'Este mes' };
      case 'lastmonth': { const p = new Date(now.getFullYear(), now.getMonth() - 1, 15); return { start: monthStart(p), end: monthStart(now), label: 'Mes anterior' }; }
      default: return null;
    }
  }

  // Lo que la app ya tiene en memoria: [desde, hasta] cubierto por las ventas cargadas
  function loadedInfo() {
    const list = Array.isArray(g('sales')) ? g('sales') : [];
    const info = g('salesLoadInfo');
    if (info && typeof info === 'object') return { list, full: !!info.full, oldest: info.oldest || null };
    // Sin información de carga: si hay menos de 200 se asume que están todas
    const oldest = list.reduce((m, s) => (s && s.date && (!m || s.date < m)) ? s.date : m, null);
    return { list, full: list.length < 200, oldest };
  }

  async function queryRange(start, endInclusive, exclusiveEnd) {
    const col = g('userCollection');
    if (typeof col !== 'function' || !uidOf()) return [];
    let q = col('sales').where('date', '>=', start);
    q = exclusiveEnd ? q.where('date', '<', endInclusive) : q.where('date', '<=', endInclusive);
    const snap = await q.get();
    // Sin internet Firestore devuelve lo que tenga guardado en el equipo: eso NO es el periodo completo
    if (snap.metadata && snap.metadata.fromCache) { const e = new Error('Sin conexión: no se pudo leer el periodo completo'); e.code = 'offline'; throw e; }
    return snap.docs.map(d => slim({ id: d.id, ...d.data() }));
  }

  const TTL = 24 * 3600e3;
  // Caché: solo hasta 6 periodos por negocio y nada de más de 2 días (localStorage tiene ~5 MB)
  function pruneOld() {
    try {
      const pre = 'gp:sales:' + uidOf() + ':';
      const keys = Object.keys(localStorage).filter(k => k.startsWith('gp:sales:'));
      const info = keys.map(k => { let at = 0; try { at = (JSON.parse(localStorage.getItem(k)) || {}).at || 0; } catch (e) {} return { k, at, mine: k.startsWith(pre) }; });
      info.filter(x => !x.mine || Date.now() - x.at > 2 * TTL).forEach(x => localStorage.removeItem(x.k));
      info.filter(x => x.mine && Date.now() - x.at <= 2 * TTL).sort((x, y) => y.at - x.at).slice(6).forEach(x => localStorage.removeItem(x.k));
    } catch (e) {}
  }

  function rangeKey(start, end) { return `gp:sales:${uidOf()}:${start}:${end}`; }

  // Lo que ya se sabe del periodo SIN leer de Firebase (memoria o caché). null si no hay.
  function peekRange(start, end) {
    const { list, full, oldest } = loadedInfo();
    const inRange = s => s && typeof s.date === 'string' && s.date >= start && s.date < end;
    const loadedPart = list.filter(inRange);
    if (full || (oldest && oldest <= start)) return loadedPart;
    const upper = oldest && oldest < end ? oldest : end;
    const key = rangeKey(start, end);
    let older = null;
    const m = memo.get(key);
    if (m && m.upTo === upper) older = m.docs;
    if (!older) { const c = lsGet(key); if (c && c.upTo === upper && Date.now() - c.at < TTL && Array.isArray(c.docs)) older = c.docs; }
    if (!older) return null;
    const byId = new Map();
    older.forEach(x => { if (inRange(x)) byId.set(x.id, x); });
    loadedPart.forEach(x => byId.set(x.id, x));
    return [...byId.values()];
  }

  // Ventas del periodo [start, end) completas, combinando memoria + consulta + caché.
  // Lee de Firebase solo lo que falta (y lo guarda 24 h en este equipo).
  async function rangeSales(start, end, opts = {}) {
    const { list, full, oldest } = loadedInfo();
    const inRange = s => s && typeof s.date === 'string' && s.date >= start && s.date < end;
    const loadedPart = list.filter(inRange);
    if (full || (oldest && oldest <= start)) return loadedPart;

    // Parte antigua del periodo que no está en memoria: [start, min(end, oldest)]
    const upper = oldest && oldest < end ? oldest : end;
    const exclusive = upper === end;
    const key = rangeKey(start, end);
    let older = null;

    const m = memo.get(key);
    if (m && !opts.force && m.upTo === upper) older = m.docs;

    if (!older) {
      const cached = opts.force ? null : lsGet(key);
      const fresh = cached && Array.isArray(cached.docs) && Date.now() - cached.at < TTL;
      if (fresh && cached.upTo === upper && !!cached.exclusive === exclusive) {
        older = cached.docs;
      } else if (fresh && !exclusive && !cached.exclusive && cached.upTo < upper) {
        // Solo leer lo nuevo entre la última vez y ahora
        const gap = await queryRange(cached.upTo, upper, false);
        const byId = new Map(cached.docs.map(d => [d.id, d]));
        gap.forEach(d => byId.set(d.id, d));
        older = [...byId.values()];
        lsSet(key, { at: cached.at, upTo: upper, exclusive, docs: older });
      } else {
        older = await queryRange(start, upper, exclusive);
        lsSet(key, { at: Date.now(), upTo: upper, exclusive, docs: older });
      }
      memo.set(key, { upTo: upper, at: Date.now(), docs: older });
      pruneOld();
    }

    const byId = new Map();
    older.forEach(s => { if (inRange(s)) byId.set(s.id, s); });
    loadedPart.forEach(s => byId.set(s.id, s)); // lo que está en memoria es lo más reciente
    return [...byId.values()];
  }

  // ¿Las ventas cargadas en memoria ya cubren el periodo? (entonces no hace falta leer nada)
  function covers(start) { const { full, oldest } = loadedInfo(); return full || (!!oldest && oldest <= start); }

  function summarize(list) {
    const r = { total: 0, profit: 0, lines: 0, units: 0, voided: 0, byMethod: {}, byHour: {}, byEmployee: {}, byProduct: {} };
    (list || []).forEach(s => {
      if (!s) return;
      if (s.voided) { r.voided++; return; }
      const t = Number(s.total) || 0, p = Number(s.profit) || 0, q = Number(s.quantity) || 0;
      r.total += t; r.profit += p; r.lines++; r.units += q;
      const m = s.method === 'Nequi' ? 'Transferencia' : (s.method || 'Efectivo');
      r.byMethod[m] = (r.byMethod[m] || 0) + t;
      const h = new Date(s.date).getHours();
      if (Number.isFinite(h)) r.byHour[h] = (r.byHour[h] || 0) + t;
      const e = s.soldBy || 'Dueño';
      r.byEmployee[e] = (r.byEmployee[e] || 0) + t;
      const pk = s.productName || s.productId || '—';
      const pr = r.byProduct[pk] || (r.byProduct[pk] = { qty: 0, total: 0 });
      pr.qty += q; pr.total += t;
    });
    return r;
  }

  const data = { rangeSales, peekRange, covers, periodBounds, summarize, loadedInfo, dayStart, monthStart, nextMonthStart };

  // ======================================================================
  // 3) RESUMEN DEL DÍA POR WHATSAPP
  // ======================================================================
  async function whatsappDaySummary() {
    try {
      const b = periodBounds('today');
      const list = await rangeSales(b.start, b.end);
      const r = summarize(list);
      const exp = (Array.isArray(g('expenses')) ? g('expenses') : []).filter(e => e && e.date && (typeof window.localDateStr === 'function' ? window.localDateStr(e.date) === window.localDateStr(new Date()) : false));
      const gastos = exp.reduce((s, e) => s + (Number(e.amount) || 0), 0);
      const st = g('settings') || {};
      const top = Object.entries(r.byProduct).sort((a, b) => b[1].qty - a[1].qty).slice(0, 5);
      const fecha = new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
      const lines = [
        `📊 *Resumen del día — ${st.businessName || 'Mi negocio'}*`,
        `🗓️ ${fecha}`, '',
        `💰 Ventas: *${money(r.total)}* (${r.lines} ítems)`,
        ...Object.entries(r.byMethod).map(([m, v]) => `   • ${m}: ${money(v)}`),
        `📈 Ganancia estimada: ${money(r.profit)}`,
        `💸 Gastos del día: ${money(gastos)}`,
        r.voided ? `🚫 Ventas anuladas: ${r.voided}` : '',
        '', top.length ? '🏆 Más vendidos:' : '',
        ...top.map(([n, v], i) => `${i + 1}. ${n} × ${v.qty}`),
        '', '_Enviado desde GestiónPro_'
      ].filter((l, i, a) => l !== '' || (a[i - 1] !== '' && i > 0));
      window.open('https://wa.me/?text=' + encodeURIComponent(lines.join('\n')), '_blank');
    } catch (e) {
      console.error(e);
      toast('No se pudo preparar el resumen. Revisa la conexión.', 'error');
    }
  }

  // ======================================================================
  // 4) BUSCADOR RÁPIDO (Ctrl+K o "/")
  // ======================================================================
  function visibleNav() {
    return [...document.querySelectorAll('.nav-link[data-section]')].filter(a => {
      const li = a.closest('li') || a;
      if (li.style.display === 'none' || getComputedStyle(li).display === 'none') return false;
      return getComputedStyle(a).display !== 'none';
    });
  }
  function goSection(section, focusSel) {
    const link = document.querySelector(`.nav-link[data-section="${section}"]`);
    if (!link) return false;
    link.click();
    if (focusSel) setTimeout(() => { const el = document.querySelector(focusSel); if (el) { el.focus(); if (el.select) el.select(); } }, 120);
    return true;
  }
  const canSee = section => visibleNav().some(a => a.dataset.section === section);

  function actionItems() {
    const A = [];
    const add = (icon, label, hint, run, keys) => A.push({ group: 'Acciones', icon, label, hint, run, keys: keys || '' });
    if (canSee('pos')) add('⚡', 'Nueva venta rápida (POS)', 'Abre el POS para cobrar', () => goSection('pos', '#pos-search-input'), 'vender cobrar caja pos venta rapida');
    if (canSee('sales')) add('💰', 'Registrar venta', 'Formulario de venta', () => goSection('sales', '#sale-product'), 'vender venta registrar');
    if (canSee('inventory') && document.getElementById('product-name')) add('➕', 'Agregar producto', 'Nuevo producto al inventario', () => goSection('inventory', '#product-name'), 'nuevo producto crear agregar inventario');
    if (canSee('expenses')) add('💸', 'Registrar gasto', 'Anotar un gasto', () => goSection('expenses', '#page-expenses input'), 'gasto egreso pago');
    if (canSee('cashclose')) add('🧾', 'Cierre de caja', 'Contar y cerrar la caja', () => goSection('cashclose'), 'cierre caja arqueo turno');
    if (canSee('reports')) add('📈', 'Ver reportes', 'Ventas por periodo, productos y empleados', () => goSection('reports'), 'reportes informe estadisticas');
    add('📲', 'Enviar resumen del día por WhatsApp', 'Ventas, métodos de pago y más vendidos de hoy', whatsappDaySummary, 'whatsapp resumen dia reporte enviar');
    if (typeof window.reprintLastTicket === 'function') add('🖨️', 'Reimprimir último ticket', 'Vuelve a imprimir la última venta', () => window.reprintLastTicket(), 'imprimir ticket recibo factura');
    if (typeof window.openMesero === 'function') add('🪑', 'Abrir Pedidos (mesas)', 'Pantalla de pedidos por mesa', () => window.openMesero(), 'mesas mesero pedidos');
    if (typeof window.openCocina === 'function') add('👨‍🍳', 'Abrir Cocina', 'Pantalla de cocina', () => window.openCocina(), 'cocina kitchen');
    const themeBtn = document.getElementById('btn-theme');
    if (themeBtn) add('🌓', 'Cambiar modo claro / oscuro', '', () => themeBtn.click(), 'tema oscuro claro noche');
    add('⌨️', 'Ver atajos de teclado', '', showShortcuts, 'ayuda atajos teclado');
    return A;
  }

  function productItems(q) {
    const list = Array.isArray(g('products')) ? g('products') : [];
    if (!q) return [];
    const words = norm(q).split(/\s+/).filter(Boolean);
    const out = [];
    for (const p of list) {
      if (!p) continue;
      const hay = norm([p.name, p.category, p.barcode, p.sku].join(' '));
      const exactCode = p.barcode && String(p.barcode) === q.trim();
      if (!exactCode && !words.every(w => hay.includes(w))) continue;
      out.push({ group: 'Productos', icon: '📦', label: p.name || '(sin nombre)', hint: `${p.category || 'Sin categoría'} · ${Number(p.quantity) || 0} disp.`, side: money(p.price), product: p, score: exactCode ? -1 : norm(p.name).startsWith(words[0] || '') ? 0 : 1 });
      if (out.length > 60) break;
    }
    return out.sort((a, b) => a.score - b.score).slice(0, 8);
  }

  function clientItems(q) {
    const list = Array.isArray(g('clients')) ? g('clients') : [];
    if (!q || !canSee('clients')) return [];
    const n = norm(q);
    return list.filter(c => c && norm([c.name, c.phone, c.email].join(' ')).includes(n)).slice(0, 4)
      .map(c => ({ group: 'Clientes', icon: '👤', label: c.name || '(sin nombre)', hint: c.phone || c.email || '', run: () => { goSection('clients'); setTimeout(() => { const s = document.querySelector('#page-clients input[type="search"], #page-clients input[type="text"]'); if (s) { s.value = c.name || ''; s.dispatchEvent(new Event('input', { bubbles: true })); } }, 150); } }));
  }

  function sellProduct(p) {
    if (canSee('pos') && typeof window.addToPOS === 'function') {
      goSection('pos');
      setTimeout(() => window.addToPOS(p.id), 120);
      return;
    }
    if (canSee('sales')) {
      goSection('sales');
      setTimeout(() => {
        const sel = document.getElementById('sale-product');
        if (sel) { sel.value = p.id; sel.dispatchEvent(new Event('change', { bubbles: true })); const q = document.getElementById('sale-quantity'); if (q) q.focus(); }
      }, 150);
    }
  }

  let palState = null;
  function openPalette(initial) {
    if (!uidOf() && !document.querySelector('.nav-link')) return;
    const ov = layer('gp-palette', false);
    ov.innerHTML = `
      <div class="gp-dialog gp-pal" role="dialog" aria-modal="true" aria-label="Buscar">
        <input class="gp-input gp-pal-input" id="gp-pal-in" placeholder="Buscar producto, sección o acción…" autocomplete="off" spellcheck="false">
        <div class="gp-pal-list" id="gp-pal-list" role="listbox"></div>
        <div class="gp-pal-foot"><span><span class="gp-kbd">↑</span> <span class="gp-kbd">↓</span> moverse</span><span><span class="gp-kbd">Enter</span> abrir / vender</span><span><span class="gp-kbd">Esc</span> cerrar</span></div>
      </div>`;
    const inp = ov.querySelector('#gp-pal-in');
    const listEl = ov.querySelector('#gp-pal-list');
    palState = { items: [], active: 0 };

    const render = () => {
      const q = inp.value.trim();
      const nq = norm(q);
      const sections = visibleNav().map(a => ({ group: 'Ir a', icon: '↪', label: a.textContent.trim(), run: () => a.click(), keys: a.dataset.section }));
      const match = it => !nq || norm(it.label + ' ' + (it.hint || '') + ' ' + (it.keys || '')).includes(nq);
      let items = [];
      items = items.concat(productItems(q));
      items = items.concat(actionItems().filter(match).slice(0, q ? 5 : 8));
      items = items.concat(sections.filter(match).slice(0, q ? 6 : 30));
      items = items.concat(clientItems(q));
      palState.items = items;
      palState.active = Math.min(palState.active, Math.max(0, items.length - 1));
      let html = '', lastGroup = '';
      items.forEach((it, i) => {
        if (it.group !== lastGroup) { html += `<div class="gp-pal-group">${escH(it.group)}</div>`; lastGroup = it.group; }
        const edit = it.product && role() === 'owner' && typeof window.editProduct === 'function' ? `<button type="button" class="gp-mini" data-edit="${i}">✏️ Editar</button>` : '';
        html += `<div class="gp-pal-item${i === palState.active ? ' gp-active' : ''}" data-i="${i}" role="option"><span class="gp-ic">${it.icon}</span><span class="gp-tx"><b>${escH(it.label)}</b>${it.hint ? `<small>${escH(it.hint)}</small>` : ''}</span>${it.side ? `<span class="gp-side">${escH(it.side)}</span>` : ''}${edit}</div>`;
      });
      if (!items.length) html = `<div style="padding:22px;text-align:center;color:var(--text-light,#64748b)">Sin resultados para “${escH(q)}”</div>`;
      listEl.innerHTML = html;
      const act = listEl.querySelector('.gp-active');
      if (act) act.scrollIntoView({ block: 'nearest' });
    };
    const close = () => { document.removeEventListener('keydown', onKey, true); ov.remove(); palState = null; };
    const run = (i, edit) => {
      const it = palState && palState.items[i];
      if (!it) return;
      close();
      if (it.product) { if (edit) window.editProduct(it.product.id); else sellProduct(it.product); return; }
      if (it.run) it.run();
    };
    const onKey = e => {
      if (!document.body.contains(ov)) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); palState.active = Math.min(palState.items.length - 1, palState.active + 1); render(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); palState.active = Math.max(0, palState.active - 1); render(); }
      else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); run(palState.active, e.shiftKey && role() === 'owner'); }
    };
    document.addEventListener('keydown', onKey, true);
    inp.addEventListener('input', () => { palState.active = 0; render(); });
    listEl.addEventListener('click', e => {
      const ed = e.target.closest('[data-edit]');
      if (ed) { run(Number(ed.dataset.edit), true); return; }
      const row = e.target.closest('.gp-pal-item');
      if (row) run(Number(row.dataset.i), false);
    });
    ov.addEventListener('click', e => { if (e.target === ov) close(); });
    if (initial) inp.value = initial;
    render();
    setTimeout(() => inp.focus(), 20);
  }

  function showShortcuts() {
    const ov = layer('gp-help', true);
    const row = (k, t) => `<div style="display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid var(--border,#e2e8f0)"><span>${t}</span><span>${k}</span></div>`;
    ov.innerHTML = `<div class="gp-dialog" role="dialog" aria-modal="true"><div class="gp-head"><h3>⌨️ Atajos de teclado</h3><button type="button" class="gp-x" aria-label="Cerrar">✕</button></div>
      ${row('<span class="gp-kbd">Ctrl</span> + <span class="gp-kbd">K</span> o <span class="gp-kbd">/</span>', 'Buscar producto, sección o acción')}
      ${row('<span class="gp-kbd">F2</span>', 'Ir al POS y buscar producto')}
      ${row('<span class="gp-kbd">Enter</span> en el buscador del POS', 'Agregar el producto (o código de barras)')}
      ${row('<span class="gp-kbd">F9</span>', 'Cobrar la venta del POS')}
      ${row('<span class="gp-kbd">Enter</span> / <span class="gp-kbd">Esc</span>', 'Confirmar / cancelar ventanas')}
      <div class="gp-actions" style="margin-top:14px"><button type="button" class="gp-btn gp-btn-primary">Entendido</button></div></div>`;
    ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('button')) ov.remove(); });
  }

  function addSearchButtons() {
    if (!document.querySelector('.nav-link')) return; // solo en la app principal
    const header = document.querySelector('.user-info-bar');
    if (header && !document.getElementById('gp-search-btn')) {
      const b = document.createElement('button');
      b.type = 'button';
      b.id = 'gp-search-btn';
      b.className = 'gp-search-btn';
      b.innerHTML = '🔍 Buscar… <span class="gp-kbd">Ctrl K</span>';
      b.addEventListener('click', () => openPalette());
      header.insertAdjacentElement('afterend', b);
    }
    const top = document.getElementById('mobile-topbar');
    if (top && !document.getElementById('gp-top-search')) {
      const b = document.createElement('button');
      b.type = 'button';
      b.id = 'gp-top-search';
      b.className = 'gp-top-search';
      b.setAttribute('aria-label', 'Buscar');
      b.textContent = '🔍';
      b.addEventListener('click', () => openPalette());
      top.appendChild(b);
    }
  }

  function onGlobalKey(e) {
    if (document.querySelector('.gp-layer')) return; // otra ventana de GP abierta
    const modalOpen = document.querySelector('.modal-overlay.active, .modal-overlay[style*="flex"], #custom-modal-overlay');
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
      if (!document.querySelector('.nav-link')) return;
      e.preventDefault(); openPalette(); return;
    }
    if (modalOpen) return;
    if (e.key === '/' && !isTyping(e.target) && document.querySelector('.nav-link')) { e.preventDefault(); openPalette(); return; }
    if (e.key === 'F2' && canSee('pos')) { e.preventDefault(); goSection('pos', '#pos-search-input'); return; }
    if (e.key === 'F9') {
      const posPage = document.getElementById('page-pos');
      if (posPage && posPage.classList.contains('active') && typeof window.processPOSSale === 'function') {
        e.preventDefault();
        const cart = g('posCart');
        if (Array.isArray(cart) && cart.length) window.processPOSSale();
      }
    }
  }

  function init() {
    injectStyles();
    addSearchButtons();
    // La barra lateral se arma después de cargar datos; reintentar unos segundos
    let tries = 0;
    const t = setInterval(() => { addSearchButtons(); if (++tries > 10) clearInterval(t); }, 1000);
    document.addEventListener('keydown', onGlobalKey);
  }

  window.GP = { esc: escH, norm, money, askCashReceived, data, openPalette, whatsappDaySummary, showShortcuts, version: '2026-12-21' };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
