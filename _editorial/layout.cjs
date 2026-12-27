const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage()
  await page.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort())
  for(const width of [360,1280])for(const path of ['blog/index.html','es/blog/index.html']){
    await page.setViewportSize({width,height:800})
    await page.goto(pathToFileURL(path).href)
    assert.equal(await page.locator('h1').count(),1)
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth))
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
