(()=>{
if(document.getElementById("historyPanel"))return;
const $=id=>document.getElementById(id), H=3600000, fmt=n=>Number(n).toFixed(1).replace('.',','), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const svg=(p)=>`<svg class="uiIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="${p}"/></svg>`;
const menu=$('menu'), buttons=[...menu.querySelectorAll('.menuItem')];function group(t){let x=document.createElement('p');x.className='menuGroup';x.textContent=t;menu.append(x)}
function item(n,d,p,fn){let b=document.createElement('button');b.className='menuItem';b.innerHTML=svg(p)+`<span class="menuCopy">${n}<small>${d}</small></span><span class="menuArrow">›</span>`;b.onclick=fn;menu.append(b)}
function panel(id,title,html){let p=document.createElement('section');p.className='panel extraPanel';p.id=id;p.innerHTML=`<button class="extraBack">‹ Меню</button><h2>${title}</h2>${html}`;$('settings').append(p);p.querySelector('.extraBack').onclick=()=>{p.classList.remove('active');menu.style.display='block'};return p}
function show(p){document.querySelectorAll('.panel').forEach(x=>x.classList.remove('active'));menu.style.display='none';p.classList.add('active');$('settings').scrollTop=0}
const hist=panel('historyPanel','История глюкозы',`<div class="histToolbar"><label>Период <select id="histHours"><option value="day">Весь день</option><option value="3">3 часа</option><option value="6">6 часов</option><option value="12">12 часов</option><option value="24">24 часа</option></select></label><div id="histDayNav"><button id="histPrev" aria-label="Предыдущий день">‹</button><input id="histDay" type="date" aria-label="Дата графика"><button id="histNext" aria-label="Следующий день">›</button></div><label id="histEndLabel" hidden>До какого времени <input id="histDate" type="datetime-local"></label><button id="histToday">Сегодня</button><button id="histLoad">Обновить</button></div><p id="histInfo" role="status"></p><svg id="histChart" viewBox="0 0 600 260" aria-label="Исторический график"></svg><button id="histReset" hidden>Вернуть полный график</button><p id="histPoint">Коснитесь графика. Два пальца — масштаб.</p>`);
const food=panel('foodPanel','Еда и углеводы',`<div class="extraControls"><label>Углеводы, г <input id="foodCarbs" type="number" min="0.1" step="0.1" inputmode="decimal"></label><label>Время <input id="foodTime" type="datetime-local"></label><button id="foodSave">Записать еду</button></div><p id="foodStatus" role="status"></p><p>Запись углеводов не вводит инсулин. Указывайте только фактически съеденное.</p><div id="foodRows"></div>`);
const insulin=panel('insulinPanel','Инсулин',`<div id="insNav"><button id="insPrev" aria-label="Предыдущий день">‹</button><label id="insDayTitle"><span id="insDayText"></span><input id="insDate" type="date" aria-label="Выбрать календарную дату"></label><button id="insNext" aria-label="Следующий день">›</button><select id="insDays" aria-label="Период инсулина"><option value="today">Сегодня</option><option value="yesterday">Вчера</option><option value="date">По дате</option><option value="1">Последние 24 часа</option><option value="7">7 дней</option><option value="30">30 дней</option></select></div><div id="insResult" aria-live="polite"></div><p>Суммы отражают только записанные события. Не являются рекомендацией дозы.</p><div id="insTools"><button id="insLoad">Обновить</button><button id="insHistory">Редактировать болюсы</button><button id="insPrefs">Настройки таймера</button></div>`);
menu.textContent='';group('МОНИТОРИНГ');menu.append(buttons.find(b=>b.dataset.page==='6'));item('Инсулин','История и дозы','M3 21l5-5m-2-3 5 5L21 8l-5-5L6 13',()=>{show(insulin);loadIns()});item('История глюкозы','График за выбранный день','M3 5h18v16H3zM3 10h18M8 2v6m8-6v6',()=>{show(hist);if(!$('histDay').value)$('histDay').value=dayKey(new Date());if(!$('histDate').value)$('histDate').value=localDate();loadHist()});item('Еда и углеводы','Запись приёма пищи','M5 3v8m4-8v8M7 11v10M17 3v18',()=>{show(food);$('foodTime').value=localDate();loadFood()});group('НАСТРОЙКИ');for(let n of ['0','1','3','4'])menu.append(buttons.find(b=>b.dataset.page===n));const pref=buttons.find(b=>b.dataset.page==='5');pref.style.display='none';menu.append(pref);$('insPrefs').onclick=()=>pref.click();$('insHistory').onclick=()=>$('lastShot').click();
function localDate(){let d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)}
let hr=[],range=[],full=[],histSeq=0;
const histHint='Коснитесь графика. Два пальца — масштаб.';
function stepHistDay(step){
  const d=new Date($('histDay').value+'T12:00:00');
  if(!Number.isFinite(+d))return;
  d.setDate(d.getDate()+step);
  $('histDay').value=dayKey(d);
  loadHist();
}
async function loadHist(){
  const seq=++histSeq, daily=$('histHours').value==='day', now=Date.now();
  const input=$('histDay'), today=dayKey(new Date(now));
  input.max=today;
  $('histDayNav').hidden=!daily;
  $('histToday').hidden=!daily;
  $('histEndLabel').hidden=daily;
  $('histNext').disabled=!input.value || input.value>=today;
  $('histReset').hidden=true;
  hr=[];range=[];full=[];drawHist();
  $('histPoint').textContent=histHint;
  let start,end;
  if(daily){
    const midnight=new Date(input.value+'T00:00:00'), next=new Date(midnight);
    next.setDate(next.getDate()+1);
    start=+midnight;end=+next;
  }else{
    end=+new Date($('histDate').value);
    start=end-Number($('histHours').value)*H;
  }
  if(!Number.isFinite(start)||!Number.isFinite(end)||start>now||(!daily&&end>now)){
    $('histInfo').textContent='Выберите прошедшую или текущую дату';return;
  }
  const until=daily?Math.min(now,end-1):end;
  $('histInfo').textContent='Загрузка…';
  try{
    const rows=await NativeMonitor.historyRange(start,until);
    if(seq!==histSeq)return;
    hr=rows.filter(v=>v.date>=start&&v.date<=until);
    full=[start,end];range=full.slice();
    const stamp=new Date(start).toLocaleDateString('ru-RU');
    $('histInfo').textContent=hr.length?stamp+' · '+hr.length+' измерений':'За выбранный период измерений нет';
    drawHist();
  }catch(e){if(seq===histSeq)$('histInfo').textContent='Ошибка загрузки · '+e.message}
}
$('histPrev').onclick=()=>stepHistDay(-1);
$('histNext').onclick=()=>stepHistDay(1);
$('histToday').onclick=()=>{$('histDay').value=dayKey(new Date());loadHist()};
$('histDay').onchange=$('histDate').onchange=$('histHours').onchange=$('histLoad').onclick=loadHist;
$('histReset').onclick=()=>{range=full.slice();$('histPoint').textContent=histHint;drawHist()};
function drawHist(){let g=$('histChart');if(!hr.length){g.innerHTML='';return}let [s,e]=range,a=hr.filter(v=>v.date>=s&&v.date<=e),max=Math.max(15,...a.map(v=>v.sgv/18)),x=t=>40+(t-s)/(e-s)*545,y=v=>235-v/max*215;let out=`<rect x="40" y="${y(10)}" width="545" height="${y(3.9)-y(10)}" fill="#15352c"/>`;for(let v of [3.9,10,15,max].filter((v,i,a)=>a.indexOf(v)===i))out+=`<text x="3" y="${y(v)+4}" fill="#aab6c0" font-size="12">${fmt(v)}</text><path d="M40 ${y(v)}H585" stroke="#52616e" stroke-dasharray="4 4"/>`;for(let i=1;i<a.length;i++){let p=a[i-1],q=a[i];if(q.date-p.date>900000)continue;let v=q.sgv/18;out+=`<path d="M${x(p.date)} ${y(p.sgv/18)}L${x(q.date)} ${y(v)}" stroke="${v<3.9?'#ff6868':v>10?'#ffb64f':'#49d69a'}" stroke-width="2" fill="none"/>`}for(let i=0;i<a.length;i++){
  if((i===0||a[i].date-a[i-1].date>900000)&&(i===a.length-1||a[i+1].date-a[i].date>900000))
    out+='<circle cx="'+x(a[i].date)+'" cy="'+y(a[i].sgv/18)+'" r="2.5" fill="#bdd7e6"/>';
}
const whole=s===full[0]&&e===full[1];
$('histReset').hidden=whole;
const calendar=whole&&$('histHours').value==='day';
const ticks=calendar?[0,6,12,18,24].map(hour=>{const d=new Date(s);d.setHours(hour,0,0,0);return +d}):[s,s+(e-s)/3,s+2*(e-s)/3,e];
ticks.forEach((t,i)=>{
 const label=calendar&&i===4?'24:00':new Date(t).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
 out+='<text x="'+x(t)+'" y="255" text-anchor="'+(i===0?'start':i===ticks.length-1?'end':'middle')+'" fill="#b7c7d4" font-size="15">'+label+'</text>';
});
g.innerHTML=out}
let pointers=new Map(),pinch=null;const g=$('histChart');g.onpointerdown=e=>{g.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e.clientX);if(pointers.size===2)pinch={d:Math.max(1,Math.abs([...pointers.values()][0]-[...pointers.values()][1])),r:range.slice()};else point(e)};g.onpointermove=e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,e.clientX);if(pointers.size===2&&pinch&&full.length){let d=Math.max(1,Math.abs([...pointers.values()][0]-[...pointers.values()][1])),span=Math.min(full[1]-full[0],Math.max(H/2,(pinch.r[1]-pinch.r[0])*pinch.d/d)),mid=(pinch.r[0]+pinch.r[1])/2,s=Math.max(full[0],Math.min(full[1]-span,mid-span/2));range=[s,s+span];drawHist()}else point(e)};g.onpointerup=g.onpointercancel=e=>{pointers.delete(e.pointerId);pinch=null};function point(e){if(!hr.length)return;let p=g.createSVGPoint();p.x=e.clientX;p.y=e.clientY;let x=p.matrixTransform(g.getScreenCTM().inverse()).x,t=range[0]+(x-40)/545*(range[1]-range[0]),a=hr.filter(v=>v.date>=range[0]&&v.date<=range[1]);if(!a.length)return;let q=a.reduce((a,b)=>Math.abs(a.date-t)<Math.abs(b.date-t)?a:b);$('histPoint').textContent=new Date(q.date).toLocaleString('ru-RU')+' · '+fmt(q.sgv/18)+' ммоль/л';drawHist();let l=document.createElementNS('http://www.w3.org/2000/svg','line'),xx=40+(q.date-range[0])/(range[1]-range[0])*545;for(let [k,v] of Object.entries({x1:xx,x2:xx,y1:20,y2:235,stroke:'#b7c8d6','stroke-dasharray':'4 4'}))l.setAttribute(k,v);g.append(l)}
async function loadFood(){try{let a=await NativeMonitor.eventsRange(Date.now()-7*24*H);$('foodRows').innerHTML=a.filter(x=>Number(x.carbs)>0).sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)).map(x=>`<div class="extraRow">${esc(new Date(x.created_at).toLocaleString('ru-RU'))}<strong>${fmt(x.carbs)} г</strong></div>`).join('')||'Нет записей за 7 дней'}catch(e){$('foodRows').textContent=e.message}}
$('foodSave').onclick=async()=>{let b=$('foodSave'),v=Number($('foodCarbs').value),t=+new Date($('foodTime').value);if(!(v>0&&Number.isFinite(v)&&t>0&&t<=Date.now())){$('foodStatus').textContent='Проверьте углеводы и время';return}if(!confirm('Записать фактически съеденные '+fmt(v)+' г углеводов?'))return;b.disabled=true;try{await NativeMonitor.addFood(v,t);$('foodStatus').textContent='Запись подтверждена';$('foodCarbs').value='';loadFood()}catch(e){$('foodStatus').textContent='Проверьте Nightscout перед повтором: '+e.message}finally{b.disabled=false}};
let insSeq = 0;
const kinds = {meal:'На еду', correction:'Коррекция', both:'Еда + коррекция', unknown:'Болюс без назначения', basal:'Базальный'};
const localStamp = t => new Date(t).toLocaleString('ru-RU', {day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit'});
function insulinPeriod(mode, date, now) {
  if (['1','7','30'].includes(mode)) return {start:now-Number(mode)*24*H, end:now+1, days:Number(mode)};
  const start = mode === 'date' ? new Date(date+'T00:00:00') : new Date(now);
  start.setHours(0,0,0,0);
  if (mode === 'yesterday') start.setDate(start.getDate()-1);
  if (!Number.isFinite(+start) || +start > now) throw Error('Выберите сегодняшнюю или прошедшую дату');
  const end = new Date(start);
  end.setDate(end.getDate()+1);
  return {start:+start, end:Math.min(+end, now+1), days:1};
}
async function loadIns() {
  const seq = ++insSeq, mode = $('insDays').value, result = $('insResult');
  const input = $('insDate');
  input.max = localDate().slice(0,10);
  const daily = ['today','yesterday','date'].includes(mode);
  if (mode === 'today' || mode === 'yesterday') {
    const d=new Date(); d.setDate(d.getDate()-(mode==='yesterday'?1:0)); input.value=dayKey(d);
  }
  $('insDayTitle').hidden = !daily;
  $('insPrev').hidden = $('insNext').hidden = !daily;
  $('insNext').disabled = !input.value || input.value >= input.max;
  $('insDayText').textContent = input.value ? new Date(input.value+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long', year:'numeric'}) : 'Выбрать дату';
  lastInsDay=input.max;
  result.textContent = 'Загрузка…';
  let period;
  try {
    period = insulinPeriod(mode,input.value,Date.now());
  } catch (e) { result.textContent = e.message; return; }
  const {start,end,days} = period;
  const caption = localStamp(start)+' — '+localStamp(end-1);
  try {
    const events = await NativeMonitor.eventsRange(start,end);
    if (seq !== insSeq) return;
    const rows = [], totals = {meal:0,correction:0,both:0,unknown:0,basal:0};
    for (const x of events) {
      const t = Date.parse(x.created_at), dose = Number(x.insulin);
      if (!(t >= start && t < end && Number.isFinite(dose) && dose > 0)) continue;
      let kind;
      if (/basal|long.acting/i.test(x.eventType)) kind = 'basal';
      else if (/bolus/i.test(x.eventType)) kind = ['meal','correction','both'].includes(x.timoKind) ? x.timoKind : 'unknown';
      else continue;
      totals[kind] += dose;
      rows.push({t,dose,kind});
    }
    const units = v => v.toLocaleString('ru-RU',{maximumFractionDigits:3})+' ед.';
    const sum = Object.values(totals).reduce((a,b)=>a+b,0);
    result.innerHTML = '<p>'+caption+'</p>';
    if (!rows.length) { result.append('За этот период записей об инсулине нет.'); return; }
    result.innerHTML += '<div class="extraGrid">'+tile('Всего записано',units(sum))+tile('Записей',rows.length)
      +(days>1 ? tile('Среднее за сутки',fmt(sum/days)+' ед.') : '')+'</div>'
      +Object.entries(totals).filter(([,v])=>v>0).map(([k,v])=>'<div class="extraRow">'+kinds[k]+'<strong>'+units(v)+'</strong></div>').join('')
      +'<h3>Введения за период</h3>'+rows.sort((a,b)=>b.t-a.t).map(r=>'<div class="extraRow logEntry"><time>'+(days===1 && mode!=='1'?new Date(r.t).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}):localStamp(r.t))+'</time><span>'+kinds[r.kind]+'</span><strong>'+units(r.dose)+'</strong></div>').join('');
  } catch (e) {
    if (seq === insSeq) result.textContent = caption+' · Не удалось загрузить записи Nightscout. '+e.message;
  }
}
$('insLoad').onclick = loadIns;
$('insDays').onchange = () => {
  if ($('insDays').value === 'date' && !$('insDate').value) $('insDate').value = localDate().slice(0,10);
  loadIns();
};
function dayKey(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
let lastInsDay='';
function setDay(value){$('insDate').value=value;$('insDays').value=value===dayKey(new Date())?'today':'date';loadIns()}
function shiftDay(n){const d=new Date($('insDate').value+'T12:00:00');if(Number.isFinite(+d)){d.setDate(d.getDate()+n);setDay(dayKey(d))}}
$('insPrev').onclick=()=>shiftDay(-1);
$('insNext').onclick=()=>shiftDay(1);
$('insDate').onchange=()=>setDay($('insDate').value);
const insVisible=()=>$('settings').open && insulin.classList.contains('active');
window.addEventListener('shotsChanged',()=>{if(insVisible())loadIns()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden && insVisible())loadIns()});
setInterval(()=>{if(!document.hidden && insVisible() && lastInsDay!==dayKey(new Date()))loadIns()},15000);
const hours=$('hours');
function highlightPeriod(){for(const b of $('chartPeriods').children)b.setAttribute('aria-pressed',String(b.value===hours.value))}
for(const opt of hours.options){const b=document.createElement('button');b.value=opt.value;b.textContent=opt.value==='today'?'Сегодня':opt.value+' ч';b.onclick=()=>{hours.value=b.value;hours.dispatchEvent(new Event('change'))};$('chartPeriods').append(b)}
hours.addEventListener('change',highlightPeriod);
$('hoursSettings').addEventListener('change',highlightPeriod);
highlightPeriod();
new ResizeObserver(()=>window.redrawHistory?.()).observe($('chartCard'));
function tile(n,v){return `<div class="statsTile"><span>${n}</span><strong>${v}</strong></div>`}
function augment(root,r,a){let b=document.createElement('div');b.className='extraAnalytics';let bins=Array.from({length:48},()=>[]),day=[0,0],night=[0,0],episodes=0,low=0,run=0;for(let i=0;i<a.length;i++){let p=a[i],d=new Date(p.date),v=p.sgv/18;bins[d.getHours()*2+Math.floor(d.getMinutes()/30)].push(v);if(!i)continue;let prev=a[i-1],dt=p.date-prev.date;if(dt<=0||dt>900000){if(run>=15*60000)episodes++;run=0;continue}let h=new Date(prev.date).getHours(),z=h>=6&&h<22?day:night;z[1]+=dt;if(prev.sgv/18>=3.9&&prev.sgv/18<=10)z[0]+=dt;if(prev.sgv/18<3.9){low+=dt;run+=dt}else{if(run>=15*60000)episodes++;run=0}}if(run>=15*60000)episodes++;let pct=z=>z[1]?fmt(z[0]/z[1]*100)+'%':'—';b.innerHTML=`<h3>День и ночь</h3><div class="extraGrid">${tile('TIR · 06–22',pct(day))}${tile('TIR · 22–06',pct(night))}${tile('Эпизоды ниже 3,9 ≥15 мин',episodes)}${tile('Время ниже 3,9',Math.round(low/60000)+' мин')}</div><h3>Суточный профиль AGP</h3><p>Медиана и 25–75 / 5–95 процентили по получасовым интервалам. Время устройства.</p>`;let q=(v,p)=>{let x=(v.length-1)*p,i=Math.floor(x);return v[i]+(v[Math.ceil(x)]-v[i])*(x-i)},rows=bins.map(v=>v.length>=5?[.05,.25,.5,.75,.95].map(p=>q(v.sort((a,b)=>a-b),p)):null),max=Math.max(15,...rows.filter(Boolean).map(v=>v[4])),x=i=>35+i*550/47,y=v=>200-v/max*180;let s=`<svg class="agpChart" viewBox="0 0 600 230"><rect x="35" y="${y(10)}" width="550" height="${y(3.9)-y(10)}" fill="#15352c"/>`;for(let v of [3.9,10,15])s+=`<path d="M35 ${y(v)}H585" stroke="#52616e" stroke-dasharray="4 4"/><text x="2" y="${y(v)+4}" fill="#aab6c0" font-size="12">${v}</text>`;for(let i=1;i<48;i++){let p=rows[i-1],q=rows[i];if(!p||!q)continue;for(let [lo,hi,o] of [[0,4,.18],[1,3,.4]])s+=`<polygon points="${x(i-1)},${y(p[lo])} ${x(i)},${y(q[lo])} ${x(i)},${y(q[hi])} ${x(i-1)},${y(p[hi])}" fill="#71b4ca" opacity="${o}"/>`;s+=`<path d="M${x(i-1)} ${y(p[2])}L${x(i)} ${y(q[2])}" stroke="#8edce9" stroke-width="2"/>`}for(let i=0;i<5;i++)s+=`<text x="${35+i*137.5}" y="220" text-anchor="${i===0?'start':i===4?'end':'middle'}" font-size="12" fill="#aab6c0">${i*6}:00</text>`;b.innerHTML+=s+'</svg><p>Пропуски не интерполируются. Для устойчивого профиля предпочтительно 14 дней и более.</p>';root.append(b)}
const old=window.renderISF;window.renderISF=function(root,r,a){augment(root,r,a);old(root,r,a)};
})();
