const {test,expect}=require('@playwright/test'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
test.use({serviceWorkers:'block'});
const mock=`
const fixture={mesas:{m3:{name:'Mesa 3',capacity:4,shape:'square'},m4:{name:'Mesa 4',capacity:4,shape:'square'},m5:{name:'Mesa 5',capacity:4,shape:'square'},m6:{name:'Mesa 6',capacity:4,shape:'square'}},products:{p1:{name:'Café Americano',category:'Alimentos',price:3000,cost:1000,quantity:72},p2:{name:'Café con Leche',category:'Alimentos',price:3500,cost:1000,quantity:80},p3:{name:'Chocolate Caliente',category:'Alimentos',price:3700,cost:1000,quantity:76}},orders:{old:{mesaId:'m5',status:'delivered',createdAt:'2026-12-04T22:00:00Z',tandaNumber:1,items:[{productId:'p1',name:'Café Americano',price:3000,cost:1000,qty:2}]}},employees:{e1:{name:'Mesero de prueba',active:true}},insumos:{},recipes:{}};
function ds(id,data){return {id,exists:data!==undefined,data:()=>data?structuredClone(data):undefined}}
function coll(name,filters=[]){const docs=()=>Object.entries(fixture[name]||{}).filter(([id,d])=>filters.every(([k,op,v])=>op==='=='?d[k]===v:true)).map(([id,d])=>ds(id,d));return {get:async()=>({docs:docs(),metadata:{fromCache:false}}),where:(...f)=>coll(name,[...filters,f]),onSnapshot:cb=>{queueMicrotask(()=>cb({docs:docs(),metadata:{fromCache:false,hasPendingWrites:false}}));return ()=>{};},doc:id=>({id,name,get:async()=>ds(id,fixture[name]?.[id]),update:async v=>Object.assign(fixture[name][id],v),set:async v=>{fixture[name][id]=structuredClone(v)},delete:async()=>{delete fixture[name][id]}})}}
const db={collection:()=>({doc:()=>({collection:coll,get:async()=>ds('test',{settings:{businessName:'Negocio de prueba'}})})}),runTransaction:async fn=>fn({get:r=>r.get(),update:(r,v)=>r.update(v),set:(r,v)=>r.set(v)})};
const auth={onAuthStateChanged:cb=>queueMicrotask(()=>cb({uid:'test'})),signOut:async()=>{}};
window.CashRollout={route:async()=>true};window.printKitchenTicket=()=>{};window.printTableBillTicket=()=>{};window.printPreBillTicket=()=>{};
`;
async function setup(page,file,role='owner',width=1440,height=900){
 await page.setViewportSize({width,height});await page.addInitScript(role=>{sessionStorage.setItem('activeRole',role);sessionStorage.setItem('activeEmployee','Prueba');},role);
 await page.route('**/*',async route=>{const url=new URL(route.request().url());if(url.hostname!=='gestionpro.test')return route.fulfill({status:200,contentType:'text/javascript',body:''});const name=url.pathname.slice(1);
 if(name==='firebase-config.js')return route.fulfill({contentType:'text/javascript',body:mock});if(['cash-rollout.js','tickets.js','sw.js'].includes(name))return route.fulfill({contentType:'text/javascript',body:''});
 if(!/^[a-z0-9.-]+$/i.test(name)||!fs.existsSync(path.join(root,name)))return route.fulfill({status:404,body:''});
 return route.fulfill({path:path.join(root,name),contentType:name.endsWith('.html')?'text/html':name.endsWith('.css')?'text/css':'text/javascript'});
 });
 await page.goto('http://gestionpro.test/'+file);await expect(page.locator('.pd-table')).toHaveCount(4);
}
for(const file of ['mesero.html','mesero-v2.html']){
 test(file+' map and order use actual items and preserve old active orders',async({page})=>{
  await setup(page,file);
  await expect(page.locator('header .header-btns button')).toHaveCount(2);await expect(page.locator('.pd-table.por-cobrar')).toHaveCount(1);
  await page.getByRole('button',{name:/Mesa 5/}).click();await expect(page.locator('#pd-detail')).toContainText('Café Americano');await expect(page.locator('#pd-detail .pd-total')).toContainText('6.000');
  expect(await page.evaluate(()=>!!fixture.orders.old)).toBe(true);
  await page.getByRole('button',{name:'Lista de mesas'}).click();await expect(page.locator('#mesas-grid')).toHaveClass(/pd-list/);
  await page.getByRole('button',{name:'Mapa de mesas'}).click();await page.getByRole('button',{name:'Acercar'}).click();await expect(page.locator('#pd-zoom-label')).toHaveText('110%');await page.getByRole('button',{name:'Alejar'}).click();
  await page.screenshot({path:'cash-screenshots/pedidos-'+file+'-map.png',fullPage:true});
  await page.getByRole('button',{name:/Mesa 3/}).click();await page.getByRole('button',{name:'Agregar consumo'}).click();await expect(page.locator('#order-view')).toHaveClass(/active/);await expect(page.locator('.product-btn')).toHaveCount(3);
  await page.screenshot({path:'cash-screenshots/pedidos-'+file+'-order.png',fullPage:true});
  await page.locator('#pd-draft-qty').fill('2');await page.locator('#pd-draft-note').fill('Sin azúcar');await page.locator('.product-btn').filter({hasText:'Café Americano'}).click();
  await expect(page.locator('#order-total-value')).toContainText('6.000');await expect(page.locator('#order-items-list')).toContainText('Sin azúcar');
  await page.getByRole('button',{name:'← Mesas'}).click();await expect(page.locator('.pd-table.ocupada')).toHaveCount(1);
  await page.getByRole('button',{name:/Mesa 3/}).click();await expect(page.getByRole('button',{name:'Liberar mesa'})).toBeDisabled();
 });
}
test('reservation and release persist without deleting orders; waiter cannot charge',async({page})=>{
 await setup(page,'mesero.html');await page.getByRole('button',{name:/Mesa 4/}).click();const answers=['Reserva de prueba','Mañana 10:00'];page.on('dialog',d=>d.accept(answers.shift()||''));await page.getByRole('button',{name:'Reservar mesa'}).click();await expect(page.locator('.pd-table.reservada')).toHaveCount(1);await page.getByRole('button',{name:'Liberar mesa'}).click();await expect(page.locator('.pd-table.reservada')).toHaveCount(0);expect(await page.evaluate(()=>Object.keys(fixture.orders))).toEqual(['old']);
});
test('mobile map and order stay in viewport, waiter payment actions unavailable',async({page})=>{
 await setup(page,'mesero.html','waiter',390,844);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);await expect(page.locator('#pd-take-zone')).toBeHidden();await page.screenshot({path:'cash-screenshots/pedidos-mobile.png',fullPage:true});await page.getByRole('button',{name:/Mesa 5/}).click();await expect(page.getByRole('button',{name:'Cobrar cuenta'})).toHaveCount(0);await page.getByRole('button',{name:'Agregar consumo'}).click();await expect(page.locator('#btn-cobrar')).toBeHidden();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
