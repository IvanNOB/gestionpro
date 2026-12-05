/* Audit legacy openings without changing financial history. */
(function(root){
'use strict';
function validTime(v){const n=typeof v==='string'?Date.parse(v):NaN;return Number.isFinite(n)?n:null;}
function assess(openings,closes){
 const oldOpen=openings.filter(x=>x.schema!==2),oldClose=closes.filter(x=>x.schema!==2);
 const lastClose=oldClose.reduce((max,c)=>Math.max(max,validTime(c.closedAt)??-Infinity),-Infinity);
 const possible=oldOpen.filter(o=>validTime(o.time)===null||validTime(o.time)>lastClose);
 return {openings:oldOpen.length,closes:oldClose.length,possibleOpenings:possible.map(o=>({id:o.id||'',time:o.time||null,amount:o.amount!==null&&o.amount!==undefined&&o.amount!==''&&Number.isFinite(Number(o.amount))?Number(o.amount):null,shift:o.shift||null})),ambiguous:oldOpen.length>0||oldClose.length>0};
}
async function inspect(){
 const opts={source:'server'};
 const [a,b]=await Promise.all([userCollection('cashOpenings').get(opts),userCollection('cashCloses').get(opts)]);
 return assess(a.docs.map(d=>({...d.data(),id:d.id})),b.docs.map(d=>({...d.data(),id:d.id})));
}
function historicalAmount(value){
 if(typeof value==='number'&&Number.isFinite(value))return value;
 if(typeof value!=='string')return null;
 const v=value.trim().replace(/^\$\s*/,'');
 if(!/^-?(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(v))return null;
 const n=Number(v.replace(/\./g,''));return Number.isSafeInteger(n)?n:null;
}
function closureView(h){
 const modern=h.schema===2;
 const amount=(a,b)=>historicalAmount(a)??historicalAmount(b);
 const expected=modern?historicalAmount(h.expected):historicalAmount(h.efectivoSistema);
 const counted=modern?historicalAmount(h.counted):historicalAmount(h.totalContado);
 const difference=modern?historicalAmount(h.difference):historicalAmount(h.diferencia);
 return {expected,counted,difference,counts:modern?h.counts:h.arqueoCounts,hasArqueo:expected!==null&&counted!==null,netSales:amount(h.totalNum,h.total),expenses:modern?historicalAmount(h.totals?.expenses):historicalAmount(h.gastos)};
}
const api={assess,inspect,historicalAmount,closureView};root.CashLegacy=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
