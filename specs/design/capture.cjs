const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch()
 try{
 for(const [name,width,height] of [['practice',1360,900],['mobile',390,844],['edit',1360,900],['small',320,760]]){
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:2})
 await page.goto(pathToFileURL(__dirname+'/index.html').href+(name==='edit'?'?edit':''))
 console.log(name,await page.evaluate(()=>[document.body.scrollWidth,document.querySelector('article').getBoundingClientRect().bottom]))
 if(name!=='small')await page.screenshot({path:__dirname+'/'+name+'.png'})
 await page.close()
 }
 }finally{await browser.close()}
})()
