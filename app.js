// ==========================================
// GESTIÓN PRO - APP COMPLETA CON FIREBASE
// ==========================================
// Versión optimizada con caché en memoria y mejoras de rendimiento

// ==========================================
// MODAL PERSONALIZADO (reemplaza prompt/confirm nativos)
// ==========================================
function showModal({ title, fields, confirmText, cancelText, onConfirm }) {
    return new Promise((resolve) => {
        // Eliminar modal anterior si existe
        const existing = document.getElementById('custom-modal-overlay');
        if (existing) existing.remove();

        const overlay = document.createElement('div');
        overlay.id = 'custom-modal-overlay';
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(4px);animation:modalFadeIn 0.2s ease;';

        const fieldsHTML = fields.map((f, i) => {
            if (f.type === 'select') {
                const options = f.options.map(o => `<option value="${esc(o.value)}" ${o.value === f.defaultValue ? 'selected' : ''}>${esc(o.label)}</option>`).join('');
                return `<div style="margin-bottom:14px;">
                    <label style="display:block;font-size:0.78rem;font-weight:600;color:#475569;margin-bottom:5px;">${f.label}</label>
                    <select id="modal-field-${i}" style="width:100%;padding:10px 13px;border:1px solid #e2e8f0;border-radius:8px;font-size:0.88rem;background:#f8fafc;color:#1e293b;outline:none;transition:border 0.2s;" onfocus="this.style.borderColor='#635bff';this.style.boxShadow='0 0 0 3px rgba(99,91,255,0.12)'" onblur="this.style.borderColor='#e2e8f0';this.style.boxShadow='none'">${options}</select>
                </div>`;
            }
            return `<div style="margin-bottom:14px;">
                <label style="display:block;font-size:0.78rem;font-weight:600;color:#475569;margin-bottom:5px;">${esc(f.label)}</label>
                <input id="modal-field-${i}" type="${f.type || 'text'}" value="${esc(f.defaultValue == null ? '' : f.defaultValue)}" placeholder="${esc(f.placeholder || '')}" ${f.min !== undefined ? `min="${f.min}"` : ''} ${f.step ? `step="${f.step}"` : ''} style="width:100%;padding:10px 13px;border:1px solid #e2e8f0;border-radius:8px;font-size:0.88rem;background:#f8fafc;color:#1e293b;outline:none;transition:border 0.2s;font-family:${f.type === 'number' ? "'JetBrains Mono',monospace" : 'inherit'};" onfocus="this.style.borderColor='#635bff';this.style.boxShadow='0 0 0 3px rgba(99,91,255,0.12)'" onblur="this.style.borderColor='#e2e8f0';this.style.boxShadow='none'">
            </div>`;
        }).join('');

        overlay.innerHTML = `
            <div style="background:white;border-radius:16px;padding:28px 24px;max-width:420px;width:100%;box-shadow:0 20px 60px rgba(0,0,0,0.15);animation:modalSlideIn 0.25s cubic-bezier(0.16,1,0.3,1);">
                <h3 style="font-size:1.1rem;font-weight:700;color:#1e293b;margin-bottom:18px;letter-spacing:-0.02em;">${esc(title)}</h3>
                <div>${fieldsHTML}</div>
                <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:20px;">
                    <button id="modal-cancel-btn" style="padding:9px 18px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;color:#475569;font-size:0.82rem;font-weight:600;cursor:pointer;transition:all 0.2s;">${cancelText || 'Cancelar'}</button>
                    <button id="modal-confirm-btn" style="padding:9px 18px;border:none;border-radius:8px;background:#635bff;color:white;font-size:0.82rem;font-weight:600;cursor:pointer;transition:all 0.2s;box-shadow:0 2px 8px rgba(99,91,255,0.3);">${confirmText || 'Confirmar'}</button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        // Focus en el primer campo
        setTimeout(() => {
            const firstField = document.getElementById('modal-field-0');
            if (firstField) firstField.focus();
        }, 100);

        // Handlers
        const getValues = () => {
            return fields.map((f, i) => {
                const el = document.getElementById(`modal-field-${i}`);
                if (f.type === 'number') return parseFloat(el.value) || 0;
                return el.value.trim();
            });
        };

        const close = (result) => {
            overlay.style.opacity = '0';
            setTimeout(() => overlay.remove(), 150);
            resolve(result);
        };

        document.getElementById('modal-confirm-btn').addEventListener('click', () => {
            const values = getValues();
            close(values);
        });

        document.getElementById('modal-cancel-btn').addEventListener('click', () => close(null));

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) close(null);
        });

        // Enter para confirmar, Escape para cancelar
        overlay.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                const values = getValues();
                close(values);
            }
            if (e.key === 'Escape') close(null);
        });
    });
}

// Versión simplificada para un solo campo (reemplazo directo de prompt())
function showPrompt(title, placeholder, defaultValue, type) {
    return showModal({
        title,
        fields: [{ label: '', placeholder: placeholder || '', defaultValue: defaultValue || '', type: type || 'text' }],
    }).then(result => result ? result[0] : null);
}

// Reemplazo de confirm() nativo
function showConfirmModal(title, message) {
    return new Promise((resolve) => {
        const existing = document.getElementById('custom-modal-overlay');
        if (existing) existing.remove();

        const overlay = document.createElement('div');
        overlay.id = 'custom-modal-overlay';
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(4px);animation:modalFadeIn 0.2s ease;';

        overlay.innerHTML = `
            <div style="background:white;border-radius:16px;padding:28px 24px;max-width:380px;width:100%;box-shadow:0 20px 60px rgba(0,0,0,0.15);animation:modalSlideIn 0.25s cubic-bezier(0.16,1,0.3,1);">
                <h3 style="font-size:1.1rem;font-weight:700;color:#1e293b;margin-bottom:10px;letter-spacing:-0.02em;">${title}</h3>
                ${message ? `<p style="color:#64748b;font-size:0.88rem;margin-bottom:20px;line-height:1.5;">${message}</p>` : ''}
                <div style="display:flex;gap:10px;justify-content:flex-end;">
                    <button id="modal-cancel-btn" style="padding:9px 18px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;color:#475569;font-size:0.82rem;font-weight:600;cursor:pointer;transition:all 0.2s;">Cancelar</button>
                    <button id="modal-confirm-btn" style="padding:9px 18px;border:none;border-radius:8px;background:#ef4444;color:white;font-size:0.82rem;font-weight:600;cursor:pointer;transition:all 0.2s;box-shadow:0 2px 8px rgba(239,68,68,0.3);">Confirmar</button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        const close = (val) => { overlay.style.opacity = '0'; setTimeout(() => overlay.remove(), 150); resolve(val); };
        document.getElementById('modal-confirm-btn').addEventListener('click', () => close(true));
        document.getElementById('modal-cancel-btn').addEventListener('click', () => close(false));
        overlay.addEventListener('click', (e) => { if (e.target === overlay) close(false); });
        overlay.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(false); });
    });
}

// ==========================================
// MANEJO DE ERRORES GLOBAL
// ==========================================
window.onerror = function(message, source, lineno, colno, error) {
    console.error('Error global:', { message, source, lineno, error });
    showToast('Ocurrió un error inesperado. Intenta de nuevo.', 'error');
    return true;
};

window.addEventListener('unhandledrejection', function(event) {
    console.warn('Promise rechazada:', event.reason);
    // No mostrar toast - Firestore offline maneja la sincronización automáticamente
});

// Wrapper para operaciones de Firestore con retry automático
async function firestoreOperation(operation, retries = 2) {
    for (let i = 0; i <= retries; i++) {
        try {
            return await operation();
        } catch (error) {
            if (i === retries) {
                // Con persistencia offline, los datos se guardan localmente aunque falle la red
                if (error.code === 'unavailable' || error.code === 'deadline-exceeded') {
                    // No mostrar error - se sincronizará cuando vuelva internet
                    console.warn('Operación guardada offline, se sincronizará después');
                    return;
                }
                if (error.code === 'permission-denied') {
                    showToast('Sin permisos. Verifica las reglas de Firestore.', 'error');
                }
                // Para otros errores, no mostrar toast (Firestore offline los maneja)
                console.error('Error Firestore:', error.code, error.message);
                return;
            }
            await new Promise(resolve => setTimeout(resolve, 500 * (i + 1)));
        }
    }
}

// Loading state para botones
function setButtonLoading(btn, loading) {
    if (!btn) return;
    if (loading) {
        btn.dataset.originalText = btn.textContent;
        btn.textContent = '⏳...';
        btn.disabled = true;
        btn.style.opacity = '0.7';
    } else {
        btn.textContent = btn.dataset.originalText || btn.textContent;
        btn.disabled = false;
        btn.style.opacity = '1';
    }
}

// Estado Global
let products = [];
let sales = [];
let salesLoadInfo = null;
window.APP_CALLS_MODULES_EXTRA = true; // esta versión inicia los módulos extra al terminar de cargar // { full: true si se cargaron todas, oldest: fecha de la venta más antigua cargada }
let history = [];
let clients = [];
let suppliers = [];
let expenses = [];
let insumos = [];
let recipes = [];
let currentUser = null;
let settings = {
    businessName: 'Mi Negocio',
    currency: 'COP',
    defaultTax: 19,
    defaultMargin: 30,
    theme: 'light',
    monthlyGoal: 0
};
let editingId = null;
let editingClientId = null;
let editingSupplierId = null;
let editingExpenseId = null;
let charts = {};

// ==========================================
// SISTEMA DE CACHÉ EN MEMORIA (AVANZADO)
// ==========================================
const AppCache = {
    _store: new Map(),
    _ttl: new Map(),
    _hits: 0,
    _misses: 0,
    _defaultTTL: 60000, // 1 minuto por defecto

    /**
     * Almacena un valor en caché con TTL opcional
     * @param {string} key - Clave única
     * @param {*} value - Valor a cachear
     * @param {number} ttl - Tiempo de vida en ms (default: 60000)
     */
    set(key, value, ttl) {
        this._store.set(key, value);
        this._ttl.set(key, Date.now() + (ttl || this._defaultTTL));
        // Limitar tamaño del caché a 500 entradas
        if (this._store.size > 500) this._evictOldest();
    },

    /**
     * Obtiene un valor del caché si existe y no ha expirado
     * @param {string} key - Clave a buscar
     * @returns {*|null} Valor cacheado o null
     */
    get(key) {
        if (!this._store.has(key)) {
            this._misses++;
            return null;
        }
        if (Date.now() > this._ttl.get(key)) {
            this._store.delete(key);
            this._ttl.delete(key);
            this._misses++;
            return null;
        }
        this._hits++;
        return this._store.get(key);
    },

    /**
     * Obtiene valor del caché o ejecuta la función y cachea el resultado
     * @param {string} key - Clave de caché
     * @param {Function} fn - Función que genera el valor si no está en caché
     * @param {number} ttl - TTL en ms
     * @returns {*} Valor cacheado o recién generado
     */
    getOrSet(key, fn, ttl) {
        const cached = this.get(key);
        if (cached !== null) return cached;
        const value = fn();
        this.set(key, value, ttl);
        return value;
    },

    invalidate(key) {
        this._store.delete(key);
        this._ttl.delete(key);
    },

    invalidatePrefix(prefix) {
        for (const key of this._store.keys()) {
            if (key.startsWith(prefix)) {
                this._store.delete(key);
                this._ttl.delete(key);
            }
        }
    },

    /**
     * Invalida todas las cachés relacionadas con datos de negocio
     * Llamar después de cada operación que modifica datos
     */
    invalidateBusinessData() {
        this.invalidatePrefix('stats_');
        this.invalidatePrefix('report_');
        this.invalidatePrefix('chart_');
        this.invalidatePrefix('sales_');
    },

    clear() {
        this._store.clear();
        this._ttl.clear();
        this._hits = 0;
        this._misses = 0;
    },

    /** Elimina las entradas más antiguas cuando el caché excede el límite */
    _evictOldest() {
        const entries = [...this._ttl.entries()].sort((a, b) => a[1] - b[1]);
        const toRemove = entries.slice(0, Math.floor(entries.length * 0.2)); // Eliminar 20%
        toRemove.forEach(([key]) => {
            this._store.delete(key);
            this._ttl.delete(key);
        });
    },

    /** Estadísticas de rendimiento del caché */
    getStats() {
        const total = this._hits + this._misses;
        return {
            size: this._store.size,
            hits: this._hits,
            misses: this._misses,
            hitRate: total > 0 ? ((this._hits / total) * 100).toFixed(1) + '%' : '0%'
        };
    }
};

// ==========================================
// UTILIDADES DE RENDIMIENTO
// ==========================================
function debounce(fn, delay = 300) {
    let timer;
    return function(...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), delay);
    };
}

function throttle(fn, limit = 200) {
    let inThrottle = false;
    let lastArgs = null;
    return function(...args) {
        if (!inThrottle) {
            fn.apply(this, args);
            inThrottle = true;
            setTimeout(() => {
                inThrottle = false;
                if (lastArgs) {
                    fn.apply(this, lastArgs);
                    lastArgs = null;
                }
            }, limit);
        } else {
            lastArgs = args;
        }
    };
}

// Mapa indexado de productos por ID para búsquedas O(1)
const productsIndex = new Map();

function rebuildProductsIndex() {
    productsIndex.clear();
    products.forEach(p => productsIndex.set(p.id, p));
    // Invalidar cachés dependientes de productos
    AppCache.invalidatePrefix('stats_');
    AppCache.invalidatePrefix('filtered_');
}


// ==========================================
// INICIALIZACIÓN CON FIREBASE AUTH
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    // Esperar a que Firebase Auth confirme el usuario
    auth.onAuthStateChanged(async (user) => {
        if (user) {
            // Verificar que pasó por turno (tiene rol asignado)
            const activeRole = sessionStorage.getItem('activeRole');
            if (!activeRole) {
                window.location.href = 'turno.html';
                return;
            }
            if (window.CashRollout && !await CashRollout.route(user.uid, false, "index")) return;
            currentUser = user;
            initApp();
        } else {
            // No hay sesión, redirigir al login
            window.location.href = 'login.html';
        }
    });
});

async function initApp() {
    showAppLoading(true);
    try {
        // Verificar si el usuario está bloqueado
        const userDocSnap = await db.collection('users').doc(currentUser.uid).get();
        
        // Si no existe el documento, crearlo
        if (!userDocSnap.exists) {
            await db.collection('users').doc(currentUser.uid).set({
                businessName: currentUser.displayName || 'Mi Negocio',
                email: currentUser.email,
                createdAt: new Date().toISOString(),
                plan: 'free',
                settings: {
                    businessName: currentUser.displayName || 'Mi Negocio',
                    currency: 'COP',
                    defaultTax: 19,
                    defaultMargin: 30,
                    theme: 'light',
                    monthlyGoal: 0
                }
            });
        } else if (userDocSnap.data().blocked === true) {
            showBlockedMessage();
            return;
        }
        await loadAllData();
        initNavigation();
        initTheme();
        initForms();
        initFilters();
        initSettings();
        initBackup();
        initCalculator();
        initClients();
        initSuppliers();
        initExpenses();
        initCashClose();
        initInsumos();
        initRecipes();
        initMesas();
        initPendingOrders();
        initRoles();
        initLogout();
        renderAll();
        renderGoalProgress();
        renderClients();
        renderSuppliers();
        renderExpenses();
        showDate();
        showUserInfo();
        checkActiveRole();
        loadCustomization();
        // Tutorial desactivado
        initPlanSystem();
        // El plan vuelve a mostrar secciones: reaplicar las restricciones del rol después
        const roleNow = sessionStorage.getItem('activeRole');
        if (roleNow && roleNow !== 'owner') applyRoleRestrictions(roleNow);
        updateLastBackupLabel();
        // Módulos extra (fiados, citas, para llevar, tarjetas del dashboard) cuando ya hay datos
        if (typeof initModulesExtra === 'function' && window.MODULES_EXTRA_RUN_ONCE) initModulesExtra();
    } catch (error) {
        console.error('Error inicializando app:', error);
        showToast('Error cargando datos. Intenta recargar.', 'error');
    } finally {
        showAppLoading(false);
    }
}


function showAppLoading(show) {
    const el = document.getElementById('app-loading');
    if (el) el.style.display = show ? 'flex' : 'none';
}

function showBlockedMessage() {
    showAppLoading(false);
    document.querySelector('.app-layout').innerHTML = `
        <div style="display:flex;align-items:center;justify-content:center;min-height:100vh;background:#f1f5f9;padding:20px;">
            <div style="text-align:center;max-width:400px;background:white;padding:48px 32px;border-radius:16px;box-shadow:0 10px 40px rgba(0,0,0,0.1);">
                <div style="font-size:4rem;margin-bottom:16px;">🚫</div>
                <h1 style="font-size:1.5rem;color:#1e293b;margin-bottom:12px;">Cuenta Suspendida</h1>
                <p style="color:#64748b;margin-bottom:24px;">Tu acceso ha sido deshabilitado. Contacta al administrador para más información.</p>
                <button onclick="auth.signOut().then(()=>window.location.href='login.html')" style="padding:12px 24px;background:#2563eb;color:white;border:none;border-radius:8px;font-size:1rem;cursor:pointer;font-weight:600;">Cerrar Sesión</button>
            </div>
        </div>
    `;
}

function showUserInfo() {
    const el = document.getElementById('user-display');
    if (el && currentUser) {
        const activeEmployee = sessionStorage.getItem('activeEmployee');
        const activeRole = sessionStorage.getItem('activeRole');
        if (activeEmployee && activeRole && activeRole !== 'owner') {
            const roleNames = { caja: '💰 Caja', waiter: '📋 Mesero' };
            el.textContent = `${activeEmployee} (${roleNames[activeRole] || activeRole})`;
        } else {
            el.textContent = currentUser.displayName || currentUser.email;
        }
    }
    // Mostrar badge de turno activo
    const shiftBadge = document.getElementById('active-shift-badge');
    if (shiftBadge) {
        const role = sessionStorage.getItem('activeRole') || 'owner';
        const roleLabels = { owner: '👑 Dueño', caja: '💰 Caja', waiter: '📋 Mesero' };
        shiftBadge.textContent = roleLabels[role] || role;
        shiftBadge.style.display = 'inline-block';
    }
}

function checkActiveRole() {
    const activeRole = sessionStorage.getItem('activeRole');
    if (activeRole === 'waiter') {
        // Meseros NO tienen acceso al panel principal, redirigir
        window.location.href = 'mesero.html';
        return;
    }
    if (activeRole && activeRole !== 'owner') {
        applyRoleRestrictions(activeRole);
    }
}

function applyRoleRestrictions(role) {
    currentRole = role;
    const hiddenForCaja = ['reports', 'settings', 'insumos', 'recipes'];
    const hiddenForWaiter = ['inventory', 'reports', 'settings', 'expenses', 'insumos', 'recipes', 'clients', 'suppliers', 'cashclose', 'calculator', 'history'];

    const allNavLinks = document.querySelectorAll('.nav-link');
    allNavLinks.forEach(link => {
        const section = link.dataset.section;
        if (!section) return;
        if (role === 'caja' && hiddenForCaja.includes(section)) {
            link.parentElement.style.display = 'none';
        }
        if (role === 'waiter' && hiddenForWaiter.includes(section)) {
            link.parentElement.style.display = 'none';
        }
    });

    // Caja: ocultar botones de editar/eliminar productos y configuraciones
    if (role === 'caja') {
        document.querySelectorAll('#product-form, #client-form, #supplier-form, #expense-form, #insumo-form, #recipe-form, #mesa-form, #employee-form').forEach(el => {
            if (el) el.style.display = 'none';
        });
        document.querySelectorAll('#btn-export-csv, #btn-import-csv, #btn-export-sales, #btn-export-report, #btn-clear-history, #btn-clear-all, #btn-save-settings, #btn-backup, #btn-restore').forEach(el => {
            if (el) el.style.display = 'none';
        });
        // Clase en <body>: los botones de editar/eliminar siguen ocultos aunque la tabla se redibuje
        document.body.classList.add('role-caja');
    }
}

function initLogout() {
    const btn = document.getElementById('btn-logout');
    if (btn) {
        btn.addEventListener('click', async () => {
            await auth.signOut();
            window.location.href = 'login.html';
        });
    }
}

// ==========================================
// FIRESTORE - GUARDAR Y CARGAR DATOS
// ==========================================
function userDoc() {
    return db.collection('users').doc(currentUser.uid);
}

function userCollection(name) {
    return userDoc().collection(name);
}


// Cargar todos los datos del usuario desde Firestore
async function loadAllData() {
    try {
        // Cargar settings del usuario (rápido, 1 doc)
        const userDocSnap = await userDoc().get();
        if (userDocSnap.exists && userDocSnap.data().settings) {
            settings = { ...settings, ...userDocSnap.data().settings };
        }

        // FASE 1: Datos críticos para mostrar la UI (products + sales recientes)
        const [productsSnap, salesSnap] = await Promise.all([
            userCollection('products').get(),
            userCollection('sales').orderBy('date', 'desc').limit(200).get()
        ]);

        products = productsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        sales = salesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        salesLoadInfo = { full: salesSnap.size < 200, oldest: sales.length ? sales[sales.length - 1].date : null };
        rebuildProductsIndex();

        // FASE 2: Datos secundarios (en background, no bloquean UI)
        Promise.all([
            userCollection('history').orderBy('date', 'desc').limit(100).get(),
            userCollection('clients').get(),
            userCollection('suppliers').get(),
            userCollection('expenses').get(),
            userCollection('insumos').get(),
            userCollection('recipes').get()
        ]).then(([historySnap, clientsSnap, suppliersSnap, expensesSnap, insumosSnap, recipesSnap]) => {
            history = historySnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            clients = clientsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            suppliers = suppliersSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            expenses = expensesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            insumos = insumosSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            recipes = recipesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            // Re-render con datos completos
            renderAll();
            renderHistory();
        }).catch(e => console.warn('Error cargando datos secundarios:', e));

    } catch (error) {
        console.error('Error cargando datos:', error);
        throw error;
    }
}


// Funciones de guardado en Firestore (con retry automático)
async function saveProduct(product) {
    await firestoreOperation(() => userCollection('products').doc(product.id).set(product));
}

async function deleteProductFromDB(id) {
    await firestoreOperation(() => userCollection('products').doc(id).delete());
}

async function saveSale(sale) {
    await firestoreOperation(() => userCollection('sales').doc(sale.id).set(sale));
}

async function saveHistoryItem(item) {
    await firestoreOperation(() => userCollection('history').doc(item.id).set(item));
}

async function saveClient(client) {
    await firestoreOperation(() => userCollection('clients').doc(client.id).set(client));
}

async function deleteClientFromDB(id) {
    await firestoreOperation(() => userCollection('clients').doc(id).delete());
}

async function saveSupplier(supplier) {
    await firestoreOperation(() => userCollection('suppliers').doc(supplier.id).set(supplier));
}

async function deleteSupplierFromDB(id) {
    await firestoreOperation(() => userCollection('suppliers').doc(id).delete());
}


async function saveExpense(expense) {
    await firestoreOperation(() => userCollection('expenses').doc(expense.id).set(expense));
}

async function deleteExpenseFromDB(id) {
    await firestoreOperation(() => userCollection('expenses').doc(id).delete());
}

async function saveSettings() {
    await firestoreOperation(() => userDoc().update({ settings: settings }));
}

async function clearHistoryFromDB() {
    try {
        const batch = db.batch();
        const snap = await userCollection('history').get();
        snap.docs.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
    } catch (e) { showToast('Error limpiando historial', 'error'); }
}

async function clearAllDataFromDB() {
    try {
        const collections = ['products', 'sales', 'history', 'clients', 'suppliers', 'expenses', 'insumos', 'recipes', 'mesas', 'orders'];
        for (const col of collections) {
            const snap = await userCollection(col).get();
            const batch = db.batch();
            snap.docs.forEach(doc => batch.delete(doc.ref));
            await batch.commit();
        }
    } catch (e) { showToast('Error borrando datos', 'error'); }
}


