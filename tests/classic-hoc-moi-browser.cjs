const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {chromium}=require("playwright-core");
function pdfOf(lines){
 const stream=Buffer.from("BT /F1 12 Tf 40 760 Td "+lines.map((s,i)=>(i?"0 -21 Td ":"")+"("+s.replace(/[()\\]/g,"\\$&")+") Tj").join(" ")+" ET","latin1");
 const objs=["<< /Type /Catalog /Pages 2 0 R >>","<< /Type /Pages /Kids [3 0 R] /Count 1 >>","<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",`<< /Length ${stream.length} >>\nstream\n${stream.toString("latin1")}\nendstream`,"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"];
 let data="%PDF-1.4\n%\xe2\xe3\xcf\xd3\n";const offsets=[];
 objs.forEach((o,i)=>{offsets.push(data.length);data+=(i+1)+" 0 obj\n"+o+"\nendobj\n";});
 const pos=data.length;
 data+="xref\n0 6\n0000000000 65535 f \n"+offsets.map(i=>String(i).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n"+pos+"\n%%EOF\n";
 return Buffer.from(data,"latin1");
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:["--disable-background-networking","--no-proxy-server"]});
 try{
  const c=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const origin="https://study-new.test",base=origin+"/classic-20261028/",project=path.resolve(__dirname,"../classic-20261028"),errors=[];
  await c.route("**/*",r=>{
   const u=new URL(r.request().url());assert.equal(u.origin,origin);assert.equal(r.request().method(),"GET");
   const f=path.resolve(project,u.pathname.slice("/classic-20261028/".length));
   if(!f.startsWith(project+"/")||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404});
   return r.fulfill({path:f,...(f.endsWith(".mjs")?{contentType:"text/javascript"}:{})});
  });
  const page=await c.newPage();page.on("pageerror",e=>errors.push(e.message));page.setDefaultTimeout(10500);
  const role=(type,name)=>page.getByRole(type,{name,exact:true});
  const click=(type,name)=>role(type,name).click();
  const see=(type,name)=>role(type,name).waitFor();
  const same=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
  await page.goto(base+"hoc-moi.html");await see("link","Học theo SGK Chọn môn, chương và bài học.");
  assert.equal(await page.locator(".actions a").count(),2);assert.ok(await same());
  const coverage=await page.evaluate(async()=>{
   const {courses}=await import("./hoc-moi-data.js?v=1");
   return courses.map(c=>[c.id,c.groups.flatMap(g=>g.lessons).filter(l=>l.title).length]);
  });
  assert.deepEqual(coverage,[["toan",43],["van",12],["anh",16],["khtn",55],["lsdl",50],["gdcd",12],["tin",17],["cong",18]]);
  if(process.env.AURA_NEW_SCREENSHOT)await page.screenshot({path:process.env.AURA_NEW_SCREENSHOT});
  await click("link","Làm đề Chọn đề, nộp bài và xem điểm.");await see("heading","Chưa có đề luyện");
  assert.equal(await page.evaluate(async()=>(await indexedDB.databases()).some(x=>x.name==="aura-study-classic-20261028-learning-hub")),false);
  const baseline=await page.evaluate(async()=>{
   const questions=[{prompt:"Một cộng một bằng?",options:["1","2","3"],answer:1,note:"Một cộng một bằng hai."}],rows=[
    {id:"old-live",title:"Đề Classic có sẵn",kind:"exam",subject:"toan",at:1,published:true,questions},
    {id:"old-draft",title:"Đề nháp không được hiện",kind:"exam",subject:"toan",at:2,published:false,questions},
    {id:"old-assigned",title:"Bài giao riêng không được hiện",kind:"exam",subject:"toan",at:3,assignedOnly:true,published:true,questions},
   ];
   await new Promise((resolve,reject)=>{
    const q=indexedDB.open("aura-study-classic-20261028-learning-hub",2);
    q.onupgradeneeded=()=>{for(const n of ["items","attempts","work"])q.result.createObjectStore(n,{keyPath:"id"});};
    q.onerror=()=>reject(q.error);
    q.onsuccess=()=>{const tx=q.result.transaction("items","readwrite");rows.forEach(r=>tx.objectStore("items").add(r));tx.oncomplete=()=>{q.result.close();resolve();};tx.onabort=()=>reject(tx.error);};
   });
   localStorage.setItem("aura_classic_20261028:qa-sentinel","keep");
   return rows.sort((a,b)=>a.id.localeCompare(b.id));
  });
  await page.reload();await page.getByRole("link",{name:/^Đề Classic có sẵn/}).click();
  assert.equal(await role("heading","Xem lại đáp án").count(),0);
  await click("button","Nộp bài");await page.getByText("Em chưa trả lời câu 1.",{exact:true}).waitFor();
  await click("radio","B. 2");await click("button","Nộp bài");await see("heading","Điểm: 10/10");
  await page.getByText("Một cộng một bằng hai.",{exact:true}).waitFor();
  await click("link","Về danh sách đề");await page.getByRole("link",{name:/Đề Classic có sẵn.*10\/10/}).waitFor();
  assert.equal(await page.getByText(/không được hiện/).count(),0);
  await page.goto(base+"hoc-moi.html#hoc");await page.getByRole("link",{name:/^Tiếng Anh /}).click();
  await see("heading","Tiếng Anh 6");await page.locator(".rows .tile").first().click();
  await page.locator(".rows .tile").first().click();await see("heading","Điều cần nhớ");await see("heading","Ví dụ");
  await page.getByText(/^Luyện nhanh · /).click();assert.ok(await page.locator("fieldset").count());
  await page.goto(base+"hoc-moi.html#bai/toan/5/0");await see("heading","Bài 23 · Mở rộng phân số. Phân số bằng nhau");
  await click("link","AURA Study, trang chủ");await see("heading","Học tiếp");
  await click("link","Dành cho phụ huynh");await see("heading","Thêm đề");
  await page.getByLabel("Môn học").selectOption("toan");
  await page.getByLabel("Tải đề PDF").setInputFiles({name:"de-thu-moi.pdf",mimeType:"application/pdf",buffer:pdfOf([
   "Câu 1. Tính 3/4 + 1/2","A. 1","B. 5/4","C. 7/4",
   "Câu 2. Hình vuông có bao nhiêu góc?","A. 3","B. 4","C. 5"
  ])});
  await page.getByLabel("Đáp án câu 1").waitFor();
  assert.equal(await page.getByLabel("Đáp án câu 1").inputValue(),"1");
  assert.equal(await page.getByLabel("Đáp án câu 2").inputValue(),"");
  await click("button","Xác nhận và đăng đề");await page.getByText(/Còn thiếu đáp án câu 2/).waitFor();
  await page.getByLabel("Đáp án câu 2").selectOption("1");await click("button","Xác nhận và đăng đề");
  await click("link","Mở đề để làm");
  await click("radio","B. 5/4");await click("radio","A. 3");await click("button","Nộp bài");await see("heading","Điểm: 5/10");
  await page.getByText(/Quy đồng mẫu số 4/).waitFor();
  await click("link","Về danh sách đề");await page.reload();await page.getByRole("link",{name:/de-thu-moi.*5\/10/}).waitFor();
  await click("link","Dành cho phụ huynh");await page.getByText("Đề đã có",{exact:true}).click();
  await click("button","Ẩn khỏi danh sách");await click("button","Hiện lại");await see("button","Ẩn khỏi danh sách");
  const actual=await page.evaluate(async()=>new Promise((resolve,reject)=>{
   const q=indexedDB.open("aura-study-classic-20261028-learning-hub",2);
   q.onerror=()=>reject(q.error);
   q.onsuccess=()=>{const r=q.result.transaction("items").objectStore("items").getAll();r.onsuccess=()=>{q.result.close();resolve(r.result);};r.onerror=()=>reject(r.error);};
  }));
  assert.deepEqual(actual,baseline);
  assert.equal(await page.evaluate(()=>localStorage.getItem("aura_classic_20261028:qa-sentinel")),"keep");
  for(const w of [320,390,1280]){await page.setViewportSize({width:w,height:850});assert.ok(await same());}
  assert.deepEqual(errors,[]);
  console.log("PASS: minimal app; SGK, exact resume, legacy read-only/private exclusion, PDF review, grading, saved score, hide/show and responsive layout.");
 } finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
