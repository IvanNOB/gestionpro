// ==========================================
// GESTIÓN PRO - COCINA APP (Vista Kanban)
// ==========================================

let currentUser = null;
let orders = [];
let soundEnabled = true;
let timerInterval = null;

// ==========================================
// UTILIDADES
// ==========================================
function esc(text) {
    const d = document.createElement('div');
    d.textContent = text || '';
    return d.innerHTML;
}

function userDoc() { return db.collection('users').doc(currentUser.uid); }
function userCollection(name) { return userDoc().collection(name); }

// ==========================================
// RELOJ
// ==========================================
function updateClock() {
    const el = document.getElementById('clock');
    if (el) {
        el.textContent = new Date().toLocaleTimeString('es-CO', {
            hour: '2-digit', minute: '2-digit', second: '2-digit'
        });
    }
}
setInterval(updateClock, 1000);
updateClock();

// ==========================================
// AUTH
// ==========================================
auth.onAuthStateChanged(async (user) => {
    if (user) {
        const activeRole = sessionStorage.getItem('activeRole');
        if (activeRole === 'waiter') {
            window.location.href = 'mesero.html';
            return;
        }
        currentUser = user;
        document.getElementById('loading').style.display = 'none';
        listenOrders();
        startTimers();
        setupSoundUnlock();
        keepScreenOn();
        setTimeout(cleanupClosedOrders, 20000);
        setInterval(cleanupClosedOrders, 3600000);
    } else {
        window.location.href = 'login.html';
    }
});

// Día de operación según la hora del dispositivo (Colombia). Cambia a las 5:00 a. m.,
// no a medianoche UTC: antes se usaba la fecha UTC, que en Colombia cambia a las 7:00 p. m.,
// y los pedidos abiertos en la tarde desaparecían (y se borraban) al llegar la noche.
const BUSINESS_DAY_CUTOFF_HOURS = 5;
function businessDay(value) {
    if (value && typeof value.toDate === 'function') value = value.toDate();
    const d = value instanceof Date ? value : new Date(value);
    if (isNaN(d.getTime())) return '';
    const s = new Date(d.getTime() - BUSINESS_DAY_CUTOFF_HOURS * 3600000);
    return s.getFullYear() + '-' + String(s.getMonth() + 1).padStart(2, '0') + '-' + String(s.getDate()).padStart(2, '0');
}
// Un pedido solo se limpia si es de un día de operación anterior Y tiene más de 6 horas.
function isStaleOrder(createdAt) {
    const day = businessDay(createdAt);
    if (!day || day >= businessDay(new Date())) return false;
    const t = (createdAt && typeof createdAt.toDate === 'function') ? createdAt.toDate().getTime() : new Date(createdAt).getTime();
    return Number.isFinite(t) && (Date.now() - t) > 6 * 3600000;
}

// ==========================================
// ESCUCHAR PEDIDOS EN TIEMPO REAL
// Solo muestra pedidos del DIA ACTUAL
// ==========================================
function listenOrders() {
    // Solo pedidos de cocina abiertos (antes leía TODO el historial de pedidos en cada cambio)
    userCollection('orders').where('status', 'in', ['active', 'preparing', 'ready']).onSnapshot((snapshot) => {
        const prevNewCount = orders.filter(o => o.status === 'active').length;
        const hoy = businessDay(new Date()); // se recalcula en cada cambio (la pantalla puede quedar abierta días)

        orders = snapshot.docs
            .map(doc => ({ id: doc.id, ...doc.data() }))
            .filter(o => o.status !== 'completed' && o.status !== 'delivered')
            .filter(o => {
                // Solo pedidos del día de operación actual (los sin fecha válida se muestran)
                const day = businessDay(o.createdAt);
                return !day || day >= hoy;
            });

        orders.sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));

        const newCount = orders.filter(o => o.status === 'active').length;

        renderKanban();
        updateHeaderStats();
        updateTimers(); // colores y minutos correctos de inmediato (no esperar 10 s)
        setConnectionBanner(false);

        // Sonido cuando llega un pedido nuevo
        if (newCount > prevNewCount && soundEnabled) {
            playNotification();
        }

        // Limpiar pedidos de días anteriores (en background)
        cleanOldOrders(snapshot.docs);
    }, (err) => {
        // Antes un error dejaba la pantalla quieta sin avisar. Ahora avisa y reintenta.
        console.error('Error escuchando pedidos:', err);
        setConnectionBanner(true);
        setTimeout(listenOrders, 15000);
    });
}

