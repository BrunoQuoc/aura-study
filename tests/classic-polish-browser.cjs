const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--disable-background-networking','--no-proxy-server']});
 try{
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errs=[];
  await ctx.route('**/*',async r=>{
   const u=new URL(r.request().url()); assert.equal(u.origin,'https://classic-flow.test');
   const f=path.resolve(__dirname,'..','.'+u.pathname);
   if(!f.startsWith(path.resolve(__dirname,'../classic-20261028')+'/')||!fs.existsSync(f))return r.fulfill({status:404});
   return r.fulfill(f.endsWith('.mjs')?{path:f,contentType:'text/javascript'}:{path:f});
  });
  const base='https://classic-flow.test/classic-20261028/';
  for(const width of [320,390,768,1280]){
   const p=await ctx.newPage();await p.setViewportSize({width,height:850});
   for(const [role,entry] of [['admin','Mở mục Giao bài'],['student','Mở bài được giao']]){
    await p.goto(base+role+'-direct.html');
    const group=p.locator('.classic-tools');
    await group.getByRole('button',{name:entry}).waitFor();
    const rect=await group.boundingBox();
    assert.ok(rect.x>=0&&rect.x+rect.width<=width+1,role+' shortcuts fit '+width);
    if(width<=680){
     const menu=await p.locator(".mobilebar button").evaluateAll(buttons=>buttons.map(b=>Math.round(b.getBoundingClientRect().top)));
     assert.equal(new Set(menu).size,1,role+' navigation stays on one row at '+width);
    }
    for(const btn of await group.getByRole('button').all())assert.ok(await btn.evaluate(b=>b.offsetHeight>=44),role+" touch target at "+width);
    await group.getByRole('button',{name:role==='admin'?'Kho dữ liệu & Soạn học liệu':'Mở SGK lớp 6'}).click();
    const pane=await p.locator('.classic-workspace').boundingBox();
    assert.ok(pane.x>=0&&pane.x+pane.width<=width+1,role+' workspace fits '+width);
   }
   if(width===390)await p.screenshot({path:'classic-polish-mobile.png'});
   await p.close();
  }
  console.log('PASS: two home shortcuts, 44px touch targets and both new workspaces fit at 320, 390, 768 and 1280 px.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
