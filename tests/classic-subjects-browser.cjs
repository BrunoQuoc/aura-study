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
  await admin.getByRole("button",{name:"Các môn lớp 6",exact:true}).click();
  await admin.getByRole("heading",{name:"Bài học lớp 6 theo môn",exact:true}).waitFor();
  assert.equal(await admin.locator('.guided-chapter-card').count(),8);
  await p.goto(base+'student-direct.html#lop6-cac-mon');
  await p.getByRole("heading",{name:"Bài học lớp 6 theo môn",exact:true}).waitFor();
  let program=0;
  const subjects=[
   ["Ngữ văn",10,10,"Tập 2","Bài 10",false],
   ["Tiếng Anh",12,12,"Tập 2","Unit 12",false],
   ["Khoa học tự nhiên",55,8,"Trái Đất và bầu trời","Bài 55",true],
   ["Lịch sử và Địa lí",50,9,"Địa lí 7 · Con người và thiên nhiên","Địa lí · Bài 30",true],
   ["Giáo dục công dân",12,12,"Quyền trẻ em","Bài 12",false],
   ["Tin học",17,17,"Thuật toán và chương trình","Bài 17",false],
   ["Công nghệ",14,14,"Thiết bị điện trong nhà","Bài 14",false],
  ];
  for(const [subject,total,authored,group,number,missing] of subjects){
   await p.locator('.guided-chapter-card').filter({has:p.getByRole("button",{name:subject,exact:true})})
    .getByText(authored+"/"+total+" bài có bài giảng AURA",{exact:true}).waitFor();
   await p.getByRole("button",{name:subject,exact:true}).click();
   const groupNames=await p.locator(".guided-chapter-card button").allTextContents();
   let seen=0;
   for(const g of groupNames){
    await p.getByRole("button",{name:g,exact:true}).click();
    const labels=await p.locator(".guided-chapter-card button").allTextContents();
    seen+=labels.filter(s=>/^(?:(?:Lịch sử|Địa lí) · )?(?:Bài|Unit) [0-9]+/.test(s)).length;
    await p.getByRole("button",{name:"Về "+subject,exact:true}).click();
   }
   assert.equal(seen,total);
   program+=seen;
   await p.getByRole("button",{name:group,exact:true}).click();
   await p.getByRole("button",{name:new RegExp("^"+number+"(?: ·|$)")}).click();
   const source=p.getByRole("link",{name:"Mở mục này ở nhà xuất bản",exact:true});
   const href=new URL(await source.getAttribute("href"));
   assert.equal(href.hostname,"sachdientu.nxbgd.vn");
   assert.match(href.hash,/#page=[0-9]+/);
   if(subject==="Tiếng Anh")assert.ok(href.pathname.endsWith("4974021874"));
   if(subject==="Khoa học tự nhiên")assert.equal(href.pathname.endsWith("4492013783"),true);
   if(subject==="Ngữ văn")assert.ok(href.pathname.endsWith("4503132277"));
   if(missing){
    await p.getByText(/AURA chưa có bài giảng riêng/).waitFor();
    assert.equal(await p.getByRole("button",{name:"Kiểm tra đáp án",exact:true}).count(),0);
   }else{
    await p.getByRole("heading",{name:"4. Kiểm tra nhanh · 2 câu",exact:true}).waitFor();
    assert.equal(await p.getByText("Ví dụ 1",{exact:true}).count(),1);
   }
   if(subject==="Tiếng Anh"){
    await p.getByRole("radio",{name:"smallest",exact:true}).check();
    await p.getByRole("button",{name:"Kiểm tra đáp án",exact:true}).click();
    await p.getByText(/Đúng rồi/).waitFor();
   }
   await p.getByRole("button",{name:"Về chủ đề",exact:true}).click();
   await p.getByRole("button",{name:"Về "+subject,exact:true}).click();
   await p.getByRole("button",{name:"Về danh sách môn",exact:true}).click();
  }
  assert.equal(program,170);
  await p.getByRole("button",{name:"Toán",exact:true}).click();
  await p.getByRole("heading",{name:"Toán 6 theo chương",exact:true}).waitFor();
  assert.equal(await p.locator('.guided-chapter-card').count(),9);
  console.log('PASS: all 170 numbered entries across 7 subjects; source-only labels, both volume 2 books, new authored lessons, quiz and original Math course.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