function setConnectionBanner(show) {
    let el = document.getElementById('kitchen-conn-banner');
    if (!show) { if (el) el.remove(); return; }
    if (el) return;
    el = document.createElement('div');
    el.id = 'kitchen-conn-banner';
    el.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:9999;background:#b91c1c;color:#fff;text-align:center;padding:8px 12px;font-weight:700;font-size:0.9rem;';
    el.textContent = '📡 Sin conexión con los pedidos. Reintentando… (revisa el internet)';
    document.body.appendChild(el);
}

// Limpieza de pedidos cobrados/entregados de días anteriores: como máximo cada 6 horas por equipo
async function cleanupClosedOrders() {
    try {
        const key = 'gp_orders_cleanup_' + currentUser.uid;
        if (Date.now() - Number(localStorage.getItem(key) || 0) < 6 * 3600000) return;
        localStorage.setItem(key, String(Date.now()));
        const snap = await userCollection('orders').where('status', 'in', ['completed', 'delivered']).limit(500).get();
        for (const doc of snap.docs) {
            const d = doc.data();
            const stale = d.createdAt ? isStaleOrder(d.createdAt) : d.status === 'completed';
            if (stale) await doc.ref.delete().catch(() => {});
        }
    } catch (e) { /* sin conexión: se intenta más tarde */ }
}

// Eliminar automaticamente pedidos de días anteriores (nunca los del día ni los recientes)
const cleaningOrders = new Set();
async function cleanOldOrders(docs) {
    for (const doc of docs) {
        const data = doc.data();
        if (!data.createdAt || cleaningOrders.has(doc.id) || !isStaleOrder(data.createdAt)) continue;
        cleaningOrders.add(doc.id);
        try { await userCollection('orders').doc(doc.id).delete(); }
        catch (e) { cleaningOrders.delete(doc.id); /* silencioso */ }
    }
}

// ==========================================
// RENDERIZAR KANBAN
// ==========================================
function renderKanban() {
    const newOrders = orders.filter(o => o.status === 'active');
    const preparingOrders = orders.filter(o => o.status === 'preparing');
    const readyOrders = orders.filter(o => o.status === 'ready');

    const kanban = document.getElementById('kanban-container');
    const empty = document.getElementById('empty-kitchen');

    if (orders.length === 0) {
        kanban.style.display = 'none';
        empty.style.display = 'flex';
        return;
    }

    kanban.style.display = 'grid';
    empty.style.display = 'none';

    // Update counts
    document.getElementById('count-new').textContent = newOrders.length;
    document.getElementById('count-preparing').textContent = preparingOrders.length;
    document.getElementById('count-ready').textContent = readyOrders.length;

    // Render columns
    document.getElementById('body-new').innerHTML = newOrders.map(o => renderOrderCard(o, 'new')).join('');
    document.getElementById('body-preparing').innerHTML = preparingOrders.map(o => renderOrderCard(o, 'preparing')).join('');
    document.getElementById('body-ready').innerHTML = readyOrders.map(o => renderOrderCard(o, 'ready')).join('');
}

