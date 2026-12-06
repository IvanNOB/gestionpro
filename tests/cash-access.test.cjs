const test=require('node:test'),assert=require('node:assert/strict');const {authorize}=require('../security/cash-access.cjs');
const memberships={cashier:{uid:'cashier',businessId:'biz',role:'caja',active:true},waiter:{uid:'waiter',businessId:'biz',role:'waiter',active:true},disabled:{uid:'disabled',businessId:'biz',role:'caja',active:false},other:{uid:'other',businessId:'otherBiz',role:'caja',active:true}};
const call=(uid,action,businessId='biz')=>authorize({uid,action,businessId,readMembership:async(b,u)=>memberships[u]});
test('owner can authorize closing',async()=>assert.equal((await call('biz','finalize')).role,'owner'));
test('cashier can submit count but not see expected amounts, history or approve',async()=>{assert.equal((await call('cashier','count')).role,'caja');for(const a of ['review','history','finalize','recount','enroll'])await assert.rejects(call('cashier',a));});
test('waiter, inactive user, cross-tenant and unauthenticated denied',async()=>{for(const uid of ['waiter','disabled','other',null])await assert.rejects(call(uid,'sell'));});
test('untrusted role is ignored',async()=>{await assert.rejects(authorize({uid:'cashier',businessId:'biz',action:'finalize',role:'owner',readMembership:async()=>memberships.cashier}));});
