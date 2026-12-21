/* Direct cash dashboard for businesses still using the existing sales pipeline. */
(function(root){
'use strict';
const C=root.CashCore||(typeof module!=='undefined'?require('./cash-core.js'):null);
const valid=v=>typeof v==='string'&&Number.isFinite(Date.parse(v));
const iso=v=>new Date(v).toISOString();
const dateStart=day=>day+'T05:00:00.000Z';
const rows=s=>s.docs.map(d=>({...d.data(),id:d.id}));
const opts={source:'server'};
const numeric=v=>Number.isFinite(Number(v))?Number(v):0;
const state=()=>userCollection('cashState').doc('current');
// Each close is saved under its period id and the next period is 'compat_'+thatId, so ids grow 7 chars per
// close. Firestore rejects ids over 1,500 bytes (~200 closes). Past 1,000 chars switch to a short,
// deterministic id; shorter ids keep the original scheme so open periods keep matching.
const fnv=s=>{let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0;}return h.toString(16).padStart(8,'0');};
const periodIdFrom=base=>{const id='compat_'+base;return id.length>1000?'compat_h'+fnv(base)+'_'+base.length:id;};
const activePeriod=(close,opening,first,now)=>{
 const after=valid(close?.periodEnd)?close.periodEnd:valid(close?.closedAt)?close.closedAt:null;
 const explicit=valid(opening?.time)&&(!after||opening.time>after)?opening:null;
 const midnight=dateStart(C.businessDate(now));
 const start=explicit?(after||explicit.time):(after&&after>=midnight?after:midnight);
 const unanchored=!explicit&&(!after||after<midnight);
 return {id:periodIdFrom(close?.id||'initial'),start,after,explicit,unanchored,inclusive:unanchored};
};
function summarize(sales,expenses,movements,start,end){
 const totals=C.empty(),warnings=[];
 const add=d=>Object.assign(totals,C.add(totals,d));
 for(const s of sales){
  if(s.voided)continue;
  if(!['Efectivo','Transferencia','Tarjeta','Nequi'].includes(s.method)){warnings.push('Hay ventas sin método de pago reconocido.');continue;}
  add(C.deltaForSale([s]));
 }
 for(const e of expenses){
  // An expense with only a calendar date is not safe to attribute to one of several shifts.
  const timestamp=e.createdAt||e.time;
  if(valid(timestamp)){if(timestamp<=start||timestamp>end)continue;}
  else if(e.date<C.businessDate(start)||e.date>C.businessDate(end))continue;
  else if(e.date===C.businessDate(start)&&start!==dateStart(e.date)){warnings.push('Hay gastos antiguos sin hora exacta en la fecha de inicio.');continue;}
  if(!['Efectivo','Transferencia','Tarjeta','Nequi'].includes(e.method)){totals.expenses+=numeric(e.amount);warnings.push('Hay gastos sin método de pago confirmado.');continue;}
  if(numeric(e.amount)>0)add(C.deltaForMovement('gasto',numeric(e.amount),e.method));
 }
 for(const m of movements){if(m.kind==='gasto')continue;if(m.delta)add(m.delta);}
 return {totals,warnings:[...new Set(warnings)]};
}
function createAdapter(){
 let last=null,detail=null;
 async function latest(c,field){return rows(await userCollection(c).orderBy(field,'desc').limit(1).get(opts))[0]||null;}
 async function read(){
  const [st,close,opening,first]=await Promise.all([state().get(opts),latest('cashCloses','closedAt'),latest('cashOpenings','time'),userCollection('sales').orderBy('date','asc').limit(1).get(opts).then(x=>rows(x)[0]||null)]);
  const p=st.data()||{};if(p.mode==='v2'){location.replace('index-v2.html');throw Error('La caja se actualizó');}
  const now=new Date().toISOString(),period=activePeriod(close,opening,first,now),compat=p.compatCash||{};
  if(compat.periodId===period.id&&valid(compat.periodStart)){period.start=compat.periodStart;period.inclusive=!!compat.periodInclusive;period.unanchored=false;}
  const explicit=compat.periodId===period.id?compat.opening:null;
  const op=explicit||period.explicit;
  const [ss,ee,mm]=await Promise.all([
   userCollection('sales').where('date',period.inclusive?'>=':'>',period.start).where('date','<=',now).get(opts),
   userCollection('expenses').where('date','>=',C.businessDate(period.start)).where('date','<=',C.businessDate(now)).get(opts),
   userCollection('cashMovements').where('compatPeriodId','==',period.id).get(opts)]);
  const sl=rows(ss),ex=rows(ee).filter(e=>{const t=e.createdAt||e.time;return !valid(t)||(t>period.start&&t<=now);}),mv=rows(mm).filter(m=>valid(m.date)&&m.date>period.start&&m.date<=now);
  const result=summarize(sl,ex,mv,period.start,now);
  // Stable fingerprint of financial inputs, not time or unrelated profile changes.
  const fingerprintInput=JSON.stringify([sl.map(s=>[s.id,s.total,s.profit,s.quantity,s.method,s.voided===true]).sort(),ex.map(e=>[e.id,e.amount,e.method,e.date,e.createdAt||null]).sort(),mv.map(m=>[m.id,m.delta]).sort(),op?.amount??null]);
  const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(fingerprintInput)))).map(n=>n.toString(16).padStart(2,"0")).join("");
  const revision=compat.periodId===period.id?numeric(compat.revision):0;
  const review=compat.periodId===period.id?compat.review:null;
  const base=op&&op.amount!==null&&op.amount!==undefined&&op.amount!==''&&Number.isFinite(Number(op.amount))?Number(op.amount):null;
  const hasActivity=sl.length>0||ex.length>0||mv.length>0||!!op||!!review;
  detail={period,close,op,compat,revision,fingerprint,now,first,movements:mv,warnings:result.warnings,hasActivity,base};
  if(!hasActivity){last=null;return null;}
  last={id:period.id,date:C.businessDate(period.start),time:op?.time||period.start,shift:op?.shift||'Sin turno definido',openedBy:op?.openedBy||'Sin apertura registrada',amount:base??0,compatUnknownBase:base===null,compatUnanchored:period.unanchored,compatStart:period.start,compatWarnings:result.warnings,status:review?'review':'open',version:fingerprint,totals:result.totals,...(review?{counts:review.counts,counted:review.counted,countedBy:review.countedBy,note:review.note}: {})};
  return last;
 }
 async function current(){return read();}
 function expected(s){if(!s||s.compatUnknownBase||s.compatWarnings?.length)return NaN;return C.expected(s);}
 async function open(amount,shift,chosenStart){
  if(!['owner','caja'].includes(C.role()))throw Error('Sin permiso para abrir caja');
  if(!['mañana','noche','todo'].includes(shift)||!Number.isFinite(amount)||amount<0)throw Error('Base o turno inválido');
  await read();const d=detail;if(d.op)throw Error('Ya hay una base registrada para este turno');
  // A normal opening on an empty period can use the corrected transaction engine.
  // For an ongoing legacy period, only register its base; never reassign existing sales.
  if(!d.hasActivity&&C.role()==='owner'&&(!d.period.unanchored||!d.first)){
   const opened=await C.activate(amount,shift,'Apertura normal después del cierre anterior; base física confirmada.');
   try{localStorage.setItem('gestionpro:cash-mode:'+currentUser.uid,'v2');}catch(e){}
   location.replace('index-v2.html');return opened;
  }
  if(chosenStart&&d.period.unanchored){const parsed=new Date(chosenStart+'-05:00');if(!Number.isFinite(parsed.getTime())||parsed.getTime()>Date.now()||(d.period.after&&parsed.toISOString()<d.period.after))throw Error('Inicio del turno inválido o anterior al último cierre');d.period.start=parsed.toISOString();d.period.inclusive=d.period.start!==d.period.after;}
  const op={id:C.key(),amount,shift,openedBy:C.actor(),date:C.businessDate(),time:new Date().toISOString()};
  await db.runTransaction(async tx=>{const s=await tx.get(state()),p=s.data()||{},c=p.compatCash||{};if(p.mode==='v2'||(c.periodId===d.period.id&&(c.opening||c.review)))throw Error('La caja cambió. Actualiza antes de continuar.');tx.set(userCollection('cashOpenings').doc(op.id),op);tx.set(state(),{...p,mode:'legacy',compatCash:{periodId:d.period.id,periodStart:d.period.start,periodInclusive:!!d.period.inclusive,revision:d.revision+1,opening:op,review:null}});});
  return op;
 }
 async function movement(kind,amount,method,description,options={}){
  if(!['owner','caja'].includes(C.role()))throw Error('Sin permiso');await read();if(last?.status==='review')throw Error('La caja está en revisión');if(!last)throw Error('Abre caja primero');
  const d=detail,id=options.id||C.key(),m={id,compatPeriodId:d.period.id,kind,date:new Date().toISOString(),by:C.actor(),delta:C.deltaForMovement(kind,amount,method),meta:{description,method,amount}};
  await db.runTransaction(async tx=>{const s=await tx.get(state()),prior=await tx.get(userCollection('cashMovements').doc(id)),p=s.data()||{},c=p.compatCash||{};if(prior.exists)throw Error('Movimiento ya registrado');if(p.mode==='v2'||(c.periodId===d.period.id&&c.review))throw Error('La caja cambió');for(const r of options.records||[]){tx.set(userCollection(r.collection).doc(r.id),{...r.data,createdAt:m.date,method});}tx.set(userCollection('cashMovements').doc(id),m);tx.set(state(),{...p,mode:'legacy',compatCash:{...(c.periodId===d.period.id?c:{}),periodId:d.period.id,periodStart:d.period.start,periodInclusive:!!d.period.inclusive,revision:d.revision+1}});});
  return m;
 }
 async function submitCount(id,counts,note,version){
  if(!['owner','caja'].includes(C.role()))throw Error('Sin permiso');await db.waitForPendingWrites();const s=await read(),d=detail;if(!s||s.id!==id||s.status!=='open'||s.version!==version)throw Error('Hay cambios en caja. Actualiza y vuelve a contar.');
  const target=expected(s);if(!Number.isFinite(target))throw Error('Registra la base y revisa los datos pendientes antes del conteo.');
  const counted=C.countCash(counts),review={fingerprint:d.fingerprint,counts,counted,expected:target,countedBy:C.actor(),note:String(note||''),cutoff:d.now};
  await db.runTransaction(async tx=>{const snap=await tx.get(state()),p=snap.data()||{},c=p.compatCash||{};if(p.mode==='v2'||(c.periodId===id&&(c.review||numeric(c.revision)!==d.revision)))throw Error('La caja cambió');tx.set(state(),{...p,mode:'legacy',compatCash:{...(c.periodId===id?c:{}),periodId:id,periodStart:d.period.start,periodInclusive:!!d.period.inclusive,revision:d.revision+1,review}});});
  return {counted,difference:counted-target};
 }
 async function finalize(id,note=''){
  if(C.role()!=='owner')throw Error('Solo el dueño puede cerrar caja');await db.waitForPendingWrites();const s=await read(),d=detail,review=d.compat.periodId===id?d.compat.review:null;if(!s||s.id!==id||!review||review.fingerprint!==d.fingerprint)throw Error('Hay movimientos nuevos desde el conteo. Solicita reconteo antes de cerrar.');
  const diff=review.counted-review.expected,reason=String(note||review.note||'').trim();if(diff&&!reason)throw Error('Indica el motivo de la diferencia.');
  const record={id,shiftId:id,schema:2,compatibility:true,date:s.date,shiftName:s.shift,openedAt:s.time,openedBy:s.openedBy,closedAt:new Date().toISOString(),periodEnd:review.cutoff,closedBy:C.actor(),countedBy:review.countedBy,base:s.amount,totals:s.totals,counts:review.counts,counted:review.counted,expected:review.expected,difference:diff,note:reason,totalNum:C.money(s.totals.sales-s.totals.refunds),salesCount:s.totals.lines,units:s.totals.units,status:'closed'};
  await db.runTransaction(async tx=>{const ss=await tx.get(state()),existing=await tx.get(userCollection('cashCloses').doc(id)),p=ss.data()||{},c=p.compatCash||{};if(existing.exists)throw Error('El cierre ya fue guardado. Actualiza.');if(p.mode==='v2'||c.periodId!==id||numeric(c.revision)!==d.revision||c.review?.fingerprint!==review.fingerprint)throw Error('La caja cambió. Actualiza.');tx.set(userCollection('cashCloses').doc(id),record);tx.set(state(),{...p,mode:'legacy',compatCash:{periodId:id,periodStart:d.period.start,periodInclusive:!!d.period.inclusive,revision:d.revision+1,review:null,closed:true}});});return record;
 }
 async function resume(id,reason){if(C.role()!=='owner')throw Error('Solo el dueño puede solicitar reconteo');if(!String(reason||'').trim())throw Error('Indica el motivo del reconteo');await db.runTransaction(async tx=>{const ss=await tx.get(state()),p=ss.data()||{},c=p.compatCash||{};if(p.mode==='v2'||c.periodId!==id||!c.review)throw Error('No hay conteo pendiente');tx.set(state(),{...p,compatCash:{...c,review:null,revision:numeric(c.revision)+1,recountReason:String(reason)}});});}
 return {...C,compatibility:true,current,open,expected,movement,submitCount,finalize,resume,legacyStatus:async()=>({required:false}),listMovements:async()=>detail?.movements||[]};
}
root.CashCompat={activePeriod,summarize,createAdapter,periodIdFrom};
if(typeof module!=='undefined'&&module.exports)module.exports=root.CashCompat;else root.CashCore=createAdapter();
})(typeof globalThis!=='undefined'?globalThis:this);
