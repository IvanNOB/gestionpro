const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../cash-core.js'),compat=require('../cash-compat.js');
test('legacy reporting period stays open across Colombian midnight',()=>{
 const close={id:'prev',closedAt:'2026-12-05T22:00:00.000Z'},opening={time:'2026-12-05T22:05:00.000Z',amount:50000};
 const before=compat.activePeriod(close,opening,null,'2026-12-06T04:59:59.999Z'),after=compat.activePeriod(close,opening,null,'2026-12-06T05:00:01.000Z');
 assert.equal(before.id,after.id);assert.equal(before.start,after.start);assert.equal(after.start,close.closedAt);
 const next=compat.activePeriod({id:'new',periodEnd:'2026-12-06T05:00:00.000Z',closedAt:'2026-12-06T05:00:10.000Z'},opening,null,'2026-12-06T06:00:00.000Z');
 assert.equal(next.start,'2026-12-06T05:00:00.000Z');assert.equal(next.explicit,null);
});
test('legacy sales use real payment methods, exclude voids and avoid double-counted expenses',()=>{
 const start='2026-12-05T23:00:00.000Z',end='2026-12-06T06:00:00.000Z';
 const sales=[{method:'Efectivo',total:10000,profit:4000,quantity:1},{method:'Nequi',total:5000,profit:2000,quantity:1},{method:'Efectivo',total:100000,profit:1,voided:true}];
 const expenses=[{amount:3000,method:'Efectivo',createdAt:'2026-12-06T05:30:00.000Z'},{amount:1000,method:'Efectivo',createdAt:'2026-12-05T22:30:00.000Z'}];
 const movements=[{kind:'gasto',delta:C.deltaForMovement('gasto',3000,'Efectivo')},{kind:'abono',delta:C.deltaForMovement('abono',1000,'Efectivo')}];
 const r=compat.summarize(sales,expenses,movements,start,end);
 assert.equal(r.totals.sales,15000);assert.equal(r.totals.cash,10000);assert.equal(r.totals.transfer,5000);assert.equal(r.totals.expenses,3000);assert.equal(C.expected({amount:50000,totals:r.totals}),58000);assert.equal(r.warnings.length,0);
});
test('unknown historic expenses are flagged rather than invented or treated as cash',()=>{
 const r=compat.summarize([], [{amount:3000,date:'2026-12-05',method:'Efectivo'},{amount:1000,date:'2026-12-06'}],[],'2026-12-05T23:00:00.000Z','2026-12-06T06:00:00.000Z');
 assert.equal(r.warnings.length,2);assert.equal(r.totals.expenseCash,0);
});
test('existing page loads shared new dashboard without activation link',()=>{
 const r=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
 const html=r('index.html'),app=r('app.js');
 assert.match(html,/cash-compat\.js/);assert.match(html,/cash-ui\.js/);assert.match(app,/function renderCashClose\(\)\{ CashUI.refresh\(\); \}/);assert.doesNotMatch(app,/CashRollout\?\.offer/);
 assert.match(r('modules-extra.js'),/function openCashRegister\(\)\{ document.querySelector/);
});

test('a stale historic close without an opening does not accumulate months of sales',()=>{const p=compat.activePeriod({id:'old',closedAt:'2026-09-01T04:02:01.856Z'},null,{date:'2026-09-02T10:00:00Z'},'2026-12-05T23:00:00Z');assert.equal(p.start,'2026-12-05T05:00:00.000Z');assert.equal(p.unanchored,true);assert.equal(p.inclusive,true);});

test('period ids stay under the Firestore id limit after hundreds of closes',()=>{
 let id='initial';const seen=new Set();
 for(let i=0;i<400;i++){const p=compat.activePeriod({id,closedAt:'2026-12-05T22:00:00.000Z'},null,null,'2026-12-06T06:00:00.000Z');assert.ok(Buffer.byteLength(p.id)<=1007,'id too long at close '+i);assert.ok(!seen.has(p.id),'repeated id at close '+i);seen.add(p.id);id=p.id;}
 const short=compat.activePeriod({id:'compat_compat_initial',closedAt:'2026-12-05T22:00:00.000Z'},null,null,'2026-12-06T06:00:00.000Z');
 assert.equal(short.id,'compat_compat_compat_initial');
});
