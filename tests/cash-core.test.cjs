// Run with: node --test tests/cash-core.test.cjs
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../cash-core.js'),'utf8');
function harness(){
 const store=new Map();let id=0,role='owner';
 const clone=x=>JSON.parse(JSON.stringify(x));
 const snap=k=>({exists:store.has(k),data:()=>store.has(k)?clone(store.get(k)):undefined});
 const collection=name=>({doc:x=>{const key=name+'/'+(x??'auto'+(++id));return {key,id:key.split('/').pop(),get:async()=>snap(key)}}});
 const db={runTransaction:async fn=>{const writes=[];const tx={get:async r=>snap(r.key),set:(r,d)=>writes.push(()=>store.set(r.key,clone(d))),update:(r,d)=>writes.push(()=>store.set(r.key,{...store.get(r.key),...clone(d)})),delete:r=>writes.push(()=>store.delete(r.key))};const out=await fn(tx);writes.forEach(w=>w());return out;}};
 const module={exports:{}},storage={getItem:k=>k==='activeRole'?role:k==='activeEmployee'?'TEST':null};
 new Function('module','db','userCollection','sessionStorage',code)(module,db,collection,storage);
 return {C:module.exports,store,role:r=>role=r};
}
test('Colombia: fecha UTC y paso de medianoche no cambian el turno',async()=>{
 const {C}=harness();
 assert.equal(C.businessDate('2026-12-06T00:00:00Z'),'2026-12-05');
 assert.equal(C.businessDate('2026-12-06T04:59:59Z'),'2026-12-05');
 assert.equal(C.businessDate('2026-12-06T05:00:00Z'),'2026-12-06');
 const shift=await C.open(100000,'noche');
 const line=id=>({id,productName:'Prueba',quantity:1,total:1000,profit:500,method:'Efectivo'});
 const a={...line('a'),date:'2026-12-06T04:59:00Z'},b={...line('b'),date:'2026-12-06T05:01:00Z'};
 await C.sales([a]);await C.sales([b]);assert.equal(a.shiftId,shift.id);assert.equal(b.shiftId,shift.id);assert.equal((await C.current()).totals.sales,2000);
});
test('conciliación, permisos UI, revisión y cierre idempotente',async()=>{
 const {C,role}=harness();const shift=await C.open(100000,'noche');await assert.rejects(C.open(0,'todo'));
 const sale=(id,total,method)=>({id,productName:'Prueba',quantity:1,total,profit:0,method});
 const a=sale('a',450000,'Efectivo');await C.sales([a]);await C.sales([sale('b',320000,'Transferencia'),sale('c',80000,'Tarjeta')]);await assert.rejects(C.sales([a]));
 await C.movement('abono',30000,'Efectivo','Abono');await C.movement('gasto',65000,'Efectivo','Gasto');await C.movement('devolucion',15000,'Efectivo','Devolución');
 const s=await C.current();assert.equal(C.expected(s),500000);
 const counts={100000:2,50000:3,20000:4,10000:4,5000:2,2000:3,1000:4};assert.equal(C.countCash(counts),490000);
 role('caja');await C.submitCount(shift.id,counts,'',s.version);await assert.rejects(C.finalize(shift.id));await assert.rejects(C.sales([sale('d',10,'Efectivo')]));
 role('owner');await assert.rejects(C.finalize(shift.id));const close=await C.finalize(shift.id,'Diferencia confirmada');assert.equal(close.difference,-10000);assert.deepEqual(await C.finalize(shift.id,'Otro motivo'),close);assert.equal(await C.current(),null);
});
test('descuento distribuido y métodos no efectivos excluidos del arqueo',()=>{
 const {C}=harness();const lines=C.discountLines([{total:10000,cost:4000,quantity:1},{total:20000,cost:10000,quantity:1}],3000);
 assert.equal(lines.reduce((a,x)=>a+x.total,0),27000);assert.equal(lines.reduce((a,x)=>a+x.discountAmount,0),3000);
 let t=C.add(C.empty(),C.deltaForSale([{total:10000,quantity:1,profit:5000,method:'Efectivo'},{total:20000,quantity:1,profit:5000,method:'Tarjeta'}]));t=C.add(t,C.deltaForMovement('gasto',3000,'Transferencia'));assert.equal(C.expected({amount:1000,totals:t}),11000);
});
test('no se puede confirmar un conteo desactualizado',async()=>{
 const {C}=harness();const s=await C.open(1000,'todo');await C.movement('ingreso',1000,'Efectivo','prueba');await assert.rejects(C.submitCount(s.id,{1000:1},'',s.version));
});
