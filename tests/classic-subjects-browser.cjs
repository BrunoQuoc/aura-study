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
  const list=["Ngữ văn","Tiếng Anh","Khoa học tự nhiên","Lịch sử và Địa lí","Giáo dục công dân","Tin học","Công nghệ"];
  let total=0;
  for(const subject of list){
   await p.getByRole("button",{name:subject,exact:true}).click();
   const groups=await p.locator(".guided-chapter-card button").allTextContents();
   assert.ok(groups.length>=1);
   let n=0;
   for(const group of groups){
    await p.getByRole("button",{name:group,exact:true}).click();
    const lessons=await p.locator(".guided-chapter-card button").allTextContents();
    for(const lesson of lessons){
     await p.getByRole("button",{name:lesson,exact:true}).click();
     assert.equal(await p.locator(".guided-lesson details").count(),2);
     await p.getByRole("heading",{name:"4. Kiểm tra nhanh · 2 câu",exact:true}).waitFor();
     assert.match(await p.getByRole("link",{name:"Mở nguồn ở nhà xuất bản",exact:true}).getAttribute("href"),/^https:\/\/sachdientu\.nxbgd\.vn\/.*#page=\d+$/);
     if(subject==="Tiếng Anh"&&n===0){
      await p.getByRole("radio",{name:"She goes to school at seven.",exact:true}).check();
      await p.getByRole("button",{name:"Kiểm tra đáp án",exact:true}).click();
      await p.getByText(/Đúng rồi.*She đi với goes/).waitFor();
     }
     await p.getByRole("button",{name:"Về chủ đề",exact:true}).click();
     n++;
    }
    await p.getByRole("button",{name:"Về "+subject,exact:true}).click();
   }
   assert.equal(n,4,subject+" lesson count");
   total+=n;
   await p.getByRole("button",{name:"Về danh sách môn",exact:true}).click();
  }
  assert.equal(total,28);
  await p.getByRole("button",{name:"Toán",exact:true}).click();
  await p.getByRole("heading",{name:"Toán 6 theo chương",exact:true}).waitFor();
  assert.equal(await p.locator('.guided-chapter-card').count(),9);
  console.log('PASS: 7 subjects with 28 lessons, links to publisher, quiz feedback, Admin/Student entry and existing Math course.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