// ==========================================
// NAVEGACIÓN
// ==========================================
function initNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    const sidebarToggle = document.getElementById('sidebar-toggle');
    const sidebar = document.getElementById('sidebar');

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const section = link.dataset.section;
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
            document.getElementById(`page-${section}`).classList.add('active');
            if (window.innerWidth <= 900) { sidebar.classList.remove('open'); toggleSidebarOverlay(false); }
            if (section === 'dashboard') { renderCharts(); renderGoalProgress(); }
            if (section === 'reports') renderReports();
            if (section === 'alerts') renderAlerts();
            if (section === 'sales') updateSaleProductList();
            if (section === 'pos') { if (typeof renderPOSProducts === 'function') { renderPOSProducts(); renderPOSCategoriesBar(); } }
            if (section === 'cashclose') renderCashClose();
            if (section === 'clients') renderClients();
            if (section === 'suppliers') renderSuppliers();
            if (section === 'expenses') renderExpenses();
            if (section === 'insumos') renderInsumos();
            if (section === 'recipes') { updateRecipeProductList(); renderRecipes(); }
            if (section === 'mesas') { loadMesas(); }
            // Listas que se crean desde otros equipos: recargar al entrar
            if (section === 'delivery' && typeof loadDeliveryOrders === 'function') loadDeliveryOrders();
            if (section === 'debts' && typeof loadDebts === 'function') loadDebts();
            if (section === 'appointments' && typeof loadAppointments === 'function') loadAppointments();
        });
    });

    if (sidebarToggle) {
        sidebarToggle.addEventListener('click', () => {
            sidebar.classList.remove('open');
            toggleSidebarOverlay(false);
        });
    }
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', () => {
            sidebar.classList.add('open');
            toggleSidebarOverlay(true);
        });
    }
}

// Overlay para cerrar sidebar en mobile
function toggleSidebarOverlay(show) {
    let overlay = document.getElementById('sidebar-overlay');
    if (show) {
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'sidebar-overlay';
            overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:999;';
            overlay.addEventListener('click', () => {
                document.getElementById('sidebar').classList.remove('open');
                toggleSidebarOverlay(false);
            });
            document.body.appendChild(overlay);
        }
        overlay.style.display = 'block';
    } else {
        if (overlay) overlay.style.display = 'none';
    }
}


// ==========================================
// TEMA OSCURO/CLARO
// ==========================================
function initTheme() {
    const btnTheme = document.getElementById('btn-theme');
    applyTheme(settings.theme);
    btnTheme.addEventListener('click', () => {
        settings.theme = settings.theme === 'light' ? 'dark' : 'light';
        applyTheme(settings.theme);
        saveSettings();
    });
}

function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    // Remove any inline style overrides so CSS variables take effect
    document.documentElement.style.removeProperty('--bg');
    document.documentElement.style.removeProperty('--card-bg');
    document.documentElement.style.removeProperty('--text');
    document.documentElement.style.removeProperty('--border');
    const btn = document.getElementById('btn-theme');
    btn.textContent = theme === 'light' ? '🌙 Modo Oscuro' : '☀️ Modo Claro';
    // Re-apply customization for the new theme
    if (typeof applyCustomization === 'function') applyCustomization();
}

function showDate() {
    const el = document.getElementById('current-date');
    if (el) {
        const now = new Date();
        el.textContent = now.toLocaleDateString('es-MX', {
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
        });
    }
}


// ==========================================
// FORMULARIO DE PRODUCTOS
// ==========================================
function initForms() {
    const form = document.getElementById('product-form');
    const costInput = document.getElementById('product-cost');
    const marginInput = document.getElementById('profit-margin');
    const btnCancel = document.getElementById('btn-cancel');
    const btnUseSuggested = document.getElementById('btn-use-suggested');

    form.addEventListener('submit', handleProductSubmit);
    btnCancel.addEventListener('click', cancelEdit);
    btnUseSuggested.addEventListener('click', useSuggestedPrice);
    costInput.addEventListener('input', updateSuggestedPrice);
    marginInput.addEventListener('input', updateSuggestedPrice);

    // Subida de imagen de producto
    document.getElementById('product-image-file').addEventListener('change', handleProductImageUpload);

    // Categoría personalizada
    document.getElementById('product-category').addEventListener('change', (e) => {
        const customInput = document.getElementById('product-category-custom');
        if (e.target.value === '__custom__') {
            customInput.style.display = 'block';
            customInput.focus();
        } else {
            customInput.style.display = 'none';
            customInput.value = '';
        }
    });

    // Ventas
    const saleForm = document.getElementById('sale-form');
    saleForm.addEventListener('submit', handleSaleSubmit);
    document.getElementById('sale-product').addEventListener('change', updateSalePreview);
    document.getElementById('sale-quantity').addEventListener('input', updateSalePreview);
    document.getElementById('sale-price').addEventListener('input', updateSalePreview);
    document.getElementById('sale-discount').addEventListener('input', updateSalePreview);

    // Export/Import
    document.getElementById('btn-export-csv').addEventListener('click', exportCSV);
    document.getElementById('btn-import-csv').addEventListener('click', () => {
        document.getElementById('file-import').click();
    });
    document.getElementById('file-import').addEventListener('change', importCSV);
    document.getElementById('btn-export-sales').addEventListener('click', exportSalesCSV);
    document.getElementById('btn-export-report').addEventListener('click', exportReport);
    document.getElementById('btn-filter-sales').addEventListener('click', renderSalesTable);
    document.getElementById('btn-clear-history').addEventListener('click', clearHistory);
}


function calculateSuggestedPrice(cost, margin) {
    if (!cost || cost <= 0) return 0;
    return cost * (1 + (margin || 30) / 100);
}

function updateSuggestedPrice() {
    const cost = parseFloat(document.getElementById('product-cost').value);
    const margin = parseFloat(document.getElementById('profit-margin').value);
    const box = document.getElementById('suggested-price-box');
    const val = document.getElementById('suggested-price-value');

    if (cost > 0) {
        val.textContent = formatCurrency(calculateSuggestedPrice(cost, margin));
        box.style.display = 'flex';
    } else {
        box.style.display = 'none';
    }
}

function useSuggestedPrice() {
    const cost = parseFloat(document.getElementById('product-cost').value);
    const margin = parseFloat(document.getElementById('profit-margin').value);
    document.getElementById('product-price').value = calculateSuggestedPrice(cost, margin).toFixed(2);
}


function handleProductSubmit(e) {
    e.preventDefault();
    const btn = document.getElementById('btn-submit');
    setButtonLoading(btn, true);
    const name = document.getElementById('product-name').value.trim();
    const categorySelect = document.getElementById('product-category').value;
    const categoryCustom = document.getElementById('product-category-custom').value.trim();
    const category = categorySelect === '__custom__' ? categoryCustom : categorySelect;
    const quantity = parseInt(document.getElementById('product-quantity').value) || 0;
    const cost = parseFloat(document.getElementById('product-cost').value) || 0;
    const marginRaw = parseFloat(document.getElementById('profit-margin').value);
    const margin = Number.isFinite(marginRaw) ? marginRaw : 30;
    const minStockRaw = parseInt(document.getElementById('product-min-stock').value);
    const minStock = Number.isFinite(minStockRaw) && minStockRaw >= 0 ? minStockRaw : 5;
    const supplier = document.getElementById('product-supplier').value.trim();
    let price = parseFloat(document.getElementById('product-price').value);

    if (!price || price <= 0) price = calculateSuggestedPrice(cost, margin);
    if (!name || !category || cost <= 0) {
        setButtonLoading(btn, false);
        showToast('Completa nombre, categoría y costo (mayor a 0).', 'error');
        return;
    }

    const product = {
        id: editingId || generateId(),
        name, category, quantity, cost, margin, price, minStock, supplier,
        description: document.getElementById('product-description').value.trim(),
        image: document.getElementById('product-image').value.trim(),
        createdAt: editingId ? getProduct(editingId)?.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    if (editingId) {
        const idx = products.findIndex(p => p.id === editingId);
        products[idx] = product;
        addHistory('edit', `Producto actualizado: ${name}`);
        showToast(`"${name}" actualizado`, 'success');
        editingId = null;
        document.getElementById('btn-submit').textContent = 'Agregar Producto';
        document.getElementById('btn-cancel').style.display = 'none';
        document.getElementById('form-title').textContent = '➕ Agregar Producto';
    } else {
        products.push(product);
        addHistory('add', `Producto agregado: ${name} (x${quantity})`);
        showToast(`"${name}" agregado al inventario`, 'success');
    }

    saveProduct(product);
    renderAll();
    e.target.reset();
    document.getElementById('profit-margin').value = settings.defaultMargin;
    document.getElementById('product-min-stock').value = '5';
    document.getElementById('suggested-price-box').style.display = 'none';
    setButtonLoading(btn, false);
}


function cancelEdit() {
    editingId = null;
    document.getElementById('product-form').reset();
    document.getElementById('profit-margin').value = settings.defaultMargin;
    document.getElementById('btn-submit').textContent = 'Agregar Producto';
    document.getElementById('btn-cancel').style.display = 'none';
    document.getElementById('form-title').textContent = '➕ Agregar Producto';
    document.getElementById('suggested-price-box').style.display = 'none';
    removeProductImage();
}

// ==========================================
// SUBIDA DE IMÁGENES DE PRODUCTOS
// ==========================================
async function handleProductImageUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    // Validar tipo y tamaño
    if (!file.type.startsWith('image/')) {
        showToast('Solo se permiten imágenes', 'error');
        return;
    }
    if (file.size > 10 * 1024 * 1024) {
        showToast('La imagen debe pesar menos de 10MB', 'error');
        return;
    }

    document.getElementById('product-image-filename').textContent = '⏳ Procesando...';

    try {
        // Comprimir y convertir a Base64 (sin necesidad de Firebase Storage)
        const base64 = await imageToBase64(file, 400, 0.6);

        // Guardar en el campo oculto
        document.getElementById('product-image').value = base64;
        document.getElementById('product-image-filename').textContent = '✅ ' + file.name;

        // Mostrar preview
        document.getElementById('product-image-preview').style.display = 'flex';
        document.getElementById('product-image-preview-img').src = base64;

        showToast('Foto lista', 'success');
    } catch (err) {
        console.error('Error procesando imagen:', err);
        document.getElementById('product-image-filename').textContent = '❌ Error';
        showToast('Error al procesar la imagen', 'error');
    }
}

function removeProductImage() {
    document.getElementById('product-image').value = '';
    document.getElementById('product-image-file').value = '';
    document.getElementById('product-image-filename').textContent = 'Sin imagen';
    document.getElementById('product-image-preview').style.display = 'none';
    document.getElementById('product-image-preview-img').src = '';
}

function imageToBase64(file, maxWidth, quality) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;

                if (width > maxWidth) {
                    height = (height * maxWidth) / width;
                    width = maxWidth;
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                const base64 = canvas.toDataURL('image/jpeg', quality);
                resolve(base64);
            };
            img.onerror = reject;
            img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

function editProduct(id) {
    const p = getProduct(id);
    if (!p) return;
    editingId = id;
    document.getElementById('product-name').value = p.name;
    document.getElementById('product-category').value = p.category;
    // Si la categoría no está en el select, mostrar campo personalizado
    const catSelect = document.getElementById('product-category');
    if (catSelect.value !== p.category) {
        catSelect.value = '__custom__';
        document.getElementById('product-category-custom').style.display = 'block';
        document.getElementById('product-category-custom').value = p.category;
    } else {
        document.getElementById('product-category-custom').style.display = 'none';
    }
    document.getElementById('product-quantity').value = p.quantity;
    document.getElementById('product-cost').value = p.cost;
    document.getElementById('profit-margin').value = p.margin;
    document.getElementById('product-price').value = p.price;
    document.getElementById('product-min-stock').value = p.minStock || 5;
    document.getElementById('product-supplier').value = p.supplier || '';
    document.getElementById('product-description').value = p.description || '';
    document.getElementById('product-image').value = p.image || '';
    // Mostrar preview si tiene imagen
    if (p.image) {
        document.getElementById('product-image-preview').style.display = 'flex';
        document.getElementById('product-image-preview-img').src = p.image;
        document.getElementById('product-image-filename').textContent = '✅ Imagen actual';
    } else {
        removeProductImage();
    }
    document.getElementById('btn-submit').textContent = 'Actualizar Producto';
    document.getElementById('btn-cancel').style.display = 'inline-block';
    document.getElementById('form-title').textContent = '✏️ Editar Producto';
    updateSuggestedPrice();
    document.getElementById('product-form').scrollIntoView({ behavior: 'smooth' });
}

function deleteProduct(id) {
    const p = getProduct(id);
    if (!p) return;
    const deletedProduct = { ...p };
    products = products.filter(pr => pr.id !== id);
    deleteProductFromDB(id);
    renderAll();
    showUndoToast(`"${p.name}" eliminado`, () => {
        products.push(deletedProduct);
        saveProduct(deletedProduct);
        rebuildProductsIndex();
        renderAll();
    });
    addHistory('delete', `Producto eliminado: ${p.name}`);
}


// ==========================================
// SISTEMA DE VENTAS
// ==========================================
function updateSaleProductList() {
    const select = document.getElementById('sale-product');
    select.innerHTML = '<option value="">Seleccionar producto...</option>';
    products.filter(p => p.quantity > 0).forEach(p => {
        select.innerHTML += `<option value="${p.id}">${esc(p.name)} (Stock: ${p.quantity}) - ${formatCurrency(p.price)}</option>`;
    });
}

function updateSalePreview() {
    const productId = document.getElementById('sale-product').value;
    const qty = parseInt(document.getElementById('sale-quantity').value) || 0;
    const customPrice = parseFloat(document.getElementById('sale-price').value);
    const discount = parseFloat(document.getElementById('sale-discount').value) || 0;
    const summary = document.getElementById('sale-summary');

    if (!productId || qty <= 0) { summary.style.display = 'none'; return; }

    const product = getProduct(productId);
    if (!product) return;

    const price = customPrice > 0 ? customPrice : product.price;
    const bruto = price * qty;
    const descuentoMonto = bruto * (discount / 100);
    const subtotal = bruto - descuentoMonto;
    const profit = subtotal - (product.cost * qty);

    document.getElementById('sale-subtotal').textContent = formatCurrency(subtotal);
    document.getElementById('sale-discount-amount').textContent = '- ' + formatCurrency(descuentoMonto);
    document.getElementById('sale-discount-row').style.display = discount > 0 ? 'flex' : 'none';
    document.getElementById('sale-profit-preview').textContent = formatCurrency(profit);
    document.getElementById('sale-profit-preview').className = profit >= 0 ? 'profit-positive' : 'profit-negative';
    summary.style.display = 'block';
}


let saleSubmitBusy = false;
async function handleSaleSubmit(e) {
    e.preventDefault();
    if (saleSubmitBusy) return; // evita ventas duplicadas por doble clic
    saleSubmitBusy = true;
    const submitBtn = e.target.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    try { await handleSaleSubmitInner(e); }
    finally { saleSubmitBusy = false; if (submitBtn) submitBtn.disabled = false; }
}

// Espera la confirmación del servidor solo unos segundos: sin internet la venta queda guardada
// en el equipo y se sincroniza sola al volver la conexión (persistencia offline de Firestore).
function withTimeout(promise, ms) {
    return Promise.race([promise, new Promise(resolve => setTimeout(() => resolve('timeout'), ms))]);
}

async function handleSaleSubmitInner(e) {
    const productId = document.getElementById('sale-product').value;
    const qty = parseInt(document.getElementById('sale-quantity').value) || 0;
    const customPrice = parseFloat(document.getElementById('sale-price').value);
    const discount = parseFloat(document.getElementById('sale-discount').value) || 0;
    const client = document.getElementById('sale-client').value.trim();
    const method = document.getElementById('sale-method').value;
    const notes = document.getElementById('sale-notes').value.trim();

    if (!productId) { showToast('Selecciona un producto', 'error'); return; }
    const product = getProduct(productId);
    if (!product) return;
    if (qty <= 0) { showToast('La cantidad debe ser mayor a 0', 'error'); return; }
    if (qty > product.quantity) {
        showToast(`Solo hay ${product.quantity} unidades disponibles`, 'error'); return;
    }

    const price = customPrice > 0 ? customPrice : product.price;
    const bruto = price * qty;
    const descuentoMonto = bruto * (discount / 100);
    const total = bruto - descuentoMonto;
    const sale = {
        id: generateId(),
        productId, productName: product.name,
        quantity: qty, price, cost: product.cost,
        discount, discountAmount: descuentoMonto,
        total, profit: total - (product.cost * qty),
        client, method, notes,
        date: new Date().toISOString(),
        soldBy: sessionStorage.getItem('activeEmployee') || 'Dueño'
    };

    // Efectivo: preguntar con cuánto paga y mostrar el cambio
    if (method === 'Efectivo' && window.GP && GP.askCashReceived) {
        const cash = await GP.askCashReceived(total);
        if (!cash) { showToast('Cobro cancelado', 'info'); return; }
        sale.received = cash.received;
        sale.change = cash.change;
    }

    sales.push(sale);
    // Descontar stock
    const idx = products.findIndex(p => p.id === productId);
    products[idx].quantity -= qty;

    try {
        const saved = await withTimeout(saveSale(sale), 4000);
        // Solo el campo de stock, con incremento: no pisa precios ni stock cambiados en otro equipo
        withTimeout(firestoreOperation(() => userCollection('products').doc(productId).update({
            quantity: firebase.firestore.FieldValue.increment(-qty), updatedAt: new Date().toISOString()
        })), 4000);
        deductInsumosFromSale(productId, qty);
        addHistory('sale', `Venta: ${qty}x ${product.name} por ${formatCurrency(sale.total)}`);
        // Invalidar caché de datos de negocio tras nueva venta
        AppCache.invalidateBusinessData();
        renderAll();
        renderGoalProgress();
        const changeTxt = sale.change ? ` · Cambio: ${formatCurrency(sale.change)}` : '';
        showToast(saved === 'timeout'
            ? `Venta guardada en este equipo (se enviará al volver internet)${changeTxt}`
            : `Venta registrada: ${qty}x ${product.name}${changeTxt}`, 'success');
        // Vibración haptic en celular al confirmar venta
        if (navigator.vibrate) navigator.vibrate(100);
        lastSale = sale;
        e.target.reset();
        document.getElementById('sale-summary').style.display = 'none';
        document.getElementById('sale-discount-row').style.display = 'none';
        updateSaleProductList();
        printSaleTicket(sale);
    } catch (error) {
        // Revertir cambios locales si falla
        sales = sales.filter(s => s.id !== sale.id);
        products[idx].quantity += qty;
        renderAll();
        showToast('⚠️ Error registrando venta. Intenta de nuevo.', 'error');
    }
}


// ==========================================
// RECIBO IMPRIMIBLE
// ==========================================
let lastSale = null;

function printReceipt(sale) {
    const fecha = new Date(sale.date).toLocaleString('es-CO');
    const win = window.open('', '_blank', 'width=380,height=600');
    if (!win) { showToast('Permite las ventanas emergentes para imprimir', 'warning'); return; }
    const bruto = sale.price * sale.quantity;
    win.document.write(`
        <html><head><title>Recibo</title><style>
            body { font-family: 'Courier New', monospace; padding: 16px; font-size: 13px; color: #000; }
            h2 { text-align: center; margin: 4px 0; }
            .center { text-align: center; }
            hr { border: none; border-top: 1px dashed #000; margin: 8px 0; }
            .row { display: flex; justify-content: space-between; margin: 3px 0; }
            .total { font-weight: bold; font-size: 15px; }
            .muted { color: #555; font-size: 11px; }
        </style></head><body>
            <h2>${esc(settings.businessName)}</h2>
            <div class="center muted">RECIBO DE VENTA</div>
            <div class="center muted">${fecha}</div>
            <hr>
            <div class="row"><span>Producto:</span><span>${esc(sale.productName)}</span></div>
            <div class="row"><span>Cantidad:</span><span>${sale.quantity}</span></div>
            <div class="row"><span>Precio unit.:</span><span>${formatCurrency(sale.price)}</span></div>
            <div class="row"><span>Subtotal:</span><span>${formatCurrency(bruto)}</span></div>
            ${sale.discount > 0 ? `<div class="row"><span>Descuento (${sale.discount}%):</span><span>- ${formatCurrency(sale.discountAmount)}</span></div>` : ''}
            <hr>
            <div class="row total"><span>TOTAL:</span><span>${formatCurrency(sale.total)}</span></div>
            <hr>
            <div class="row"><span>Pago:</span><span>${esc(sale.method)}</span></div>
            ${sale.client ? `<div class="row"><span>Cliente:</span><span>${esc(sale.client)}</span></div>` : ''}
            ${sale.notes ? `<div class="muted">Nota: ${esc(sale.notes)}</div>` : ''}
            <hr>
            <div class="center muted">¡Gracias por su compra!</div>
            <script>window.onload = function(){ window.print(); }<\/script>
        </body></html>
    `);
    win.document.close();
}


// ==========================================
// FILTROS
// ==========================================
function initFilters() {
    // Debounce en búsqueda para evitar renders excesivos
    const debouncedRender = debounce(renderInventoryTable, 250);
    document.getElementById('search-input').addEventListener('input', debouncedRender);
    document.getElementById('filter-category').addEventListener('change', renderInventoryTable);
    document.getElementById('filter-stock').addEventListener('change', renderInventoryTable);
    document.getElementById('sort-by').addEventListener('change', renderInventoryTable);
    updateCategoryFilter();
}

function updateCategoryFilter() {
    const select = document.getElementById('filter-category');
    const cats = [...new Set(products.map(p => p.category))].sort();
    select.innerHTML = '<option value="">Todas las categorías</option>';
    cats.forEach(c => { select.innerHTML += `<option value="${esc(c)}">${esc(c)}</option>`; });
}

// ==========================================
// RENDERIZADO (Optimizado con requestAnimationFrame)
// ==========================================
let _renderScheduled = false;

function renderAll() {
    // Invalidar caché de estadísticas al re-renderizar
    AppCache.invalidatePrefix('stats_');
    rebuildProductsIndex();

    // Batch DOM updates en un solo frame para evitar layout thrashing
    if (_renderScheduled) return;
    _renderScheduled = true;
    requestAnimationFrame(() => {
        _renderScheduled = false;
        renderInventoryTable();
        renderSalesTable();
        updateDashboardStats();
        updateCategoryFilter();
        checkAlerts();
    });
}


function renderInventoryTable() {
    const search = document.getElementById('search-input').value.toLowerCase().trim();
    const catFilter = document.getElementById('filter-category').value;
    const stockFilter = document.getElementById('filter-stock').value;
    const sortBy = document.getElementById('sort-by').value;
    const tbody = document.getElementById('inventory-body');
    const emptyMsg = document.getElementById('empty-message');

    let filtered = products;

    // Filtrado optimizado: aplicar filtros en un solo pass
    if (search || catFilter || stockFilter) {
        filtered = products.filter(p => {
            if (search && !(p.name.toLowerCase().includes(search) || p.category.toLowerCase().includes(search) ||
                (p.supplier && p.supplier.toLowerCase().includes(search)))) return false;
            if (catFilter && p.category !== catFilter) return false;
            if (stockFilter === 'low' && !(p.quantity > 0 && p.quantity <= (p.minStock || 5))) return false;
            if (stockFilter === 'out' && p.quantity !== 0) return false;
            if (stockFilter === 'ok' && !(p.quantity > (p.minStock || 5))) return false;
            return true;
        });
    } else {
        filtered = [...products];
    }

    switch(sortBy) {
        case 'name': filtered.sort((a,b) => a.name.localeCompare(b.name)); break;
        case 'price-asc': filtered.sort((a,b) => a.price - b.price); break;
        case 'price-desc': filtered.sort((a,b) => b.price - a.price); break;
        case 'stock-asc': filtered.sort((a,b) => a.quantity - b.quantity); break;
        case 'margin-desc': filtered.sort((a,b) => ((b.price-b.cost)/b.cost) - ((a.price-a.cost)/a.cost)); break;
        case 'recent': filtered.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)); break;
    }

    if (filtered.length === 0) {
        tbody.innerHTML = '';
        emptyMsg.style.display = 'block';
        return;
    }
    emptyMsg.style.display = 'none';

    // Renderizar en chunks si hay muchos productos (>100) para no bloquear UI
    const CHUNK_SIZE = 100;
    if (filtered.length > CHUNK_SIZE) {
        tbody.innerHTML = buildProductRows(filtered.slice(0, CHUNK_SIZE));
        // Renderizar el resto de forma asíncrona
        setTimeout(() => {
            tbody.innerHTML += buildProductRows(filtered.slice(CHUNK_SIZE));
        }, 50);
    } else {
        tbody.innerHTML = buildProductRows(filtered);
    }
}

