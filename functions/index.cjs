'use strict';
const {onCall,HttpsError}=require('firebase-functions/v2/https');
const {initializeApp}=require('firebase-admin/app');
const {getFirestore}=require('firebase-admin/firestore');
const {createHandlers}=require('./cash-service.cjs');
initializeApp();
const handlers=createHandlers(getFirestore());
exports.cashSecure=onCall({region:'us-central1',maxInstances:10},async request=>{
 if(!request.auth)throw new HttpsError('unauthenticated','Inicia sesión');
 try{return await handlers.execute(request.auth.uid,request.data);}
 catch(e){const known=['permission-denied','invalid-argument','failed-precondition','not-found','already-exists'];const code=known.includes(e.code)?e.code:e.message==='permission-denied'?'permission-denied':'failed-precondition';throw new HttpsError(code,code==='permission-denied'?'Sin autorización':String(e.message||'Operación rechazada').slice(0,250));}
});
