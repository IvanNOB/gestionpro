'use strict';
// Server-only pilot. Never accept arbitrary record writes, totals, role or actor from the caller.
const {createCashCore}=require('./shared/cash-core.js');
const {assess}=require('./shared/cash-legacy.js');
const {authorize}=require('./shared/cash-access.cjs');
function fail(code,message){const e=new Error(message);e.code=code;throw e;}
function str(v,name,max=250){if(typeof v!=='string'||!v.trim()||v.length>max)fail('invalid-argument','Campo inválido: '+name);return v.trim();}
function id(v,name='identificador'){const s=str(v,name,128);if(!/^[A-Za-z0-9_-]+$/.test(s))fail('invalid-argument','Identificador inválido');return s;}
function number(v,name,min=0,max=1e9){if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)fail('invalid-argument','Monto o cantidad inválida: '+name);return v;}
function counts(v){if(!v||typeof v!=='object'||Array.isArray(v))fail('invalid-argument','Conteo inválido');const allowed=['100000','50000','20000','10000','5000','2000','1000','500','200','100','50'];for(const [k,n] of Object.entries(v)){if(!allowed.includes(k)||!Number.isSafeInteger(n)||n<0||n>100000)fail('invalid-argument','Conteo inválido');}return v;}
function createHandlers(db){
 async function execute(uid,input){
  if(!uid)fail('permission-denied','Sin autorización');if(!input||typeof input!=='object')fail('invalid-argument','Solicitud inválida');
  const businessId=id(input.businessId,'negocio'),action=str(input.action,'acción',30),payload=input.payload||{};
  const tenant=db.collection('users').doc(businessId);
  const config=await tenant.collection('cashSecurity').doc('config').get();
  // Only an infrastructure administrator can set this pilot gate.
  if(!config.exists||config.data().mode!=='individual-v1')fail('failed-precondition','Este negocio no está habilitado para caja segura');
  const actionMap={current:'count',legacy:'review',ackLegacy:'review',open:'open',sell:'sell',movement:'movement',count:'count',finalize:'finalize',recount:'recount',history:'history',enroll:'enroll',receipt:'count'};
  const permission=actionMap[action];if(!permission)fail('invalid-argument','Acción no admitida');
  const identity=await authorize({uid,businessId,action:permission,readMembership:async(b,u)=>{const s=await tenant.collection('cashMembers').doc(u).get();return s.exists?s.data():null;}});
  const owner=identity.role==='owner';
  const userCollection=name=>tenant.collection(name);
  const legacy={inspect:async()=>{const [a,b]=await Promise.all([userCollection('cashOpenings').get(),userCollection('cashCloses').get()]);return assess(a.docs.map(d=>({...d.data(),id:d.id})),b.docs.map(d=>({...d.data(),id:d.id})));}};
  const C=createCashCore({db,userCollection,legacy,role:identity.role,actor:identity.uid,server:true});
  if(action==='enroll'){
   const memberUid=id(payload.uid,'empleado');if(memberUid===businessId||!['caja','waiter'].includes(payload.role)||typeof payload.active!=='boolean')fail('invalid-argument','Membresía inválida');
   await userCollection('cashMembers').doc(memberUid).set({uid:memberUid,businessId,role:payload.role,active:payload.active,updatedBy:uid,updatedAt:new Date().toISOString()});return {ok:true};
  }
  if(action==='current'){
   const s=await C.current();if(!s||owner)return s;
   return {id:s.id,date:s.date,time:s.time,shift:s.shift,status:s.status,version:s.version,openedBy:s.openedBy,...(s.status==='review'?{counted:s.counted}: {})};
  }
  if(action==='legacy')return C.legacyStatus();
  if(action==='ackLegacy'){await C.acknowledgeLegacy(str(payload.note,'motivo',1000));return {ok:true};}
  if(action==='open'){const s=await C.open(number(payload.amount,'base'),str(payload.shift,'turno',12));return owner?s:{id:s.id,status:s.status,date:s.date,shift:s.shift,version:s.version};}
  if(action==='count'){const result=await C.submitCount(id(payload.shiftId,'turno'),counts(payload.counts),typeof payload.note==='string'?payload.note.slice(0,1000):'',number(payload.version,'versión',0,Number.MAX_SAFE_INTEGER));return owner?result:{counted:result.counted,submitted:true};}
  if(action==='finalize')return C.finalize(id(payload.shiftId,'turno'),typeof payload.note==='string'?payload.note.slice(0,1000):'');
  if(action==='recount'){await C.resume(id(payload.shiftId,'turno'),str(payload.note,'motivo',1000));return {ok:true};}
  if(action==='history'){const s=await userCollection('cashCloses').orderBy('closedAt','desc').limit(100).get();return s.docs.map(d=>({...d.data(),id:d.id}));}
  if(action==='receipt'){const r=await userCollection('cashMovements').doc(id(payload.operationId,'operación')).get();if(!r.exists)return {confirmed:false};const d=r.data();if(!owner&&d.by!==uid)fail('permission-denied','Sin autorización');return {confirmed:d.status!=='cancelled',cancelled:d.status==='cancelled',shiftId:d.shiftId||null};}
  if(action==='movement'){
   const kind=str(payload.kind,'tipo',20);if(!['ingreso','retiro','gasto'].includes(kind))fail('invalid-argument','Tipo de movimiento no admitido por este endpoint');
   if(!owner&&kind!=='gasto')fail('permission-denied','Los ingresos y retiros manuales requieren dueño');
   const method=str(payload.method,'método',20);if(!C.methods.includes(method))fail('invalid-argument','Método inválido');
   const amount=number(payload.amount,'monto',0.01),description=str(payload.description,'concepto'),op=id(payload.operationId,'operación');
   const records=kind==='gasto'?[{collection:'expenses',id:'secure_'+op,data:{id:'secure_'+op,amount,method,concept:description,category:'Otros',date:C.businessDate(),createdAt:new Date().toISOString()}}]:[];
   const m=await C.movement(kind,amount,method,description,{id:'secure_'+op,records});return {id:m.id,shiftId:m.shiftId};
  }
  if(action==='sell'){
   const op=id(payload.operationId,'operación'),method=str(payload.method,'método',20);if(!C.methods.includes(method))fail('invalid-argument','Método inválido');
   if(!Array.isArray(payload.items)||!payload.items.length||payload.items.length>50)fail('invalid-argument','Carrito inválido');
   const quantities=new Map();for(const item of payload.items){const p=id(item.productId,'producto'),q=number(item.quantity,'cantidad',1,1000);if(!Number.isInteger(q))fail('invalid-argument','Cantidad inválida');quantities.set(p,(quantities.get(p)||0)+q);}
   const discount=number(payload.discount??0,'descuento');if(!owner&&discount>0)fail('permission-denied','Descuento requiere autorización del dueño');
   // Prices and costs come from the database. Guard against price changes in the transaction.
   const recipes=(await userCollection('recipes').get()).docs.map(d=>d.data());
   const lines=[];for(const [productId,quantity] of quantities){const d=await userCollection('products').doc(productId).get();if(!d.exists)fail('not-found','Producto no encontrado');const p=d.data(),price=number(p.price,'precio'),cost=number(p.cost??0,'costo');lines.push({id:'secure_'+op+'_'+lines.length,productId,productName:String(p.name||'Producto'),quantity,price,cost,total:price*quantity,profit:(price-cost)*quantity,method,date:new Date().toISOString(),soldBy:uid,notes:'Caja segura'});}
   const adjusted=C.discountLines(lines,discount);
   const m=await C.sales(adjusted,{id:'secure_'+op,prepare:async tx=>{for(const l of adjusted){const s=await tx.get(userCollection('products').doc(l.productId));if(!s.exists||s.data().price!==l.price||(s.data().cost??0)!==l.cost)fail('failed-precondition','Precio actualizado; revisa el carrito');}return C.stock(tx,adjusted,recipes,true);}});
   return {id:m.id,shiftId:m.shiftId,total:adjusted.reduce((sum,l)=>sum+l.total,0)};
  }
 }
 return {execute};
}
module.exports={createHandlers};