function buildProductRows(items) {
    return items.map(p => {
        const profit = p.price - p.cost;
        const margin = p.cost > 0 ? ((profit / p.cost) * 100).toFixed(1) : '0.0';
        const suggested = calculateSuggestedPrice(p.cost, p.margin);
        let stockClass = '', stockText = p.quantity;
        if (p.quantity === 0) { stockClass = 'no-stock'; stockText = '0 ❌'; }
        else if (p.quantity <= (p.minStock || 5)) { stockClass = 'low-stock'; stockText = `${p.quantity} ⚠️`; }
        let mClass = margin < 20 ? 'margin-low' : margin >= 50 ? 'margin-high' : 'margin-medium';

        return `<tr>
            <td><strong>${esc(p.name)}</strong></td>
            <td>${esc(p.category)}</td>
            <td class="${stockClass}">${stockText}</td>
            <td>${formatCurrency(p.cost)}</td>
            <td><strong>${formatCurrency(p.price)}</strong></td>
            <td>${formatCurrency(suggested)}</td>
            <td class="${profit>=0?'profit-positive':'profit-negative'}">${formatCurrency(profit)}</td>
            <td><span class="margin-badge ${mClass}">${margin}%</span></td>
            <td>
                <button class="action-btn" onclick="editProduct('${p.id}')" title="Editar">✏️</button>
                <button class="action-btn" onclick="deleteProduct('${p.id}')" title="Eliminar">🗑️</button>
            </td>
        </tr>`;
    }).join('');
}


function renderSalesTable() {
    const tbody = document.getElementById('sales-body');
    const emptyMsg = document.getElementById('empty-sales');
    const from = document.getElementById('sales-date-from').value;
    const to = document.getElementById('sales-date-to').value;
    const searchEl = document.getElementById('sales-search');
    const search = searchEl ? searchEl.value.toLowerCase().trim() : '';

    let filtered = [...sales].sort((a,b) => new Date(b.date) - new Date(a.date));
    if (from) filtered = filtered.filter(s => localDateStr(s.date) >= from);
    if (to) filtered = filtered.filter(s => localDateStr(s.date) <= to);
    if (search) filtered = filtered.filter(s =>
        String(s.productName || '').toLowerCase().includes(search) ||
        (s.client || '').toLowerCase().includes(search)
    );

    if (filtered.length === 0) {
        tbody.innerHTML = '';
        emptyMsg.style.display = 'block';
        return;
    }
    emptyMsg.style.display = 'none';

    tbody.innerHTML = filtered.slice(0, 100).map(s => {
        const voided = s.voided === true;
        return `<tr style="${voided ? 'opacity:0.5;text-decoration:line-through;' : ''}">
        <td>${new Date(s.date).toLocaleDateString('es-MX', {day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}</td>
        <td>${esc(s.productName)}${voided ? ' ❌' : ''}</td>
        <td>${s.quantity}</td>
        <td>${formatCurrency(s.price)}</td>
        <td><strong>${formatCurrency(s.total)}</strong></td>
        <td class="${s.profit>=0?'profit-positive':'profit-negative'}">${formatCurrency(s.profit)}</td>
        <td>${s.method}</td>
        <td>${esc(s.client || '-')}</td>
        <td style="font-size:0.75rem;color:var(--text-light);">${esc(s.soldBy || '-')}</td>
        <td>${!voided ? `<button class="action-btn" onclick="voidSale('${s.id}')" title="Anular venta">❌</button>` : '<span style="font-size:0.75rem;color:var(--danger);">Anulada</span>'}</td>
    </tr>`;
    }).join('');
}

// ==========================================
// DASHBOARD STATS (con caché)
// ==========================================
function updateDashboardStats() {
    const cacheKey = 'stats_dashboard';
    const cached = AppCache.get(cacheKey);

    const today = localDateStr(new Date());
    const thisMonth = today.slice(0, 7);

    // Usar caché si está disponible y los datos no han cambiado
    let stats;
    if (cached && cached.productCount === products.length && cached.salesCount === sales.length && cached.expenseCount === expenses.length) {
        stats = cached;
    } else {
        const totalProducts = products.length;
        const totalStock = products.reduce((s,p) => s + p.quantity, 0);
        const investment = products.reduce((s,p) => s + (p.cost * p.quantity), 0);
        const revenue = products.reduce((s,p) => s + (p.price * p.quantity), 0);
        const profit = revenue - investment;

        const salesToday = sales.filter(s => !s.voided && localDateStr(s.date) === today);
        const salesTodayTotal = salesToday.reduce((s,v) => s + (Number(v.total) || 0), 0);

        const salesMonth = sales.filter(s => !s.voided && localDateStr(s.date).startsWith(thisMonth));
        const salesMonthTotal = salesMonth.reduce((s,v) => s + (Number(v.total) || 0), 0);

        const profitMonth = salesMonth.reduce((s,v) => s + (Number(v.profit) || 0), 0);
        const expensesMonth = expenseTotalFor(thisMonth);
        const netProfitMonth = profitMonth - expensesMonth;
        const profitToday = salesToday.reduce((s,v) => s + (Number(v.profit) || 0), 0);
        const netProfitToday = profitToday - expenseTotalFor(today);

        stats = {
            totalProducts, totalStock, investment, profit,
            salesTodayTotal, salesMonthTotal, expensesMonth, netProfitMonth, netProfitToday,
            productCount: products.length, salesCount: sales.length, expenseCount: expenses.length
        };

        // Cachear por 30 segundos
        AppCache.set(cacheKey, stats, 30000);
    }

    setText('dash-total-products', stats.totalProducts);
    setText('dash-total-stock', stats.totalStock);
    setText('dash-investment', formatCurrency(stats.investment));
    setText('dash-profit', formatCurrency(stats.profit));
    setText('dash-sales-today', formatCurrency(stats.salesTodayTotal));
    setText('dash-sales-month', formatCurrency(stats.salesMonthTotal));
    setText('dash-expenses-month', formatCurrency(stats.expensesMonth));
    // La tarjeta dice "Ganancia neta HOY": antes mostraba la del mes
    setText('dash-net-profit', formatCurrency(stats.netProfitToday));
    setText('dash-net-profit-sub', 'Mes: ' + formatCurrency(stats.netProfitMonth) + ' (ventas − costos − gastos)');
    const netEl = document.getElementById('dash-net-profit');
    if (netEl) netEl.style.color = stats.netProfitToday >= 0 ? 'var(--success)' : 'var(--danger)';

    // Stock critical and low counters (negativo también es agotado)
    const stockCritical = products.filter(p => (Number(p.quantity) || 0) <= 0).length;
    const stockLow = products.filter(p => p.quantity > 0 && p.quantity <= (p.minStock || 5)).length;
    setText('dash-stock-critical', stockCritical);
    setText('dash-stock-low', stockLow);

    // Completar hoy/mes con las ventas que no caben en las 200 cargadas
    refreshPeriodTotals();
}

// Gastos de un día ('YYYY-MM-DD') o mes ('YYYY-MM') en hora local
function expenseTotalFor(prefix) {
    return expenses.filter(e => e && e.date && localDateStr(e.date).startsWith(prefix))
        .reduce((s, e) => s + (Number(e.amount) || 0), 0);
}

// Ventas sin anular (las anuladas no cuentan en totales ni reportes)
function activeSales(list) { return (list || sales).filter(s => s && !s.voided); }

// La app carga solo las 200 ventas más recientes. En negocios con muchas ventas eso son
// 2-4 días, y "Ventas mes", la meta y la ganancia salían incompletos. Aquí se completan con
// una consulta por rango de fechas (con caché, para gastar pocas lecturas de Firebase).
let accurateMonthSales = null;
let periodTotalsRunning = false;
async function refreshPeriodTotals() {
    if (!window.GP || !GP.data || periodTotalsRunning) return;
    if (GP.data.loadedInfo().full) { accurateMonthSales = null; setMonthPartial(false); return; }
    periodTotalsRunning = true;
    try {
        const now = new Date();
        const d = GP.data.periodBounds('today', now), m = GP.data.periodBounds('month', now);
        const today = localDateStr(now);
        // Hoy: se completa siempre (son pocas ventas). El mes completo NO se lee solo: cuesta muchas
        // lecturas de Firebase (plan gratis compartido); se usa si ya está en caché o si el usuario lo pide.
        const dayList = await GP.data.rangeSales(d.start, d.end);
        const t = GP.data.summarize(dayList);
        setText('dash-sales-today', formatCurrency(t.total));
        const netToday = t.profit - expenseTotalFor(today);
        setText('dash-net-profit', formatCurrency(netToday));
        const netEl = document.getElementById('dash-net-profit');
        if (netEl) netEl.style.color = netToday >= 0 ? 'var(--success)' : 'var(--danger)';
        const monthList = GP.data.peekRange(m.start, m.end);
        if (monthList) {
            const mo = GP.data.summarize(monthList);
            accurateMonthSales = mo.total;
            setText('dash-sales-month', formatCurrency(mo.total));
            setText('dash-net-profit-sub', 'Mes: ' + formatCurrency(mo.profit - expenseTotalFor(today.slice(0, 7))) + ' (ventas − costos − gastos)');
            setMonthPartial(false);
        } else {
            accurateMonthSales = null;
            setMonthPartial(true);
        }
        renderGoalProgress();
    } catch (e) {
        console.warn('No se pudieron completar los totales del periodo:', e);
    } finally {
        periodTotalsRunning = false;
    }
}

// "Ventas mes" con muchas ventas: avisar que es parcial y ofrecer el total exacto
function setMonthPartial(partial) {
    const el = document.getElementById('dash-sales-month');
    const sub = el && el.nextElementSibling;
    if (!sub) return;
    if (partial) sub.innerHTML = '<a href="#" onclick="loadFullMonthTotals(event)" title="Con muchas ventas la app carga solo las más recientes" style="color:var(--primary);font-weight:600;">Parcial · ver mes completo</a>';
    else sub.textContent = 'Facturado';
}

async function loadFullMonthTotals(e) {
    if (e) e.preventDefault();
    if (!window.GP || !GP.data) return;
    const m = GP.data.periodBounds('month');
    const sub = document.getElementById('dash-sales-month')?.nextElementSibling;
    if (sub) sub.textContent = 'Calculando…';
    try { await GP.data.rangeSales(m.start, m.end); }
    catch (err) { showToast('No se pudo cargar el mes completo. Revisa la conexión.', 'error'); setMonthPartial(true); return; }
    await refreshPeriodTotals();
    if (typeof renderMonthComparison === 'function') renderMonthComparison();
}

function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
}


// ==========================================
// GRÁFICAS (Chart.js) - Lazy render solo cuando es visible
// ==========================================
let _chartsRendered = false;

function renderCharts() {
    if (typeof Chart === 'undefined') return;
    // Solo renderizar si el dashboard es visible
    const dashboardPage = document.getElementById('page-dashboard');
    if (dashboardPage && !dashboardPage.classList.contains('active')) return;
    
    Object.values(charts).forEach(c => c.destroy && c.destroy());
    charts = {};
    _chartsRendered = true;
    renderAllProductsRankingChart();
    renderSalesWeekChart();
    renderTopProductsChart();
    renderCategoriesChart();
    renderProfitCategoryChart();
}

function renderAllProductsRankingChart() {
    const ctx = document.getElementById('chart-all-products-ranking');
    if (!ctx) return;

    // Calcular ventas totales por producto
    const productSales = {};
    sales.forEach(s => {
        if (!s.voided) {
            productSales[s.productName] = (productSales[s.productName] || 0) + s.quantity;
        }
    });

    // Incluir TODOS los productos (incluso los que no se han vendido)
    products.forEach(p => {
        if (!productSales[p.name]) {
            productSales[p.name] = 0;
        }
    });

    // Ordenar de más vendido a menos vendido
    const sorted = Object.entries(productSales).sort((a, b) => b[1] - a[1]);

    // Colores degradados del más vendido (verde) al menos vendido (rojo)
    const colors = sorted.map((entry, i) => {
        if (entry[1] === 0) return 'rgba(148, 163, 184, 0.5)'; // Gris para sin ventas
        const ratio = i / Math.max(sorted.length - 1, 1);
        const r = Math.round(34 + ratio * 205);
        const g = Math.round(197 - ratio * 150);
        const b = Math.round(94 - ratio * 50);
        return `rgba(${r}, ${g}, ${b}, 0.8)`;
    });

    charts.allProductsRanking = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: sorted.map(s => s[1] === 0 ? s[0] + ' ⚠️' : s[0]),
            datasets: [{
                label: 'Unidades vendidas',
                data: sorted.map(s => s[1]),
                backgroundColor: colors,
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            indexAxis: 'y',
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: (ctx) => ctx.raw === 0 ? ' Sin ventas' : ` ${ctx.raw} unidades vendidas`
                    }
                }
            },
            scales: {
                x: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.05)' } },
                y: { grid: { display: false } }
            }
        }
    });
}

function renderSalesWeekChart() {
    const ctx = document.getElementById('chart-sales-week');
    if (!ctx) return;

    // Cachear datos de ventas por día (se recalcula cada 60s)
    const last7 = AppCache.getOrSet('chart_sales_week', () => {
        const data = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date(); d.setDate(d.getDate() - i);
            const key = localDateStr(d);
            const label = d.toLocaleDateString('es-MX', {weekday:'short', day:'numeric'});
            const total = activeSales().filter(s => localDateStr(s.date) === key).reduce((sum,s) => sum+s.total, 0);
            data.push({label, total});
        }
        return data;
    }, 60000);

    charts.salesWeek = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: last7.map(d => d.label),
            datasets: [{ label: 'Ventas ($)', data: last7.map(d => d.total), backgroundColor: 'rgba(37,99,235,0.6)', borderRadius: 6 }]
        },
        options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
    });
}

function renderTopProductsChart() {
    const ctx = document.getElementById('chart-top-products');
    if (!ctx) return;
    const productSales = {};
    activeSales().forEach(s => { productSales[s.productName] = (productSales[s.productName]||0) + s.quantity; });
    const sorted = Object.entries(productSales).sort((a,b) => b[1]-a[1]).slice(0,5);
    charts.topProducts = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: sorted.map(s => s[0]),
            datasets: [{ data: sorted.map(s => s[1]), backgroundColor: ['#2563eb','#16a34a','#f59e0b','#dc2626','#8b5cf6'] }]
        },
        options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
    });
}

function renderCategoriesChart() {
    const ctx = document.getElementById('chart-categories');
    if (!ctx) return;
    const cats = {};
    products.forEach(p => { cats[p.category] = (cats[p.category]||0) + p.quantity; });
    const entries = Object.entries(cats).sort((a,b) => b[1]-a[1]);
    charts.categories = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: entries.map(e => e[0]),
            datasets: [{ data: entries.map(e => e[1]), backgroundColor: ['#2563eb','#16a34a','#f59e0b','#dc2626','#8b5cf6','#ec4899','#14b8a6','#f97316'] }]
        },
        options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
    });
}

function renderProfitCategoryChart() {
    const ctx = document.getElementById('chart-profit-category');
    if (!ctx) return;
    const catProfit = {};
    activeSales().forEach(s => {
        const product = productsIndex.get(s.productId);
        const category = product?.category || 'Otro';
        catProfit[category] = (catProfit[category] || 0) + s.profit;
    });
    const entries = Object.entries(catProfit).sort((a,b) => b[1]-a[1]);
    charts.profitCat = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: entries.map(e => e[0]),
            datasets: [{ label: 'Ganancia ($)', data: entries.map(e => e[1]), backgroundColor: 'rgba(22,163,74,0.6)', borderRadius: 6 }]
        },
        options: { responsive: true, indexAxis: 'y', plugins: { legend: { display: false } } }
    });
}


// ==========================================
// CALCULADORA DE COSTOS
// ==========================================
function initCalculator() {
    document.getElementById('btn-calculate').addEventListener('click', calculate);
    document.getElementById('btn-simulate').addEventListener('click', simulate);
    document.getElementById('btn-breakeven').addEventListener('click', calcBreakEven);
    document.getElementById('btn-gram-calc').addEventListener('click', calcPricePerGram);
    document.getElementById('btn-gram-save').addEventListener('click', saveGramResult);
    document.getElementById('btn-clear-gram-history').addEventListener('click', clearGramHistory);
    loadGramHistory();
}

// Tabs de calculadora
function switchCalcTab(tab) {
    document.querySelectorAll('.calc-panel').forEach(p => p.style.display = 'none');
    document.querySelectorAll('.calc-tab').forEach(t => t.classList.remove('active'));
    const panel = document.getElementById('panel-' + tab);
    const tabBtn = document.getElementById('tab-' + tab);
    if (panel) panel.style.display = 'block';
    if (tabBtn) tabBtn.classList.add('active');
}

// ==========================================
// CALCULADORA DE PRECIO POR GRAMOS
// ==========================================
let gramHistory = [];
let lastGramCalc = null;

function calcPricePerGram() {
    const name = document.getElementById('gram-product-name').value.trim() || 'Producto';
    const totalWeight = parseFloat(document.getElementById('gram-total-weight').value) || 0;
    const totalCost = parseFloat(document.getElementById('gram-total-cost').value) || 0;
    const margin = parseFloat(document.getElementById('gram-margin').value) || 0;
    const sellWeight = parseFloat(document.getElementById('gram-sell-weight').value) || 0;
    const results = document.getElementById('gram-results');

    if (totalWeight <= 0 || totalCost <= 0) {
        showToast('Ingresa el peso total y el costo del paquete', 'error');
        return;
    }
    if (sellWeight <= 0) {
        showToast('Ingresa la cantidad de gramos que quieres vender', 'error');
        return;
    }

    const costPerGram = totalCost / totalWeight;
    const pricePerGram = costPerGram * (1 + margin / 100);
    const sellPrice = pricePerGram * sellWeight;
    const sellCost = costPerGram * sellWeight;
    const sellProfit = sellPrice - sellCost;
    const portions = Math.floor(totalWeight / sellWeight);

    document.getElementById('gram-cost-per-g').textContent = formatCurrency(costPerGram);
    document.getElementById('gram-price-per-g').textContent = formatCurrency(pricePerGram);
    document.getElementById('gram-sell-price').textContent = formatCurrency(sellPrice);
    document.getElementById('gram-sell-cost').textContent = formatCurrency(sellCost);
    document.getElementById('gram-sell-profit').textContent = formatCurrency(sellProfit);
    document.getElementById('gram-portions').textContent = portions + ' porciones';

    lastGramCalc = { name, totalWeight, totalCost, margin, sellWeight, costPerGram, pricePerGram, sellPrice, sellCost, sellProfit, portions };
    results.style.display = 'block';
}

function saveGramResult() {
    if (!lastGramCalc) {
        showToast('Primero calcula el precio por gramos', 'error');
        return;
    }

    const entry = {
        id: generateId(),
        ...lastGramCalc,
        date: new Date().toISOString()
    };

    gramHistory.unshift(entry);
    if (gramHistory.length > 20) gramHistory = gramHistory.slice(0, 20);

    // Guardar en Firestore
    saveGramHistoryToDB();
    renderGramHistory();
    showToast(`Resultado de "${lastGramCalc.name}" guardado`, 'success');
}

function loadGramHistory() {
    // Cargar del localStorage como fallback rápido, luego de Firestore
    try {
        const local = localStorage.getItem('gramHistory');
        if (local) gramHistory = JSON.parse(local);
        renderGramHistory();
    } catch(e) {}

    // Si hay usuario, intentar cargar de Firestore
    if (currentUser) {
        userCollection('gramHistory').orderBy('date', 'desc').limit(20).get().then(snap => {
            if (!snap.empty) {
                gramHistory = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                renderGramHistory();
            }
        }).catch(() => {});
    }
}

async function saveGramHistoryToDB() {
    try {
        localStorage.setItem('gramHistory', JSON.stringify(gramHistory));
        if (currentUser && gramHistory.length > 0) {
            const latest = gramHistory[0];
            await userCollection('gramHistory').doc(latest.id).set(latest);
        }
    } catch(e) { console.error('Error guardando historial de gramos:', e); }
}

function clearGramHistory() {
    gramHistory = [];
    localStorage.removeItem('gramHistory');
    if (currentUser) {
        userCollection('gramHistory').get().then(snap => {
            const batch = db.batch();
            snap.docs.forEach(doc => batch.delete(doc.ref));
            batch.commit();
        }).catch(() => {});
    }
    renderGramHistory();
    showToast('Historial limpiado', 'info');
}

