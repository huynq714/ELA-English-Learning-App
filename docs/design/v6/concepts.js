/* Stage B mockups only. No production imports, API requests or stored approval. */
const root = '../../../assets/';
const iconFiles = { home: 'v2-home', book: 'v2-book', mic: 'v2-mic', chat: 'v2-chat', user: 'v2-user', flame: 'v2-flame', arrow: 'arrow-right', up: 'arrow-up-right' };
const icon = name => `<span class="icon" aria-hidden="true" style="--icon:url('${root}icons/${iconFiles[name]}.svg')"></span>`;
const robot = () => `<img class="robot" src="${root}figma/ai-ai-assistant-illustration.svg" alt="" aria-hidden="true">`;
const action = (route, label, content, className = '') => `<button type="button" data-route="${route}" aria-label="${label}" class="${className}">${content}</button>`;
const definitions = [
  { id: 'a', label: 'Expressive editorial', line: 'Typography dẫn nhịp · Bố cục mở', art: 'editorial-folio',
    rationale: '<strong>A / Mở và có nhịp.</strong> Số từ và chữ lớn dẫn mắt; trang giấy và đường cong Mint nằm trên canvas thay vì trong một hero Indigo. Hai module lệch trục tạo nhịp mới. Cần giữ khoảng trống cho từ dài và tăng cỡ chữ.' },
  { id: 'b', label: 'Illustrative Bento', line: 'Đề xuất · Minh họa làm điểm neo', art: 'bento-workbench',
    rationale: '<strong>B / Không gian học có minh họa.</strong> SRS và cột thống kê tạo cấu trúc lệch cân; thư viện và IPA có tỷ lệ khác nhau. Minh họa giấy, sách và dụng cụ học tạo một cảnh thống nhất. Cần chuyển Bento về một cột khi chữ lớn.' },
  { id: 'c', label: 'Layered premium', line: 'Lớp giấy · Native và tập trung', art: 'premium-stack',
    rationale: '<strong>C / Tinh tế và gần trải nghiệm học.</strong> Ba lớp giấy tạo chiều sâu có ý nghĩa cho hoạt động review; các module là hàng nội dung mở thay vì nhiều card. Dễ mở rộng, ít trang trí hơn B, nhưng cần tiết chế shadow và rotation.' },
];
const states = {
  due: { title: '15 từ.<br>Một lượt ôn.', bTitle: '15 từ', cTitle: '15', detail: 'Đến hạn ôn hôm nay', cDetail: 'từ đến hạn hôm nay', label: 'Ôn tập SRS', cta: 'Ôn tập SRS', route: '/review', values: ['15','15','15'], streak: '0' },
  empty: { title: 'Khám phá<br>từ vựng.', bTitle: 'Khám phá<br>từ vựng.', cTitle: 'Khám phá<br>từ vựng.', detail: 'Chưa có từ đến hạn ôn.', cDetail: 'Chưa có từ đến hạn ôn.', label: 'Học từ vựng', cta: 'Khám phá từ vựng', route: '/vocabulary', values: ['0','0','0'], streak: '0' },
  resume: { title: 'Phiên ôn<br>đang chờ.', bTitle: 'Phiên ôn<br>đang chờ.', cTitle: 'Tiếp nối<br>phiên ôn.', detail: 'Phiên ôn SRS chưa hoàn tất.', cDetail: 'Phiên ôn SRS chưa hoàn tất.', label: 'Ôn tập SRS', cta: 'Tiếp tục ôn tập', route: '/review', values: ['15','15','15'], streak: '0' },
  loading: { title: 'Đang tải<br>tiến độ…', bTitle: 'Đang tải<br>tiến độ…', cTitle: 'Đang tải…', detail: 'Chưa có dữ liệu tiến độ.', cDetail: 'Chưa có dữ liệu tiến độ.', label: 'Ôn tập SRS', cta: 'Mở ôn tập', route: '/review', values: ['–','–','–'], streak: '–' },
  error: { title: 'Tiến độ<br>chưa tải.', bTitle: 'Chưa tải<br>tiến độ.', cTitle: 'Chưa tải<br>tiến độ.', detail: 'Kiểm tra kết nối rồi thử lại.', cDetail: 'Kiểm tra kết nối rồi thử lại.', label: 'Ôn tập SRS', cta: 'Mở ôn tập', route: '/review', values: ['–','–','–'], streak: '–' },
};
const params = new URLSearchParams(location.search);
let state = params.get('state') || 'due';
if (!states[state]) state = 'due';
let width = ['320','390','430'].includes(params.get('width')) ? params.get('width') : '390';
let scale = params.get('scale') === '1.5' ? '1.5' : '1';
const greeting = () => `<header class="greeting"><div class="grow"><p class="small">Chào buổi chiều,</p><h3>ELA QA</h3></div>${action('/profile','Mở hồ sơ',icon('user'),'icon-button')}</header>`;
const streak = s => `<span class="streak">${icon('flame')}${s.streak} ngày liên tiếp</span>`;
const nav = () => `<nav class="nav" aria-label="Điểm đến hiện có">${[['home','Trang chủ','/home'],['book','Từ vựng','/vocabulary'],['mic','IPA','/ipa'],['chat','AI chat','/ai'],['user','Cá nhân','/profile']].map(([name,label,route]) => action(route,label,`<span class="tab-symbol">${icon(name)}</span><span>${label}</span>`,name==='home'?'active':'')).join('')}</nav>`;
const metrics = s => `<div class="metrics">${[['Đã học qua','/vocabulary'],['Đến hạn ôn','/review'],['Ôn thêm','/review']].map(([label,route],i)=>action(route,`${label}: ${s.values[i]}`,`<strong>${s.values[i]}</strong><span class="caption">${label}</span>`,'metric')).join('')}</div>`;
const feature = (d,s) => `<section class="feature"><p class="eyebrow">${s.label}</p><h3 class="feature-title">${d.id==='b'?s.bTitle:d.id==='c'?s.cTitle:s.title}</h3><p class="small feature-detail">${d.id==='c'?s.cDetail:s.detail}</p><img class="feature-art" src="assets/${state==='empty'?'discovery-book':d.art}.svg" alt="" aria-hidden="true">${action(s.route,s.cta,`<span>${s.cta}</span>${icon('arrow')}`,`cta ${d.id==='b'?'light':''}`)}</section>`;
const vocab = () => action('/vocabulary','Từ vựng',`<span class="module-copy"><h4>Từ vựng</h4><span class="small">Khám phá theo chủ đề</span></span><img src="assets/topic-shelf.svg" alt="" aria-hidden="true">${icon('up')}`,'vocab');
const ipa = () => action('/ipa','IPA',`<span class="ipa-glyph">/æ/</span><div><h4>IPA</h4><p class="small">Nghe &amp; phát âm</p></div>${icon('up')}`,'ipa');
const ai = () => action('/ai','Hội thoại cùng AI',`${robot()}<div class="grow"><h4>Hội thoại cùng AI</h4><p class="small">Xem tình huống &amp; lịch sử</p></div>${icon('arrow')}`,'ai-inline');
const stats = (s,showTitle=true) => `<section class="stats">${showTitle?`<div class="stats-title"><p class="caption">Nhịp học của bạn</p>${streak(s)}</div>`:''}${metrics(s)}</section>`;
const error = () => state === 'error' ? '<p class="system-note error" role="alert">Chưa tải được tiến độ học tập. Số liệu đang để trống.</p>' : '';
function contents(d,s){
  if(d.id==='b') return `${greeting()}<div class="daily-heading"><h3>Hôm nay</h3>${streak(s)}</div><div class="top-bento">${feature(d,s)}${metrics(s)}</div>${error()}<section class="learning"><div class="modules">${ipa()}${vocab()}</div></section>${ai()}`;
  if(d.id==='c') return `${greeting()}<div class="intro"><h3>Ôn tập hôm nay</h3>${icon('arrow')}</div><div class="feature-stack">${feature(d,s)}</div>${error()}${stats(s)}<section class="learning"><div class="section-heading"><h3>Không gian học</h3></div>${action('/vocabulary','Từ vựng',`<span class="module-art"><img src="assets/topic-shelf.svg" alt="" aria-hidden="true"></span><div class="grow"><h4>Từ vựng</h4><p class="small">Học qua Flashcards</p></div>${icon('up')}`,'module-row')}${action('/ipa','IPA',`<span class="module-art phonetic"><span class="ipa-glyph">/æ/</span></span><div class="grow"><h4>IPA</h4><p class="small">Nghe &amp; phát âm</p></div>${icon('up')}`,'module-row')}</section>${ai()}`;
  return `${greeting()}${feature(d,s)}${error()}${stats(s)}<section class="learning"><div class="section-heading"><h3>Không gian học</h3></div><div class="modules">${vocab()}${ipa()}</div></section>${ai()}`;
}
function render(){
  const heights={'320':568,'390':844,'430':932};
  document.documentElement.style.setProperty('--phone-width',width+'px');
  document.documentElement.style.setProperty('--phone-height',heights[width]+'px');
  document.documentElement.style.setProperty('--font-scale',scale);
  document.querySelector('#concepts').innerHTML=definitions.map(d=>`<article class="concept ${params.get('concept')===d.id?'is-focused':''}" id="concept-${d.id}"><header class="concept-heading"><span class="concept-id">${d.id.toUpperCase()}</span><div><h2>${d.label}</h2><p>${d.line}</p></div></header><div class="phone-wrap"><div class="phone ${d.id} ${width==='320'?'compact':''} ${scale==='1.5'?'large-font':''}" data-concept="${d.id}" data-state="${state}" aria-label="Mockup Home concept ${d.id.toUpperCase()}"><div class="scroll">${contents(d,states[state])}</div>${nav()}</div></div><p class="concept-rationale">${d.rationale}</p></article>`).join('');
  document.querySelectorAll('[data-route]').forEach(button=>button.addEventListener('click',()=>{
    document.querySelector('#action-note').textContent=`Mockup: “${button.getAttribute('aria-label')}” sẽ mở ${button.dataset.route} trong app. Bản xem trước này không điều hướng hoặc gọi API.`;
  }));
  if(params.has('concept')) document.body.classList.add('focused');
}
for(const [id,value] of [['state',state],['viewport',width],['font-scale',scale]]) document.getElementById(id).value=value;
document.querySelector('#state').addEventListener('change',e=>{state=e.target.value;render();});
document.querySelector('#viewport').addEventListener('change',e=>{width=e.target.value;render();});
document.querySelector('#font-scale').addEventListener('change',e=>{scale=e.target.value;render();});
render();
