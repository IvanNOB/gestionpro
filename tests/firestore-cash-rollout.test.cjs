const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {initializeTestEnvironment,assertFails,assertSucceeds}=require('@firebase/rules-unit-testing');
const {doc,collection,getDoc,getDocs,setDoc,updateDoc,deleteDoc,runTransaction}=require('firebase/firestore');
const {createCashCore}=require('../cash-core.js');
if(!process.env.FIRESTORE_EMULATOR_HOST)throw Error('Isolated emulator only');
test('legacy stores keep selling; activation is per-store, atomic, and blocks stale financial clients',async()=>{
 const [host,port]=process.env.FIRESTORE_EMULATOR_HOST.split(':');
 const env=await initializeTestEnvironment({projectId:'demo-gestionpro-rollout',firestore:{host,port:Number(port),rules:fs.readFileSync(path.join(__dirname,'../security/firestore-cash-rollout.rules'),'utf8')}});
 const a=env.authenticatedContext('a').firestore(),b=env.authenticatedContext('b').firestore(),publicDb=env.unauthenticatedContext().firestore();
 const ref=(db,uid,c,id)=>doc(db,'users',uid,c,id);
 const make=(db,uid,role='owner')=>{
 const wrap=r=>({raw:r,id:r.id,get:async()=>{const s=await getDoc(r);return {exists:s.exists(),data:()=>s.data()};}});
 const userCollection=c=>({doc:id=>wrap(id===undefined?doc(collection(db,'users',uid,c)):ref(db,uid,c,id))});
 const adapter={runTransaction:fn=>runTransaction(db,tx=>fn({get:async r=>{const s=await tx.get(r.raw);return {exists:s.exists(),data:()=>s.data()};},set:(r,d)=>tx.set(r.raw,d),update:(r,d)=>tx.update(r.raw,d),delete:r=>tx.delete(r.raw)}))};
 return createCashCore({db:adapter,userCollection,role,actor:role,server:true,legacy:{inspect:async()=>({openings:1,closes:1,possibleOpenings:[],ambiguous:true})}});
 };
 try{
  await env.withSecurityRulesDisabled(async ctx=>{const db=ctx.firestore();for(const uid of ['a','b']){await setDoc(doc(db,'users',uid),{settings:{businessName:uid}});await setDoc(ref(db,uid,'products','p'),{name:'P',quantity:100});await setDoc(ref(db,uid,'cashCloses','historic'),{totalNum:1000,closedAt:'2026-01-01'});await setDoc(ref(db,uid,'cashOpenings','historic'),{amount:1000});await setDoc(ref(db,uid,'debts','d'),{paid:0,amount:5000});await setDoc(ref(db,uid,'orders','o'),{status:'ready'});await setDoc(ref(db,uid,'deliveryOrders','d'),{status:'listo'});await setDoc(ref(db,uid,'quotes','q'),{status:'pendiente'});}});
  await assertSucceeds(setDoc(ref(a,'a','sales','legacy'),{total:1000}));await assertSucceeds(setDoc(ref(b,'b','sales','legacy'),{total:1000}));
  await assertSucceeds(getDocs(collection(publicDb,'users','a','products')));await assertFails(getDocs(collection(publicDb,'users','a','sales')));await assertFails(setDoc(ref(b,'a','sales','cross'),{total:1}));
  await assertFails(setDoc(ref(a,'a','cashState','current'),{mode:'v2',activeId:'missing'}));await assert.rejects(make(a,'a','caja').activate(10000,'noche','nota'));
  const A=make(a,'a');const result=await Promise.allSettled([A.activate(10000,'noche','Conciliación verificada'),make(a,'a').activate(10000,'noche','Duplicado')]);assert.equal(result.filter(r=>r.status==='fulfilled').length,1);const s=await A.current();
  assert.equal(s.amount,10000);assert.equal((await getDoc(ref(a,'a','cashState','current'))).data().mode,'v2');assert.equal((await getDoc(ref(a,'a','cashCloses','historic'))).data().totalNum,1000);
  await assertSucceeds(setDoc(ref(b,'b','sales','next'),{total:3000}));await assertSucceeds(setDoc(ref(b,'b','cashCloses','next'),{totalNum:3000}));
  await assertFails(setDoc(ref(a,'a','sales','stale'),{total:1000}));await assertFails(setDoc(ref(a,'a','expenses','stale'),{amount:1000}));await assertFails(setDoc(ref(a,'a','returns','stale'),{amount:1000}));await assertFails(setDoc(ref(a,'a','cashOpenings','stale'),{amount:0}));await assertFails(setDoc(ref(a,'a','cashCloses','stale'),{totalNum:1000}));await assertFails(updateDoc(ref(a,'a','debts','d'),{paid:1000}));await assertFails(updateDoc(ref(a,'a','deliveryOrders','d'),{status:'entregado'}));await assertFails(updateDoc(ref(a,'a','quotes','q'),{status:'convertida'}));await assertFails(updateDoc(ref(a,'a','orders','o'),{status:'completed'}));await assertFails(updateDoc(ref(a,'a','cashState','current'),{mode:'legacy'}));await assertFails(deleteDoc(ref(a,'a','cashState','current')));
  const sale=(id,total=1000)=>({id,productId:'p',productName:'Producto',quantity:1,total,profit:500,method:'Efectivo'});
  await A.sales([sale('new1')],{prepare:async tx=>[...await A.stock(tx,[sale('new1')],[],true),{collection:'orders',id:'o',update:true,data:{status:'completed'}}]});
  await assertFails(setDoc(ref(a,'a','sales','forged'),{total:1000,cashOperationId:'sale_new1'}));
  await A.movement('abono',2000,'Efectivo','abono',{id:'abono-1',prepare:async()=>[{collection:'debts',id:'d',update:true,data:{paid:2000}}]});
  await A.movement('gasto',1000,'Efectivo','gasto',{id:'gasto-1',records:[{collection:'expenses',id:'gasto-1',data:{amount:1000}}]});
  const current=await A.current();assert.equal(current.totals.sales,1000);assert.equal(A.expected(current),12000);await A.submitCount(s.id,{10000:1,2000:1},'',current.version);const closed=await A.finalize(s.id);assert.equal(closed.expected,12000);assert.equal(closed.difference,0);
  await assertFails(setDoc(ref(a,'a','sales','after-close'),{total:1000}));await assert.rejects(A.sales([sale('after-close')]));const next=await A.open(5000,'mañana');assert.notEqual(next.id,s.id);await A.sales([sale('next-shift')]);assert.equal((await A.current()).totals.sales,1000);
 }finally{await env.cleanup();}
});
