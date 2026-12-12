const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
const origin='https://classic-local-backup.test',base=origin+'/classic-20261028/';
const pdf=Buffer.from('%PDF-1.4\n% backup workflow fixture\n%%EOF');
const file=(buffer,name='aura.json')=>({name,mimeType:'application/json',buffer});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--disable-background-networking','--no-proxy-server']});
 try{
  const errors=[];
  async function context(){
   const c=await browser.newContext({acceptDownloads:true});
   await c.route('**/*',r=>{
    const u=new URL(r.request().url());assert.equal(u.origin,origin);
    const p=path.join(__dirname,'../classic-20261028',path.basename(u.pathname));
    return fs.existsSync(p)&&fs.statSync(p).isFile()?r.fulfill({path:p}):r.fulfill({status:404});
   });
   return c;
  }
  async function tab(c){
   const p=await c.newPage();p.setDefaultTimeout(8500);p.on('pageerror',e=>errors.push(e.message));
   await p.clock.setFixedTime(new Date('2026-12-09T03:00:00Z'));return p;
  }
  const click=(p,name)=>p.getByRole('button',{name,exact:true}).click();
  const see=(p,text)=>p.getByText(text,{exact:true}).waitFor();
  const from=await context(),a=await tab(from),p=await tab(from);
  await a.goto(base+'admin-direct.html#bai-duoc-giao');
  await a.getByLabel('Tên hồ sơ học sinh').fill('Hồ sơ thử phục hồi');await click(a,'Tạo hồ sơ');
  await see(a,'Đã tạo hồ sơ trên trình duyệt này.');
  await a.goto(base+'admin-direct.html#thu-vien');await click(a,'Nhập PDF bên ngoài');
  await a.getByLabel('Loại tài liệu',{exact:true}).selectOption('test');
  await a.getByLabel('Tên tài liệu',{exact:true}).fill('PDF thử phục hồi');
  await a.getByLabel('Chương hoặc chủ đề').selectOption('5');await a.getByLabel('Bài gắn với tài liệu').selectOption('Bài 23');
  await a.getByLabel(/Tệp PDF bên ngoài/).setInputFiles({name:'kiem-tra.pdf',mimeType:'application/pdf',buffer:pdf});
  await a.getByLabel(/Đáp án trắc nghiệm/).fill('B');
  await click(a,'Lưu PDF làm bản nháp');await a.getByText('PDF thử phục hồi · Bản nháp',{exact:true}).click();
  await click(a,'Hiện cho học sinh');await see(a,'PDF thử phục hồi · Đang hiện cho học sinh');
  await a.goto(base+'admin-direct.html#bai-duoc-giao');
  await a.getByLabel('Học sinh nhận đề').selectOption({label:'Hồ sơ thử phục hồi'});
  await a.getByLabel('Đề cần giao').selectOption({label:'PDF thử phục hồi · Bài kiểm tra bên ngoài'});
  await a.getByLabel(/Hạn nộp/).fill('2026-12-09T20:00');await click(a,'Giao đề');
  await see(a,'Đã giao đề cho Hồ sơ thử phục hồi.');
  await a.goto(base+'admin-direct.html#thoi-khoa-bieu');
  await a.getByLabel('Hồ sơ xếp thời khóa biểu').selectOption({label:'Hồ sơ thử phục hồi'});
  await a.getByLabel('Thứ',{exact:true}).selectOption('2');await a.getByLabel('Môn học',{exact:true}).selectOption('toan');
  await a.getByLabel('Bài SGK đi kèm',{exact:true}).selectOption('Bài 23');
  await click(a,'Thêm tiết');await see(a,'Đã lưu thời khóa biểu.');
  await p.goto(base+'student-direct.html#bai-duoc-giao');
  await p.getByLabel('Hồ sơ xem bài').selectOption({label:'Hồ sơ thử phục hồi'});
  await click(p,'Làm bài · PDF thử phục hồi');
  await p.locator('fieldset input').nth(1).check();await click(p,'Nộp bài được giao');
  await see(p,'Đã chấm · 10/10 · 1/1 câu đúng');
  await p.goto(base+'student-direct.html#toan6-bai-23');await p.getByRole('heading',{name:'Phân số bằng nhau và rút gọn'}).waitFor();
  await p.waitForFunction(()=>Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).some(k=>k?.startsWith('classic-resume-v1:profile:')));
  await p.close();
  await a.goto(base+'admin-direct.html');await a.locator('#app summary').getByText('Công cụ khác',{exact:true}).click();await a.getByRole('link',{name:'Sao lưu và khôi phục',exact:true}).click();
  const [dl]=await Promise.all([a.waitForEvent('download'),click(a,'Tải bản sao lưu')]);
  const bytes=fs.readFileSync(await dl.path());assert.match(dl.suggestedFilename(),/^AURA-Study-Classic-/);
  assert.ok(JSON.parse(bytes).payload.databases[1].work.length===1);
  const restore=async page=>{
   await page.locator('#file').setInputFiles(file(bytes));
   await see(page,'Chưa ghi dữ liệu. Bấm Khôi phục để tiếp tục.');await click(page,'Khôi phục vào trình duyệt này');
  };
  // Reject a nonempty target without changing its data.
  await restore(a);await a.getByRole('status').filter({hasText:'Trình duyệt đã có dữ liệu AURA mới'}).waitFor();
  const dst=await context(),q=await tab(dst);await q.goto(base+'local-backup.html');
  const corrupt=JSON.parse(bytes);corrupt.payload.exportedAt='tampered';
  await q.locator('#file').setInputFiles(file(Buffer.from(JSON.stringify(corrupt)),'corrupt.json'));
  await see(q,'Tệp bị thay đổi hoặc tải xuống không đầy đủ.');assert.equal(await q.locator('#restore').isEnabled(),false);
  // Simulate a write error late in restore: a retry must succeed with no orphan rows.
  await q.evaluate(()=>{
   const original=Storage.prototype.setItem;let failed=false;
   Storage.prototype.setItem=function(k,v){
    if(!failed&&k.includes('timetable-v1:')){failed=true;throw Error('Lỗi ghi giả lập');}
    return original.call(this,k,v);
   };
  });
  await restore(q);await see(q,'Lỗi ghi giả lập');
  await restore(q);await q.getByRole('status').filter({hasText:'Đã khôi phục'}).waitFor();
  await q.goto(base+'student-direct.html');
  await q.getByRole('link',{name:'Học tiếp',exact:true}).waitFor();
  assert.equal(await q.getByRole('link',{name:'Học tiếp',exact:true}).getAttribute('href'),'#toan6-bai-23');
  await q.getByText('Lịch học, kết quả và thư viện',{exact:true}).click();
  await q.locator('.study-week').getByRole('button',{name:'Mở bài học',exact:true}).waitFor();
  await q.goto(base+'student-direct.html#ket-qua-hoc-tap');
  await see(q,'1 bài đã chấm · 0 bài chờ chấm · Trung bình 10.0/10');
  await q.goto(base+'student-direct.html#thu-vien-de-luyen');
  const [copied]=await Promise.all([q.waitForEvent('download'),click(q,'Tải PDF · PDF thử phục hồi')]);
  assert.deepEqual(fs.readFileSync(await copied.path()),pdf);
  await q.goto(base+'admin-direct.html#bai-duoc-giao');
  await q.getByLabel('Học sinh nhận đề').selectOption({label:'Hồ sơ thử phục hồi'});
  assert.deepEqual(errors,[]);
  console.log('PASS: export/import in clean browser, profile, PDF bytes, scored work, timetable and resume; corrupted archive and nonempty target rejected; failed write rolls back.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
