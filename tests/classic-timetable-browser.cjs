const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--disable-background-networking','--no-proxy-server']});
 try{
  const c=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
  const origin='https://classic-timetable.test',base=origin+'/classic-20261028/';
  await c.route('**/*',r=>{
   const u=new URL(r.request().url());assert.equal(u.origin,origin);
   const root=path.resolve(__dirname,'../classic-20261028'),f=path.join(root,path.basename(u.pathname));
   return fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.fulfill({status:404});
  });
  const a=await c.newPage(),p=await c.newPage(),errs=[];
  for(const page of [a,p]){
   page.setDefaultTimeout(8500);page.on('pageerror',e=>errs.push(e.message));await page.clock.setFixedTime(new Date('2026-12-09T03:00:00Z'));
  }
  const click=(page,name)=>page.getByRole('button',{name,exact:true}).click();
  await a.goto(base+'admin-direct.html#bai-duoc-giao');
  for(const name of ['Học sinh A','Học sinh B']){
   await a.getByLabel('Tên hồ sơ học sinh').fill(name);await click(a,'Tạo hồ sơ');
   await a.getByText('Đã tạo hồ sơ trên trình duyệt này.',{exact:true}).waitFor();
  }
  await click(a,'Xếp thời khóa biểu');
  await a.getByLabel('Hồ sơ xếp thời khóa biểu').selectOption({label:'Học sinh A'});
  const fillPeriod=async (day,session,period,subject)=>{
   await a.getByLabel('Thứ',{exact:true}).selectOption(day);
   await a.getByLabel('Buổi',{exact:true}).selectOption(session);
   await a.getByLabel('Tiết',{exact:true}).selectOption(period);
   await a.getByLabel('Môn học',{exact:true}).selectOption(subject);
  };
  await fillPeriod('2','am','1','khtn');
  await a.getByLabel('Bài SGK đi kèm',{exact:true}).selectOption('Bài 1');
  await click(a,'Thêm tiết');await a.getByText('Đã lưu thời khóa biểu.',{exact:true}).waitFor();
  await fillPeriod('2','am','1','van');
  await click(a,'Thêm tiết');await a.getByText(/Tiết này đã có môn/).waitFor();
  await fillPeriod('2','pm','1','other');
  await a.getByLabel('Tên môn khác').fill('Giáo dục địa phương');
  await click(a,'Thêm tiết');await a.getByText('Đã lưu thời khóa biểu.',{exact:true}).waitFor();
  await click(a,'Sửa · Thứ Tư · Buổi chiều · Tiết 1 · Giáo dục địa phương');
  await a.getByLabel('Tên môn khác').fill('Giáo dục địa phương (mẫu)');
  await click(a,'Lưu thay đổi');await a.getByText('Đã lưu thời khóa biểu.',{exact:true}).waitFor();
  await p.goto(base+'student-direct.html#bai-duoc-giao');
  async function choose(name){
   await p.getByLabel('Hồ sơ xem bài').selectOption({label:name});
   await p.getByText('Không có bài nào ở mục này.',{exact:true}).waitFor();
   await click(p,'Về trang chủ');
   await p.getByText('Lịch học, kết quả và thư viện',{exact:true}).click();
   await p.getByRole('heading',{name:'Thời khóa biểu',exact:true}).waitFor();
  }
  await choose('Học sinh A');
  const week=p.locator('.study-week');
  const wed=week.getByRole('button',{name:'Thứ Tư · 09/12 · Hôm nay',exact:true});
  await wed.waitFor();assert.equal(await wed.getAttribute('aria-pressed'),'true');
  await week.getByText('Buổi sáng · 1 tiết',{exact:true}).waitFor();
  await week.getByText('Buổi chiều · 1 tiết',{exact:true}).waitFor();
  await week.getByText('Giáo dục địa phương (mẫu)',{exact:true}).waitFor();
  await click(p,'Tuần sau');
  await week.getByRole('button',{name:'Thứ Tư · 16/12',exact:true}).waitFor();
  await week.getByText('Giáo dục địa phương (mẫu)',{exact:true}).waitFor();
  await click(p,'Tuần này');
  await week.getByRole('button',{name:'Thứ Hai · 07/12',exact:true}).click();
  await week.getByText('Buổi sáng · 0 tiết',{exact:true}).waitFor();
  assert.equal(await week.getByText('Giáo dục địa phương (mẫu)',{exact:true}).count(),0);
  await wed.click();await week.getByRole('button',{name:'Mở bài học',exact:true}).click();
  await p.getByRole('heading',{name:/^Bài 1 ·/}).waitFor();
  await p.locator('[data-study-nav=study-practice]').click();await p.getByRole('button',{name:'Mở bài được giao',exact:true}).click();
  await choose('Học sinh B');
  await week.getByText('Buổi sáng · 0 tiết',{exact:true}).waitFor();
  assert.equal(await week.getByText('Giáo dục địa phương (mẫu)',{exact:true}).count(),0);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await click(a,'Xóa · Thứ Tư · Buổi chiều · Tiết 1 · Giáo dục địa phương (mẫu)');
  await click(a,'Xác nhận xóa tiết');await a.getByText('Đã xóa tiết học.',{exact:true}).waitFor();
  await p.locator('[data-study-nav=study-practice]').click();await p.getByRole('button',{name:'Mở bài được giao',exact:true}).click();await choose('Học sinh A');
  await week.getByText('Buổi chiều · 0 tiết',{exact:true}).waitFor();
  await week.getByText('Buổi sáng · 1 tiết',{exact:true}).waitFor();
  assert.deepEqual(errs,[]);
  console.log('PASS: Admin creates, edits and removes timetable periods, protects duplicate slots; Student sees correct profile/day/week and opens the exact lesson.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
