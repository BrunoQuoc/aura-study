const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--disable-background-networking','--no-proxy-server']});
 try{
  for(const width of [1440,390,320]){
   const ctx=await browser.newContext({viewport:{width,height:950},isMobile:width<500,hasTouch:width<500});
   const host='https://classic-math6.test',errors=[];
   await ctx.route('**/*',r=>{
    const u=new URL(r.request().url());assert.equal(u.origin,host);
    const folder=path.resolve(__dirname,'../classic-20261028'),file=path.join(folder,path.basename(u.pathname));
    return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.fulfill({status:404});
   });
   const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message));
   const heading=name=>p.getByRole('heading',{name,exact:true});
   const button=name=>p.getByRole('button',{name,exact:true});
   const noOverflow=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await p.goto(host+'/classic-20261028/student-direct.html#toan6-theo-chuong');
   await heading('Toán 6 theo chương').waitFor();
   assert.equal(await p.locator('.math-nav-hero').evaluate(e=>getComputedStyle(e).isolation),'isolate');
   assert.equal(await p.locator('.math-nav-volume[data-volume="1"] .math-nav-tile').count(),5);
   assert.equal(await p.locator('.math-nav-volume[data-volume="2"] .math-nav-tile').count(),4);
   assert.deepEqual(await p.locator('.math-nav-stats dd').allTextContents(),['2','9','43']);
   for(const v of [1,2]){
    const link=p.getByRole('link',{name:new RegExp('SGK Toán 6, Tập '+v)});
    assert.equal(new URL(await link.getAttribute('href')).hostname,'sachdientu.nxbgd.vn');
   }
   await noOverflow();
   if(process.env.AURA_QA_SNAPSHOTS&&width!==320)await p.screenshot({path:process.env.AURA_QA_SNAPSHOTS+'/math6-'+width+'.png',fullPage:true});
   if(width===1440){
    const chapters=await p.locator('.math-nav-tile').evaluateAll(els=>els.map(el=>el.getAttribute('aria-label')));
    const lessons=[];
    for(const name of chapters){
     await button(name).focus();await p.keyboard.press('Enter');await heading(name).waitFor();
     for(const row of await p.locator('.math-nav-row').evaluateAll(els=>els.map(el=>el.getAttribute('aria-label')))){
      lessons.push(Number(row.match(/^Bài (\d+)/)[1]));
     }
     await button('Về danh sách chương').click();
    }
    assert.deepEqual(lessons,Array.from({length:43},(_,i)=>i+1));
   }
   await button('Chương VI · Phân số').click();await heading('Chương VI · Phân số').waitFor();
   await noOverflow();
   if(process.env.AURA_QA_SNAPSHOTS&&width!==320)await p.screenshot({path:process.env.AURA_QA_SNAPSHOTS+'/math6-chapter-'+width+'.png',fullPage:true});
   await button('Bài 23 · Phân số bằng nhau và rút gọn').click();await heading('Phân số bằng nhau và rút gọn').waitFor();
   await button('Về danh sách bài học').click();await button('Ôn chương VI').click();await heading('Ôn chương VI').waitFor();await button('Kiểm tra đáp án').waitFor();
   await button('Về Chương VI').click();await button('Về danh sách chương').click();await button('Về danh sách môn').click();
   await heading('Bài học lớp 6 theo môn').waitFor();
   assert.deepEqual(errors,[]);
   await ctx.close();
  }
  console.log('PASS: Math navigator at 1440/390/320px, both publisher links, 9 chapters and 43 ordered lessons, keyboard access, lesson, review and back navigation.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