function renderGramHistory() {
    const container = document.getElementById('gram-history-list');
    const empty = document.getElementById('empty-gram-history');
    const btnClear = document.getElementById('btn-clear-gram-history');

    if (gramHistory.length === 0) {
        container.innerHTML = '';
        container.appendChild(empty);
        empty.style.display = 'block';
        btnClear.style.display = 'none';
        return;
    }

    empty.style.display = 'none';
    btnClear.style.display = 'inline-block';

    container.innerHTML = gramHistory.map(item => {
        const date = new Date(item.date).toLocaleDateString('es-CO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
        return `<div style="background:var(--bg);border:1px solid var(--border);border-radius:12px;padding:14px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;">
            <div style="flex:1;">
                <div style="font-weight:700;color:var(--text);font-size:0.95rem;">⚖️ ${esc(item.name)}</div>
                <div style="font-size:0.8rem;color:var(--text-light);margin-top:4px;">
                    ${item.sellWeight}g → <strong style="color:var(--success);">${formatCurrency(item.sellPrice)}</strong> | 
                    Costo/g: ${formatCurrency(item.costPerGram)} | 
                    Ganancia: ${formatCurrency(item.sellProfit)}
                </div>
                <div style="font-size:0.7rem;color:var(--text-light);margin-top:2px;">${date} • ${item.portions} porciones del paquete</div>
            </div>
            <button class="action-btn" onclick="deleteGramHistoryItem('${item.id}')" title="Eliminar" style="opacity:0.6;">🗑️</button>
        </div>`;
    }).join('');
}

function deleteGramHistoryItem(id) {
    gramHistory = gramHistory.filter(h => h.id !== id);
    localStorage.setItem('gramHistory', JSON.stringify(gramHistory));
    if (currentUser) {
        userCollection('gramHistory').doc(id).delete().catch(() => {});
    }
    renderGramHistory();
    showToast('Cálculo eliminado', 'info');
}

function calculate() {
    const cost = parseFloat(document.getElementById('calc-cost').value) || 0;
    const shipping = parseFloat(document.getElementById('calc-shipping').value) || 0;
    const packaging = parseFloat(document.getElementById('calc-packaging').value) || 0;
    const tax = parseFloat(document.getElementById('calc-tax').value) || 0;
    const commission = parseFloat(document.getElementById('calc-commission').value) || 0;
    const margin = parseFloat(document.getElementById('calc-margin').value) || 0;

    const baseCost = cost + shipping + packaging;
    const taxAmount = baseCost * (tax / 100);
    const totalWithTax = baseCost + taxAmount;
    const commissionAmount = totalWithTax * (commission / 100);
    const minPrice = totalWithTax + commissionAmount;
    const suggested = minPrice * (1 + margin / 100);
    const profitUnit = suggested - minPrice;

    document.getElementById('calc-total-cost').textContent = formatCurrency(baseCost);
    document.getElementById('calc-tax-amount').textContent = formatCurrency(taxAmount);
    document.getElementById('calc-commission-amount').textContent = formatCurrency(commissionAmount);
    document.getElementById('calc-min-price').textContent = formatCurrency(minPrice);
    document.getElementById('calc-suggested').textContent = formatCurrency(suggested);
    document.getElementById('calc-profit-unit').textContent = formatCurrency(profitUnit);
    document.getElementById('calc-results').style.display = 'block';
}


function simulate() {
    const price = parseFloat(document.getElementById('sim-price').value) || 0;
    const cost = parseFloat(document.getElementById('sim-cost').value) || 0;
    const units = parseInt(document.getElementById('sim-units').value) || 0;

    const revenue = price * units;
    const totalCost = cost * units;
    const profit = revenue - totalCost;
    const marginPct = revenue > 0 ? ((profit / revenue) * 100).toFixed(1) : 0;
    const roi = totalCost > 0 ? ((profit / totalCost) * 100).toFixed(1) : 0;

    document.getElementById('sim-revenue').textContent = formatCurrency(revenue);
    document.getElementById('sim-total-cost').textContent = formatCurrency(totalCost);
    document.getElementById('sim-profit').textContent = formatCurrency(profit);
    document.getElementById('sim-margin').textContent = marginPct + '%';
    document.getElementById('sim-roi').textContent = roi + '%';
    document.getElementById('sim-results').style.display = 'block';
}

// ==========================================
// ALERTAS INTELIGENTES
// ==========================================
function checkAlerts() {
    const alertsBar = document.getElementById('alerts-bar');
    const alerts = generateAlerts();
    if (alerts.length > 0) {
        alertsBar.style.display = 'flex';
        alertsBar.innerHTML = `⚠️ <strong>${alerts.length} alerta(s)</strong> requieren tu atención`;
    } else {
        alertsBar.style.display = 'none';
    }
}

function generateAlerts() {
    // Usar caché para alertas (se recalcula cada 30s o al cambiar datos)
    const cacheKey = 'stats_alerts';
    const cached = AppCache.get(cacheKey);
    if (cached && cached.productCount === products.length && cached.insumoCount === insumos.length) {
        return cached.alerts;
    }

    const alerts = [];
    const thirtyDaysAgo = new Date(Date.now() - 30*24*60*60*1000).toISOString();

    // Pre-calcular ventas por producto una sola vez
    const salesByProduct = new Map();
    activeSales().forEach(s => {
        if (!salesByProduct.has(s.productId)) salesByProduct.set(s.productId, []);
        salesByProduct.get(s.productId).push(s);
    });

    products.forEach(p => {
        if (p.quantity === 0) {
            alerts.push({ type: 'danger', title: `Sin stock: ${p.name}`, msg: 'Este producto se agotó. Reabastece pronto.' });
        } else if (p.quantity <= (p.minStock || 5)) {
            alerts.push({ type: 'warning', title: `Stock bajo: ${p.name}`, msg: `Solo quedan ${p.quantity} unidades (mínimo: ${p.minStock || 5}).` });
        }

        const margin = ((p.price - p.cost) / p.cost) * 100;
        if (margin < 10 && margin >= 0) {
            alerts.push({ type: 'info', title: `Margen bajo: ${p.name}`, msg: `Solo ${margin.toFixed(1)}% de margen. Considera aumentar el precio.` });
        } else if (margin < 0) {
            alerts.push({ type: 'danger', title: `Vendiendo a pérdida: ${p.name}`, msg: `El precio es menor al costo. ¡Estás perdiendo dinero!` });
        }

        // Productos sin movimiento - usar mapa pre-calculado
        const productSales = salesByProduct.get(p.id);
        if (!productSales && new Date(p.createdAt) < new Date(thirtyDaysAgo)) {
            alerts.push({ type: 'info', title: `Sin movimiento: ${p.name}`, msg: 'No se ha vendido en los últimos 30 días.' });
        }
    });

    // Alertas de insumos bajos
    insumos.forEach(i => {
        if (i.minStock && i.currentStock <= i.minStock) {
            if (i.currentStock === 0) {
                alerts.push({ type: 'danger', title: `Sin insumo: ${i.name}`, msg: `Se agotó. No podrás preparar productos que lo usen.` });
            } else {
                alerts.push({ type: 'warning', title: `Insumo bajo: ${i.name}`, msg: `Quedan ${i.currentStock} ${i.unit} (mínimo: ${i.minStock}).` });
            }
        }
    });

    // Cachear alertas por 30 segundos
    AppCache.set(cacheKey, { alerts, productCount: products.length, insumoCount: insumos.length }, 30000);
    return alerts;
}

function renderAlerts() {
    const grid = document.getElementById('alerts-grid');
    const empty = document.getElementById('empty-alerts');
    const alerts = generateAlerts();
    if (alerts.length === 0) { grid.innerHTML = ''; empty.style.display = 'block'; return; }
    empty.style.display = 'none';
    grid.innerHTML = alerts.map(a => `
        <div class="alert-card ${a.type}">
            <h4>${a.title}</h4>
            <p>${a.msg}</p>
        </div>
    `).join('');
}


// ==========================================
// REPORTES
// ==========================================
// Reportes por periodo (Hoy, Ayer, 7 días, Este mes, Mes anterior) con TODAS las ventas del
// periodo, no solo las 200 cargadas. Las anuladas no cuentan.
let reportPeriod = 'month';
let reportRenderSeq = 0;
let lastReportData = null;
function renderReports(fetchFull) {
    ensureReportPeriodBar();
    const seq = ++reportRenderSeq;
    if (!window.GP || !GP.data) { renderReportTables(activeSales()); return; }
    const b = GP.data.periodBounds(reportPeriod) || GP.data.periodBounds('month');
    const known = GP.data.peekRange(b.start, b.end);
    if (known) { renderReportTables(activeSales(known), b, false); return; }
    // Con muchas ventas no todo está en memoria: mostrar lo cargado y traer el periodo completo
    // solo cuando el usuario elige el periodo (cada lectura cuenta en el plan gratis de Firebase).
    const quick = activeSales().filter(s => s.date >= b.start && s.date < b.end);
    renderReportTables(quick, b, fetchFull ? 'loading' : 'partial');
    if (!fetchFull) return;
    GP.data.rangeSales(b.start, b.end).then(list => {
        if (seq !== reportRenderSeq) return;
        renderReportTables(activeSales(list), b, false);
    }).catch(err => {
        console.warn('Reportes: no se pudo completar el periodo', err);
        const note = document.getElementById('report-note');
        if (note) note.innerHTML = '⚠️ No se pudieron cargar todas las ventas del periodo (revisa la conexión). Se muestran las recientes. <button type="button" class="btn btn-sm btn-outline" onclick="renderReports(true)">Reintentar</button>';
    });
}

function ensureReportPeriodBar() {
    const page = document.getElementById('page-reports');
    if (!page || document.getElementById('report-period-bar') || !window.GP) return;
    const header = page.querySelector('.page-header');
    const wrap = document.createElement('div');
    const opts = [['today', 'Hoy'], ['yesterday', 'Ayer'], ['week', '7 días'], ['month', 'Este mes'], ['lastmonth', 'Mes anterior']];
    wrap.innerHTML = `<div class="gp-period" id="report-period-bar">${opts.map(([k, l]) => `<button type="button" data-p="${k}" class="${k === reportPeriod ? 'gp-on' : ''}">${l}</button>`).join('')}<button type="button" data-p="wa" title="Enviar el resumen de hoy por WhatsApp">📲 Resumen de hoy</button></div><div class="gp-summary" id="report-summary"></div><div class="gp-note" id="report-note"></div>`;
    header.insertAdjacentElement('afterend', wrap);
    wrap.querySelector('#report-period-bar').addEventListener('click', e => {
        const b = e.target.closest('button[data-p]');
        if (!b) return;
        if (b.dataset.p === 'wa') { GP.whatsappDaySummary(); return; }
        reportPeriod = b.dataset.p;
        wrap.querySelectorAll('#report-period-bar button[data-p]').forEach(x => x.classList.toggle('gp-on', x.dataset.p === reportPeriod));
        renderReports(true); // el usuario eligió el periodo: traerlo completo
    });
}

function renderReportTables(list, bounds, loading) {
    lastReportData = { list, bounds };
    renderReportSummary(list, bounds, loading);
    renderTopProductsReport(list);
    renderCategoryReport(list);
    renderMonthlyReport(list);
    renderEmployeeReport(list);
}

function renderReportSummary(list, bounds, loading) {
    const box = document.getElementById('report-summary');
    if (!box || !window.GP) return;
    const r = GP.data.summarize(list);
    const peak = Object.entries(r.byHour).sort((a, b) => b[1] - a[1])[0];
    const card = (label, value) => `<div class="gp-card"><small>${label}</small><b>${value}</b></div>`;
    box.innerHTML = card('Ventas', formatCurrency(r.total))
        + card('Ganancia estimada', formatCurrency(r.profit))
        + card('Unidades vendidas', r.units.toLocaleString('es-CO'))
        + Object.entries(r.byMethod).sort((a, b) => b[1] - a[1]).map(([m, v]) => card(esc(m), formatCurrency(v))).join('')
        + (peak ? card('Hora más fuerte', `${String(peak[0]).padStart(2, '0')}:00 – ${String((+peak[0] + 1) % 24).padStart(2, '0')}:00`) : '')
        + (r.voided ? card('Anuladas (no cuentan)', r.voided) : '');
    const note = document.getElementById('report-note');
    if (!note) return;
    if (loading === 'partial') note.innerHTML = `Periodo: ${bounds.label}. Se muestran las ventas recientes cargadas. <button type="button" class="btn btn-sm btn-outline" onclick="renderReports(true)">📥 Cargar todas las ventas del periodo</button>`;
    else note.textContent = loading ? '⏳ Completando las ventas del periodo…' : (bounds ? `Periodo: ${bounds.label}. Incluye todas las ventas del periodo; las anuladas no cuentan.` : '');
}

function renderTopProductsReport(list = activeSales()) {
    const tbody = document.getElementById('report-top-products');

    // Pre-calcular ventas por producto en un solo pass
    const productSalesMap = new Map();
    list.forEach(s => {
        if (!productSalesMap.has(s.productId)) {
            productSalesMap.set(s.productId, { sold: 0, totalProfit: 0 });
        }
        const entry = productSalesMap.get(s.productId);
        entry.sold += s.quantity;
        entry.totalProfit += s.profit;
    });

    const productStats = products.map(p => {
        const salesData = productSalesMap.get(p.id) || { sold: 0, totalProfit: 0 };
        const margin = p.cost > 0 ? ((p.price - p.cost) / p.cost * 100).toFixed(1) : '—';
        return { name: p.name, margin, profitUnit: p.price - p.cost, sold: salesData.sold, totalProfit: salesData.totalProfit };
    });

    const sorted = productStats.sort((a,b) => b.totalProfit - a.totalProfit).slice(0,10);
    tbody.innerHTML = sorted.map((p, i) => `<tr>
        <td>${i+1}</td>
        <td><strong>${esc(p.name)}</strong></td>
        <td>${p.margin}%</td>
        <td>${formatCurrency(p.profitUnit)}</td>
        <td>${p.sold}</td>
        <td class="profit-positive">${formatCurrency(p.totalProfit)}</td>
    </tr>`).join('') || '<tr><td colspan="6" style="text-align:center;color:var(--text-light);">No hay datos</td></tr>';
}

function renderCategoryReport(list = activeSales()) {
    const tbody = document.getElementById('report-categories');
    const cats = {};
    products.forEach(p => {
        if (!cats[p.category]) cats[p.category] = { count: 0, investment: 0, sales: 0, profit: 0 };
        cats[p.category].count++;
        cats[p.category].investment += p.cost * p.quantity;
    });
    list.forEach(s => {
        const product = productsIndex.get(s.productId);
        const cat = product ? product.category : 'Otro';
        if (!cats[cat]) cats[cat] = { count: 0, investment: 0, sales: 0, profit: 0 };
        cats[cat].sales += s.total;
        cats[cat].profit += s.profit;
    });
    const entries = Object.entries(cats).sort((a,b) => b[1].profit - a[1].profit);
    tbody.innerHTML = entries.map(([cat, d]) => {
        const avgMargin = d.sales > 0 ? ((d.profit / (d.sales - d.profit)) * 100).toFixed(1) : '0';
        return `<tr>
            <td><strong>${esc(cat)}</strong></td>
            <td>${d.count}</td>
            <td>${formatCurrency(d.investment)}</td>
            <td>${formatCurrency(d.sales)}</td>
            <td class="profit-positive">${formatCurrency(d.profit)}</td>
            <td>${avgMargin}%</td>
        </tr>`;
    }).join('') || '<tr><td colspan="6" style="text-align:center;">No hay datos</td></tr>';
}


function renderMonthlyReport(list = activeSales()) {
    const tbody = document.getElementById('report-monthly');
    const months = {};
    list.forEach(s => {
        if (!s.date) return;
        const month = localDateStr(s.date).slice(0,7);
        if (!months[month]) months[month] = { count: 0, revenue: 0, costs: 0, profit: 0 };
        months[month].count += Number(s.quantity) || 0;
        months[month].revenue += Number(s.total) || 0;
        months[month].costs += (Number(s.cost) || 0) * (Number(s.quantity) || 0);
        months[month].profit += Number(s.profit) || 0;
    });
    const entries = Object.entries(months).sort((a,b) => b[0].localeCompare(a[0]));
    tbody.innerHTML = entries.map(([month, d]) => {
        const [yy, mm] = month.split('-').map(Number);
        const label = new Date(yy, mm - 1, 1).toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
        return `<tr>
            <td>${label}</td>
            <td>${d.count}</td>
            <td>${formatCurrency(d.revenue)}</td>
            <td>${formatCurrency(d.costs)}</td>
            <td class="profit-positive">${formatCurrency(d.profit)}</td>
        </tr>`;
    }).join('') || '<tr><td colspan="5" style="text-align:center;">No hay ventas</td></tr>';
}

// ==========================================
// REPORTE POR EMPLEADO
// ==========================================
function renderEmployeeReport(list = activeSales()) {
    const tbody = document.getElementById('report-employees');
    if (!tbody) return;

    const empSales = {};
    list.forEach(s => {
        const emp = s.soldBy || 'Dueño';
        if (!empSales[emp]) empSales[emp] = { count: 0, revenue: 0, profit: 0 };
        empSales[emp].count += s.quantity;
        empSales[emp].revenue += s.total;
        empSales[emp].profit += s.profit;
    });

    const sorted = Object.entries(empSales).sort((a, b) => b[1].revenue - a[1].revenue);
    tbody.innerHTML = sorted.map(([emp, d]) => `<tr>
        <td><strong>${esc(emp)}</strong></td>
        <td>${d.count}</td>
        <td>${formatCurrency(d.revenue)}</td>
        <td class="profit-positive">${formatCurrency(d.profit)}</td>
    </tr>`).join('') || '<tr><td colspan="4" style="text-align:center;">No hay datos</td></tr>';
}

// ==========================================
// HISTORIAL
// ==========================================
function addHistory(type, message) {
    const item = { id: generateId(), type, message, date: new Date().toISOString() };
    history.unshift(item);
    if (history.length > 200) history = history.slice(0, 200);
    saveHistoryItem(item);
    renderHistory();
}

function renderHistory() {
    const list = document.getElementById('history-list');
    const empty = document.getElementById('empty-history');
    if (history.length === 0) { list.innerHTML = ''; empty.style.display = 'block'; return; }
    empty.style.display = 'none';
    list.innerHTML = history.slice(0, 50).map(h => {
        const time = new Date(h.date).toLocaleString('es-MX', {day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
        const badge = { sale: 'badge-sale', add: 'badge-add', edit: 'badge-edit', delete: 'badge-delete' }[h.type] || 'badge-add';
        const label = { sale: 'VENTA', add: 'NUEVO', edit: 'EDICIÓN', delete: 'BORRADO' }[h.type] || 'ACCIÓN';
        return `<div class="history-item">
            <span class="action"><span class="history-badge ${badge}">${label}</span>${esc(h.message)}</span>
            <span class="time">${time}</span>
        </div>`;
    }).join('');
}

function clearHistory() {
    history = [];
    clearHistoryFromDB();
    renderHistory();
    showToast('Historial limpiado', 'info');
}


// ==========================================
// EXPORT / IMPORT
// ==========================================
function exportCSV() {
    const headers = ['Nombre','Categoría','Stock','Costo','Precio','Margen%','Proveedor','StockMínimo'];
    const rows = products.map(p => [p.name,p.category,p.quantity,p.cost,p.price,p.margin,p.supplier||'',p.minStock||5]);
    downloadCSV([headers,...rows], 'inventario.csv');
    showToast('Inventario exportado', 'success');
}

async function exportSalesCSV() {
    const headers = ['Fecha','Hora','Producto','Cantidad','Precio','Total','Ganancia','Método','Cliente','Vendió','Estado'];
    let list = sales, name = 'ventas.csv';
    if (window.GP && GP.data) {
        const from = (document.getElementById('sales-date-from') || {}).value;
        const to = (document.getElementById('sales-date-to') || {}).value;
        let b;
        if (from || to) {
            const f0 = from ? new Date(from + 'T00:00:00') : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
            const t0 = to ? new Date(to + 'T00:00:00') : new Date();
            b = { start: GP.data.dayStart(f0), end: GP.data.dayStart(new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() + 1)) };
        } else b = null; // sin filtro: las ventas recientes ya cargadas (sin lecturas extra)
        if (b) try {
            showToast('Preparando el archivo…', 'info');
            list = await GP.data.rangeSales(b.start, b.end);
            name = `ventas-${localDateStr(b.start)}-a-${localDateStr(new Date(new Date(b.end).getTime() - 1))}.csv`;
        } catch (e) { console.warn(e); }
    }
    const rows = [...list].sort((a, b) => String(a.date).localeCompare(String(b.date))).map(s => {
        const d = new Date(s.date);
        return [localDateStr(s.date), isNaN(d) ? '' : d.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }), s.productName, s.quantity, s.price, s.total, s.profit, s.method, s.client || '', s.soldBy || '', s.voided ? 'Anulada' : 'OK'];
    });
    downloadCSV([headers, ...rows], name);
    showToast(`Ventas exportadas (${rows.length})`, 'success');
}

function exportReport() {
    const lines = ['=== REPORTE DE NEGOCIO ===', ''];
    const rep = lastReportData && lastReportData.list ? lastReportData.list : activeSales();
    lines.push(`Fecha: ${new Date().toLocaleDateString('es-CO')}`);
    if (lastReportData && lastReportData.bounds) lines.push(`Periodo: ${lastReportData.bounds.label}`);
    lines.push(`Productos: ${products.length}`);
    lines.push(`Inversión Total: ${formatCurrency(products.reduce((s,p)=>s+p.cost*p.quantity,0))}`);
    lines.push(`Ventas (ítems): ${rep.length}`);
    lines.push(`Ingresos: ${formatCurrency(rep.reduce((s,v)=>s+(Number(v.total)||0),0))}`);
    lines.push(`Ganancias: ${formatCurrency(rep.reduce((s,v)=>s+(Number(v.profit)||0),0))}`);
    lines.push('');
    lines.push('--- Productos ---');
    products.forEach(p => lines.push(`${p.name} | Stock:${p.quantity} | Costo:${p.cost} | Precio:${p.price}`));
    const blob = new Blob([lines.join('\n')], {type:'text/plain'});
    downloadBlob(blob, 'reporte-negocio.txt');
    showToast('Reporte exportado', 'success');
}

function importCSV(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(ev) {
        const lines = ev.target.result.replace(/^\ufeff/, '').split(/\r?\n/).filter(l => l.trim());
        if (lines.length < 2) { showToast('Archivo vacío o inválido', 'error'); return; }
        let imported = 0;
        for (let i = 1; i < lines.length; i++) {
            const cols = lines[i].split(',').map(c => c.trim().replace(/^"|"$/g,''));
            if (cols.length >= 4) {
                const product = {
                    id: generateId(), name: cols[0], category: cols[1] || 'Otro',
                    quantity: parseInt(cols[2])||0, cost: parseFloat(cols[3])||0,
                    price: parseFloat(cols[4]) || calculateSuggestedPrice(parseFloat(cols[3])||0, 30),
                    margin: parseFloat(cols[5])||30, supplier: cols[6]||'', minStock: parseInt(cols[7])||5,
                    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
                };
                products.push(product);
                saveProduct(product);
                imported++;
            }
        }
        renderAll();
        addHistory('add', `Importados ${imported} productos desde CSV`);
        showToast(`${imported} productos importados`, 'success');
    };
    reader.readAsText(file);
    e.target.value = '';
}

function downloadCSV(rows, filename) {
    const csv = rows.map(r => r.map(v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], {type:'text/csv;charset=utf-8'});
    downloadBlob(blob, filename);
}

function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
}


// ==========================================
// SETTINGS
// ==========================================
function initSettings() {
    document.getElementById('btn-save-settings').addEventListener('click', saveSettingsForm);
    document.getElementById('btn-clear-all').addEventListener('click', clearAllData);
    fillSettingsForm();
}

function saveSettingsForm() {
    settings.businessName = document.getElementById('setting-business-name').value || 'Mi Negocio';
    settings.currency = document.getElementById('setting-currency').value;
    settings.defaultTax = parseFloat(document.getElementById('setting-default-tax').value) || 19;
    settings.defaultMargin = parseFloat(document.getElementById('setting-default-margin').value) || 30;
    const goal = parseFloat(document.getElementById('setting-monthly-goal').value);
    settings.monthlyGoal = isNaN(goal) ? 0 : goal;
    saveSettings();
    applyCurrencyEverywhere();
    showToast('Ajustes guardados', 'success');
}

function applyCurrencyEverywhere() {
    renderAll();
    renderGoalProgress();
}

function clearAllData() {
    if (confirm('⚠️ ¿BORRAR TODOS los datos? Esta acción NO se puede deshacer.')) {
        if (confirm('¿Estás REALMENTE seguro?')) {
            products = []; sales = []; history = []; clients = []; suppliers = []; expenses = [];
            AppCache.clear(); // Limpiar todo el caché
            rebuildProductsIndex();
            clearAllDataFromDB();
            renderAll(); renderHistory(); renderClients(); renderSuppliers(); renderExpenses();
            showToast('Todos los datos han sido borrados', 'warning');
        }
    }
}

function fillSettingsForm() {
    const el = (id) => document.getElementById(id);
    if (el('setting-business-name')) el('setting-business-name').value = settings.businessName;
    if (el('setting-currency')) el('setting-currency').value = settings.currency;
    if (el('setting-default-tax')) el('setting-default-tax').value = settings.defaultTax;
    if (el('setting-default-margin')) el('setting-default-margin').value = settings.defaultMargin;
    if (el('setting-monthly-goal')) el('setting-monthly-goal').value = settings.monthlyGoal || '';
    if (el('profit-margin')) el('profit-margin').value = settings.defaultMargin;
}


// ==========================================
// BACKUP Y RESTAURACIÓN
// ==========================================
function initBackup() {
    document.getElementById('btn-backup').addEventListener('click', createBackup);
    document.getElementById('btn-restore').addEventListener('click', () => {
        document.getElementById('file-restore').click();
    });
    document.getElementById('file-restore').addEventListener('change', restoreBackup);
}

const BACKUP_COLLECTIONS = ['products', 'sales', 'history', 'clients', 'suppliers', 'expenses', 'insumos', 'recipes', 'mesas', 'employees', 'debts', 'appointments', 'deliveryOrders', 'cashCloses', 'cashOpenings'];
// Colecciones que crecen con cada venta: solo los registros más recientes (para no gastar miles de lecturas)
const BACKUP_CAPS = { history: 500, deliveryOrders: 1000, cashOpenings: 1000 };
// Al restaurar solo se escriben estas (nunca el estado interno de la caja ni empleados/PIN)
const RESTORE_COLLECTIONS = ['products', 'sales', 'history', 'clients', 'suppliers', 'expenses', 'insumos', 'recipes', 'mesas', 'debts', 'appointments'];

// Antes la copia guardaba solo lo que había en memoria (200 ventas, sin mesas, fiados, citas...).
// Ahora descarga cada colección completa, por páginas.
async function createBackup() {
    const btn = document.getElementById('btn-backup');
    if (btn && btn.disabled) return;
    if (salesLoadInfo && !salesLoadInfo.full && !confirm('La copia completa descarga TODAS tus ventas. Con muchas ventas puede tardar unos minutos y gastar datos. ¿Continuar?')) return;
    setButtonLoading(btn, true);
    try {
        const backup = { version: '6.0-firebase', date: new Date().toISOString(), businessName: settings.businessName, settings };
        for (const col of BACKUP_COLLECTIONS) {
            if (btn) btn.textContent = `⏳ ${col}...`;
            const rows = [];
            let last = null;
            const cap = BACKUP_CAPS[col] || Infinity;
            for (let page = 0; page < 200 && rows.length < cap; page++) {
                // Las acotadas, de la más reciente a la más antigua (los ids llevan la fecha)
                let q = userCollection(col).orderBy(firebase.firestore.FieldPath.documentId(), cap < Infinity ? 'desc' : 'asc').limit(500);
                if (last) q = q.startAfter(last);
                const snap = await q.get();
                snap.docs.forEach(d => rows.push({ id: d.id, ...d.data() }));
                if (snap.size < 500) break;
                last = snap.docs[snap.docs.length - 1];
            }
            backup[col] = rows;
        }
        const blob = new Blob([JSON.stringify(backup, null, 2)], {type:'application/json'});
        downloadBlob(blob, `backup-${String(settings.businessName || 'negocio').replace(/\s+/g,'-')}-${localDateStr(new Date())}.json`);
        try { localStorage.setItem('gp_last_backup_' + (currentUser ? currentUser.uid : ''), new Date().toISOString()); } catch (e) {}
        updateLastBackupLabel();
        showToast(`Copia completa descargada (${(backup.sales || []).length} ventas)`, 'success');
    } catch (err) {
        console.error('Backup error:', err);
        showToast('No se pudo crear la copia. Revisa la conexión e intenta de nuevo.', 'error');
    } finally {
        setButtonLoading(btn, false);
    }
}

