const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--disable-background-networking','--no-proxy-server']});
 try{
  const c=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const base='https://classic-work.test/classic-20261028/';
  await c.route('**/*',r=>{
   const u=new URL(r.request().url());assert.equal(u.origin,'https://classic-work.test');
   if(u.pathname==='/prepare-v1')return r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>Old store fixture</title>'});
   const root=path.resolve(__dirname,'..'),file=path.resolve(root,'.'+u.pathname);
   return file.startsWith(path.join(root,'classic-20261028')+path.sep)&&fs.existsSync(file)?r.fulfill({path:file}):r.fulfill({status:404});
  });
  const a=await c.newPage(),p=await c.newPage(),s2=await c.newPage(),errs=[];
  for(const t of [a,p,s2]){
   t.on('pageerror',e=>errs.push(e.message));t.setDefaultTimeout(9000);
   await t.clock.setFixedTime(new Date('2026-12-09T02:00:00Z'));
  }
  await a.goto('https://classic-work.test/prepare-v1');
  await a.evaluate(()=>new Promise((ok,bad)=>{
   const r=indexedDB.open('aura-study-classic-20261028-learning-hub',1);
   r.onupgradeneeded=()=>{
    const os=r.result.createObjectStore('items',{keyPath:'id'});
    r.result.createObjectStore('attempts',{keyPath:'id'});
    os.add({id:'legacy-01',kind:'auto',subject:'toan',scope:'Bài 23',at:1,title:'Đề giữ từ kho cũ',published:true,questions:[{prompt:'Hai phần tư bằng bao nhiêu?',options:['Một nửa','Hai phần ba','Một phần ba'],answer:0,note:'Chia cả tử và mẫu cho hai.',study:'#toan6-bai-23'}]});
   };
   r.onerror=()=>bad(r.error);r.onsuccess=()=>{r.result.close();ok()};
  }));
  const click=(t,name)=>t.getByRole('button',{name,exact:true}).click();
  await a.goto(base+'admin-direct.html#bai-duoc-giao');
  await a.getByRole('heading',{name:'Giao bài có hạn nộp'}).waitFor();
  for(const name of ['Hồ sơ A','Hồ sơ B']){
   await a.getByLabel('Tên hồ sơ học sinh').fill(name);await click(a,'Tạo hồ sơ');await a.getByText('Đã tạo hồ sơ trên trình duyệt này.',{exact:true}).waitFor();
  }
  await a.getByLabel('Học sinh nhận đề').selectOption({label:'Hồ sơ A'});
  await a.getByLabel('Đề cần giao').selectOption({label:'Đề giữ từ kho cũ · Đề tự tạo'});
  await a.getByLabel(/Hạn nộp/).fill('2026-12-09T08:00');await click(a,'Giao đề');
  await a.getByText('Hạn nộp phải sau thời điểm hiện tại.',{exact:true}).waitFor();
  await a.getByLabel(/Hạn nộp/).fill('2026-12-09T20:30');await click(a,'Giao đề');
  await a.getByText('Đã giao đề cho Hồ sơ A.',{exact:true}).waitFor();
  await p.goto(base+'student-direct.html');
  await p.getByRole('heading',{name:'Bài tập cần làm'}).waitFor();
  await p.locator('[data-study-nav=study-practice]').click();await p.getByRole('button',{name:'Mở bài được giao',exact:true}).click();
  await p.getByLabel('Hồ sơ xem bài').selectOption({label:'Hồ sơ B'});
  await p.getByText('Không có bài nào ở mục này.',{exact:true}).waitFor();
  assert.equal(await p.getByRole('heading',{name:'Đề giữ từ kho cũ'}).count(),0);
  await p.getByLabel('Hồ sơ xem bài').selectOption({label:'Hồ sơ A'});
  await p.getByRole('heading',{name:'Đề giữ từ kho cũ'}).waitFor();
  await click(p,'Về trang chủ');
  await p.locator('.hub-today').getByRole('heading',{name:'Đề giữ từ kho cũ'}).waitFor();
  await click(p,'Làm bài · Đề giữ từ kho cũ');
  await s2.goto(base+'student-direct.html#bai-duoc-giao');
  await click(s2,'Làm bài · Đề giữ từ kho cũ');
  await click(p,'Nộp bài được giao');
  await p.getByText('Em còn 1 câu chưa trả lời.',{exact:true}).waitFor();
  await p.getByRole('radio',{name:'B. Hai phần ba'}).check();await click(p,'Nộp bài được giao');
  await p.getByText('Đã chấm · 0/10 · 0/1 câu đúng',{exact:true}).waitFor();
  assert.equal(await p.getByRole('link',{name:'Ôn lại bài này'}).getAttribute('href'),'#toan6-bai-23');
  await s2.getByRole('radio',{name:'A. Một nửa'}).check();await click(s2,'Nộp bài được giao');
  await s2.getByText('Bài này đã nộp. Quay lại danh sách để xem kết quả.',{exact:true}).waitFor();
  await a.reload();await a.getByText('0/10 · 0/1 câu đúng',{exact:true}).waitFor();
  await a.getByLabel('Học sinh nhận đề').selectOption({label:'Hồ sơ A'});
  await a.getByLabel(/Hạn nộp/).fill('2026-12-09T09:30');await click(a,'Giao đề');
  await a.getByText('Đã giao đề cho Hồ sơ A.',{exact:true}).waitFor();
  await p.goto(base+'student-direct.html#bai-duoc-giao');await click(p,'Làm bài · Đề giữ từ kho cũ');
  await p.getByRole('radio',{name:'A. Một nửa'}).waitFor();
  await p.clock.setFixedTime(new Date('2026-12-09T03:00:00Z'));
  await p.getByRole('radio',{name:'A. Một nửa'}).check();await click(p,'Nộp bài được giao');
  await p.getByText('Đã hết hạn nộp bài.',{exact:true}).waitFor();
  await click(p,'Về bài được giao');await click(p,'Quá hạn (1)');
  await p.getByRole('heading',{name:'Đề giữ từ kho cũ'}).waitFor();
  assert.equal(await p.getByRole('button',{name:'Làm bài · Đề giữ từ kho cũ'}).count(),0);
  // External PDF without an answer key: text submission, then manual grade.
  await a.goto(base+'admin-direct.html#de-va-hoc-lieu');await click(a,'Nhập PDF bên ngoài');
  await a.getByLabel('Loại tài liệu').selectOption('test');await a.getByLabel('Tên tài liệu').fill('Kiểm tra PDF');
  await a.getByLabel(/Tệp PDF bên ngoài/).setInputFiles({name:'test.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n%%EOF')});
  await click(a,'Lưu PDF làm bản nháp');await a.getByText('Kiểm tra PDF · Bản nháp',{exact:true}).click();
  const pdf=a.locator('details').filter({has:a.locator('summary',{hasText:'Kiểm tra PDF · Bản nháp'})});
  await pdf.getByRole('button',{name:'Hiện cho học sinh',exact:true}).click();await a.getByText('Kiểm tra PDF · Đang hiện cho học sinh',{exact:true}).click();
  const pub=a.locator('details').filter({has:a.locator('summary',{hasText:'Kiểm tra PDF · Đang hiện cho học sinh'})});
  await pub.getByRole('button',{name:'Giao đề này',exact:true}).click();
  await a.getByLabel('Học sinh nhận đề').selectOption({label:'Hồ sơ A'});
  await a.getByLabel(/Hạn nộp/).fill('2026-12-09T20:00');await click(a,'Giao đề');
  await a.getByText('Đã giao đề cho Hồ sơ A.',{exact:true}).waitFor();
  await p.reload();await click(p,'Làm bài · Kiểm tra PDF');
  await p.getByLabel('Bài làm của em').fill('Bài làm mẫu của học sinh.');await click(p,'Nộp bài được giao');
  await p.getByText('Đã nộp · Chờ Admin chấm',{exact:true}).waitFor();
  await a.goto(base+'admin-direct.html#bai-duoc-giao');
  await a.getByLabel('Chỉ hiện bài chờ chấm').check();
  await a.getByLabel('Điểm /10 · Kiểm tra PDF').fill('8.5');
  await a.getByLabel('Nhận xét · Kiểm tra PDF').fill('Trình bày rõ bước rút gọn.');await click(a,'Lưu điểm · Kiểm tra PDF');
  await a.getByText('Đã chấm bài.',{exact:true}).waitFor();
  await p.reload();await click(p,'Xem bài đã nộp · Kiểm tra PDF');await p.getByText('Đã chấm · 8.5/10',{exact:true}).waitFor();
  await p.getByText('Nhận xét: Trình bày rõ bước rút gọn.',{exact:true}).waitFor();
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errs,[]);console.log('PASS: migration, profiles, today, GMT+7 deadline, concurrent attempts, PDF submission and marking, phone layout.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
