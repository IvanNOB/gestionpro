const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {initializeApp,deleteApp}=require('firebase/app');
const {getFirestore,connectFirestoreEmulator,collection,doc,getDocFromServer,runTransaction,disableNetwork,enableNetwork,terminate}=require('firebase/firestore');
const src=fs.readFileSync(path.join(__dirname,'../cash-core.js'),'utf8');
const legacy=fs.readFileSync(path.join(__dirname,'../cash-legacy.js'),'utf8');
if(!process.env.FIRESTORE_EMULATOR_HOST)throw Error('Refusing to test outside Firestore emulator');
let serial=0;
function client(business,label){
 const app=initializeApp({projectId:'demo-gestionpro-cash'},label+'-'+(++serial));
 const firestore=getFirestore(app);const [host,port]=process.env.FIRESTORE_EMULATOR_HOST.split(':');connectFirestoreEmulator(firestore,host,Number(port));
 const wrap=r=>({raw:r,id:r.id,get:async()=>{const snap=await getDocFromServer(r);return {exists:snap.exists(),data:()=>snap.data()}}});
 const userCollection=name=>({doc:id=>wrap(id===undefined?doc(collection(firestore,'users',business,name)):doc(firestore,'users',business,name,id))});
 const db={runTransaction:fn=>runTransaction(firestore,tx=>fn({get:async r=>{const d=await tx.get(r.raw);return {exists:d.exists(),data:()=>d.data()};},set:(r,d)=>tx.set(r.raw,d),update:(r,d)=>tx.update(r.raw,d),delete:r=>tx.delete(r.raw)}),{maxAttempts:10})};
 const storage=new Map(),localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
 let isOnline=true;const module={exports:{}},sessionStorage={getItem:k=>k==='activeRole'?'owner':label},currentUser={uid:business};
 new Function('module','db','userCollection','sessionStorage','currentUser','localStorage',src)(module,db,userCollection,sessionStorage,currentUser,localStorage);
 const C=module.exports.createCashCore({db,userCollection,online:()=>isOnline,role:'owner',actor:label});
 return {C,business,firestore,db,userCollection,setOnline:v=>isOnline=v,close:async()=>{await terminate(firestore);await deleteApp(app);}};
}
function line(id,total=1000){return {id,productName:'Producto de prueba',quantity:1,total,profit:500,method:'Efectivo'};}
test('two independent clients share one opening, one ledger, and one final close',async()=>{
 const biz='concurrency-'+Date.now(),a=client(biz,'a'),b=client(biz,'b');
 try{
  const openings=await Promise.allSettled([a.C.open(10000,'noche'),b.C.open(10000,'noche')]);assert.equal(openings.filter(x=>x.status==='fulfilled').length,1);
  const shift=await a.C.current();
  await Promise.all([a.C.sales([line('first')]),b.C.sales([line('second',2000)])]);
  const s=await a.C.current();assert.equal(s.id,shift.id);assert.equal(s.totals.sales,3000);assert.equal(s.version,2);
  const dup=await Promise.allSettled([a.C.sales([line('duplicate')]),b.C.sales([line('duplicate')])]);assert.equal(dup.filter(x=>x.status==='fulfilled').length,1);
  const before=await a.C.current();assert.equal(before.totals.sales,4000);
  await a.C.submitCount(shift.id,{10000:1,2000:2},'',before.version);
  const closures=await Promise.all([a.C.finalize(shift.id),b.C.finalize(shift.id)]);
  assert.deepEqual(closures[0],closures[1]);assert.equal(closures[0].expected,14000);assert.equal(await a.C.current(),null);
 }finally{await Promise.all([a.close(),b.close()]);}
});
test('application blocks detected offline state and reconciles safely with the emulator after reconnect',async()=>{
 const a=client('offline-'+Date.now(),'offline');
 try{
  const sh=await a.C.open(1000,'todo');await disableNetwork(a.firestore);a.setOnline(false);
  await assert.rejects(a.C.sales([line('offline-sale')]));
  assert.equal(a.C.pendingOperations().length,1);
  await enableNetwork(a.firestore);a.setOnline(true);const pending=await a.C.verifyPending();assert.equal(pending.length,1);assert.equal(pending[0].confirmed,false);
  const cancel=await a.C.cancelPending(pending[0].id,'Verificación física de prueba: no cobrado');assert.equal(cancel.status,'cancelled');assert.equal(a.C.pendingOperations().length,0);
  await assert.rejects(a.C.sales([line('offline-sale')]));assert.equal((await a.C.current()).totals.sales,0);
  await a.C.sales([line('new-sale')]);assert.equal((await a.C.current()).id,sh.id);assert.equal((await a.C.current()).totals.sales,1000);
 }finally{await a.close();}
});
test('legacy documents stay unchanged during isolated migration',async()=>{
 const a=client('migration-'+Date.now(),'migration');
 try{
  const old={id:'legacy1',time:'2026-12-05T23:00:00Z',amount:20000,shift:'noche'};
  const closed={id:'legacyClose',closedAt:'2026-12-06T06:00:00Z',totalNum:30000};
  await a.db.runTransaction(async tx=>{tx.set(a.userCollection('cashOpenings').doc(old.id),old);tx.set(a.userCollection('cashCloses').doc(closed.id),closed);});
  // Use actual emulator query for the legacy audit.
  const {getDocsFromServer}=require('firebase/firestore');
  const m={exports:{}};new Function('module',legacy)(m);const legacyApi=m.exports;
  globalThis.CashLegacy={inspect:async()=>{const [o,c]=await Promise.all([getDocsFromServer(collection(a.firestore,'users',a.business,'cashOpenings')),getDocsFromServer(collection(a.firestore,'users',a.business,'cashCloses'))]);return legacyApi.assess(o.docs.map(d=>d.data()),c.docs.map(d=>d.data()));}};
  try{await assert.rejects(a.C.open(0,'todo'));await a.C.acknowledgeLegacy('Conciliación de prueba verificada');const sh=await a.C.open(10000,'noche');assert.equal(sh.amount,10000);
  assert.deepEqual((await a.userCollection('cashOpenings').doc(old.id).get()).data(),old);assert.deepEqual((await a.userCollection('cashCloses').doc(closed.id).get()).data(),closed);}finally{delete globalThis.CashLegacy;}
 }finally{await a.close();}
});

