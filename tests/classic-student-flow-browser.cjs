const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--disable-background-networking','--no-proxy-server']});
 try{
  const c=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const base='https://classic-flow.test/classic-20261028/';
  await c.route('**/*',r=>{
   const u=new URL(r.request().url());assert.equal(u.origin,'https://classic-flow.test');
   const root=path.resolve(__dirname,'../classic-20261028'),f=path.join(root,path.basename(u.pathname));
   return fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.fulfill({status:404});
  });
  const [a,p]=await Promise.all([c.newPage(),c.newPage()]);
  const errors=[];
  for(const t of [a,p]){t.setDefaultTimeout(8500);t.on('pageerror',e=>errors.push(e.message));await t.clock.setFixedTime(new Date('2026-12-09T03:00:00Z'))}
  function click(t,name){return t.getByRole('button',{name,exact:true}).click()}
  const start=p.locator('[data-study-start]');
  const label=()=>start.textContent();
  const work=()=>p.getByRole('button',{name:'Xem tất cả bài được giao',exact:true});
  await p.goto(base+'student-direct.html');
  await start.waitFor();
  assert.equal(await p.locator('.study-pending').isVisible(),false);
  assert.equal(await label(),'Chọn môn học');
  assert.equal(await p.getByText('Bắt đầu học Toán',{exact:true}).count(),0);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.equal(await p.locator('.mobilebar').evaluate(n=>getComputedStyle(n).gridTemplateColumns.split(' ').length),3);
  await start.click();await p.getByRole('heading',{name:'Bài học lớp 6 theo môn'}).waitFor();
  await a.goto(base+'admin-direct.html#de-va-hoc-lieu');
  async function make(title,subject,number){
   await a.getByLabel('Môn học',{exact:true}).selectOption(subject);
   await a.getByLabel('Chương hoặc chủ đề').selectOption('0');
   if(number)await a.getByLabel('Phạm vi bài học').selectOption(number);
   await a.getByLabel('Tên đề tự tạo').fill(title);await a.getByLabel('Số câu').fill('1');
   await click(a,'Tạo đề nháp');
   await a.getByText(title+' · Bản nháp',{exact:true}).click();
   await a.locator('details').filter({has:a.getByText(title+' · Bản nháp',{exact:true})}).getByRole('button',{name:'Hiện cho học sinh',exact:true}).click();
   await a.getByText(title+' · Đang hiện cho học sinh',{exact:true}).waitFor();
  }
  await make('Luyện Khoa học bài 1','khtn','Bài 1');
  await make('Luyện Tiếng Anh cả chủ đề','anh',null);
  await a.goto(base+'admin-direct.html#bai-duoc-giao');
  for(const name of ['Học sinh A','Học sinh B']){
   await a.getByLabel('Tên hồ sơ học sinh').fill(name);await click(a,'Tạo hồ sơ');
   await a.getByText('Đã tạo hồ sơ trên trình duyệt này.',{exact:true}).waitFor();
  }
  async function give(name,title,due){
   await a.getByLabel('Học sinh nhận đề').selectOption({label:name});
   await a.getByLabel('Đề cần giao').selectOption({label:title+' · Đề tự tạo'});
   await a.getByLabel(/Hạn nộp/).fill(due);await click(a,'Giao đề');
   await a.getByText('Đã giao đề cho '+name+'.',{exact:true}).waitFor();
  }
  await give('Học sinh A','Luyện Tiếng Anh cả chủ đề','2026-12-10T18:00');
  await give('Học sinh A','Luyện Khoa học bài 1','2026-12-09T20:00');
  await give('Học sinh B','Luyện Tiếng Anh cả chủ đề','2026-12-09T11:00');
  await p.goto(base+'student-direct.html');
  await p.getByText(/Chọn hồ sơ trong mục Bài được giao/).waitFor();assert.equal(await label(),'Chọn môn học');
  await p.getByRole('heading',{name:'Hôm nay mình học gì?',exact:true}).waitFor();
  assert.equal(await p.locator('.aura-course-tile').count(),8);
  assert.equal(await p.getByText('Công cụ từ bản cũ',{exact:true}).count(),0);
  assert.equal(await p.getByText('Bài Phân số cũ',{exact:true}).count(),0);
  assert.equal(await p.getByText('Công cụ tạo đề cũ',{exact:true}).count(),0);
  assert.deepEqual(await p.locator('.aura-home-metric strong').allTextContents(),['—','—','—']);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  async function choose(name){await work().click();await p.getByLabel('Hồ sơ xem bài').selectOption({label:name});await p.getByRole('heading',{name:'Luyện Tiếng Anh cả chủ đề'}).waitFor();await click(p,'Về trang chủ')}
  await choose('Học sinh A');
  await p.getByText('Lịch học, kết quả và thư viện',{exact:true}).click();
  await p.locator('.aura-home-metric strong').first().filter({hasText:'2'}).waitFor();
  assert.deepEqual(await p.locator('.aura-home-metric strong').allTextContents(),['2','0','—']);
  const week=p.locator('.study-week');
  await week.getByRole('heading',{name:'Thời khóa biểu',exact:true}).waitFor();
  await week.getByRole('heading',{name:'Thứ Tư · 09/12 · Hôm nay'}).waitFor();
  await week.getByRole('button',{name:'Mở · Luyện Khoa học bài 1',exact:true}).waitFor();
  await week.getByRole('button',{name:'Thứ Năm · 10/12',exact:true}).click();
  await week.getByRole('button',{name:'Mở · Luyện Tiếng Anh cả chủ đề',exact:true}).waitFor();
  await click(p,'Tuần sau');
  await week.getByText('Không có bài đến hạn trong tuần này.',{exact:true}).waitFor();
  await click(p,'Tuần này');
  await p.locator('[data-study-nav=study-practice]').click();await p.getByRole('button',{name:'Mở bài được giao',exact:true}).click();
  await p.getByLabel('Lọc bài theo môn').selectOption('khtn');
  await p.getByRole('heading',{name:'Luyện Khoa học bài 1',exact:true}).waitFor();
  assert.equal(await p.getByRole('heading',{name:'Luyện Tiếng Anh cả chủ đề',exact:true}).count(),0);
  await click(p,'Về trang chủ');
  await p.locator('[data-study-start]').filter({hasText:'Bắt đầu học Khoa học tự nhiên'}).waitFor();
  assert.match(await label(),/Khoa học tự nhiên/);
  await start.click();await p.waitForURL(u=>u.hash==='#bai-sgk/'+encodeURIComponent('khtn|Bài 1'));
  await p.getByRole('heading',{name:/Bài 1 · /}).waitFor();
  await click(p,'2. Luyện nhanh');assert.equal(await p.evaluate(()=>document.activeElement.tagName),'H3');
  await click(p,'3. Đề & tài liệu');
  const area=p.locator('.lesson-resources');
  await area.getByRole('heading',{name:'Bài được giao cho bài này'}).waitFor();
  assert.equal(await area.getByRole('button',{name:'Làm đề · Luyện Khoa học bài 1',exact:true}).count(),0);
  await click(p,'Làm bài · Luyện Khoa học bài 1');
  await p.getByRole('radio').first().check();
  await click(p,'Nộp bài được giao');
  await p.getByText(/^Đã chấm · /).waitFor();
  await click(p,'Về bài SGK');await area.getByText('Đã chấm',{exact:true}).waitFor();
  await p.locator('[data-study-nav=home]').click();
  await p.getByText('Lịch học, kết quả và thư viện',{exact:true}).click();await click(p,'Xem kết quả');
  await p.getByRole('heading',{name:'Kết quả học tập',exact:true}).waitFor();
  await p.getByText(/^1 bài đã chấm · 0 bài chờ chấm/).waitFor();
  await p.getByLabel('Hồ sơ xem kết quả').selectOption({label:'Học sinh B'});
  await p.getByText('Hồ sơ này chưa nộp bài nào.',{exact:true}).waitFor();
  await p.getByLabel('Hồ sơ xem kết quả').selectOption({label:'Học sinh A'});
  await p.getByText(/^1 bài đã chấm · 0 bài chờ chấm/).waitFor();
  await p.locator('.mobilebar button').first().click();
  await p.locator('[data-study-start]').filter({hasText:'Bắt đầu học Tiếng Anh'}).waitFor();
  await start.click();await p.getByRole('heading',{name:'Tiếng Anh 6',exact:true}).waitFor();
  await p.locator('.mobilebar button').first().click();
  await choose('Học sinh B');
  await p.locator('[data-study-start]').filter({hasText:'Bắt đầu học Tiếng Anh'}).waitFor();
  assert.equal(await p.getByText('Luyện Khoa học bài 1',{exact:true}).count(),0);
  assert.equal(await week.getByRole('button',{name:'Mở · Luyện Khoa học bài 1',exact:true}).count(),0);
  const desktop=await c.newPage();
  desktop.on('pageerror',e=>errors.push(e.message));
  await desktop.setViewportSize({width:1400,height:900});
  await desktop.clock.setFixedTime(new Date('2026-12-09T03:00:00Z'));
  await desktop.goto(base+'student-direct.html');
  const shots=process.env.AURA_QA_SNAPSHOTS;
  if(shots){
   await desktop.getByText('Lịch học, kết quả và thư viện',{exact:true}).click();
   await desktop.locator('.aura-home-metric strong').first().filter({hasText:'1'}).waitFor();
   await desktop.screenshot({path:shots+'/desktop.png',fullPage:true});
   await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
   await p.screenshot({path:shots+'/mobile.png',fullPage:true});
  }
  assert.equal(await desktop.locator('.side').evaluate(x=>getComputedStyle(x).backgroundColor),'rgb(17, 29, 55)');
  await desktop.getByRole('button',{name:'Bắt đầu học Tiếng Anh',exact:true}).click();
  await desktop.getByRole('heading',{name:'Tiếng Anh 6',exact:true}).waitFor();
  await desktop.locator('aside').getByRole('button',{name:/Luyện đề/}).click();
  await desktop.getByRole('heading',{name:'Luyện đề',exact:true}).waitFor();
  await desktop.getByRole('button',{name:'Mở bài học liên quan',exact:true}).click();
  await desktop.getByRole('heading',{name:/Bài 1 · /}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS: no default Math, nearest assignment for active learner, exact lesson, practice, submission, next subject and mobile.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