function updateLastBackupLabel() {
    const el = document.getElementById('last-backup');
    if (!el) return;
    let v = null;
    try { v = localStorage.getItem('gp_last_backup_' + (currentUser ? currentUser.uid : '')); } catch (e) {}
    if (v) el.textContent = new Date(v).toLocaleString('es-CO', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function restoreBackup(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async function(ev) {
        try {
            const data = JSON.parse(ev.target.result);
            if (!data.products || !Array.isArray(data.products)) {
                showToast('Archivo de backup inválido', 'error'); return;
            }
            const counts = RESTORE_COLLECTIONS.filter(c => Array.isArray(data[c]) && data[c].length).map(c => `${data[c].length} ${c}`).join(', ');
            if (confirm(`¿Restaurar la copia del ${new Date(data.date).toLocaleString('es-CO')}?\n\nSe escribirán: ${counts || 'sin datos'}.\nLos registros de la copia reemplazan a los que tengan el mismo código; lo que creaste después de la copia SE CONSERVA (no se borra nada).`)) {
                showAppLoading(true);
                try {
                    // Antes se borraba TODO primero (incluidas ventas, mesas y pedidos) y luego se
                    // escribía solo una parte. Ahora solo se escribe, por lotes.
                    for (const col of RESTORE_COLLECTIONS) {
                        const rows = Array.isArray(data[col]) ? data[col].filter(r => r && r.id) : [];
                        for (let i = 0; i < rows.length; i += 400) {
                            const batch = db.batch();
                            rows.slice(i, i + 400).forEach(r => batch.set(userCollection(col).doc(String(r.id)), r));
                            await batch.commit();
                        }
                    }
                    if (data.settings) {
                        const { plan, businessType, registeredAt, ...rest } = data.settings; // el plan y tipo los maneja el administrador
                        settings = { ...settings, ...rest };
                        await saveSettings();
                    }
                    addHistory('add', 'Datos restaurados desde copia de seguridad');
                    showToast('Copia restaurada. Recargando…', 'success');
                    setTimeout(() => window.location.reload(), 1200);
                } catch (err) {
                    console.error('Restore error:', err);
                    showToast('La restauración no terminó (revisa la conexión). No se borró nada; puedes intentarlo de nuevo.', 'error');
                } finally {
                    showAppLoading(false);
                }
            }
        } catch(err) {
            showToast('Error al leer el archivo', 'error');
            showAppLoading(false);
        }
    };
    reader.readAsText(file);
    e.target.value = '';
}


// ==========================================
// PUNTO DE EQUILIBRIO
// ==========================================
function calcBreakEven() {
    const fixedCosts = parseFloat(document.getElementById('be-fixed').value) || 0;
    const price = parseFloat(document.getElementById('be-price').value) || 0;
    const varCost = parseFloat(document.getElementById('be-varcost').value) || 0;
    const results = document.getElementById('be-results');

    const contribution = price - varCost;
    if (contribution <= 0) {
        results.style.display = 'block';
        document.getElementById('be-units').textContent = '⚠️ Imposible';
        document.getElementById('be-revenue').textContent = 'El precio debe ser mayor al costo variable';
        document.getElementById('be-daily').textContent = '-';
        return;
    }
    const units = Math.ceil(fixedCosts / contribution);
    const revenue = units * price;
    const daily = Math.ceil(units / 30);

    document.getElementById('be-units').textContent = units.toLocaleString('es-CO') + ' unidades';
    document.getElementById('be-revenue').textContent = formatCurrency(revenue);
    document.getElementById('be-daily').textContent = '~' + daily.toLocaleString('es-CO') + ' por día (mes de 30 días)';
    results.style.display = 'block';
}

// ==========================================
// ==========================================
// CIERRE DE CAJA DIARIO
// Reglas: solo datos del dia actual, nunca acumula, historial permanente
// ==========================================
function getDailyData(dateStr) {
    const daySales = (sales || []).filter(s => s && s.date && localDateStr(s.date) === dateStr);
    let totalVentas = 0, totalGanancia = 0, totalUnidades = 0;
    const metodos = { Efectivo: 0, Tarjeta: 0, Transferencia: 0 };
    daySales.forEach(s => { totalVentas += (s.total||0); totalGanancia += (s.profit||0); totalUnidades += (s.quantity||0); metodos[s.method||'Efectivo'] = (metodos[s.method||'Efectivo']||0) + (s.total||0); });
    const dayExp = (typeof expenses !== 'undefined' ? expenses : []).filter(e => e && e.date && localDateStr(e.date) === dateStr);
    const totalGastos = dayExp.reduce((sum, e) => sum + (e.amount||0), 0);
    const pm = {}; daySales.forEach(s => { const n = s.productName||'?'; pm[n] = (pm[n]||0) + (s.quantity||0); });
    const top5 = Object.entries(pm).sort((a,b) => b[1]-a[1]).slice(0,5);
    return { ventas: daySales.length, totalVentas, totalGanancia, totalUnidades, metodos, totalGastos, top5 };
}

function initCashClose(){ if(document.getElementById('page-cashclose')?.classList.contains('active'))CashUI.refresh(); }
function renderCashClose(){ CashUI.refresh(); }

// ==========================================
// METAS DE VENTAS MENSUALES
// ==========================================
function renderGoalProgress() {
    const container = document.getElementById('goal-progress-card');
    if (!container) return;
    const goal = settings.monthlyGoal || 0;
    if (goal <= 0) { container.style.display = 'none'; return; }
    container.style.display = 'block';
    const thisMonth = localDateStr(new Date()).slice(0, 7);

    const title = container.querySelector('h3');
    if (title) {
        const mes = new Date().toLocaleDateString('es-CO', { month: 'long' });
        title.textContent = '🎯 Meta de Ventas de ' + mes.charAt(0).toUpperCase() + mes.slice(1);
    }

    // Ventas del mes: completas si ya se calcularon (refreshPeriodTotals), si no, las cargadas
    const loadedMonth = activeSales().filter(s => localDateStr(s.date).startsWith(thisMonth)).reduce((sum, s) => sum + (Number(s.total) || 0), 0);
    const monthSales = accurateMonthSales != null ? accurateMonthSales : loadedMonth;

    const pct = Math.min(100, (monthSales / goal) * 100);

    setText('goal-current', formatCurrency(monthSales));
    setText('goal-target', formatCurrency(goal));
    setText('goal-pct', pct.toFixed(1) + '%');
    const bar = document.getElementById('goal-bar');
    if (bar) {
        bar.style.width = pct + '%';
        bar.style.background = pct >= 100 ? 'var(--success)' : pct >= 50 ? 'var(--primary)' : 'var(--warning)';
    }
    const msg = document.getElementById('goal-message');
    if (msg) {
        const falta = goal - monthSales;
        msg.textContent = pct >= 100
            ? '🎉 ¡Felicidades! Alcanzaste tu meta del mes.'
            : `Te faltan ${formatCurrency(falta)} para tu meta.`;
        if (accurateMonthSales == null && window.GP && GP.data && !GP.data.loadedInfo().full) {
            msg.textContent += ' (calculado con las ventas recientes; toca "ver mes completo" en Ventas mes)';
        }
    }
}

// ==========================================
// MÓDULO DE CLIENTES
// ==========================================
function initClients() {
    document.getElementById('client-form').addEventListener('submit', handleClientSubmit);
    document.getElementById('btn-cancel-client').addEventListener('click', cancelClientEdit);
    // Debounce en búsqueda de clientes
    const debouncedRenderClients = debounce(renderClients, 250);
    document.getElementById('client-search').addEventListener('input', debouncedRenderClients);
}

function handleClientSubmit(e) {
    e.preventDefault();
    const name = document.getElementById('client-name').value.trim();
    const phone = document.getElementById('client-phone').value.trim();
    const email = document.getElementById('client-email').value.trim();
    const notes = document.getElementById('client-notes').value.trim();
    if (!name) { showToast('El nombre es obligatorio', 'error'); return; }

    if (editingClientId) {
        const idx = clients.findIndex(c => c.id === editingClientId);
        clients[idx] = { ...clients[idx], name, phone, email, notes };
        saveClient(clients[idx]);
        showToast('Cliente actualizado', 'success');
        cancelClientEdit();
    } else {
        const client = { id: generateId(), name, phone, email, notes, createdAt: new Date().toISOString() };
        clients.push(client);
        saveClient(client);
        showToast(`Cliente "${name}" agregado`, 'success');
    }
    renderClients();
    e.target.reset();
}

function editClient(id) {
    const c = clients.find(x => x.id === id);
    if (!c) return;
    editingClientId = id;
    document.getElementById('client-name').value = c.name;
    document.getElementById('client-phone').value = c.phone || '';
    document.getElementById('client-email').value = c.email || '';
    document.getElementById('client-notes').value = c.notes || '';
    document.getElementById('btn-client-submit').textContent = 'Actualizar Cliente';
    document.getElementById('btn-cancel-client').style.display = 'inline-block';
    document.getElementById('client-form').scrollIntoView({ behavior: 'smooth' });
}

function cancelClientEdit() {
    editingClientId = null;
    document.getElementById('client-form').reset();
    document.getElementById('btn-client-submit').textContent = 'Agregar Cliente';
    document.getElementById('btn-cancel-client').style.display = 'none';
}

function deleteClient(id) {
    const c = clients.find(x => x.id === id);
    if (!c) return;
    const deleted = { ...c };
    clients = clients.filter(x => x.id !== id);
    deleteClientFromDB(id);
    renderClients();
    showUndoToast(`Cliente "${c.name}" eliminado`, () => {
        clients.push(deleted);
        saveClient(deleted);
        renderClients();
    });
}


function renderClients() {
    const tbody = document.getElementById('clients-body');
    const empty = document.getElementById('empty-clients');
    if (!tbody) return;
    const search = (document.getElementById('client-search').value || '').toLowerCase().trim();
    let list = [...clients];
    if (search) list = list.filter(c => c.name.toLowerCase().includes(search) || (c.phone||'').includes(search));

    if (list.length === 0) { tbody.innerHTML = ''; empty.style.display = 'block'; return; }
    empty.style.display = 'none';

    // Pre-calcular ventas por cliente en un solo pass
    const salesByClient = new Map();
    activeSales().forEach(s => {
        const clientName = (s.client || '').toLowerCase();
        if (!clientName) return;
        if (!salesByClient.has(clientName)) salesByClient.set(clientName, { count: 0, total: 0 });
        const entry = salesByClient.get(clientName);
        entry.count++;
        entry.total += s.total;
    });

    tbody.innerHTML = list.map(c => {
        const clientData = salesByClient.get(c.name.toLowerCase()) || { count: 0, total: 0 };
        return `<tr>
            <td><strong>${esc(c.name)}</strong></td>
            <td>${esc(c.phone || '-')}</td>
            <td>${esc(c.email || '-')}</td>
            <td>${clientData.count}</td>
            <td class="profit-positive">${formatCurrency(clientData.total)}</td>
            <td>
                <button class="action-btn" onclick="editClient('${c.id}')" title="Editar">✏️</button>
                <button class="action-btn" onclick="deleteClient('${c.id}')" title="Eliminar">🗑️</button>
            </td>
        </tr>`;
    }).join('');

    const dl = document.getElementById('clients-datalist');
    if (dl) dl.innerHTML = clients.map(c => `<option value="${esc(c.name)}">`).join('');
}

// ==========================================
// MÓDULO DE PROVEEDORES
// ==========================================
function initSuppliers() {
    document.getElementById('supplier-form').addEventListener('submit', handleSupplierSubmit);
    document.getElementById('btn-cancel-supplier').addEventListener('click', cancelSupplierEdit);
    // Debounce en búsqueda de proveedores
    const debouncedRenderSuppliers = debounce(renderSuppliers, 250);
    document.getElementById('supplier-search').addEventListener('input', debouncedRenderSuppliers);
}

function handleSupplierSubmit(e) {
    e.preventDefault();
    const name = document.getElementById('supplier-name').value.trim();
    const contact = document.getElementById('supplier-contact').value.trim();
    const phone = document.getElementById('supplier-phone').value.trim();
    const products_ = document.getElementById('supplier-products').value.trim();
    if (!name) { showToast('El nombre es obligatorio', 'error'); return; }

    if (editingSupplierId) {
        const idx = suppliers.findIndex(s => s.id === editingSupplierId);
        suppliers[idx] = { ...suppliers[idx], name, contact, phone, products: products_ };
        saveSupplier(suppliers[idx]);
        showToast('Proveedor actualizado', 'success');
        cancelSupplierEdit();
    } else {
        const supplier = { id: generateId(), name, contact, phone, products: products_, createdAt: new Date().toISOString() };
        suppliers.push(supplier);
        saveSupplier(supplier);
        showToast(`Proveedor "${name}" agregado`, 'success');
    }
    renderSuppliers();
    e.target.reset();
}


function editSupplier(id) {
    const s = suppliers.find(x => x.id === id);
    if (!s) return;
    editingSupplierId = id;
    document.getElementById('supplier-name').value = s.name;
    document.getElementById('supplier-contact').value = s.contact || '';
    document.getElementById('supplier-phone').value = s.phone || '';
    document.getElementById('supplier-products').value = s.products || '';
    document.getElementById('btn-supplier-submit').textContent = 'Actualizar Proveedor';
    document.getElementById('btn-cancel-supplier').style.display = 'inline-block';
    document.getElementById('supplier-form').scrollIntoView({ behavior: 'smooth' });
}

function cancelSupplierEdit() {
    editingSupplierId = null;
    document.getElementById('supplier-form').reset();
    document.getElementById('btn-supplier-submit').textContent = 'Agregar Proveedor';
    document.getElementById('btn-cancel-supplier').style.display = 'none';
}

function deleteSupplier(id) {
    const s = suppliers.find(x => x.id === id);
    if (!s) return;
    const deleted = { ...s };
    suppliers = suppliers.filter(x => x.id !== id);
    deleteSupplierFromDB(id);
    renderSuppliers();
    showUndoToast(`Proveedor "${s.name}" eliminado`, () => {
        suppliers.push(deleted);
        saveSupplier(deleted);
        renderSuppliers();
    });
}

function renderSuppliers() {
    const tbody = document.getElementById('suppliers-body');
    const empty = document.getElementById('empty-suppliers');
    if (!tbody) return;
    const search = (document.getElementById('supplier-search').value || '').toLowerCase().trim();
    let list = [...suppliers];
    if (search) list = list.filter(s => s.name.toLowerCase().includes(search) || (s.products||'').toLowerCase().includes(search));

    if (list.length === 0) { tbody.innerHTML = ''; empty.style.display = 'block'; return; }
    empty.style.display = 'none';

    tbody.innerHTML = list.map(s => `<tr>
        <td><strong>${esc(s.name)}</strong></td>
        <td>${esc(s.contact || '-')}</td>
        <td>${esc(s.phone || '-')}</td>
        <td>${esc(s.products || '-')}</td>
        <td>
            <button class="action-btn" onclick="editSupplier('${s.id}')" title="Editar">✏️</button>
            <button class="action-btn" onclick="deleteSupplier('${s.id}')" title="Eliminar">🗑️</button>
        </td>
    </tr>`).join('');
}


// ==========================================
// MÓDULO DE GASTOS
// ==========================================
function initExpenses() {
    document.getElementById('expense-form').addEventListener('submit', handleExpenseSubmit);
    document.getElementById('btn-cancel-expense').addEventListener('click', cancelExpenseEdit);
    const dateField = document.getElementById('expense-date');
    if (dateField) dateField.value = CashCore.businessDate();
}

function handleExpenseSubmit(e) {
    e.preventDefault();
    const concept = document.getElementById('expense-concept').value.trim();
    const category = document.getElementById('expense-category').value;
    const amount = parseFloat(document.getElementById('expense-amount').value) || 0;
    const date = document.getElementById('expense-date').value || CashCore.businessDate();
    if(!document.getElementById('expense-method').value){showToast('Selecciona el método de pago','error');return;}
    if (!concept || amount <= 0) { showToast('Completa concepto y monto', 'error'); return; }

    if (editingExpenseId) {
        const idx = expenses.findIndex(x => x.id === editingExpenseId);
        expenses[idx] = { ...expenses[idx], concept, category, amount, date, method:document.getElementById('expense-method').value };
        saveExpense(expenses[idx]);
        showToast('Gasto actualizado', 'success');
        cancelExpenseEdit();
    } else {
        const expense = { id: generateId(), concept, category, amount, date, method:document.getElementById('expense-method').value, createdAt:new Date().toISOString() };
        expenses.push(expense);
        saveExpense(expense);
        addHistory('add', `Gasto registrado: ${concept} (${formatCurrency(amount)})`);
        showToast('Gasto registrado', 'success');
    }
    renderExpenses();
    updateDashboardStats();
    e.target.reset();
    document.getElementById('expense-date').value = CashCore.businessDate();
}

function editExpense(id) {
    const x = expenses.find(e => e.id === id);
    if (!x) return;
    editingExpenseId = id;
    document.getElementById('expense-concept').value = x.concept;
    document.getElementById('expense-category').value = x.category;
    document.getElementById('expense-amount').value = x.amount;
    document.getElementById('expense-date').value = x.date;
    document.getElementById('expense-method').value=x.method||'';
    document.getElementById('btn-expense-submit').textContent = 'Actualizar Gasto';
    document.getElementById('btn-cancel-expense').style.display = 'inline-block';
    document.getElementById('expense-form').scrollIntoView({ behavior: 'smooth' });
}

function cancelExpenseEdit() {
    editingExpenseId = null;
    document.getElementById('expense-form').reset();
    document.getElementById('expense-date').value = CashCore.businessDate();
    document.getElementById('btn-expense-submit').textContent = 'Registrar Gasto';
    document.getElementById('btn-cancel-expense').style.display = 'none';
}

function deleteExpense(id) {
    const x = expenses.find(e => e.id === id);
    if (!x) return;
    const deleted = { ...x };
    expenses = expenses.filter(e => e.id !== id);
    deleteExpenseFromDB(id);
    renderExpenses();
    updateDashboardStats();
    showUndoToast(`Gasto "${x.concept}" eliminado`, () => {
        expenses.push(deleted);
        saveExpense(deleted);
        renderExpenses();
        updateDashboardStats();
    });
}


function renderExpenses() {
    const tbody = document.getElementById('expenses-body');
    const empty = document.getElementById('empty-expenses');
    if (!tbody) return;

    const thisMonth = new Date().toISOString().slice(0, 7);
    const monthTotal = expenses.filter(e => e.date.startsWith(thisMonth)).reduce((s, e) => s + e.amount, 0);
    const allTotal = expenses.reduce((s, e) => s + e.amount, 0);
    setText('expenses-month-total', formatCurrency(monthTotal));
    setText('expenses-all-total', formatCurrency(allTotal));

    const list = [...expenses].sort((a, b) => b.date.localeCompare(a.date));
    if (list.length === 0) { tbody.innerHTML = ''; empty.style.display = 'block'; return; }
    empty.style.display = 'none';

    const catIcons = { 'Arriendo':'🏠','Servicios':'💡','Sueldos':'👷','Transporte':'🚗','Marketing':'📣','Insumos':'📦','Impuestos':'🏛️','Otro':'📋' };
    tbody.innerHTML = list.map(x => `<tr>
        <td>${new Date(x.date + 'T12:00:00').toLocaleDateString('es-CO')}</td>
        <td><strong>${esc(x.concept)}</strong></td>
        <td>${catIcons[x.category] || ''} ${esc(x.category)}</td>
        <td class="profit-negative">${formatCurrency(x.amount)}</td>
        <td>
            <button class="action-btn" onclick="editExpense('${x.id}')" title="Editar">✏️</button>
            <button class="action-btn" onclick="deleteExpense('${x.id}')" title="Eliminar">🗑️</button>
        </td>
    </tr>`).join('');
}

// ==========================================
// UTILIDADES
// ==========================================
function generateId() { return 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2,9); }

// Convierte una fecha (Date, o string ISO con hora, o string "YYYY-MM-DD") a "YYYY-MM-DD"
// usando la hora LOCAL del dispositivo, no UTC. Esto evita que el día cambie 5 horas antes
// de medianoche en Colombia (que es lo que pasaba usando .toISOString().split('T')[0]).
function localDateStr(d) {
    if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) return d; // ya es solo fecha, sin hora que reinterpretar
    const dt = (d instanceof Date) ? d : new Date(d);
    if (isNaN(dt.getTime())) return '';
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}