test('lost acknowledgement after commit is recovered using the real receipt',async()=>{
 const a=client('lost-ack-'+Date.now(),'a');
 try{
  await a.C.open(0,'todo');const original=a.db.runTransaction;
  a.db.runTransaction=async fn=>{await original(fn);const error=new Error('Simulated lost acknowledgement after actual commit');error.code='unavailable';throw error;};
  const posted=await a.C.sales([line('lost-ack',5000)]);assert.equal(posted.id,'sale_lost-ack');assert.equal(a.C.pendingOperations().length,0);
  a.db.runTransaction=original;assert.equal((await a.C.current()).totals.sales,5000);await assert.rejects(a.C.sales([line('lost-ack',5000)]));
 }finally{await a.close();}
});
test('sale concurrent with count cannot be silently left outside the closure',async()=>{
 const biz='count-race-'+Date.now(),a=client(biz,'a'),b=client(biz,'b');
 try{
  const shift=await a.C.open(0,'todo');const s=await a.C.current();
  const results=await Promise.allSettled([a.C.submitCount(shift.id,{},'',s.version),b.C.sales([line('racing')])]);
  assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
  const current=await a.C.current();
  if(current.status==='review'){assert.equal(current.totals.sales,0);assert.equal((await a.C.finalize(shift.id)).expected,0);}
  else{assert.equal(current.totals.sales,1000);await a.C.submitCount(shift.id,{1000:1},'',current.version);assert.equal((await a.C.finalize(shift.id)).expected,1000);}
 }finally{await Promise.all([a.close(),b.close()]);}
});
