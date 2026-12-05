const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {initializeTestEnvironment,assertFails,assertSucceeds}=require('@firebase/rules-unit-testing');
const {doc,collection,getDoc,getDocs,setDoc,updateDoc,deleteDoc}=require('firebase/firestore');
if(!process.env.FIRESTORE_EMULATOR_HOST)throw Error('Only run in isolated emulator');
test('compatibility rules preserve owners, verified administrator and public QR, deny outsiders',async()=>{
 const [host,port]=process.env.FIRESTORE_EMULATOR_HOST.split(':');
 const env=await initializeTestEnvironment({projectId:'demo-gestionpro-tenant',firestore:{host,port:Number(port),rules:fs.readFileSync(path.join(__dirname,'../security/firestore-tenant-compat.rules'),'utf8')}});
 const publicDb=env.unauthenticatedContext().firestore(),a=env.authenticatedContext('business-a').firestore(),b=env.authenticatedContext('business-b').firestore(),admin=env.authenticatedContext('admin',{email:'kalethcano0216@gmail.com',email_verified:true}).firestore(),fake=env.authenticatedContext('fake',{email:'kalethcano0216@gmail.com',email_verified:false}).firestore();
 try{
  await env.withSecurityRulesDisabled(async ctx=>{const db=ctx.firestore();await setDoc(doc(db,'users/business-a'),{settings:{businessName:'A'}});await setDoc(doc(db,'users/business-b'),{settings:{businessName:'B'}});await setDoc(doc(db,'users/business-a/products/p'),{name:'P',price:1000});for(const col of ['sales','cashCloses','cashOpenings','employees','orders','expenses','clients','debts'])await setDoc(doc(db,'users/business-a/'+col+'/x'),{value:1});});
  await assertSucceeds(getDoc(doc(publicDb,'users/business-a')));
  await assertSucceeds(getDocs(collection(publicDb,'users/business-a/products')));
  await assertFails(getDocs(collection(publicDb,'users')));
  await assertFails(getDocs(collection(a,'users')));
  await assertSucceeds(getDocs(collection(admin,'users')));
  await assertSucceeds(updateDoc(doc(a,'users/business-a'),{lastLogin:'test'}));
  await assertSucceeds(setDoc(doc(b,'users/business-b/sales/s'),{total:1}));
  await assertSucceeds(setDoc(doc(env.authenticatedContext('new-owner').firestore(),'users/new-owner'),{settings:{}}));
  await assertSucceeds(updateDoc(doc(admin,'users/business-a'),{blocked:true}));
  await assertSucceeds(updateDoc(doc(admin,'users/business-a/employees/x'),{active:false}));
  await assertFails(updateDoc(doc(b,'users/business-a'),{blocked:true}));
  await assertFails(updateDoc(doc(fake,'users/business-a'),{blocked:true}));
  await assertFails(setDoc(doc(publicDb,'users/business-a/products/p'),{price:0}));
  await assertFails(updateDoc(doc(b,'users/business-a/products/p'),{price:0}));
  for(const col of ['sales','cashCloses','cashOpenings','employees','orders','expenses','clients','debts']){
   const target='users/business-a/'+col+'/x';
   await assertSucceeds(getDoc(doc(a,target)));
   await assertSucceeds(getDoc(doc(admin,target)));
   await assertFails(getDoc(doc(publicDb,target)));
   await assertFails(getDocs(collection(b,'users/business-a/'+col)));
   await assertFails(updateDoc(doc(b,target),{value:2}));
   await assertFails(deleteDoc(doc(b,target)));
   await assertSucceeds(updateDoc(doc(a,target),{value:3}));
  }
 }finally{await env.cleanup();}
});
