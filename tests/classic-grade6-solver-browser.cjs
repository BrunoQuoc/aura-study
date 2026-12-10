const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
function pdfOf(lines){
 // Minimal WinAnsi PDF generated entirely for this test.
 const stream=Buffer.from('BT /F1 12 Tf 40 760 Td '+lines.map((s,i)=>(i?'0 -21 Td ':'')+'('+s.replace(/[()\\]/g,'\\$&')+') Tj').join(' ')+' ET','latin1');
 const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',`<< /Length ${stream.length} >>\nstream\n${stream.toString('latin1')}\nendstream`,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
 let data='%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';const offsets=[];
 objs.forEach((obj,i)=>{offsets.push(data.length);data+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'});
 const xref=data.length;
 data+='xref\n0 6\n0000000000 65535 f \n'+offsets.map(i=>String(i).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 return Buffer.from(data,'latin1');
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--disable-background-networking','--no-proxy-server']});
 try{
  const c=await browser.newContext(),origin='https://classic-solver.test',base=origin+'/classic-20261028/',errors=[],downloads=[];
  await c.route('**/*',r=>{
   const u=new URL(r.request().url()),name=path.basename(u.pathname);
   assert.equal(u.origin,origin);
   const vendor=u.pathname.startsWith('/classic-20261028/vendor/pdfjs-6.5.438/');
   if(vendor){assert.equal(r.request().method(),'GET');assert.equal(r.request().postData(),null);downloads.push(name);}
   const f=path.resolve(__dirname,'../classic-20261028',vendor?'vendor/pdfjs-6.5.438/'+name:name);
   if(vendor)return r.fulfill({path:f,contentType:'text/javascript'});
   return fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.fulfill({status:404});
  });
  const a=await c.newPage(),p=await c.newPage();
  for(const t of [a,p]){t.setDefaultTimeout(9000);t.on('pageerror',e=>errors.push(e.message));await t.clock.setFixedTime(new Date('2026-12-09T04:00:00Z'));}
  const click=(t,name)=>t.getByRole('button',{name,exact:true}).click();
  const see=(t,txt)=>t.getByText(txt,{exact:true}).waitFor();
  await a.goto(base+'admin-direct.html#thu-vien');
  await click(a,'Nhập PDF bên ngoài');await a.getByLabel('Loại tài liệu').selectOption('test');
  await a.getByLabel('Tên tài liệu').fill('Đề gợi ý phân số');
  await a.getByLabel(/Tệp PDF bên ngoài/).setInputFiles({name:'phan-so-mau.pdf',mimeType:'application/pdf',
   buffer:pdfOf(['Câu 1. Tính 3/4 + 1/2','A. 1','B. 5/4','C. 7/4','D. 1/4','Câu 2. Hình vuông có bao nhiêu góc?','A. 3','B. 4','C. 5','D. 6'])});
  // Selecting a PDF opens conversion and extracts the questions without a second click.
  await a.getByText(/Quy đồng mẫu số 4/).waitFor();
  await click(a,'Lưu đề làm trên web');
  await a.getByText(/Chưa có bộ câu hỏi đã kiểm tra/).waitFor();
  assert.equal(await a.getByLabel('Đáp án câu 1',{exact:true}).inputValue(),'1');
  assert.equal(await a.getByLabel('Đáp án câu 2',{exact:true}).inputValue(),'');
  assert.deepEqual(downloads.sort(),['pdf.min.mjs','pdf.worker.min.mjs']);
  await click(a,'Xác nhận và đăng đề');await see(a,'Còn câu chưa có đáp án. Điền đủ hoặc giữ đề ở chế độ chấm tay.');
  await a.getByLabel('Văn bản câu hỏi để đối chiếu').fill('Câu 1. Tính 3/4 + 1/2\nA. 1 B. 5/4 C. 7/4\nCâu 3. Tính 1+1\nA. 1 B. 2 C. 3');
  await click(a,'Gợi ý từ phần chữ');
  assert.equal(await a.getByRole('button',{name:'Dùng bộ đáp án đã kiểm tra',exact:true}).count(),0);
  await click(a,'Đọc PDF và gợi ý đáp án');await a.getByLabel('Đáp án câu 2',{exact:true}).waitFor();
  await a.getByLabel('Đáp án câu 2',{exact:true}).selectOption('1');
  await click(a,'Dùng bộ đáp án đã kiểm tra');assert.equal(await a.getByLabel(/Đáp án trắc nghiệm/).inputValue(),'B B');
  await click(a,'Lưu đề làm trên web');
  await p.goto(base+'student-direct.html#thu-vien-de-luyen');
  await p.getByText(/Chưa có đề luyện/).waitFor();
  await a.getByText('Đề gợi ý phân số · Bản nháp',{exact:true}).click();
  await click(a,'Hiện cho học sinh');
  await see(a,'Đề gợi ý phân số · Đang hiện cho học sinh');
  await a.goto(base+'admin-direct.html#bai-duoc-giao');
  await click(a,'Tạo hồ sơ học sinh');
  assert.equal(await a.evaluate(()=>document.activeElement.id),'hw-profile');
  await a.getByLabel('Tên hồ sơ học sinh').fill('Hồ sơ QA giải đề');
  await click(a,'Tạo hồ sơ');await see(a,'Đã tạo hồ sơ trên trình duyệt này.');
  await click(a,'Đến mục giao bài');
  await a.getByLabel('Đề cần giao').selectOption({label:'Đề gợi ý phân số · Bài kiểm tra bên ngoài'});
  await a.getByLabel(/Hạn nộp/).fill('2026-12-09T21:00');await click(a,'Giao đề');
  await see(a,'Đã giao đề cho Hồ sơ QA giải đề.');
  await p.goto(base+'student-direct.html#bai-duoc-giao');
  await p.getByLabel('Hồ sơ xem bài').selectOption({label:'Hồ sơ QA giải đề'});
  await click(p,'Làm bài · Đề gợi ý phân số');
  await p.getByRole('group',{name:'Câu 1 · Tính 3/4 + 1/2',exact:true}).waitFor();
  await p.getByRole('group',{name:'Câu 2 · Hình vuông có bao nhiêu góc?',exact:true}).waitFor();
  assert.equal(await p.getByRole('button',{name:'Tải PDF đề gốc',exact:true}).isVisible(),false);
  await p.getByRole('radio',{name:'B. 5/4',exact:true}).check();await p.getByRole('radio',{name:'B. 4',exact:true}).check();
  await click(p,'Nộp bài được giao');await see(p,'Đã chấm · 10/10 · 2/2 câu đúng');
  await a.reload();await click(a,'Đến mục chấm điểm');await a.getByLabel('Chỉ hiện bài chờ chấm').check();await see(a,'Không có bài chờ chấm.');
  await a.goto(base+'admin-direct.html#thu-vien');await click(a,'Nhập PDF bên ngoài');
  await a.getByLabel('Loại tài liệu').selectOption('test');
  await a.getByLabel(/Tệp PDF bên ngoài/).setInputFiles({name:'khong-co-lop-chu.pdf',mimeType:'application/pdf',buffer:pdfOf([])});
  await a.getByText(/PDF có trang không đọc được chữ/).waitFor();
  await click(a,'Lưu đề làm trên web');
  await a.getByText(/Chưa có bộ câu hỏi đã kiểm tra/).waitFor();
  assert.equal(await a.getByLabel(/Đáp án trắc nghiệm/).inputValue(),'');
  await a.getByLabel('Văn bản câu hỏi để đối chiếu').fill('Câu 1. Tính 1 + 1\nA. 0 B. 2 C. 3');
  await click(a,'Gợi ý từ phần chữ');await click(a,'Dùng bộ đáp án đã kiểm tra');
  await click(a,'Lưu đề làm trên web');await a.getByText('khong-co-lop-chu.pdf · Bản nháp',{exact:true}).waitFor();
  await a.goto(base+'admin-direct.html#tong-quan');
  await click(a,'Nhập đề PDF');
  assert.equal(await a.getByLabel('Loại tài liệu').inputValue(),'exam');
  assert.equal(new URL(a.url()).hash,'#de-kiem-tra');
  await a.getByLabel('Tên tài liệu').fill('Đề trắc nghiệm đăng ngay');
  await a.getByLabel(/Tệp PDF bên ngoài/).setInputFiles({name:'de-moi.pdf',mimeType:'application/pdf',
   buffer:pdfOf(['Câu 1. Tính 1 + 1','A. 0','B. 2','C. 3','Câu 2. Tính 1 + 2','A. 1','B. 2','C. 3'])});
  await a.getByRole('button',{name:'Xác nhận đáp án và giao bài',exact:true}).waitFor();
  await a.getByText('Hoặc đăng vào Luyện đề / lưu nháp',{exact:true}).click();
  await click(a,'Xác nhận và đăng đề');
  await see(a,'Đề trắc nghiệm đăng ngay · Đang hiện cho học sinh');
  await click(a,'Giao ngay đề vừa đăng');
  await a.getByLabel('Đề cần giao').waitFor();
  assert.match(await a.getByLabel('Đề cần giao').locator('option:checked').textContent(),/Đề trắc nghiệm đăng ngay/);
  await a.reload();await a.getByLabel('Đề cần giao').waitFor();
  assert.match(await a.getByLabel('Đề cần giao').locator('option:checked').textContent(),/Đề trắc nghiệm đăng ngay/);
  await p.goto(base+'student-direct.html#thu-vien-de-luyen');
  await click(p,'Làm bài · Đề trắc nghiệm đăng ngay');
  await p.getByRole('group',{name:'Câu 1 · Tính 1 + 1'}).getByRole('radio',{name:'B. 2',exact:true}).check();
  await p.getByRole('group',{name:'Câu 2 · Tính 1 + 2'}).getByRole('radio',{name:'A. 1',exact:true}).check();
  await click(p,'Nộp bài luyện');await see(p,'Điểm: 5/10');await see(p,'Kết quả: 1/2 câu đúng.');
  await p.getByRole('heading',{name:'Xem lại đáp án',exact:true}).waitFor();
  await a.goto(base+'admin-direct.html#de-kiem-tra');
  await a.getByLabel('Tên tài liệu').fill('Đề chỉ giao theo hồ sơ');
  await a.getByLabel(/Tệp PDF bên ngoài/).setInputFiles({name:'giao-thang.pdf',mimeType:'application/pdf',
   buffer:pdfOf(['Toan 6','Câu 1:Tính 2/3 + 1/6','A:1/2','B:5/6','C:1','Câu 2:Tìm x: x - 3 = 5','A:2','B:-8','C:8'])});
  await a.getByText(/Còn chữ trước Câu 1/).waitFor();
  await click(a,'Bỏ phần trước Câu 1');
  await a.getByLabel('Học sinh nhận đề ngay').selectOption({label:'Hồ sơ QA giải đề'});
  assert.equal(await a.getByLabel('Đáp án câu 1',{exact:true}).inputValue(),'1');
  assert.equal(await a.getByLabel('Đáp án câu 2',{exact:true}).inputValue(),'2');
  await a.getByLabel('Hạn nộp đề này (giờ Việt Nam)').fill('2026-12-08T21:00');
  await click(a,'Xác nhận đáp án và giao bài');
  await see(a,'Hạn nộp phải sau thời điểm hiện tại.');
  await a.getByLabel('Hạn nộp đề này (giờ Việt Nam)').fill('2026-12-09T21:00');
  await click(a,'Xác nhận đáp án và giao bài');
  await see(a,'Đề chỉ giao theo hồ sơ · Chỉ bài được giao');
  await p.goto(base+'student-direct.html#thu-vien-de-luyen');
  await p.reload();
  await p.getByRole('button',{name:'Làm bài · Đề trắc nghiệm đăng ngay',exact:true}).waitFor();
  assert.equal(await p.getByRole('button',{name:'Làm bài · Đề chỉ giao theo hồ sơ',exact:true}).count(),0);
  await p.goto(base+'student-direct.html#bai-duoc-giao');
  await click(p,'Làm bài · Đề chỉ giao theo hồ sơ');
  await see(p,'Đã trả lời 0/2 câu');
  await p.getByRole('button',{name:'Đến câu 2 · chưa trả lời',exact:true}).click();
  await p.getByRole('radio',{name:'B. 5/6',exact:true}).check();
  await see(p,'Đã trả lời 1/2 câu');
  await p.getByRole('radio',{name:'C. 8',exact:true}).check();
  await click(p,'Nộp bài được giao');await see(p,'Đã chấm · 10/10 · 2/2 câu đúng');
  await p.goto(base+'student-direct.html#ket-qua-hoc-tap');
  await p.getByRole('heading',{name:'Đề chỉ giao theo hồ sơ',exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS: digital PDF read locally using two verified scripts, automatic conversion, manually verified choices, rejection before review, draft isolation, assignment, 10/10 grading without downloading the PDF, scan with manual transcription, and one-step publishing and immediate 5/10 practice feedback.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
