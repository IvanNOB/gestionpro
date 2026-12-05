'use strict';
// Trusted authorization contract. Run on Firebase Functions with verified auth,
// never with roles supplied by the browser. Memberships are server-managed.
const PERMISSIONS=Object.freeze({
 owner:['open','sell','movement','count','review','finalize','recount','history','enroll'],
 caja:['open','sell','movement','count'],
 waiter:[]
});
async function authorize({uid,businessId,action,readMembership}){
 if(typeof uid!=='string'||!uid||typeof businessId!=='string'||!businessId||!Object.values(PERMISSIONS).some(p=>p.includes(action)))throw new Error('permission-denied');
 // A tenant ID is the owner's actual Firebase UID, not an email or browser role.
 if(uid===businessId){return {uid,businessId,role:'owner',action};}
 const m=await readMembership(businessId,uid);
 if(!m||m.active!==true||m.uid!==uid||m.businessId!==businessId||!['caja','waiter'].includes(m.role)||!PERMISSIONS[m.role].includes(action))throw new Error('permission-denied');
 return {uid,businessId,role:m.role,action};
}
module.exports={authorize,PERMISSIONS};
