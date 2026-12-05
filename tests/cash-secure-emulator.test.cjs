const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {initializeTestEnvironment,assertFails,assertSucceeds}=require('@firebase/rules-unit-testing');
const {doc,getDoc,setDoc,updateDoc}=require('firebase/firestore');
const {initializeApp,deleteApp}=require('firebase-admin/app');
const {getFirestore}=require('firebase-admin/firestore');
const {createHandlers}=require('../functions/cash-service.cjs');
if(!process.env.FIRESTORE_EMULATOR_HOST)throw Error('Refusing real Firebase');
test('isolated rules + trusted backend: owner, cashier, waiter and separate tenant',async()=>{
 const projectId='demo-gestionpro-secure';const [host,port]=process.env.FIRESTORE_EMULATOR_HOST.split(':');
 const env=await initializeTestEnvironment({projectId,firestore:{host,port:Number(port),rules:fs.readFileSync(path.join(__dirname,'../security/firestore-cash-pilot.rules'),'utf8')}});
 const app=initializeApp({projectId},'secure-test');const admin=getFirestore(app),handler=createHandlers(admin);
 const owner='test-owner',cashier='test-cashier',waiter='test-waiter';
 const tenant=admin.collection('users').doc(owner);
 const run=(uid,action,payload={},businessId=owner)=>handler.execute(uid,{businessId,action,payload});
 const f=(ctx,c,d)=>doc(ctx.firestore(),'users',owner,c,d);
 const o=env.authenticatedContext(owner),c=env.authenticatedContext(cashier),w=env.authenticatedContext(waiter);
 try{
  await assert.rejects(run(owner,'open',{amount:10000,shift:'noche'}));
  await tenant.collection('cashSecurity').doc('config').set({mode:'individual-v1'});
  await tenant.collection('products').doc('coffee').set({name:'Café de prueba',price:5000,cost:1000,quantity:10});
  await run(owner,'enroll',{uid:cashier,role:'caja',active:true});await run(owner,'enroll',{uid:waiter,role:'waiter',active:true});
  await assertFails(setDoc(f(o,'cashSecurity','config'),{mode:'off'}));await assertFails(setDoc(f(c,'cashMembers',cashier),{role:'owner'}));
  await assertFails(setDoc(f(o,'sales','fake'),{total:1}));await assertFails(setDoc(f(c,'cashCloses','fake'),{status:'closed'}));
  const shift=await run(cashier,'open',{amount:10000,shift:'noche'});
  await assertFails(getDoc(f(c,'cashOpenings',shift.id)));await assertSucceeds(getDoc(f(o,'cashOpenings',shift.id)));
  await assert.rejects(run(waiter,'sell',{operationId:'waiter',method:'Efectivo',items:[{productId:'coffee',quantity:1}]}));
  await assert.rejects(run('other-user','current'));await assert.rejects(run(cashier,'finalize',{shiftId:shift.id}));
  await assert.rejects(run(cashier,'sell',{operationId:'discount',method:'Efectivo',discount:1000,items:[{productId:'coffee',quantity:1}]}));
  const result=await run(cashier,'sell',{operationId:'cashier_sale',method:'Efectivo',items:[{productId:'coffee',quantity:2,total:1,price:1}],role:'owner'});
  assert.equal(result.total,10000);assert.equal((await tenant.collection('products').doc('coffee').get()).data().quantity,8);
  const view=await run(cashier,'current');assert.equal(view.totals,undefined);assert.equal(view.amount,undefined);
  await assert.rejects(run(cashier,'history'));await assert.rejects(run(cashier,'recount',{shiftId:shift.id,note:'fake'}));
  const count=await run(cashier,'count',{shiftId:shift.id,counts:{10000:2},version:view.version});assert.equal(count.counted,20000);assert.equal(count.difference,undefined);
  await assertFails(updateDoc(f(c,'cashOpenings',shift.id),{status:'closed'}));
  const close=await run(owner,'finalize',{shiftId:shift.id});assert.equal(close.expected,20000);assert.equal(close.difference,0);
  await run(owner,'enroll',{uid:cashier,role:'caja',active:false});await assert.rejects(run(cashier,'current'));
 }finally{await env.cleanup();await deleteApp(app);}
});
