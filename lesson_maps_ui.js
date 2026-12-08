const LESSON_MAPS=window.AURA_LESSON_MAPS||[];
const LESSON_SUBJECTS=window.AURA_SUBJECTS||[];
LESSON_MAPS.forEach(m=>{m.image=(m.image||'').replace(/\.jpg$/i,'.svg')});
function lessonState(){return JSON.parse(localStorage.getItem('aura_lesson_state')||'{}')}
function saveLessonState(s){localStorage.setItem('aura_lesson_state',JSON.stringify(s))}
function lessonProgress(id){let m=LESSON_MAPS.find(x=>x.id===id),s=lessonState()[id]||{},d=s.done||{};return m?Math.round(100*m.nodes.filter(n=>d[n.id]).length/m.nodes.length):0}
function lessonSubjectInfo(id){let s=LESSON_SUBJECTS.find(x=>x[0]===id);return s||[id,id,'•','Bài học lớp 6']}
function subjectLessonMaps(id){return LESSON_MAPS.filter(x=>x.subject===id).sort((a,b)=>(a.position||0)-(b.position||0))}
function lessons(){
  setActive('lessons');
  $('#app').innerHTML=`<div class="sectionhead" style="margin-top:0"><div><h2>Bài học theo môn</h2><span>Chọn môn học để mở nội dung của môn đó</span></div></div><div class="lesson-source-note"><b>Cách sử dụng:</b> chọn một môn trước, sau đó AURA mới hiển thị danh sách bài học của môn đó. Nội dung học hiện có được giữ nguyên, chỉ thay đổi cách sắp xếp và điều hướng.</div><div class="subjects">${LESSON_SUBJECTS.map(s=>{let maps=subjectLessonMaps(s[0]),ready=maps.length>0;return `<div class="subject" onclick="lessonSubject('${s[0]}')"><div class="ico">${s[2]}</div><h3>${esc(s[1])}</h3><div class="meta">${esc(s[3])}</div><span class="tag ${ready?'ready':'empty'}">${ready?`${maps.length} bài học`:'Chưa có bài học'}</span></div>`}).join('')}</div>`
}
function lessonSubject(id){
  setActive('lessons');
  let s=lessonSubjectInfo(id),maps=subjectLessonMaps(id);
  let body=maps.length?`<div class="lesson-grid">${maps.map(m=>{let p=lessonProgress(m.id);return `<article class="lesson-card" onclick="lessonMap('${m.id}')"><span class="lesson-badge">${esc(s[1])} 6 · ${esc(m.chapter)}</span><h3>${esc(m.title)}</h3><div class="meta">${m.nodes.length} nhánh kiến thức · Tiến độ ${p}%</div><div class="practice-progress"><div style="width:${p}%"></div></div><button class="btn soft">Mở bài học</button></article>`}).join('')}</div>`:`<div class="card"><div class="small">${esc(s[1].toUpperCase())} 6</div><h2>Chưa có bài học</h2><p class="meta">AURA chưa có bài học đã chuẩn hóa cho môn ${esc(s[1])}. Khi có tài liệu phù hợp, các bài sẽ xuất hiện tại đây mà không làm thay đổi cấu trúc môn học.</p><button class="btn soft" onclick="lessons()">← Chọn môn khác</button></div>`;
  $('#app').innerHTML=`<button class="btn soft" onclick="lessons()" style="margin-bottom:12px">← Tất cả môn</button><div class="sectionhead" style="margin-top:0"><div><h2>${s[2]} ${esc(s[1])} 6</h2><span>${maps.length?`${maps.length} bài học đã chuẩn hóa`:'Chưa có bài học đã chuẩn hóa'}</span></div></div>${body}`

  if(id==='TOAN'){
    // V2 is an additional original-learning preview, not a replacement for
    // existing review maps or any Exam Engine / Question Bank source.
    const link=document.createElement('a');
    link.href='knowledge-math6-v2.html';
    link.className='math6-v2-entry';
    const title=document.createElement('strong');
    title.textContent='Toán 6 · Tập 1 — Knowledge Library V2';
    const detail=document.createElement('span');
    detail.textContent='5 chương · 22 bài giảng mới · 66 câu luyện tập có giải thích · Bản nháp';
    link.append(title,detail);
    const head=document.querySelector('#app .sectionhead');
    if(head)head.insertAdjacentElement('afterend',link);
    else document.getElementById('app').prepend(link);
    // Separate volume 2 draft entry: only authored lessons 23–27 are interactive.
    // Do not conflate an outline with finished content or centrally approved questions.
    const vol2=document.createElement('a');
    vol2.href='knowledge-math6-volume2.html';
    vol2.className='math6-v2-entry math6-volume2-entry';
    const vol2Title=document.createElement('strong');
    vol2Title.textContent='Toán 6 · Tập 2 — Đủ 4 chương chính';
    const vol2Detail=document.createElement('span');
    vol2Detail.textContent='Bài 23–43 có nội dung · 63 câu luyện nháp · Ôn Chương VII–IX · Cần kiểm định và ôn cuối năm';
    vol2.append(vol2Title,vol2Detail);
    link.insertAdjacentElement('afterend',vol2);
  }
}
function lessonMap(id,tab='study',nodeId=''){tab=tab==='practice'?'practice':'study';let m=LESSON_MAPS.find(x=>x.id===id);if(!m)return lessons();setActive('lessons');let s=lessonSubjectInfo(m.subject),selected=nodeId||m.nodes[0].id;let tabs=`<div class="lesson-tabs"><button class="${tab==='study'?'active':''}" onclick="lessonMap('${id}','study','${selected}')">Học cùng AURA</button><button class="${tab==='practice'?'active':''}" onclick="lessonMap('${id}','practice','${selected}')">Luyện tập</button></div>`;let body=tab==='practice'?lessonPractice(m):lessonStudy(m);$('#app').innerHTML=`<button class="btn soft" onclick="lessonSubject('${m.subject}')" style="margin-bottom:12px">← ${esc(s[1])} 6</button><div class="card"><div class="small">REVIEW MAP · ${esc(s[1].toUpperCase())} 6</div><div class="lesson-hero"><div><h2>${esc(m.title)}</h2><p class="meta">${esc(m.chapter)} · ${m.nodes.length} nhánh kiến thức</p></div><span class="lesson-badge">Tiến độ ${lessonProgress(m.id)}%</span></div>${tabs}</div>${body}`}
function lessonOriginal(m,selected){let n=m.nodes.find(x=>x.id===selected)||m.nodes[0],s=lessonState()[m.id]||{},done=s.done||{};return `<div class="map-layout"><div><div class="map-canvas"><img src="${m.image}" alt="${esc(m.title)}">${m.nodes.map(x=>`<button class="map-hotspot ${x.id===n.id?'active':''}" aria-label="${esc(x.title)}" onclick="lessonMap('${m.id}','original','${x.id}')" style="left:${x.hotspot.x}%;top:${x.hotspot.y}%;width:${x.hotspot.w}%;height:${x.hotspot.h}%"><span>${x.position}</span></button>`).join('')}</div><div class="lesson-source-note" style="margin-top:12px">Chạm vào từng vùng trên sơ đồ để mở phần giải thích tương ứng. Sơ đồ này là bản số hóa bám theo ảnh ôn tập nguồn; nội dung nguồn không được thay bằng kiến thức ngoài.</div></div><aside class="node-panel"><div class="card"><div class="node-type">${esc(n.type)}</div><h3>${esc(n.title)}</h3><ul class="node-points">${n.points.map(p=>`<li>${esc(p)}</li>`).join('')}</ul>${n.examples.map(e=>`<div class="lesson-example">${esc(e)}</div>`).join('')}<label class="node-chip ${done[n.id]?'done':''}" style="margin-top:14px"><span><input type="checkbox" ${done[n.id]?'checked':''} onchange="toggleLessonNode('${m.id}','${n.id}',this.checked)"> ${done[n.id]?'Đã hiểu phần này':'Đánh dấu đã hiểu'}</span></label><div class="lesson-actions"><button class="btn primary" onclick="lessonMap('${m.id}','practice','${n.id}')">Làm bài luyện</button><button class="btn soft" onclick="lessonMap('${m.id}','study','${n.id}')">Xem dạng thẻ</button></div></div><div class="node-list" style="margin-top:12px">${m.nodes.map(x=>`<button class="node-chip ${done[x.id]?'done':''}" onclick="lessonMap('${m.id}','original','${x.id}')"><span>${esc(x.title)}</span><small>${done[x.id]?'✓':'›'}</small></button>`).join('')}</div></aside></div>`}
function lessonStudy(m){let s=lessonState()[m.id]||{},done=s.done||{};return `<div class="study-grid">${m.nodes.map(n=>`<article class="study-card"><div class="node-type">${esc(n.type)}</div><h3>${esc(n.title)}</h3><ul class="node-points">${n.points.map(p=>`<li>${esc(p)}</li>`).join('')}</ul>${n.examples.map(e=>`<div class="lesson-example">${esc(e)}</div>`).join('')}<label class="node-chip ${done[n.id]?'done':''}"><span><input type="checkbox" ${done[n.id]?'checked':''} onchange="toggleLessonNode('${m.id}','${n.id}',this.checked)"> ${done[n.id]?'Đã hiểu':'Đánh dấu đã hiểu'}</span></label></article>`).join('')}</div>`}
function toggleLessonNode(mid,nid,checked){let all=lessonState(),m=all[mid]||{},done=m.done||{};done[nid]=checked;m.done=done;all[mid]=m;saveLessonState(all);let active=document.querySelector('.lesson-tabs .active')?.textContent||'';if(active.includes('Sơ đồ'))lessonMap(mid,'original',nid);else if(active.includes('Học'))lessonMap(mid,'study',nid)}
function lessonPractice(m){let key='aura_lesson_practice_'+m.id,p=JSON.parse(localStorage.getItem(key)||'{}'),answers=p.answers||{},submitted=!!p.submitted,score=0;if(submitted)m.practice.forEach((q,i)=>{if(Number(answers[i])===q.answer)score++});return `<div class="card"><div class="lesson-hero"><div><div class="small">LUYỆN NHANH · AURA PRACTICE</div><h2>${esc(m.title)}</h2><p class="meta">${m.practice.length} câu luyện được AURA soạn bám theo các nhánh trong sơ đồ; không phải câu gốc của ảnh nguồn.</p></div>${submitted?`<div class="lesson-score">${score}/${m.practice.length}</div>`:''}</div>${m.practice.map((q,i)=>`<div class="q"><div class="small">CÂU ${i+1} · ${esc(q.topic)}</div><h3>${esc(q.q)}</h3>${q.options.map((o,k)=>{let picked=String(answers[i])===String(k),cls=submitted?(k===q.answer?'correct':picked?'wrong':''):'';return `<label class="practice-option ${cls}"><input type="radio" name="lp${i}" value="${k}" ${picked?'checked':''} ${submitted?'disabled':''} onchange="saveLessonPractice('${m.id}',${i},${k})"> ${esc(o)}</label>`}).join('')}${submitted?`<div class="${Number(answers[i])===q.answer?'okbox':'note'}">${Number(answers[i])===q.answer?'✓ Chính xác':'✗ Đáp án đúng: '+esc(q.options[q.answer])}</div>`:''}</div>`).join('')}${submitted?`<div class="lesson-actions"><button class="btn primary" onclick="resetLessonPractice('${m.id}')">Làm lại</button><button class="btn soft" onclick="lessonMap('${m.id}','study')">Ôn lại kiến thức</button></div>`:`<button class="btn primary wide" onclick="submitLessonPractice('${m.id}')">Nộp bài & chấm điểm</button>`}</div>`}
function saveLessonPractice(id,i,v){let k='aura_lesson_practice_'+id,p=JSON.parse(localStorage.getItem(k)||'{}');p.answers=p.answers||{};p.answers[i]=v;p.submitted=false;localStorage.setItem(k,JSON.stringify(p))}
function submitLessonPractice(id){let m=LESSON_MAPS.find(x=>x.id===id),k='aura_lesson_practice_'+id,p=JSON.parse(localStorage.getItem(k)||'{}');p.answers=p.answers||{};p.submitted=true;localStorage.setItem(k,JSON.stringify(p));let score=0;m.practice.forEach((q,i)=>{if(Number(p.answers[i])===q.answer)score++});let all=lessonState(),s=all[id]||{};s.lastPractice={score,total:m.practice.length,time:new Date().toISOString()};all[id]=s;saveLessonState(all);lessonMap(id,'practice')}
function resetLessonPractice(id){localStorage.removeItem('aura_lesson_practice_'+id);lessonMap(id,'practice')}
window.lessons=lessons;window.lessonSubject=lessonSubject;window.lessonMap=lessonMap;