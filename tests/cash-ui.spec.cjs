const {test,expect}=require('@playwright/test');
const path=require('node:path');const {pathToFileURL}=require('node:url');
const fixture=pathToFileURL(path.resolve(__dirname,'cash-preview.html')).href;
test('desktop: overview, history, review and blind cashier',async({page})=>{
 await page.setViewportSize({width:1640,height:920});
 await page.goto(fixture);await expect(page.getByText('Efectivo esperado', {exact:false}).first()).toBeVisible();
 await expect(page.locator('.cc-step-number')).toHaveCount(5);
 await page.screenshot({path:'cash-screenshots/desktop-overview.png',fullPage:true});
 await page.getByRole('button',{name:'Historial'}).click();await expect(page.getByText('Historial de cierres de caja')).toBeVisible();
 await expect(page.locator('.cc-table tbody tr')).toHaveCount(1);
 await page.screenshot({path:'cash-screenshots/desktop-history.png',fullPage:true});
 await page.goto(fixture+'?state=review');await page.getByRole('button',{name:'Cierre de caja',exact:false}).first().click();await expect(page.getByText('Faltante',{exact:true})).toBeVisible();
 await page.screenshot({path:'cash-screenshots/desktop-review.png',fullPage:true});
 await page.goto(fixture+'?role=caja');await page.getByRole('button',{name:'Cierre de caja',exact:false}).first().click();await expect(page.getByText('Conteo de efectivo',{exact:true})).toBeVisible();await expect(page.getByText('Efectivo esperado',{exact:false})).toHaveCount(0);
 await page.screenshot({path:'cash-screenshots/desktop-blind.png',fullPage:true});
});
test('mobile: no horizontal page overflow and legacy review',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto(fixture);await expect(page.locator('.cc-overview')).toBeVisible();
 const overflow=()=>page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
 expect(await overflow()).toBe(false);await page.screenshot({path:'cash-screenshots/mobile-overview.png',fullPage:true});
 await page.getByRole('button',{name:'Cierre de caja',exact:false}).first().click();await expect(page.getByText('Conteo de efectivo',{exact:true})).toBeVisible();expect(await overflow()).toBe(false);await page.screenshot({path:'cash-screenshots/mobile-count.png',fullPage:true});
 await page.goto(fixture+'?state=legacy');await expect(page.getByText('Conciliación de cajas anteriores',{exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Abrir turno'})).toHaveCount(0);
});