// Hashear PIN con SHA-256 (nunca se guarda en texto plano)
async function hashPin(pin) {
    const encoder = new TextEncoder();
    const data = encoder.encode(pin + '_gestionpro_salt');
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}
function getProduct(id) { return productsIndex.get(id) || products.find(p => p.id === id); }
function formatCurrency(amount) {
    amount = amount || 0;
    if (settings.currency === 'COP') {
        return '$' + Math.round(amount).toLocaleString('es-CO');
    }
    if (settings.currency === '€') {
        return amount.toLocaleString('es-ES', {minimumFractionDigits: 2, maximumFractionDigits: 2}) + ' €';
    }
    if (settings.currency === '£') {
        return '£' + amount.toLocaleString('en-GB', {minimumFractionDigits: 2, maximumFractionDigits: 2});
    }
    return '$' + amount.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
}
function esc(text) {
    return String(text == null ? '' : text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ==========================================
// TOAST NOTIFICATIONS
// ==========================================
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    toast.innerHTML = `<span>${icons[type] || ''}</span><span>${esc(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 300); }, 3000);
}

// ==========================================
// DESHACER ELIMINACIÓN (5 segundos para recuperar)
// ==========================================
let undoData = null;
let undoTimeout = null;

function showUndoToast(message, undoCallback) {
    if (undoTimeout) clearTimeout(undoTimeout);
    const container = document.getElementById('toast-container');
    container.querySelectorAll('.toast-undo').forEach(t => t.remove());

    const toast = document.createElement('div');
    toast.className = 'toast warning toast-undo';
    toast.style.cssText = 'display:flex;align-items:center;gap:12px;padding:12px 16px;';
    toast.innerHTML = `<span>⚠️ ${esc(message)}</span><button onclick="executeUndo()" style="background:white;color:#d97706;border:none;padding:6px 14px;border-radius:8px;font-weight:700;font-size:0.8rem;cursor:pointer;white-space:nowrap;">↩️ Deshacer</button>`;
    container.appendChild(toast);

    undoData = undoCallback;
    undoTimeout = setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
        undoData = null;
    }, 5000);
}

function executeUndo() {
    if (undoData) {
        undoData();
        undoData = null;
        if (undoTimeout) clearTimeout(undoTimeout);
        document.querySelectorAll('.toast-undo').forEach(t => t.remove());
        showToast('↩️ Acción deshecha', 'success');
    }
}

// Renderizar gráficas al cargar si estamos en dashboard (con delay para no bloquear)
setTimeout(() => { if (currentUser) { requestAnimationFrame(() => { renderCharts(); renderHistory(); }); } }, 2000);

function showUpdateBanner() {
    if (document.getElementById('gp-update-banner')) return;
    const b = document.createElement('div');
    b.id = 'gp-update-banner';
    b.style.cssText = 'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:100001;background:#1e293b;color:#fff;border-radius:12px;padding:10px 12px 10px 16px;display:flex;gap:12px;align-items:center;box-shadow:0 10px 30px rgba(0,0,0,.3);font-size:.9rem;max-width:calc(100% - 24px);';
    b.innerHTML = '<span>🔄 Hay una versión nueva de GestiónPro.</span>';
    const btn = document.createElement('button');
    btn.textContent = 'Actualizar';
    btn.style.cssText = 'background:#22c55e;color:#fff;border:none;border-radius:8px;padding:8px 12px;font-weight:700;cursor:pointer;';
    btn.onclick = () => window.location.reload();
    b.appendChild(btn);
    document.body.appendChild(b);
}

// ==========================================
// AUTO-ACTUALIZACIÓN DEL SERVICE WORKER
// ==========================================
// Detectar nuevo SW disponible y notificar al usuario
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.ready.then(reg => {
        reg.addEventListener('updatefound', () => {
            const newWorker = reg.installing;
            newWorker.addEventListener('statechange', () => {
                if (newWorker.state === 'activated') {
                    showUpdateBanner();
                }
            });
        });
        // Verificar actualizaciones cada 5 minutos
        setInterval(() => reg.update(), 5 * 60 * 1000);
    });
}

// ==========================================
// INDICADOR OFFLINE/ONLINE
// ==========================================
// Atajo de teclado: Enter en campo PIN para confirmar
document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'sale-quantity') {
        e.preventDefault();
        document.getElementById('sale-form').requestSubmit();
    }
});

function showOfflineIndicator() {
    let indicator = document.getElementById('offline-indicator');
    if (!indicator) {
        indicator = document.createElement('div');
        indicator.id = 'offline-indicator';
        indicator.style.cssText = 'position:fixed;bottom:16px;left:16px;padding:10px 18px;border-radius:10px;font-size:0.85rem;font-weight:700;z-index:9999;transition:all 0.3s;display:flex;align-items:center;gap:8px;';
        document.body.appendChild(indicator);
    }
    return indicator;
}

window.addEventListener('offline', () => {
    const el = showOfflineIndicator();
    el.style.background = '#fef2f2';
    el.style.color = '#dc2626';
    el.style.border = '1px solid #fca5a5';
    el.innerHTML = '📡 Sin conexión — Los datos se guardan localmente';
    el.style.display = 'flex';
});

window.addEventListener('online', () => {
    const el = showOfflineIndicator();
    el.style.background = '#f0fdf4';
    el.style.color = '#16a34a';
    el.style.border = '1px solid #86efac';
    el.innerHTML = '✅ Conectado — Sincronizando datos...';
    el.style.display = 'flex';
    setTimeout(() => { el.style.display = 'none'; }, 3000);
});



// ==========================================
// MÓDULO DE INSUMOS (Materias Primas)
// ==========================================
let editingInsumoId = null;

function initInsumos() {
    document.getElementById('insumo-form').addEventListener('submit', handleInsumoSubmit);
    document.getElementById('btn-cancel-insumo').addEventListener('click', cancelInsumoEdit);
    // Debounce en búsqueda de insumos
    const debouncedRenderInsumos = debounce(renderInsumos, 250);
    document.getElementById('insumo-search').addEventListener('input', debouncedRenderInsumos);
    renderInsumos();
}

function handleInsumoSubmit(e) {
    e.preventDefault();
    const name = document.getElementById('insumo-name').value.trim();
    const unit = document.getElementById('insumo-unit').value;
    const purchasePrice = parseFloat(document.getElementById('insumo-purchase-price').value) || 0;
    const purchaseQty = parseFloat(document.getElementById('insumo-purchase-qty').value) || 0;
    const currentStock = parseFloat(document.getElementById('insumo-stock').value) || 0;
    const minStock = parseFloat(document.getElementById('insumo-min-stock').value) || 0;

    if (!name || purchasePrice <= 0 || purchaseQty <= 0) {
        showToast('Completa nombre, precio y cantidad de compra', 'error');
        return;
    }

    const costPerUnit = purchasePrice / purchaseQty;

    if (editingInsumoId) {
        const idx = insumos.findIndex(i => i.id === editingInsumoId);
        insumos[idx] = { ...insumos[idx], name, unit, purchasePrice, purchaseQty, currentStock, minStock, costPerUnit };
        saveInsumo(insumos[idx]);
        showToast('Insumo actualizado', 'success');
        cancelInsumoEdit();
    } else {
        const insumo = { id: generateId(), name, unit, purchasePrice, purchaseQty, currentStock, minStock, costPerUnit, createdAt: new Date().toISOString() };
        insumos.push(insumo);
        saveInsumo(insumo);
        showToast(`Insumo "${name}" agregado`, 'success');
    }
    renderInsumos();
    e.target.reset();
}

function editInsumo(id) {
    const i = insumos.find(x => x.id === id);
    if (!i) return;
    editingInsumoId = id;
    document.getElementById('insumo-name').value = i.name;
    document.getElementById('insumo-unit').value = i.unit;
    document.getElementById('insumo-purchase-price').value = i.purchasePrice;
    document.getElementById('insumo-purchase-qty').value = i.purchaseQty;
    document.getElementById('insumo-stock').value = i.currentStock;
    document.getElementById('insumo-min-stock').value = i.minStock || 0;
    document.getElementById('btn-insumo-submit').textContent = 'Actualizar Insumo';
    document.getElementById('btn-cancel-insumo').style.display = 'inline-block';
    document.getElementById('insumo-form').scrollIntoView({ behavior: 'smooth' });
}

function cancelInsumoEdit() {
    editingInsumoId = null;
    document.getElementById('insumo-form').reset();
    document.getElementById('btn-insumo-submit').textContent = 'Agregar Insumo';
    document.getElementById('btn-cancel-insumo').style.display = 'none';
}

function deleteInsumo(id) {
    const i = insumos.find(x => x.id === id);
    if (!i) return;
    const deleted = { ...i };
    insumos = insumos.filter(x => x.id !== id);
    deleteInsumoFromDB(id);
    renderInsumos();
    showUndoToast(`Insumo "${i.name}" eliminado`, () => {
        insumos.push(deleted);
        saveInsumo(deleted);
        renderInsumos();
    });
}

function restockInsumo(id) {
    const i = insumos.find(x => x.id === id);
    if (!i) return;
    showPrompt(`Reabastecer "${i.name}"`, `Cantidad en ${i.unit}`, i.purchaseQty, 'number').then(qty => {
        if (!qty || parseFloat(qty) <= 0) return;
        i.currentStock += parseFloat(qty);
        saveInsumo(i);
        renderInsumos();
        showToast(`Stock de "${i.name}" actualizado: ${i.currentStock} ${i.unit}`, 'success');
    });
}

function renderInsumos() {
    const tbody = document.getElementById('insumos-body');
    const empty = document.getElementById('empty-insumos');
    if (!tbody) return;
    const search = (document.getElementById('insumo-search').value || '').toLowerCase().trim();
    let list = [...insumos];
    if (search) list = list.filter(i => i.name.toLowerCase().includes(search));

    if (list.length === 0) { tbody.innerHTML = ''; empty.style.display = 'block'; return; }
    empty.style.display = 'none';

    tbody.innerHTML = list.map(i => {
        const costPerUnit = i.costPerUnit || (i.purchasePrice / i.purchaseQty);
        const lowStock = i.currentStock <= (i.minStock || 0);
        return `<tr>
            <td><strong>${esc(i.name)}</strong></td>
            <td>${esc(i.unit)}</td>
            <td>${formatCurrency(i.purchasePrice)}</td>
            <td>${i.purchaseQty} ${i.unit}</td>
            <td><strong>${formatCurrency(costPerUnit)}</strong>/${i.unit}</td>
            <td class="${lowStock ? 'profit-negative' : ''}">${i.currentStock} ${i.unit} ${lowStock ? '⚠️' : ''}</td>
            <td>
                <button class="action-btn" onclick="restockInsumo('${i.id}')" title="Reabastecer">📦</button>
                <button class="action-btn" onclick="editInsumo('${i.id}')" title="Editar">✏️</button>
                <button class="action-btn" onclick="deleteInsumo('${i.id}')" title="Eliminar">🗑️</button>
            </td>
        </tr>`;
    }).join('');
}

async function saveInsumo(insumo) {
    await firestoreOperation(() => userCollection('insumos').doc(insumo.id).set(insumo));
}

async function deleteInsumoFromDB(id) {
    await firestoreOperation(() => userCollection('insumos').doc(id).delete());
}

// ==========================================
// MÓDULO DE RECETAS (Ingredientes por Producto)
// ==========================================
let editingRecipeId = null;

function initRecipes() {
    document.getElementById('recipe-form').addEventListener('submit', handleRecipeSubmit);
    document.getElementById('btn-cancel-recipe').addEventListener('click', cancelRecipeEdit);
    document.getElementById('recipe-product').addEventListener('change', renderRecipeIngredients);
    document.getElementById('btn-add-ingredient').addEventListener('click', addIngredientRow);
    updateRecipeProductList();
    renderRecipes();
}

function showNewProductInRecipe() {
    const section = document.getElementById('recipe-new-product');
    section.style.display = section.style.display === 'none' ? 'block' : 'none';
    // Si se muestra el mini-form, quitar selección del select
    if (section.style.display !== 'none') {
        document.getElementById('recipe-product').value = '';
    }
}

function updateRecipeProductList() {
    const select = document.getElementById('recipe-product');
    if (!select) return;
    select.innerHTML = '<option value="">Seleccionar producto...</option>';
    products.forEach(p => {
        select.innerHTML += `<option value="${p.id}">${esc(p.name)}</option>`;
    });
}

function addIngredientRow() {
    const container = document.getElementById('ingredients-list');
    const row = document.createElement('div');
    row.className = 'ingredient-row';
    row.innerHTML = `
        <select class="ing-insumo" required>
            <option value="">Insumo...</option>
            ${insumos.map(i => `<option value="${i.id}">${esc(i.name)} (${i.unit})</option>`).join('')}
        </select>
        <input type="number" class="ing-qty" placeholder="Cantidad" step="0.01" min="0.01" required>
        <span class="ing-cost">$0</span>
        <button type="button" class="btn-remove-ing" onclick="this.parentElement.remove(); calcRecipeCost();">✖</button>
    `;
    container.appendChild(row);

    // Calcular costo cuando cambie
    row.querySelector('.ing-insumo').addEventListener('change', calcRecipeCost);
    row.querySelector('.ing-qty').addEventListener('input', calcRecipeCost);
}

function calcRecipeCost() {
    const rows = document.querySelectorAll('.ingredient-row');
    let totalCost = 0;

    rows.forEach(row => {
        const insumoId = row.querySelector('.ing-insumo').value;
        const qty = parseFloat(row.querySelector('.ing-qty').value) || 0;
        const costSpan = row.querySelector('.ing-cost');

        if (insumoId && qty > 0) {
            const insumo = insumos.find(i => i.id === insumoId);
            if (insumo) {
                const cost = (insumo.purchasePrice / insumo.purchaseQty) * qty;
                costSpan.textContent = formatCurrency(cost);
                totalCost += cost;
            }
        } else {
            costSpan.textContent = '$0';
        }
    });

    document.getElementById('recipe-total-cost').textContent = formatCurrency(totalCost);
}

function handleRecipeSubmit(e) {
    e.preventDefault();
    let productId = document.getElementById('recipe-product').value;

    // Si están creando un producto nuevo desde aquí
    const newProductSection = document.getElementById('recipe-new-product');
    if (newProductSection.style.display !== 'none' && !productId) {
        const newName = document.getElementById('recipe-new-name').value.trim();
        const newCategory = document.getElementById('recipe-new-category').value;
        const newPrice = parseFloat(document.getElementById('recipe-new-price').value) || 0;
        const newStock = parseInt(document.getElementById('recipe-new-stock').value) || 50;

        if (!newName) { showToast('Ponle nombre al producto', 'error'); return; }
        if (newPrice <= 0) { showToast('Ingresa el precio de venta', 'error'); return; }

        // Calcular costo con los ingredientes
        const rows = document.querySelectorAll('.ingredient-row');
        let recipeCost = 0;
        rows.forEach(row => {
            const insumoId = row.querySelector('.ing-insumo').value;
            const qty = parseFloat(row.querySelector('.ing-qty').value) || 0;
            if (insumoId && qty > 0) {
                const insumo = insumos.find(i => i.id === insumoId);
                if (insumo) recipeCost += (insumo.purchasePrice / insumo.purchaseQty) * qty;
            }
        });

        // Crear el producto
        const newProduct = {
            id: generateId(),
            name: newName,
            category: newCategory,
            quantity: newStock,
            cost: Math.round(recipeCost * 100) / 100,
            margin: newPrice > 0 && recipeCost > 0 ? Math.round(((newPrice - recipeCost) / recipeCost) * 100) : 30,
            price: newPrice,
            minStock: 5,
            supplier: '',
            description: '',
            image: '',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        products.push(newProduct);
        saveProduct(newProduct);
        rebuildProductsIndex();
        productId = newProduct.id;
        updateRecipeProductList();
        showToast(`Producto "${newName}" creado`, 'success');
    }

    if (!productId) { showToast('Selecciona un producto', 'error'); return; }

    const rows = document.querySelectorAll('.ingredient-row');
    const ingredients = [];
    let totalCost = 0;

    rows.forEach(row => {
        const insumoId = row.querySelector('.ing-insumo').value;
        const qty = parseFloat(row.querySelector('.ing-qty').value) || 0;
        if (insumoId && qty > 0) {
            const insumo = insumos.find(i => i.id === insumoId);
            const cost = insumo ? (insumo.purchasePrice / insumo.purchaseQty) * qty : 0;
            ingredients.push({ insumoId, insumoName: insumo?.name || '', quantity: qty, unit: insumo?.unit || '', cost });
            totalCost += cost;
        }
    });

    if (ingredients.length === 0) { showToast('Agrega al menos un ingrediente', 'error'); return; }

    const product = getProduct(productId);
    const recipe = {
        id: editingRecipeId || generateId(),
        productId,
        productName: product?.name || '',
        ingredients,
        totalCost,
        createdAt: editingRecipeId ? recipes.find(r => r.id === editingRecipeId)?.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    if (editingRecipeId) {
        const idx = recipes.findIndex(r => r.id === editingRecipeId);
        recipes[idx] = recipe;
        showToast('Receta actualizada', 'success');
        cancelRecipeEdit();
    } else {
        // Verificar si ya existe receta para este producto
        const existing = recipes.findIndex(r => r.productId === productId);
        if (existing >= 0) {
            recipes[existing] = recipe;
            recipe.id = recipes[existing].id;
            showToast('Receta actualizada', 'success');
        } else {
            recipes.push(recipe);
            showToast(`Receta para "${product?.name}" creada`, 'success');
        }
    }

    saveRecipe(recipe);
    renderRecipes();
    // Limpiar
    document.getElementById('ingredients-list').innerHTML = '';
    document.getElementById('recipe-product').value = '';
    document.getElementById('recipe-total-cost').textContent = '$0';
    editingRecipeId = null;
}

function editRecipe(id) {
    const r = recipes.find(x => x.id === id);
    if (!r) return;
    editingRecipeId = id;
    document.getElementById('recipe-product').value = r.productId;
    document.getElementById('ingredients-list').innerHTML = '';

    r.ingredients.forEach(ing => {
        addIngredientRow();
        const rows = document.querySelectorAll('.ingredient-row');
        const lastRow = rows[rows.length - 1];
        lastRow.querySelector('.ing-insumo').value = ing.insumoId;
        lastRow.querySelector('.ing-qty').value = ing.quantity;
    });
    calcRecipeCost();
    document.getElementById('btn-recipe-submit').textContent = 'Actualizar Receta';
    document.getElementById('btn-cancel-recipe').style.display = 'inline-block';
    document.getElementById('recipe-form').scrollIntoView({ behavior: 'smooth' });
}

function cancelRecipeEdit() {
    editingRecipeId = null;
    document.getElementById('ingredients-list').innerHTML = '';
    document.getElementById('recipe-product').value = '';
    document.getElementById('recipe-total-cost').textContent = '$0';
    document.getElementById('btn-recipe-submit').textContent = 'Guardar Receta';
    document.getElementById('btn-cancel-recipe').style.display = 'none';
}

function deleteRecipe(id) {
    const r = recipes.find(x => x.id === id);
    if (!r) return;
    const deleted = { ...r };
    recipes = recipes.filter(x => x.id !== id);
    deleteRecipeFromDB(id);
    renderRecipes();
    showUndoToast(`Receta de "${r.productName}" eliminada`, () => {
        recipes.push(deleted);
        saveRecipe(deleted);
        renderRecipes();
    });
}

function renderRecipeIngredients() {
    // Cuando seleccionan un producto, cargar su receta si ya existe
    const productId = document.getElementById('recipe-product').value;
    const existing = recipes.find(r => r.productId === productId);
    if (existing) {
        editingRecipeId = existing.id;
        document.getElementById('ingredients-list').innerHTML = '';
        existing.ingredients.forEach(ing => {
            addIngredientRow();
            const rows = document.querySelectorAll('.ingredient-row');
            const lastRow = rows[rows.length - 1];
            lastRow.querySelector('.ing-insumo').value = ing.insumoId;
            lastRow.querySelector('.ing-qty').value = ing.quantity;
        });
        calcRecipeCost();
        document.getElementById('btn-recipe-submit').textContent = 'Actualizar Receta';
        document.getElementById('btn-cancel-recipe').style.display = 'inline-block';
    } else if (editingRecipeId) {
        // Antes quedaba el id de la receta anterior y se guardaba encima de ella
        editingRecipeId = null;
        document.getElementById('btn-recipe-submit').textContent = 'Guardar Receta';
    }
}

function renderRecipes() {
    const tbody = document.getElementById('recipes-body');
    const empty = document.getElementById('empty-recipes');
    if (!tbody) return;

    if (recipes.length === 0) { tbody.innerHTML = ''; empty.style.display = 'block'; return; }
    empty.style.display = 'none';

    tbody.innerHTML = recipes.map(r => {
        const ingredientsList = r.ingredients.map(i => `${i.quantity} ${i.unit} ${esc(i.insumoName)}`).join(', ');
        const product = getProduct(r.productId);
        const salePrice = product ? product.price : 0;
        const profit = salePrice - r.totalCost;
        return `<tr>
            <td><strong>${esc(r.productName)}</strong></td>
            <td class="recipe-ingredients">${ingredientsList}</td>
            <td>${formatCurrency(r.totalCost)}</td>
            <td>${formatCurrency(salePrice)}</td>
            <td class="${profit >= 0 ? 'profit-positive' : 'profit-negative'}">${formatCurrency(profit)}</td>
            <td>
                <button class="action-btn" onclick="editRecipe('${r.id}')" title="Editar">✏️</button>
                <button class="action-btn" onclick="deleteRecipe('${r.id}')" title="Eliminar">🗑️</button>
            </td>
        </tr>`;
    }).join('');
}

async function saveRecipe(recipe) {
    await firestoreOperation(() => userCollection('recipes').doc(recipe.id).set(recipe));
}

async function deleteRecipeFromDB(id) {
    await firestoreOperation(() => userCollection('recipes').doc(id).delete());
}

// ==========================================
// DESCONTAR INSUMOS AL VENDER
// ==========================================
function deductInsumosFromSale(productId, qty) {
    const recipe = recipes.find(r => r.productId === productId);
    if (!recipe) return; // No tiene receta, no descontar

    recipe.ingredients.forEach(ing => {
        const insumo = insumos.find(i => i.id === ing.insumoId);
        if (insumo) {
            const totalToDeduct = ing.quantity * qty;
            insumo.currentStock = Math.max(0, insumo.currentStock - totalToDeduct);
            saveInsumo(insumo);
        }
    });
}



// ==========================================
// MÓDULO DE MESAS
// ==========================================
let mesasList = [];
let editingMesaId = null;

function initMesas() {
    document.getElementById('mesa-form').addEventListener('submit', handleMesaSubmit);
    document.getElementById('btn-cancel-mesa').addEventListener('click', cancelMesaEdit);
    // Mostrar link de turno para empleados
    const linkInput = document.getElementById('mesero-link');
    if (linkInput) linkInput.value = window.location.origin + window.location.pathname.replace('index.html', '') + 'turno.html';
    loadMesas();
}

async function loadMesas() {
    try {
        const snap = await userCollection('mesas').get();
        mesasList = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        renderMesasAdmin();
        // Generate menu link and QR
        const menuUrl = window.location.origin + window.location.pathname.replace(/[^/]*$/, '') + 'menu.html?u=' + currentUser.uid;
        const menuLinkEl = document.getElementById('menu-link');
        if (menuLinkEl) menuLinkEl.value = menuUrl;
        const qrEl = document.getElementById('menu-qr');
        if (qrEl) qrEl.src = 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=' + encodeURIComponent(menuUrl);
    } catch (e) { console.error('Error cargando mesas:', e); }
}

function handleMesaSubmit(e) {
    e.preventDefault();
    const name = document.getElementById('mesa-name').value.trim();
    const capacity = parseInt(document.getElementById('mesa-capacity').value) || 4;
    const shapeEl = document.getElementById('mesa-shape');
    const shape = shapeEl ? shapeEl.value : 'auto';
    if (!name) { showToast('Ponle nombre a la mesa', 'error'); return; }

    if (editingMesaId) {
        const idx = mesasList.findIndex(m => m.id === editingMesaId);
        mesasList[idx] = { ...mesasList[idx], name, capacity, shape };
        saveMesa(mesasList[idx]);
        showToast('Mesa actualizada', 'success');
        cancelMesaEdit();
    } else {
        const mesa = { id: generateId(), name, capacity, shape, status: 'libre', createdAt: new Date().toISOString() };
        mesasList.push(mesa);
        saveMesa(mesa);
        showToast(`"${name}" agregada`, 'success');
    }
    renderMesasAdmin();
    e.target.reset();
}

function editMesa(id) {
    const m = mesasList.find(x => x.id === id);
    if (!m) return;
    editingMesaId = id;
    document.getElementById('mesa-name').value = m.name;
    document.getElementById('mesa-capacity').value = m.capacity || 4;
    const shapeEl = document.getElementById('mesa-shape');
    if (shapeEl) shapeEl.value = m.shape || 'auto';
    document.getElementById('btn-mesa-submit').textContent = 'Actualizar Mesa';
    document.getElementById('btn-cancel-mesa').style.display = 'inline-block';
}

function cancelMesaEdit() {
    editingMesaId = null;
    document.getElementById('mesa-form').reset();
    document.getElementById('btn-mesa-submit').textContent = 'Agregar Mesa';
    document.getElementById('btn-cancel-mesa').style.display = 'none';
}

function deleteMesa(id) {
    const m = mesasList.find(x => x.id === id);
    if (!m) return;
    if (!confirm(`¿Eliminar la mesa "${m.name}"?`)) return;
    mesasList = mesasList.filter(x => x.id !== id);
    userCollection('mesas').doc(id).delete();
    renderMesasAdmin();
    showToast('Mesa eliminada', 'warning');
}

async function saveMesa(mesa) {
    try { await userCollection('mesas').doc(mesa.id).set(mesa); }
    catch (e) { console.error('Error guardando mesa:', e); }
}

function renderMesasAdmin() {
    const canvas = document.getElementById('floor-plan-canvas');
    const empty = document.getElementById('empty-mesas');
    if (!canvas) return;

    if (mesasList.length === 0) { canvas.innerHTML = ''; if (empty) empty.style.display = 'block'; return; }
    if (empty) empty.style.display = 'none';

    canvas.innerHTML = mesasList.map((m, idx) => {
        const capacity = m.capacity || 4;
        const tableSVG = generateTableSVGAdmin(capacity, m.shape);
        // Posición: si tiene posX/posY usar esas, sino auto-distribuir
        const posX = m.posX != null ? m.posX : (30 + (idx % 5) * 140);
        const posY = m.posY != null ? m.posY : (30 + Math.floor(idx / 5) * 140);
        return `<div class="fp-mesa-item" id="fp-mesa-${m.id}" data-mesa-id="${m.id}" 
                     style="left:${posX}px;top:${posY}px;" 
                     ondblclick="editMesaFloorPlan('${m.id}')">
            <div class="fp-mesa-actions">
                <button onclick="event.stopPropagation();deleteMesa('${m.id}')" title="Eliminar">🗑</button>
            </div>
            ${tableSVG}
            <div class="fp-mesa-label">${esc(m.name)}</div>
            <div class="fp-mesa-cap">${capacity}p</div>
        </div>`;
    }).join('');

    // Inicializar drag-and-drop en cada mesa
    initFloorPlanDrag();
}

// ==========================================
// FLOOR PLAN - DRAG AND DROP
// ==========================================
let fpDragState = null;

function initFloorPlanDrag() {
    const canvas = document.getElementById('floor-plan-canvas');
    if (!canvas) return;

    const items = canvas.querySelectorAll('.fp-mesa-item');
    items.forEach(item => {
        // Mouse events
        item.addEventListener('mousedown', fpStartDrag);
        // Touch events
        item.addEventListener('touchstart', fpStartDrag, { passive: false });
    });

    document.addEventListener('mousemove', fpMoveDrag);
    document.addEventListener('mouseup', fpEndDrag);
    document.addEventListener('touchmove', fpMoveDrag, { passive: false });
    document.addEventListener('touchend', fpEndDrag);
}

function fpStartDrag(e) {
    if (e.target.closest('.fp-mesa-actions')) return; // Ignore clicks on action buttons
    e.preventDefault();
    const item = e.currentTarget;
    const canvas = document.getElementById('floor-plan-canvas');
    const canvasRect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    fpDragState = {
        item: item,
        mesaId: item.dataset.mesaId,
        startX: clientX,
        startY: clientY,
        origLeft: parseInt(item.style.left) || 0,
        origTop: parseInt(item.style.top) || 0,
        canvasRect: canvasRect
    };
    item.classList.add('dragging');
}

function fpMoveDrag(e) {
    if (!fpDragState) return;
    e.preventDefault();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    const dx = clientX - fpDragState.startX;
    const dy = clientY - fpDragState.startY;
    
    let newLeft = fpDragState.origLeft + dx;
    let newTop = fpDragState.origTop + dy;
    
    // Constrain to canvas bounds
    const canvas = document.getElementById('floor-plan-canvas');
    const maxX = canvas.clientWidth - 80;
    const maxY = canvas.clientHeight - 80;
    newLeft = Math.max(0, Math.min(newLeft, maxX));
    newTop = Math.max(0, Math.min(newTop, maxY));
    
    fpDragState.item.style.left = newLeft + 'px';
    fpDragState.item.style.top = newTop + 'px';
}

function fpEndDrag(e) {
    if (!fpDragState) return;
    fpDragState.item.classList.remove('dragging');
    
    // Save position to mesasList and Firebase
    const mesaId = fpDragState.mesaId;
    const newX = parseInt(fpDragState.item.style.left) || 0;
    const newY = parseInt(fpDragState.item.style.top) || 0;
    
    const mesa = mesasList.find(m => m.id === mesaId);
    if (mesa) {
        mesa.posX = newX;
        mesa.posY = newY;
        saveMesa(mesa); // Auto-save to Firebase
    }
    
    fpDragState = null;
}

// Agregar mesa desde el floor plan
async function addMesaToFloorPlan() {
    const result = await showModal({
        title: '➕ Nueva Mesa',
        fields: [
            { label: 'Nombre', placeholder: 'Ej: Mesa 7, Terraza 1', type: 'text', defaultValue: 'Mesa ' + (mesasList.length + 1) },
            { label: 'Capacidad (personas)', type: 'number', defaultValue: '4', min: 1 },
            { label: 'Forma', type: 'select', defaultValue: 'round', options: [
                { value: 'round', label: '⭕ Redonda' },
                { value: 'square', label: '⬜ Cuadrada' },
                { value: 'rect', label: '▬ Rectangular' }
            ]}
        ],
        confirmText: 'Crear Mesa'
    });
    
    if (!result || !result[0]) return;
    
    const canvas = document.getElementById('floor-plan-canvas');
    const canvasW = canvas ? canvas.clientWidth : 600;
    
    const mesa = {
        id: generateId(),
        name: result[0],
        capacity: parseInt(result[1]) || 4,
        shape: result[2] || 'round',
        status: 'libre',
        posX: Math.floor(Math.random() * (canvasW - 150)) + 30,
        posY: Math.floor(Math.random() * 300) + 30,
        createdAt: new Date().toISOString()
    };
    
    mesasList.push(mesa);
    await saveMesa(mesa);
    renderMesasAdmin();
    showToast(`"${mesa.name}" creada`, 'success');
}

// Editar mesa con doble clic en el floor plan
async function editMesaFloorPlan(id) {
    const m = mesasList.find(x => x.id === id);
    if (!m) return;
    
    const result = await showModal({
        title: `✏️ Editar: ${m.name}`,
        fields: [
            { label: 'Nombre', type: 'text', defaultValue: m.name },
            { label: 'Capacidad (personas)', type: 'number', defaultValue: String(m.capacity || 4), min: 1 },
            { label: 'Forma', type: 'select', defaultValue: m.shape || 'round', options: [
                { value: 'round', label: '⭕ Redonda' },
                { value: 'square', label: '⬜ Cuadrada' },
                { value: 'rect', label: '▬ Rectangular' }
            ]}
        ],
        confirmText: 'Guardar'
    });
    
    if (!result) return;
    
    m.name = result[0] || m.name;
    m.capacity = parseInt(result[1]) || m.capacity;
    m.shape = result[2] || m.shape;
    await saveMesa(m);
    renderMesasAdmin();
    showToast(`"${m.name}" actualizada`, 'success');
}

// Auto-ordenar mesas en grid
function resetFloorPlanLayout() {
    const colGap = 140;
    const rowGap = 140;
    const cols = 5;
    const startX = 30;
    const startY = 30;
    
    mesasList.forEach((m, idx) => {
        m.posX = startX + (idx % cols) * colGap;
        m.posY = startY + Math.floor(idx / cols) * rowGap;
        saveMesa(m);
    });
    renderMesasAdmin();
    showToast('Mesas reordenadas', 'success');
}

/** Generate SVG table for admin panel (light theme compatible) */
function generateTableSVGAdmin(capacity, shapeOverride) {
    const shape = (shapeOverride && shapeOverride !== 'auto') ? shapeOverride : (capacity <= 6 ? 'round' : 'rect');
    const chairColor = '#94a3b8';
    const tableColor = '#e2e8f0';
    const tableBorder = '#64748b';
    
    let svg = '';
    
    if (shape === 'round') {
        const size = capacity <= 4 ? 80 : 100;
        const tableR = capacity <= 4 ? 16 : 20;
        const cx = size / 2;
        const cy = size / 2;
        const chairR = 6;
        const chairDist = tableR + 12;
        
        svg = `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none" xmlns="http://www.w3.org/2000/svg">`;
        
        for (let i = 0; i < capacity; i++) {
            const angle = (2 * Math.PI * i) / capacity - Math.PI / 2;
            const chairX = cx + Math.cos(angle) * chairDist;
            const chairY = cy + Math.sin(angle) * chairDist;
            svg += `<rect x="${chairX - chairR}" y="${chairY - chairR}" width="${chairR * 2}" height="${chairR * 2}" rx="2.5" fill="${chairColor}" opacity="0.6" stroke="${tableBorder}" stroke-width="1"/>`;
        }
        
        svg += `<circle cx="${cx}" cy="${cy}" r="${tableR}" fill="${tableColor}" stroke="${tableBorder}" stroke-width="1.5"/>`;
        svg += `</svg>`;
        
    } else if (shape === 'square') {
        const size = capacity <= 4 ? 80 : 100;
        const tableSize = capacity <= 4 ? 26 : 32;
        const cx = size / 2;
        const cy = size / 2;
        const chairSize = 11;
        const dist = tableSize / 2 + chairSize / 2 + 4;
        
        svg = `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none" xmlns="http://www.w3.org/2000/svg">`;
        
        const sides = [
            { dx: 0, dy: -dist },
            { dx: dist, dy: 0 },
            { dx: 0, dy: dist },
            { dx: -dist, dy: 0 }
        ];
        
        const chairsPerSide = Math.ceil(capacity / 4);
        let chairCount = 0;
        for (let side = 0; side < 4 && chairCount < capacity; side++) {
            const numOnThisSide = Math.min(chairsPerSide, capacity - chairCount);
            for (let i = 0; i < numOnThisSide && chairCount < capacity; i++) {
                let offsetX = 0, offsetY = 0;
                if (numOnThisSide > 1) {
                    if (sides[side].dx === 0) {
                        offsetX = (i - (numOnThisSide - 1) / 2) * (chairSize + 2);
                    } else {
                        offsetY = (i - (numOnThisSide - 1) / 2) * (chairSize + 2);
                    }
                }
                const chairX = cx + sides[side].dx + offsetX - chairSize / 2;
                const chairY = cy + sides[side].dy + offsetY - chairSize / 2;
                svg += `<rect x="${chairX}" y="${chairY}" width="${chairSize}" height="${chairSize}" rx="2.5" fill="${chairColor}" opacity="0.6" stroke="${tableBorder}" stroke-width="1"/>`;
                chairCount++;
            }
        }
        
        svg += `<rect x="${cx - tableSize/2}" y="${cy - tableSize/2}" width="${tableSize}" height="${tableSize}" rx="3" fill="${tableColor}" stroke="${tableBorder}" stroke-width="1.5"/>`;
        svg += `</svg>`;
        
    } else {
        const numChairsPerSide = Math.ceil(capacity / 2);
        const tableW = Math.max(44, numChairsPerSide * 20);
        const tableH = 22;
        const padding = 24;
        const svgW = tableW + padding * 2;
        const svgH = tableH + padding * 2 + 6;
        const tx = padding;
        const ty = (svgH - tableH) / 2;
        const chairSize = 10;
        
        svg = `<svg width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}" fill="none" xmlns="http://www.w3.org/2000/svg">`;
        
        const topChairs = Math.ceil(capacity / 2);
        const topSpacing = tableW / (topChairs + 1);
        for (let i = 0; i < topChairs; i++) {
            const chairX = tx + topSpacing * (i + 1) - chairSize / 2;
            const chairY = ty - chairSize - 4;
            svg += `<rect x="${chairX}" y="${chairY}" width="${chairSize}" height="${chairSize}" rx="2.5" fill="${chairColor}" opacity="0.6" stroke="${tableBorder}" stroke-width="1"/>`;
        }
        
        const botChairs = Math.floor(capacity / 2);
        const botSpacing = tableW / (botChairs + 1);
        for (let i = 0; i < botChairs; i++) {
            const chairX = tx + botSpacing * (i + 1) - chairSize / 2;
            const chairY = ty + tableH + 4;
            svg += `<rect x="${chairX}" y="${chairY}" width="${chairSize}" height="${chairSize}" rx="2.5" fill="${chairColor}" opacity="0.6" stroke="${tableBorder}" stroke-width="1"/>`;
        }
        
        svg += `<rect x="${tx}" y="${ty}" width="${tableW}" height="${tableH}" rx="5" fill="${tableColor}" stroke="${tableBorder}" stroke-width="1.5"/>`;
        svg += `</svg>`;
    }
    
    return svg;
}

