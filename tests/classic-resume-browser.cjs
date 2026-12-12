const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--disable-background-networking','--no-proxy-server']});
 try{
  const c=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const host='https://classic-resume.test',base=host+'/classic-20261028/';
  await c.route('**/*',r=>{
   const u=new URL(r.request().url());assert.equal(u.origin,host);
   const root=path.resolve(__dirname,'../classic-20261028'),f=path.join(root,path.basename(u.pathname));
   return fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.fulfill({status:404});
  });
  const p=await c.newPage(),a=await c.newPage(),errors=[];
  for(const t of [p,a]){t.setDefaultTimeout(9000);t.on('pageerror',e=>errors.push(e.message))}
  const student=base+'student-direct.html';
  const resume=p.getByRole('link',{name:'Học tiếp',exact:true});
  const home=()=>p.locator('.mobilebar button').first().click();
  const click=(t,name)=>t.getByRole('button',{name,exact:true}).click();
  const section=p.locator('.study-resume');
  const noRecord=async()=>{await p.locator('[data-study-start]:enabled').waitFor();assert.equal(await resume.count(),0)};
  const ref=(s,n)=>'#bai-sgk/'+encodeURIComponent(s+'|'+n);
  await p.goto(student);await noRecord();
  await p.locator('[data-study-nav=lessons]').click();await click(p,'Toán');
  await p.getByRole('button',{name:/^Chương VI ·/}).click();
  await p.getByRole('button',{name:/^Bài 24 ·/}).click();
  await p.getByRole('heading',{name:/^Bài 24 ·/}).waitFor();
  await home();await resume.waitFor();
  assert.equal(await resume.getAttribute('href'),'#toan6-bai-24');
  await p.goto(student);await resume.click();
  await p.getByRole('heading',{name:/^Bài 24 ·/}).waitFor();
  await home();await resume.click();
  await p.getByRole('heading',{name:/^Bài 24 ·/}).waitFor();

  await a.goto(base+'admin-direct.html#bai-duoc-giao');
  for(const name of ['Hồ sơ A','Hồ sơ B']){
   await a.getByLabel('Tên hồ sơ học sinh').fill(name);
   await click(a,'Tạo hồ sơ');await a.getByText('Đã tạo hồ sơ trên trình duyệt này.',{exact:true}).waitFor();
  }
  await p.goto(student);
  const pick=async name=>{
   await p.locator('[data-study-nav=study-practice]').click();await p.getByRole('button',{name:'Mở bài được giao',exact:true}).click();
   await p.getByLabel('Hồ sơ xem bài').selectOption({label:name});
   await p.getByText('Không có bài nào ở mục này.',{exact:true}).waitFor();
   await click(p,'Về trang chủ');
  };
  await pick('Hồ sơ A');await noRecord();
  const science=ref('khtn','Bài 9');
  await p.goto(student+science);
  await p.getByRole('heading',{name:/^Bài 9 ·/}).waitFor();
  await home();await resume.waitFor();assert.equal(await resume.getAttribute('href'),science);
  assert.match(await section.textContent(),/Khoa học tự nhiên/);
  await pick('Hồ sơ B');await noRecord();
  const history=ref('lsdl','Lịch sử · Bài 1');
  await p.goto(student+history);
  await p.getByRole('heading',{name:/^Lịch sử · Bài 1/}).waitFor();
  await home();await resume.waitFor();assert.equal(await resume.getAttribute('href'),history);
  await pick('Hồ sơ A');await resume.waitFor();assert.equal(await resume.getAttribute('href'),science);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const d=await c.newPage();
  d.on('pageerror',e=>errors.push(e.message));await d.setViewportSize({width:1440,height:900});
  await d.goto(student);await d.getByRole('link',{name:'Học tiếp',exact:true}).click();
  await d.getByRole('heading',{name:/^Bài 9 ·/}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS: remembers exact Math and other lessons, reload, separated learner/guest history, desktop and mobile.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
