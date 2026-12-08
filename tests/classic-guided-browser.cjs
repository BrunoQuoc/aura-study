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
  await admin.getByRole("button",{name:"Học bài Phân số"}).waitFor();
  await p.goto(base+'student-direct.html');
  await p.locator('.mobilebar button').nth(2).click();
  await p.getByRole("button",{name:"Học bài Phân số"}).click();
  await p.getByRole("heading",{name:"Phân số bằng nhau và rút gọn"}).waitFor();
  await p.getByText("Ví dụ 2 · Rút gọn 18/30",{exact:true}).click();
  await p.getByText(/Vậy 18\/30 = 3\/5/).waitFor();
  await p.getByRole("button",{name:"Kiểm tra đáp án"}).click();
  await p.getByText("Em chọn một đáp án trước nhé.",{exact:true}).waitFor();
  const choices=["6/10","7/49","(−2)/3","Chỉ chia tử, không chia mẫu","3/7"];
  for(const [i,answer] of choices.entries()){
    await p.getByRole("radio",{name:answer,exact:true}).check();
    await p.getByRole("button",{name:"Kiểm tra đáp án"}).click();
    assert.equal(await p.getByRole("button",{name:"Kiểm tra đáp án"}).isDisabled(),true);
    await p.getByText(i===1?/Chưa đúng.*2\/7/:/Đúng rồi\./).waitFor();
    await p.getByRole("button",{name:i===4?"Xem kết quả luyện tập":"Câu tiếp theo"}).click();
  }
  await p.getByRole("heading",{name:"Em làm đúng 4/5 câu"}).waitFor();
  await p.getByRole("button",{name:"Làm lại 5 câu"}).click();
  await p.getByText("Câu 1/5",{exact:true}).waitFor();
  await p.goto(base+'student-direct.html#bai-giang-phan-so');
  await p.getByRole("heading",{name:"Phân số bằng nhau và rút gọn"}).waitFor();
  assert.equal(await p.locator("input[type=password]").count(),0);
  console.log("PASS: Admin and Student entry, worked example, five answers and explanations, 4/5 and retry, direct link without login.");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
