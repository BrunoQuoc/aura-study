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
  const admin=await ctx.newPage(), p=await ctx.newPage();
  await admin.goto(base+'admin-direct.html');
  await admin.locator('.mobilebar button').nth(2).click();
  await admin.getByRole("heading",{name:"Bài học",exact:true}).waitFor();
  assert.equal(await admin.getByRole("button",{name:"Bài học có sẵn",exact:true}).count(),0);
  assert.equal(await admin.getByText("Bài học trực quan",{exact:true}).count(),0);
  await admin.getByRole("button",{name:"Toán 6 theo chương"}).click();
  assert.equal(await admin.locator('.guided-chapter-card').count(),9);
  await p.goto(base+'student-direct.html');
  await p.locator('.mobilebar button').nth(2).click();
  await p.getByRole("button",{name:"Toán 6 theo chương",exact:true}).waitFor();
  assert.equal(await p.getByText("Bài học trực quan",{exact:true}).count(),0);
  await p.goto(base+'student-direct.html#toan6-theo-chuong');
  await p.getByRole("heading",{name:"Toán 6 theo chương",exact:true}).waitFor();
  assert.equal(await p.locator('.guided-chapter-card').count(),9);
  const blocks=[[1,7],[8,12],[13,17],[18,20],[21,22],[23,27],[28,31],[32,37],[38,43]];
  const names=["I","II","III","IV","V","VI","VII","VIII","IX"];
  let total=0;
  for(const [i,[start,end]] of blocks.entries()){
   const roman=names[i];
   await p.getByRole("button",{name:new RegExp("^Chương "+roman+" ·")}).click();
   assert.equal(await p.locator('.guided-chapter-card').count(),end-start+1);
   for(let n=start;n<=end;n++){
    await p.getByRole("button",{name:new RegExp("^Bài "+n+" ·")}).click();
    assert.equal(await p.locator(".guided-lesson details").count(),n===23?4:2);
    const sourceLink=p.getByRole("link",{name:"Mở đúng Bài "+n+" trong SGK",exact:true});
    const href=new URL(await sourceLink.getAttribute("href"));
    const refs=[null,5,9,13,15,17,22,25,29,34,38,44,49,57,62,67,70,73,77,83,90,98,103,4,9,15,19,22,28,31,35,38,43,48,51,55,58,61,68,73,77,82,89,94];
    assert.equal(href.hostname,"sachdientu.nxbgd.vn");
    assert.ok(href.pathname.endsWith(n<=22?"4491546839":"4491552782"));
    assert.equal(href.hash,"#page="+refs[n]);
    await p.getByRole("heading",{name:n===23?"4. Kiểm tra nhanh · 5 câu":"4. Kiểm tra nhanh · 3 câu",exact:true}).waitFor();
    if(n===1){
     await p.getByRole("radio",{name:"4",exact:true}).check();
     await p.getByRole("button",{name:"Kiểm tra đáp án",exact:true}).click();
     await p.getByText(/Đúng rồi.*4 xuất hiện/).waitFor();
    }
    if(n===43){
     await p.getByRole("radio",{name:"3/5",exact:true}).check();
     await p.getByRole("button",{name:"Kiểm tra đáp án",exact:true}).click();
     await p.getByText(/Chưa đúng.*2\/5/).waitFor();
    }
    await p.getByRole("button",{name:n===23?"Về danh sách bài học":"Về Chương "+roman,exact:true}).click();
    total++;
   }
   await p.getByRole("button",{name:"Ôn chương "+roman,exact:true}).click();
   await p.getByText("Câu 1/"+(end-start+1),{exact:true}).waitFor();
   await p.getByRole("button",{name:"Về Chương "+roman,exact:true}).click();
   await p.getByRole("button",{name:"Về danh sách chương",exact:true}).click();
  }
  assert.equal(total,43);
  await p.goto(base+'student-direct.html#toan6-bai-31');
  await p.getByRole("heading",{name:"Bài 31 · Tỉ số và tỉ số phần trăm",exact:true}).waitFor();
  console.log("PASS: 9 chapters, all 43 lessons and chapter reviews open in Student; Admin can browse and answering works.");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