function copyMeseroLink() {
    const input = document.getElementById('mesero-link');
    input.select();
    navigator.clipboard.writeText(input.value);
    showToast('Link copiado', 'success');
}

function copyMenuLink() {
    const input = document.getElementById('menu-link');
    input.select();
    navigator.clipboard.writeText(input.value);
    showToast('Link del menú copiado', 'success');
}

function printQR() {
    const qrSrc = document.getElementById('menu-qr').src;
    const win = window.open('', '_blank', 'width=350,height=500');
    if (!win) { showToast('Permite ventanas emergentes', 'warning'); return; }
    win.document.write(`<!DOCTYPE html><html><head><style>
        body { font-family: sans-serif; text-align: center; padding: 40px 20px; }
        img { width: 250px; height: 250px; margin: 20px 0; }
        h2 { font-size: 1.5rem; margin-bottom: 8px; }
        p { color: #64748b; font-size: 0.9rem; }
    </style></head><body>
        <h2>${esc(settings.businessName || 'Mi Negocio')}</h2>
        <p>Escanea para ver nuestro menú</p>
        <img src="${qrSrc}">
        <p style="font-size:0.8rem;margin-top:12px;">Menú digital • GestiónPro</p>
        <script>window.onload=function(){window.print();}<\/script>
    </body></html>`);
    win.document.close();
}



// ==========================================
// PEDIDOS PENDIENTES (Dashboard + Tiempo Real)
// ==========================================
function initPendingOrders() {
    let prevCount = 0, first = true;
    userCollection('orders').where('status', 'in', ['active', 'preparing', 'ready']).onSnapshot((snapshot) => {
        const pendingOrders = snapshot.docs
            .map(doc => ({ id: doc.id, ...doc.data() }))
            .filter(o => o.status === 'active' || o.status === 'preparing' || o.status === 'ready');

        // Sonido si hay pedido nuevo (también el primero del día)
        if (!first && pendingOrders.length > prevCount) {
            playOrderNotification();
        }
        first = false;
        prevCount = pendingOrders.length;
        renderPendingOrders(pendingOrders);
    }, err => console.warn('Pedidos pendientes: sin conexión', err));
}

function playOrderNotification() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        gain.gain.value = 0.3;
        osc.frequency.value = 660;
        osc.type = 'sine';
        osc.start();
        setTimeout(() => { osc.frequency.value = 880; }, 150);
        setTimeout(() => { gain.gain.value = 0; osc.stop(); ctx.close(); }, 300);
    } catch(e) {}
}

function renderPendingOrders(orders) {
    const container = document.getElementById('pending-orders-list');
    if (!container) return;

    if (orders.length === 0) {
        container.innerHTML = '<p class="empty-message" style="display:block;">No hay pedidos pendientes. ¡Todo al día! ✅</p>';
        return;
    }

    container.innerHTML = orders.map(o => {
        const items = o.items || [];
        const total = items.reduce((s, i) => s + (i.price * i.qty), 0);
        const time = o.createdAt ? new Date(o.createdAt).toLocaleTimeString('es-CO', {hour:'2-digit', minute:'2-digit'}) : '';
        const statusColors = { active: '#f59e0b', preparing: '#3b82f6', ready: '#16a34a' };
        const statusLabels = { active: '🆕 Nuevo', preparing: '👨‍🍳 Preparando', ready: '✅ Listo' };
        const itemsList = items.map(i => `${i.qty}x ${i.name}`).join(', ');

        return `<div style="display:flex;align-items:center;justify-content:space-between;padding:14px 16px;background:var(--bg);border-radius:12px;margin-bottom:8px;border-left:4px solid ${statusColors[o.status] || '#64748b'};">
            <div style="flex:1;">
                <div style="font-weight:700;font-size:0.95rem;color:var(--text);margin-bottom:4px;">🪑 ${esc(o.mesaName || 'Mesa')}</div>
                <div style="font-size:0.8rem;color:var(--text-light);">${itemsList}</div>
            </div>
            <div style="text-align:right;">
                <div style="font-weight:700;font-size:0.95rem;color:var(--text);">${formatCurrency(total)}</div>
                <div style="font-size:0.75rem;color:${statusColors[o.status]};font-weight:600;">${statusLabels[o.status] || o.status} · ${time}</div>
            </div>
        </div>`;
    }).join('');
}



// ==========================================
// PERSONALIZACIÓN DEL LOBBY
// ==========================================
let customization = {
    logo: '',
    slogan: '',
    color: '#2563eb',
    sidebarStyle: 'default',
    borderStyle: 'rounded',
    bgStyle: 'light'
};

function loadCustomization() {
    if (settings.customization) {
        customization = { ...customization, ...settings.customization };
    }
    applyCustomization();
    fillCustomizationForm();
}

function fillCustomizationForm() {
    const el = (id) => document.getElementById(id);
    if (el('setting-logo')) el('setting-logo').value = customization.logo || '';
    if (el('setting-slogan')) el('setting-slogan').value = customization.slogan || '';
    if (el('setting-color')) el('setting-color').value = customization.color || '#2563eb';
    if (el('setting-sidebar-style')) el('setting-sidebar-style').value = customization.sidebarStyle || 'default';
    if (el('setting-border-style')) el('setting-border-style').value = customization.borderStyle || 'rounded';
    if (el('setting-bg-style')) el('setting-bg-style').value = customization.bgStyle || 'light';

    // Logo preview
    if (customization.logo && document.getElementById('logo-preview')) {
        document.getElementById('logo-preview').style.display = 'block';
        const img = document.getElementById('logo-preview-img');
        if (img) img.src = customization.logo;
    }

    // Logo preview on change
    const logoInput = document.getElementById('setting-logo');
    if (logoInput) {
        logoInput.addEventListener('input', () => {
            const url = logoInput.value.trim();
            if (url) {
                document.getElementById('logo-preview').style.display = 'block';
                document.getElementById('logo-preview-img').src = url;
            } else {
                document.getElementById('logo-preview').style.display = 'none';
            }
        });
    }
}

async function saveCustomization() {
    customization.logo = document.getElementById('setting-logo').value.trim();
    customization.slogan = document.getElementById('setting-slogan').value.trim();
    customization.color = document.getElementById('setting-color').value;
    customization.sidebarStyle = document.getElementById('setting-sidebar-style').value;
    customization.borderStyle = document.getElementById('setting-border-style').value;
    customization.bgStyle = document.getElementById('setting-bg-style').value;

    settings.customization = customization;
    await saveSettings();
    applyCustomization();
    showToast('¡Personalización guardada!', 'success');
}

function applyCustomization() {
    const root = document.documentElement;

    // Color principal
    if (customization.color && customization.color !== '#635bff') {
        root.style.setProperty('--primary', customization.color);
        root.style.setProperty('--primary-dark', adjustColor(customization.color, -20));
        root.style.setProperty('--primary-light', customization.color + '15');
    }

    // Sidebar style
    const sidebar = document.getElementById('sidebar');
    if (sidebar) {
        const styles = {
            'default': 'linear-gradient(180deg, #0f172a, #1a1f36)',
            'gradient-blue': 'linear-gradient(180deg, #1e3a5f, #0f172a)',
            'gradient-purple': 'linear-gradient(180deg, #4c1d95, #1e1b4b)',
            'gradient-green': 'linear-gradient(180deg, #064e3b, #0f172a)',
            'gradient-dark': 'linear-gradient(180deg, #000000, #1a1f36)',
            'solid-primary': `linear-gradient(180deg, ${customization.color || '#635bff'}, ${adjustColor(customization.color || '#635bff', -40)})`
        };
        const bg = styles[customization.sidebarStyle] || styles['default'];
        sidebar.style.background = bg;
    }

    // Border style
    const radiusMap = { 'rounded': '12px', 'sharp': '4px', 'pill': '20px' };
    const radiusSmMap = { 'rounded': '8px', 'sharp': '2px', 'pill': '14px' };
    root.style.setProperty('--radius', radiusMap[customization.borderStyle] || '12px');
    root.style.setProperty('--radius-sm', radiusSmMap[customization.borderStyle] || '8px');

    // Background style - only override in light mode
    if (document.documentElement.getAttribute('data-theme') !== 'dark') {
        const bgMap = {
            'light': '#f6f8fa',
            'white': '#ffffff',
            'warm': '#faf8f5',
            'cool': '#f4f6fb'
        };
        root.style.setProperty('--bg', bgMap[customization.bgStyle] || '#f6f8fa');
    }

    // Logo in sidebar
    const sidebarHeader = document.querySelector('.sidebar-header h1');
    if (sidebarHeader) {
        if (customization.logo) {
            sidebarHeader.innerHTML = `<img src="${customization.logo}" style="width:28px;height:28px;border-radius:6px;margin-right:8px;vertical-align:middle;"> ${esc(settings.businessName)}`;
        } else {
            sidebarHeader.textContent = '📦 ' + (settings.businessName || 'GestiónPro');
        }
    }

    // Slogan - show below business name, NOT in user display
    const sloganEl = document.getElementById('sidebar-slogan');
    if (sloganEl) {
        sloganEl.textContent = customization.slogan || '';
        sloganEl.style.display = customization.slogan ? 'block' : 'none';
    }
}

function adjustColor(hex, amount) {
    hex = hex.replace('#', '');
    const r = Math.min(255, Math.max(0, parseInt(hex.substr(0, 2), 16) + amount));
    const g = Math.min(255, Math.max(0, parseInt(hex.substr(2, 2), 16) + amount));
    const b = Math.min(255, Math.max(0, parseInt(hex.substr(4, 2), 16) + amount));
    return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
}



// ==========================================
// ANULAR VENTAS
// ==========================================
async function voidSale(saleId) {
    const sale = sales.find(s => s.id === saleId);
    if (!sale) return;
    if (sale.voided) { showToast('Esta venta ya fue anulada', 'info'); return; }
    const reason = prompt(`¿Anular la venta de ${sale.quantity}x ${sale.productName} (${formatCurrency(sale.total)})?\nSe devuelve el stock y deja de contar en los totales.\n\nMotivo (opcional):`, '');
    if (reason === null) return; // canceló

    // Marcar como anulada
    sale.voided = true;
    sale.voidedAt = new Date().toISOString();
    sale.voidedBy = sessionStorage.getItem('activeEmployee') || 'Dueño';
    if (reason.trim()) sale.voidReason = reason.trim();
    await saveSale(sale);

    // Devolver stock al producto
    const product = getProduct(sale.productId);
    if (product) {
        product.quantity += sale.quantity;
        await saveProduct(product);
    }

    // Devolver insumos si tiene receta
    const recipe = recipes.find(r => r.productId === sale.productId);
    if (recipe) {
        for (const ing of recipe.ingredients) {
            const insumo = insumos.find(i => i.id === ing.insumoId);
            if (insumo) {
                insumo.currentStock += ing.quantity * sale.quantity;
                await saveInsumo(insumo);
            }
        }
    }

    addHistory('delete', `Venta anulada: ${sale.quantity}x ${sale.productName} (${formatCurrency(sale.total)})`);
    // Invalidar caché tras anular venta
    AppCache.invalidateBusinessData();
    renderAll();
    showToast('Venta anulada. Stock restaurado.', 'warning');
}



// ==========================================
// SISTEMA DE ROLES
// ==========================================
// Roles: 'owner' (todo), 'caja' (pedidos, cobrar, cocina, inventario, ventas, caja), 'waiter' (solo tomar pedidos)
let currentRole = 'owner';
let employees = [];

function initRoles() {
    // Cargar empleados
    loadEmployees();
    // Form
    const form = document.getElementById('employee-form');
    if (form) form.addEventListener('submit', handleEmployeeSubmit);
}

async function loadEmployees() {
    try {
        const snap = await userCollection('employees').get();
        employees = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        renderEmployees();
    } catch (e) { console.error('Error cargando empleados:', e); }
}

function handleEmployeeSubmit(e) {
    e.preventDefault();
    const name = document.getElementById('employee-name').value.trim();
    const email = document.getElementById('employee-email').value.trim();
    const role = document.getElementById('employee-role').value;
    const pin = document.getElementById('employee-pin').value.trim();

    if (!name || !role) { showToast('Completa nombre y rol', 'error'); return; }
    if (!pin) { showToast('El PIN es obligatorio', 'error'); return; }

    // Hashear PIN antes de guardar
    hashPin(pin).then(hashedPin => {
        const employee = { id: generateId(), name, email, role, pin: hashedPin, active: true, createdAt: new Date().toISOString() };
        employees.push(employee);
        saveEmployee(employee);
        renderEmployees();
        showToast(`Empleado "${name}" agregado como ${getRoleName(role)}`, 'success');
        e.target.reset();
    });
}

function deleteEmployee(id) {
    const emp = employees.find(e => e.id === id);
    if (!emp) return;
    if (!confirm(`¿Eliminar a ${emp.name}? Ya no podrá entrar con su PIN.`)) return;
    employees = employees.filter(e => e.id !== id);
    userCollection('employees').doc(id).delete();
    renderEmployees();
    showToast('Empleado eliminado', 'warning');
}

function toggleEmployeeActive(id) {
    const emp = employees.find(e => e.id === id);
    if (!emp) return;
    emp.active = !emp.active;
    saveEmployee(emp);
    renderEmployees();
    showToast(`${emp.name}: ${emp.active ? 'Activado' : 'Desactivado'}`, 'info');
}

function getRoleName(role) {
    const names = { owner: '👑 Dueño', caja: '💰 Caja', waiter: '📋 Mesero' };
    return names[role] || role;
}

function renderEmployees() {
    const tbody = document.getElementById('employees-body');
    if (!tbody) return;
    const empty = document.getElementById('empty-employees');

    if (employees.length === 0) { tbody.innerHTML = ''; if (empty) empty.style.display = 'block'; return; }
    if (empty) empty.style.display = 'none';

    tbody.innerHTML = employees.map(emp => `<tr style="${!emp.active ? 'opacity:0.5;' : ''}">
        <td><strong>${esc(emp.name)}</strong></td>
        <td>${esc(emp.email || '-')}</td>
        <td>${getRoleName(emp.role)}</td>
        <td>${emp.pin ? '••••' : '-'}</td>
        <td><span style="color:${emp.active ? 'var(--success)' : 'var(--danger)'};">${emp.active ? '✅ Activo' : '❌ Inactivo'}</span></td>
        <td>
            <button class="action-btn" onclick="toggleEmployeeActive('${emp.id}')" title="${emp.active ? 'Desactivar' : 'Activar'}">${emp.active ? '🚫' : '✅'}</button>
            <button class="action-btn" onclick="deleteEmployee('${emp.id}')" title="Eliminar">🗑️</button>
        </td>
    </tr>`).join('');
}

async function saveEmployee(emp) {
    try { await userCollection('employees').doc(emp.id).set(emp); }
    catch (e) { console.error('Error guardando empleado:', e); }
}

// Aplicar restricciones de rol al menú
// Aplicar restricciones de rol al menú (usa la función unificada definida arriba)



// ==========================================
// TUTORIAL / ONBOARDING
// ==========================================
function checkOnboarding() {
    // Solo mostrar una vez por perfil
    const activeEmployee = sessionStorage.getItem('activeEmployee') || 'owner';
    const key = 'onboarding_done_' + activeEmployee;
    if (localStorage.getItem(key)) return;
    showOnboarding();
}

