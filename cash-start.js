'use strict';
let currentUser=null;
function userCollection(name){return db.collection('users').doc(currentUser.uid).collection(name);}
const statusEl=document.getElementById('status'),form=document.getElementById('activate-form'),button=document.getElementById('activate');
auth.onAuthStateChanged(async user=>{
 if(!user){location.replace('login.html');return;}
 if(sessionStorage.getItem('activeRole')!=='owner'){statusEl.textContent='Solo el dueño puede activar el nuevo sistema. Inicia sesión como propietario.';return;}
 currentUser=user;
 try{const profile=await db.collection('users').doc(user.uid).get({source:'server'});if(!profile.exists||profile.data().blocked===true)throw Error('Negocio no disponible');
 const state=await userCollection('cashState').doc('current').get({source:'server'});if(state.data()?.mode==='v2'){location.replace('index-v2.html');return;}
 const audit=await CashLegacy.inspect();statusEl.textContent='Historial encontrado: '+audit.openings+' aperturas y '+audit.closes+' cierres anteriores. '+audit.possibleOpenings.length+' aperturas requieren revisión por fecha. Ningún registro anterior se modificará.';form.hidden=false;
 }catch(e){statusEl.textContent='No se pudo verificar el negocio. No se activó nada. '+e.message;}
});
form.addEventListener('submit',async e=>{
 e.preventDefault();if(button.disabled||!currentUser||!form.reportValidity())return;
 if(!confirm('¿Confirmas que todos los dispositivos terminaron de cobrar y que esta es la base física de la primera caja nueva?'))return;
 button.disabled=true;statusEl.textContent='Verificando operaciones pendientes y apertura...';
 try{await db.waitForPendingWrites();const opening=await CashCore.activate(Number(document.getElementById('base').value),document.getElementById('shift').value,document.getElementById('note').value);
 try{localStorage.setItem('gestionpro:cash-mode:'+currentUser.uid,'v2');}catch(e){}
 statusEl.textContent='Caja activada. Abriendo panel...';location.replace('index-v2.html');
 }catch(e){statusEl.textContent='No se confirmó la activación: '+e.message+'. Verifica el estado antes de repetir.';try{const s=await userCollection('cashState').doc('current').get({source:'server'});if(s.data()?.mode==='v2'){location.replace('index-v2.html');return;}}catch(err){}button.disabled=false;}
});