function renderOrderCard(order, status) {
    const items = order.items || [];
    const time = order.createdAt ? new Date(order.createdAt).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }) : '';

    let actions = '';
    if (status === 'new') {
        actions = `<button class="btn-prepare" onclick="updateStatus('${order.id}', 'preparing')">
            <span>👨‍🍳</span> Preparar
        </button>`;
    } else if (status === 'preparing') {
        actions = `<button class="btn-ready" onclick="updateStatus('${order.id}', 'ready')">
            <span>✅</span> Listo!
        </button>`;
    } else {
        actions = `<button class="btn-done" onclick="updateStatus('${order.id}', 'completed')">
            <span>✓</span> Entregado
        </button>`;
    }

    return `<div class="order-card ${status === 'new' ? 'new' : status === 'preparing' ? 'preparing' : 'ready'}">
        <div class="order-card-header">
            <div class="order-mesa">🪑 ${esc(order.mesaName || 'Mesa')}${order.tandaNumber ? ` <span style="font-size:0.7rem;font-weight:700;opacity:0.75;">· Tanda #${String(order.tandaNumber).padStart(3,'0')}</span>` : ''}</div>
            <div class="order-timer" data-created="${order.createdAt || ''}" id="timer-${order.id}">
                <span>⏱</span> ${time}
            </div>
        </div>
        <div class="order-items-list">
            ${items.map(i => `<div class="order-item-row">
                <span class="item-qty">${i.qty}</span>
                <div>
                    <div class="item-name">${esc(i.name)}</div>
                    ${i.notes ? `<div class="item-notes">📝 ${esc(i.notes)}</div>` : ''}
                </div>
            </div>`).join('')}
        </div>
        <div class="order-card-actions">${actions}</div>
    </div>`;
}

// ==========================================
// TEMPORIZADORES
// ==========================================
function startTimers() {
    timerInterval = setInterval(updateTimers, 10000); // Cada 10 seg
    setTimeout(updateTimers, 1000); // Primer update rápido
}

function updateTimers() {
    const timerElements = document.querySelectorAll('.order-timer[data-created]');
    const now = Date.now();

    timerElements.forEach(el => {
        const created = el.getAttribute('data-created');
        if (!created) return;

        const elapsed = Math.floor((now - new Date(created).getTime()) / 60000); // minutos
        let timerClass = 'timer-ok';
        let timerText = '';

        if (elapsed < 1) {
            timerText = 'Ahora';
        } else if (elapsed < 60) {
            timerText = `${elapsed} min`;
        } else {
            timerText = `${Math.floor(elapsed / 60)}h ${elapsed % 60}m`;
        }

        if (elapsed >= 15) {
            timerClass = 'timer-danger';
        } else if (elapsed >= 8) {
            timerClass = 'timer-warning';
        }

        el.className = `order-timer ${timerClass}`;
        el.innerHTML = `<span>⏱</span> ${timerText}`;
    });
}

// ==========================================
// HEADER STATS
// ==========================================
function updateHeaderStats() {
    const statsEl = document.getElementById('header-stats');
    const newCount = orders.filter(o => o.status === 'active').length;
    const prepCount = orders.filter(o => o.status === 'preparing').length;
    const readyCount = orders.filter(o => o.status === 'ready').length;

    statsEl.innerHTML = `
        ${newCount > 0 ? `<span class="stat-badge urgent">🔥 ${newCount} nuevo${newCount !== 1 ? 's' : ''}</span>` : ''}
        ${prepCount > 0 ? `<span class="stat-badge active">👨‍🍳 ${prepCount} preparando</span>` : ''}
        ${readyCount > 0 ? `<span class="stat-badge done">✅ ${readyCount} listo${readyCount !== 1 ? 's' : ''}</span>` : ''}
        ${orders.length === 0 ? `<span class="stat-badge">😌 Todo al día</span>` : ''}
    `;
}

// ==========================================
// ACTUALIZAR ESTADO DE PEDIDOS
// ==========================================
async function updateStatus(orderId, newStatus) {
    // "Entregado" antes BORRABA la tanda: la cuenta de la mesa perdía esos productos en los demás
    // dispositivos y no se cobraban. Ahora queda como 'delivered' (fuera de la cocina, pero sigue
    // en la cuenta de la mesa hasta que se cobre).
    const target = newStatus === 'completed' ? 'delivered' : newStatus;
    const now = new Date().toISOString();
    const data = { status: target, updatedAt: now };
    if (target === 'delivered') data.deliveredAt = now;
    try {
        await userCollection('orders').doc(orderId).update(data);
        if (target === 'delivered') {
            showNotification('✓ Pedido entregado', '#16a34a', { label: 'Deshacer', onClick: () => updateStatus(orderId, 'ready') });
        } else if (target === 'preparing') {
            showNotification('👨‍🍳 Preparando pedido...', '#2563eb');
        } else {
            showNotification('✅ ¡Listo para servir!', '#16a34a');
            playReadySound();
        }
    } catch (e) {
        console.error('Error actualizando pedido:', e);
        if (e && e.code === 'not-found') {
            // No recrear documentos "fantasma": si ya no existe, es porque se cobró o se eliminó.
            showNotification('Este pedido ya no existe (se cobró o se eliminó)', '#64748b');
        } else {
            showNotification('⚠️ No se pudo actualizar. Revisa la conexión e intenta de nuevo.', '#dc2626');
        }
    }
}

// ==========================================
// NOTIFICACIONES
// ==========================================
function showNotification(msg, color, action) {
    const el = document.createElement('div');
    el.className = 'toast-notification';
    el.style.background = color || '#1e293b';
    el.style.color = 'white';
    el.textContent = msg;
    if (action && action.label) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = action.label;
        b.style.cssText = 'margin-left:12px;background:rgba(255,255,255,0.2);color:#fff;border:1px solid rgba(255,255,255,0.5);border-radius:6px;padding:4px 10px;font-weight:700;cursor:pointer;';
        b.onclick = () => { el.remove(); action.onClick(); };
        el.appendChild(b);
    }
    document.body.appendChild(el);
    setTimeout(() => el.remove(), action ? 6000 : 2500);
}

// ==========================================
// SONIDO
// ==========================================
function toggleSound() {
    soundEnabled = !soundEnabled;
    const btn = document.getElementById('btn-sound');
    btn.textContent = soundEnabled ? '🔔 Sonido' : '🔕 Mute';
    btn.className = soundEnabled ? 'header-btn sound-btn' : 'header-btn sound-btn muted';
}

let audioCtx = null;
function getAudioCtx() {
    try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
        return audioCtx;
    } catch (e) { return null; }
}
function beep(freqs, step, volume) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        gain.gain.value = volume;
        osc.type = 'sine';
        const t0 = ctx.currentTime;
        freqs.forEach((f, i) => osc.frequency.setValueAtTime(f, t0 + i * step));
        osc.start(t0);
        osc.stop(t0 + freqs.length * step);
    } catch (e) {}
}
function playNotification() { beep([880, 1100, 880, 1100], 0.15, 0.4); }
function playReadySound() { beep([523, 659, 784], 0.1, 0.3); }

// Aviso para activar el sonido: los navegadores no dejan sonar nada hasta que alguien toca la pantalla.
function setupSoundUnlock() {
    const unlock = () => {
        const ctx = getAudioCtx();
        const hint = document.getElementById('sound-unlock-hint');
        if (hint && (!ctx || ctx.state === 'running')) hint.remove();
    };
    ['pointerdown', 'keydown', 'touchstart'].forEach(ev => document.addEventListener(ev, unlock, { passive: true }));
    setTimeout(() => {
        const ctx = getAudioCtx();
        if (ctx && ctx.state !== 'running' && soundEnabled && !document.getElementById('sound-unlock-hint')) {
            const hint = document.createElement('button');
            hint.id = 'sound-unlock-hint';
            hint.type = 'button';
            hint.textContent = '🔔 Toca aquí para activar el sonido de pedidos nuevos';
            hint.style.cssText = 'position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:9998;background:#f59e0b;color:#111;border:none;border-radius:999px;padding:12px 18px;font-weight:800;font-size:0.95rem;box-shadow:0 6px 20px rgba(0,0,0,0.35);cursor:pointer;';
            hint.onclick = () => { unlock(); playReadySound(); hint.remove(); };
            document.body.appendChild(hint);
        }
    }, 1500);
}

// Mantener la pantalla encendida en la tablet de cocina (si el navegador lo permite)
let wakeLock = null;
async function keepScreenOn() {
    try {
        if ('wakeLock' in navigator && document.visibilityState === 'visible') {
            wakeLock = await navigator.wakeLock.request('screen');
        }
    } catch (e) { /* no soportado o sin permiso: no pasa nada */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepScreenOn(); });

// ==========================================
// PANTALLA COMPLETA
// ==========================================
function toggleFullscreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
    } else {
        document.exitFullscreen().catch(() => {});
    }
}