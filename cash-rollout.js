/* Caja V2 is the only supported runtime. Never fall back to legacy writes. */
(function(root){
'use strict';
function modeOf(data){return data?.mode==='v2'?'v2':'migration';}
function pageFor(page){if(!['index','mesero'].includes(page))throw Error('Página inválida');return page+'.html';}
async function resolve(uid){const snap=await db.collection('users').doc(uid).collection('cashState').doc('current').get({source:'server'});return modeOf(snap.data());}
function showBlocked(message){if(document.getElementById('cash-mode-blocked'))return;const el=document.createElement('div');el.id='cash-mode-blocked';el.style.cssText='position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:#071321;padding:24px;color:white';const box=document.createElement('div');box.style.cssText='max-width:440px;padding:24px;background:#122740;border:1px solid #34516e;border-radius:16px;font:16px system-ui';const h=document.createElement('h2');h.textContent='Caja V2';const p=document.createElement('p');p.textContent=message;const btn=document.createElement('button');btn.textContent='Reintentar';btn.style.cssText='padding:12px;border-radius:8px;cursor:pointer';btn.onclick=()=>location.reload();box.append(h,p,btn);el.append(box);document.body.append(el);}
let unsubscribe=null;
function observe(uid){if(unsubscribe)unsubscribe();unsubscribe=db.collection('users').doc(uid).collection('cashState').doc('current').onSnapshot({includeMetadataChanges:true},snap=>{if(snap.metadata.fromCache||snap.metadata.hasPendingWrites)return;if(modeOf(snap.data())!=='v2')showBlocked('La caja requiere verificación. No repitas cobros pendientes. Recarga y consulta al dueño.');},()=>{});}
async function route(uid,isV2,page){if(!isV2){location.replace(pageFor(page)+location.search+location.hash);return false;}try{const mode=await resolve(uid);if(mode!=='v2'){location.replace('cash-start.html?next='+encodeURIComponent(pageFor(page)));return false;}observe(uid);return true;}catch(e){showBlocked('No se pudo verificar Caja V2 con el servidor. Comprueba la conexión antes de continuar.');return false;}}
root.CashRollout={modeOf,pageFor,resolve,route};if(typeof module!=='undefined')module.exports=root.CashRollout;
})(typeof globalThis!=='undefined'?globalThis:this);