function showOnboarding() {
    const overlay = document.createElement('div');
    overlay.id = 'onboarding-overlay';
    overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.7);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(4px);';

    const steps = [
        { icon: '👋', title: '¡Bienvenido a GestiónPro!', text: 'Tu negocio completo en la nube. Te mostramos cómo empezar.' },
        { icon: '📦', title: '1. Agrega tus productos', text: 'Ve a Inventario y agrega tus productos con costo, precio y stock.' },
        { icon: '🧂', title: '2. Registra tus insumos', text: 'Si vendes preparaciones (café, comida), agrega las materias primas en Insumos.' },
        { icon: '📝', title: '3. Crea recetas', text: 'Define qué insumos lleva cada producto. Así se descuentan automáticamente al vender.' },
        { icon: '🪑', title: '4. Configura tus mesas', text: 'Ve a Mesas, agrégalas y comparte el link de mesero con tu equipo.' },
        { icon: '💰', title: '5. ¡Empieza a vender!', text: 'Registra ventas directamente o toma pedidos por mesa. Los tickets se imprimen automáticamente.' },
        { icon: '🎨', title: '6. Configura tu negocio', text: 'En Ajustes puedes cambiar el nombre de tu negocio, la moneda y la meta de ventas.' },
        { icon: '🚀', title: '¡Listo!', text: 'Ya tienes todo para empezar. Si necesitas ayuda, revisa cada sección. ¡Éxito con tu negocio!' },
    ];

    let currentStep = 0;

    function renderStep() {
        const step = steps[currentStep];
        const isLast = currentStep === steps.length - 1;
        const isFirst = currentStep === 0;
        overlay.innerHTML = `
            <div style="background:white;border-radius:20px;padding:40px 32px;max-width:420px;width:100%;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,0.3);animation:fadeIn 0.3s ease;">
                <div style="font-size:3.5rem;margin-bottom:16px;">${step.icon}</div>
                <h2 style="font-size:1.4rem;color:#1e293b;margin-bottom:12px;">${step.title}</h2>
                <p style="color:#64748b;font-size:1rem;margin-bottom:28px;line-height:1.5;">${step.text}</p>
                <div style="display:flex;gap:8px;justify-content:center;margin-bottom:20px;">
                    ${steps.map((_, i) => `<div style="width:8px;height:8px;border-radius:50%;background:${i === currentStep ? '#2563eb' : '#e2e8f0'};transition:background 0.2s;"></div>`).join('')}
                </div>
                <div style="display:flex;gap:12px;justify-content:center;">
                    ${!isFirst ? '<button onclick="onboardingPrev()" style="padding:12px 24px;border:2px solid #e2e8f0;background:white;border-radius:10px;font-size:0.95rem;cursor:pointer;font-weight:600;color:#64748b;">← Anterior</button>' : ''}
                    <button onclick="${isLast ? 'finishOnboarding()' : 'onboardingNext()'}" style="padding:12px 24px;background:linear-gradient(135deg,#2563eb,#1d4ed8);color:white;border:none;border-radius:10px;font-size:0.95rem;cursor:pointer;font-weight:600;box-shadow:0 4px 12px rgba(37,99,235,0.3);">${isLast ? '✅ ¡Empezar!' : 'Siguiente →'}</button>
                </div>
                ${isFirst ? '<p style="margin-top:16px;font-size:0.8rem;color:#94a3b8;cursor:pointer;" onclick="finishOnboarding()">Saltar tutorial</p>' : ''}
            </div>
        `;
    }

    window.onboardingNext = () => { currentStep = Math.min(currentStep + 1, steps.length - 1); renderStep(); };
    window.onboardingPrev = () => { currentStep = Math.max(currentStep - 1, 0); renderStep(); };
    window.finishOnboarding = async () => {
        overlay.remove();
        const activeEmployee = sessionStorage.getItem('activeEmployee') || 'owner';
        localStorage.setItem('onboarding_done_' + activeEmployee, 'true');
    };

    renderStep();
    document.body.appendChild(overlay);
}



// ==========================================
// SISTEMA DE PLANES Y RESTRICCIONES
// ==========================================
const PLANS = {
    trial: {
        name: 'Prueba Gratis',
        days: 3,
        features: ['inventory', 'sales', 'pos', 'cashclose', 'clients', 'suppliers', 'expenses', 'insumos', 'recipes', 'calculator', 'reports', 'alerts', 'history', 'settings', 'mesas', 'dashboard', 'debts', 'appointments', 'delivery']
    },
    basic: {
        name: 'Básico',
        price: 25000,
        features: ['inventory', 'sales', 'pos', 'cashclose', 'clients', 'suppliers', 'expenses', 'calculator', 'reports', 'alerts', 'history', 'settings', 'dashboard', 'debts', 'appointments']
    },
    restaurant: {
        name: 'Restaurante',
        price: 45000,
        features: ['inventory', 'sales', 'pos', 'cashclose', 'clients', 'suppliers', 'expenses', 'insumos', 'recipes', 'calculator', 'reports', 'alerts', 'history', 'settings', 'mesas', 'dashboard', 'debts', 'appointments', 'delivery']
    },
    premium: {
        name: 'Premium',
        price: 65000,
        features: ['inventory', 'sales', 'pos', 'cashclose', 'clients', 'suppliers', 'expenses', 'insumos', 'recipes', 'calculator', 'reports', 'alerts', 'history', 'settings', 'mesas', 'dashboard', 'debts', 'appointments', 'delivery']
    }
};

let currentPlan = 'trial';
let trialExpired = false;

function initPlanSystem() {
    const userPlan = settings.plan || 'trial';
    const registeredAt = settings.registeredAt || new Date().toISOString();

    // Si es trial, dar acceso completo sin banners ni restricciones
    if (userPlan === 'trial') {
        currentPlan = 'trial';
        applyPlanRestrictions('restaurant');
    } else {
        currentPlan = userPlan;
        applyPlanRestrictions(currentPlan);
    }

    // Aplicar restricciones según tipo de negocio
    applyBusinessTypeRestrictions(settings.businessType || 'general');

    // Guardar fecha de registro si no existe
    if (!settings.registeredAt) {
        settings.registeredAt = new Date().toISOString();
        saveSettings();
    }
}

// ==========================================
// RESTRICCIONES POR TIPO DE NEGOCIO
// ==========================================
function applyBusinessTypeRestrictions(type) {
    // Módulos que se OCULTAN según tipo de negocio
    const hiddenModules = {
        general: [],       // Ve TODO
        restaurant: [],    // Ve TODO (mesas, cocina, insumos, recetas)
        food: [],          // Comidas rápidas = igual que restaurante
        store: ['mesas', 'insumos', 'recipes'],          // Ferretería/Tienda
        minimarket: ['mesas', 'insumos', 'recipes'],     // Minimarket
        pharmacy: ['mesas', 'insumos', 'recipes'],       // Droguería
        clothing: ['mesas', 'insumos', 'recipes'],       // Ropa
        beauty: ['mesas', 'insumos', 'recipes', 'inventory'],  // Peluquería (no maneja inventario pesado)
        gym: ['mesas', 'insumos', 'recipes', 'inventory'],     // Gimnasio
        services: ['mesas', 'insumos', 'recipes', 'inventory'] // Servicios generales
    };

    const toHide = hiddenModules[type] || [];
    if (toHide.length === 0) return;

    document.querySelectorAll('.nav-link').forEach(link => {
        const section = link.dataset.section;
        if (section && toHide.includes(section)) {
            link.parentElement.style.display = 'none';
        }
    });

    // Ocultar botones de cocina/mesero si no es tipo restaurante/comidas
    if (!['restaurant', 'food', 'general'].includes(type)) {
        document.querySelectorAll('[onclick*="openCocina"], [onclick*="openMesero"]').forEach(btn => {
            btn.style.display = 'none';
        });
        // Ocultar sección de pedidos pendientes en dashboard
        const pendingCard = document.getElementById('pending-orders-card');
        if (pendingCard) pendingCard.style.display = 'none';
    }

    // Cambiar categorías predeterminadas según tipo de negocio
    updateCategoriesForBusinessType(type);
}

function updateCategoriesForBusinessType(type) {
    const catSelect = document.getElementById('product-category');
    if (!catSelect) return;

    const categoriesByType = {
        restaurant: ['Platos Fuertes', 'Entradas', 'Bebidas', 'Postres', 'Desayunos', 'Snacks', 'Cafetería'],
        food: ['Hamburguesas', 'Pizzas', 'Perros', 'Bebidas', 'Combos', 'Postres', 'Adicionales'],
        store: ['Herramientas', 'Eléctrico', 'Plomería', 'Pinturas', 'Tornillos', 'Cerrajería', 'Otro'],
        minimarket: ['Bebidas', 'Snacks', 'Lácteos', 'Aseo', 'Granos', 'Enlatados', 'Otro'],
        pharmacy: ['Medicamentos', 'Cuidado Personal', 'Vitaminas', 'Bebés', 'Primeros Auxilios', 'Otro'],
        clothing: ['Camisas', 'Pantalones', 'Zapatos', 'Accesorios', 'Ropa Interior', 'Otro'],
        beauty: ['Cortes', 'Tintes', 'Uñas', 'Facial', 'Productos', 'Otro'],
        gym: ['Mensualidades', 'Suplementos', 'Ropa Deportiva', 'Accesorios', 'Clases', 'Otro'],
        services: ['Servicio Básico', 'Servicio Premium', 'Repuestos', 'Mantenimiento', 'Otro']
    };

    const categories = categoriesByType[type];
    if (!categories) return;

    // Guardar opciones existentes personalizadas
    const customOptions = [];
    catSelect.querySelectorAll('option').forEach(opt => {
        if (opt.value === '' || opt.value === '__custom__') return;
        const isDefault = Object.values(categoriesByType).flat().includes(opt.value) ||
            ['Ropa', 'Electrónica', 'Alimentos', 'Hogar', 'Belleza', 'Deportes', 'Accesorios', 'Tecnología', 'Salud', 'Mascotas', 'Papelería', 'Platos Fuertes', 'Entradas', 'Bebidas', 'Postres', 'Desayunos', 'Snacks', 'Cafetería', 'Otro'].includes(opt.value);
        if (!isDefault) customOptions.push(opt.value);
    });

    // Reconstruir el select con categorías del tipo de negocio
    catSelect.innerHTML = '<option value="">Seleccionar...</option>';
    categories.forEach(cat => {
        catSelect.innerHTML += `<option value="${cat}">${cat}</option>`;
    });
    // Agregar personalizadas del usuario
    customOptions.forEach(cat => {
        catSelect.innerHTML += `<option value="${cat}">⭐ ${cat}</option>`;
    });
    catSelect.innerHTML += '<option value="__custom__">✏️ Escribir otra...</option>';
}

function applyPlanRestrictions(plan) {
    const planData = PLANS[plan];
    if (!planData) return;

    const allNavLinks = document.querySelectorAll('.nav-link');
    allNavLinks.forEach(link => {
        const section = link.dataset.section;
        if (!section) return;

        if (planData.features.includes(section)) {
            link.parentElement.style.display = '';
        } else {
            link.parentElement.style.display = 'none';
        }
    });
}

function getPlanNameForFeature(feature) {
    if (['insumos', 'recipes', 'mesas'].includes(feature)) return 'Restaurante ($45.000/mes)';
    return 'Premium ($65.000/mes)';
}

// ==========================================
// PRODUCTOS DE PRUEBA (con fotos y descripciones)
// ==========================================
async function loadDemoProducts() {

    const demoProducts = [
        {
            name: 'Hamburguesa Clásica',
            category: 'Alimentos',
            quantity: 50,
            cost: 8000,
            margin: 50,
            price: 12000,
            minStock: 5,
            supplier: '',
            description: 'Carne 150g, lechuga, tomate, cebolla, salsa especial, pan artesanal',
            image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&h=300&fit=crop'
        },
        {
            name: 'Pizza Margarita',
            category: 'Alimentos',
            quantity: 30,
            cost: 10000,
            margin: 60,
            price: 16000,
            minStock: 5,
            supplier: '',
            description: 'Masa artesanal, salsa de tomate italiano, mozzarella fresca, albahaca',
            image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400&h=300&fit=crop'
        },
        {
            name: 'Tacos al Pastor',
            category: 'Alimentos',
            quantity: 80,
            cost: 3000,
            margin: 65,
            price: 5000,
            minStock: 10,
            supplier: '',
            description: '3 tacos con carne al pastor, piña, cilantro, cebolla y salsa verde',
            image: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=400&h=300&fit=crop'
        },
        {
            name: 'Ensalada César',
            category: 'Alimentos',
            quantity: 25,
            cost: 6000,
            margin: 55,
            price: 9500,
            minStock: 5,
            supplier: '',
            description: 'Lechuga romana, pollo grillado, crutones, parmesano, aderezo césar',
            image: 'https://images.unsplash.com/photo-1546793665-c74683f339c1?w=400&h=300&fit=crop'
        },
        {
            name: 'Limonada Natural',
            category: 'Alimentos',
            quantity: 100,
            cost: 1500,
            margin: 100,
            price: 3000,
            minStock: 10,
            supplier: '',
            description: 'Limón fresco exprimido, agua, hielo, endulzada al gusto',
            image: 'https://images.unsplash.com/photo-1621263764928-df1444c5e859?w=400&h=300&fit=crop'
        },
        {
            name: 'Café Latte',
            category: 'Alimentos',
            quantity: 60,
            cost: 2000,
            margin: 75,
            price: 3500,
            minStock: 10,
            supplier: '',
            description: 'Espresso doble con leche vaporizada y arte latte',
            image: 'https://images.unsplash.com/photo-1534778101976-62847782c213?w=400&h=300&fit=crop'
        },
        {
            name: 'Brownie con Helado',
            category: 'Alimentos',
            quantity: 20,
            cost: 4000,
            margin: 62,
            price: 6500,
            minStock: 5,
            supplier: '',
            description: 'Brownie de chocolate caliente con helado de vainilla y salsa de chocolate',
            image: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=400&h=300&fit=crop'
        },
        {
            name: 'Alitas BBQ',
            category: 'Alimentos',
            quantity: 40,
            cost: 7000,
            margin: 57,
            price: 11000,
            minStock: 5,
            supplier: '',
            description: '8 alitas crujientes bañadas en salsa BBQ ahumada, con palitos de apio',
            image: 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=400&h=300&fit=crop'
        }
    ];

    showAppLoading(true);
    let count = 0;
    for (const p of demoProducts) {
        const product = {
            ...p,
            id: generateId(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        products.push(product);
        await saveProduct(product);
        count++;
    }
    rebuildProductsIndex();
    renderAll();
    showAppLoading(false);
    showToast(`✅ ${count} productos de prueba cargados con fotos`, 'success');
}


// ==========================================
// DEMO COMPLETA DEL SISTEMA
// ==========================================
async function loadFullDemo() {
    const confirmed = await showConfirmModal('🧪 Cargar Demo Completa', 'Esto agregará productos, mesas, empleados, clientes, proveedores, ventas, gastos, insumos y recetas de prueba. ¿Continuar?');
    if (!confirmed) return;

    showAppLoading(true);
    showToast('⏳ Cargando demo completa...', 'info');

    try {
        // 1. PRODUCTOS (8 productos con categorías variadas)
        const demoProducts = [
            { name: 'Café Tinto Campesino', category: 'Cafetería', quantity: 120, cost: 800, margin: 65, price: 2500, minStock: 10, supplier: 'Café Colombia', description: 'Café colombiano filtrado, servido caliente', image: '' },
            { name: 'Buñuelo Calentano', category: 'Panadería', quantity: 45, cost: 1200, margin: 60, price: 3000, minStock: 8, supplier: 'Panadería El Sol', description: 'Buñuelo artesanal de queso', image: '' },
            { name: 'Pandebono Especial', category: 'Panadería', quantity: 35, cost: 1500, margin: 55, price: 3500, minStock: 5, supplier: 'Panadería El Sol', description: 'Pandebono grande con queso doble', image: '' },
            { name: 'Empanada Valluna de Carne', category: 'Frituras', quantity: 60, cost: 1000, margin: 65, price: 2800, minStock: 10, supplier: 'Distribuidora Luz', description: 'Empanada frita rellena de carne molida', image: '' },
            { name: 'Jugo de Lulo Natural', category: 'Bebidas', quantity: 40, cost: 2000, margin: 55, price: 4500, minStock: 5, supplier: 'Fruver Natural', description: 'Jugo natural sin azúcar añadida', image: '' },
            { name: 'Gaseosa Postobón 350ml', category: 'Bebidas', quantity: 80, cost: 1200, margin: 50, price: 2500, minStock: 15, supplier: 'Postobón', description: 'Gaseosa fría', image: '' },
            { name: 'Arroz Diana 1kg', category: 'Abarrotes', quantity: 150, cost: 3200, margin: 25, price: 4200, minStock: 20, supplier: 'Distribuidora San José', description: 'Arroz blanco premium', image: '' },
            { name: 'Aceite de Girasol 1L', category: 'Abarrotes', quantity: 8, cost: 9000, margin: 22, price: 11500, minStock: 5, supplier: 'Distribuidora San José', description: 'Aceite vegetal para cocina', image: '' },
            { name: 'Hamburguesa Clásica', category: 'Comidas', quantity: 30, cost: 8000, margin: 50, price: 15000, minStock: 5, supplier: '', description: 'Carne 150g, lechuga, tomate, salsa especial', image: '' },
            { name: 'Almuerzo Ejecutivo', category: 'Comidas', quantity: 25, cost: 6000, margin: 60, price: 12000, minStock: 3, supplier: '', description: 'Sopa, principio, arroz, carne, ensalada y jugo', image: '' }
        ];

        for (const p of demoProducts) {
            const product = { ...p, id: generateId(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
            products.push(product);
            await saveProduct(product);
        }

        // 2. MESAS (6 mesas)
        const demoMesas = ['Mesa 1', 'Mesa 2', 'Mesa 3', 'Mesa 4', 'Mesa 5', 'Mesa 6'];
        for (const name of demoMesas) {
            const mesa = { id: generateId(), name, capacity: 4, status: 'libre', createdAt: new Date().toISOString() };
            mesasList.push(mesa);
            await saveMesa(mesa);
        }

        // 3. EMPLEADOS (3 con PIN)
        const demoEmployees = [
            { name: 'Carlos (Dueño)', role: 'owner', pin: '1234' },
            { name: 'Laura (Cajera)', role: 'caja', pin: '5678' },
            { name: 'Miguel (Mesero)', role: 'waiter', pin: '0000' }
        ];
        for (const emp of demoEmployees) {
            const hashedPin = await hashPin(emp.pin);
            const employee = { id: generateId(), name: emp.name, email: '', role: emp.role, pin: hashedPin, active: true, createdAt: new Date().toISOString() };
            employees.push(employee);
            await saveEmployee(employee);
        }

        // 4. CLIENTES (4)
        const demoClients = [
            { name: 'María González', phone: '310 123 4567', email: 'maria@correo.com', notes: 'Cliente frecuente' },
            { name: 'Pedro Martínez', phone: '300 987 6543', email: '', notes: 'Pide siempre almuerzo' },
            { name: 'Ana López', phone: '315 456 7890', email: 'ana.lopez@mail.com', notes: 'Alérgica al gluten' },
            { name: 'Don Felipe Jaramillo', phone: '312 111 2222', email: '', notes: 'Fiado autorizado' }
        ];
        for (const c of demoClients) {
            const client = { id: generateId(), ...c, createdAt: new Date().toISOString() };
            clients.push(client);
            await saveClient(client);
        }

        // 5. PROVEEDORES (3)
        const demoSuppliers = [
            { name: 'Distribuidora San José', contact: 'Roberto Díaz', phone: '604 333 4444', products: 'Abarrotes, granos, aceites' },
            { name: 'Panadería El Sol', contact: 'Carmen Ruiz', phone: '310 555 6666', products: 'Buñuelos, pandebonos, pan' },
            { name: 'Fruver Natural', contact: 'Juan Torres', phone: '315 777 8888', products: 'Frutas, verduras, pulpas' }
        ];
        for (const s of demoSuppliers) {
            const supplier = { id: generateId(), ...s, createdAt: new Date().toISOString() };
            suppliers.push(supplier);
            await saveSupplier(supplier);
        }

        // 6. GASTOS (5)
        const today = new Date().toISOString().split('T')[0];
        const demoExpenses = [
            { concept: 'Arriendo del local', category: 'Arriendo', amount: 1500000, date: today },
            { concept: 'Recibo de luz', category: 'Servicios', amount: 180000, date: today },
            { concept: 'Internet y teléfono', category: 'Servicios', amount: 95000, date: today },
            { concept: 'Sueldo Laura (cajera)', category: 'Sueldos', amount: 1300000, date: today },
            { concept: 'Compra insumos cocina', category: 'Insumos', amount: 350000, date: today }
        ];
        for (const ex of demoExpenses) {
            const expense = { id: generateId(), ...ex };
            expenses.push(expense);
            await saveExpense(expense);
        }

        // 7. VENTAS SIMULADAS (últimos 7 días)
        const methods = ['Efectivo', 'Tarjeta', 'Transferencia'];
        for (let day = 0; day < 7; day++) {
            const salesCount = Math.floor(Math.random() * 5) + 3;
            for (let i = 0; i < salesCount; i++) {
                const product = demoProducts[Math.floor(Math.random() * demoProducts.length)];
                const qty = Math.floor(Math.random() * 3) + 1;
                const method = methods[Math.floor(Math.random() * methods.length)];
                const saleDate = new Date();
                saleDate.setDate(saleDate.getDate() - day);
                saleDate.setHours(Math.floor(Math.random() * 12) + 8, Math.floor(Math.random() * 60));
                
                const sale = {
                    id: generateId(),
                    productId: products.find(p => p.name === product.name)?.id || '',
                    productName: product.name,
                    quantity: qty,
                    price: product.price,
                    cost: product.cost,
                    discount: 0,
                    discountAmount: 0,
                    total: product.price * qty,
                    profit: (product.price - product.cost) * qty,
                    client: Math.random() > 0.7 ? demoClients[Math.floor(Math.random() * demoClients.length)].name : '',
                    method,
                    notes: '',
                    date: saleDate.toISOString(),
                    soldBy: demoEmployees[Math.floor(Math.random() * 2)].name
                };
                sales.push(sale);
                await saveSale(sale);
            }
        }

        // 8. INSUMOS (5)
        const demoInsumos = [
            { name: 'Café molido', unit: 'g', purchasePrice: 35000, purchaseQty: 1000, currentStock: 800, minStock: 200 },
            { name: 'Leche entera', unit: 'ml', purchasePrice: 8000, purchaseQty: 1000, currentStock: 600, minStock: 200 },
            { name: 'Queso campesino', unit: 'g', purchasePrice: 18000, purchaseQty: 500, currentStock: 350, minStock: 100 },
            { name: 'Carne molida', unit: 'g', purchasePrice: 28000, purchaseQty: 1000, currentStock: 500, minStock: 200 },
            { name: 'Pan hamburguesa', unit: 'unidad', purchasePrice: 6000, purchaseQty: 12, currentStock: 8, minStock: 3 }
        ];
        for (const ins of demoInsumos) {
            const insumo = { id: generateId(), ...ins, costPerUnit: ins.purchasePrice / ins.purchaseQty, createdAt: new Date().toISOString() };
            insumos.push(insumo);
            await firestoreOperation(() => userCollection('insumos').doc(insumo.id).set(insumo));
        }

        // Actualizar meta de ventas
        settings.monthlyGoal = 5000000;
        await saveSettings();

        // Rebuild everything
        rebuildProductsIndex();
        AppCache.clear();
        renderAll();
        renderHistory();
        renderClients();
        renderSuppliers();
        renderExpenses();
        renderInsumos();
        loadMesas();
        renderEmployees();
        renderGoalProgress();

        showAppLoading(false);
        showToast('🎉 Demo completa cargada: 10 productos, 6 mesas, 3 empleados, 4 clientes, 3 proveedores, ~30 ventas, 5 gastos, 5 insumos', 'success');
        addHistory('add', 'Demo completa del sistema cargada');

    } catch (error) {
        console.error('Error cargando demo:', error);
        showAppLoading(false);
        showToast('Error cargando demo: ' + error.message, 'error');
    }
}


// ==========================================
// ABRIR PANTALLAS EXTERNAS CON ROL
// ==========================================
function openCocina() {
    if (!sessionStorage.getItem('activeRole')) sessionStorage.setItem('activeRole', 'owner');
    window.open('cocina.html', '_blank');
}

function openMesero() {
    if (!sessionStorage.getItem('activeRole')) sessionStorage.setItem('activeRole', 'owner');
    window.open('mesero.html', '_blank');
}

// Reimprimir el último ticket (venta normal o del POS)
function reprintLastTicket() {
    const pos = (typeof lastPOSReceipt !== 'undefined') ? lastPOSReceipt : null;
    const useSale = lastSale && (!pos || new Date(lastSale.date) >= new Date(pos.date));
    if (useSale && typeof printSaleTicket === 'function') { printSaleTicket(lastSale); return; }
    if (pos && typeof printTableBillTicket === 'function') { printTableBillTicket(pos.title, pos.items, pos.total, pos.method, pos.received, pos.change); return; }
    showToast('Todavía no hay ventas en esta sesión para reimprimir', 'info');
}

function openTurno() {
    window.location.href = 'turno.html';
}
