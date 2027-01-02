(function(){
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const won=m=>{m=Math.round(m);const s=m<0?'-':'';m=Math.abs(m);const e=Math.floor(m/10000),r=m%10000;return s+(e?e+'억'+(r?' '+r.toLocaleString()+'만':''):r.toLocaleString()+'만')+'원'};
const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const NV=q=>'https://m.land.naver.com/search/result/'+encodeURIComponent(q);
const dgPath=a=>{const w=a.replace(/^부천 /,'').split(' ');let sd='경기도',sg,dg;if(a.startsWith('인천')){sd='인천광역시';sg=w[1];dg=w[2]}else if(a.startsWith('서울')){sd='서울특별시';sg=w[1];dg=w[2]}else{sg='부천시 '+w[0];dg=w[1]}return DG+'/map/'+[sd,sg].concat(dg?[dg]:[]).map(encodeURIComponent).join('/')};
const go2=(q,a,cpx)=>`<span class="go2"><a class="nv" href="${NV(q)}" target="_blank" rel="noopener">네이버부동산</a><a class="dg" href="${cpx?DG+'/complexes/'+cpx:dgPath(a)}" target="_blank" rel="noopener">당근부동산</a></span>`;
const STG=['후보지','구역지정·추진위','조합설립','사업시행인가','관리처분인가','착공·이주'];
const PI=n=>PINFO[n]||null;
const stepOf=p=>{const i=PI(p[0]);return i&&i.st!=null?i.st:[0,1,2,4,5,6][p[3]]};
const pct=s=>Math.round(Math.min(s,6)/6*100);
function pbar(s){if(s==null)return '미확인';const v=pct(s);const t=STEPS.slice(0,7).join(' → ');
 return `<div class="pgb${s>=6?' done':''}" title="${t}"><i style="width:${Math.max(v,4)}%"></i><em>착공</em></div><small class="pgt">${s>=6?'<b>100%</b> 착공 이후 · '+STEPS[s]:'<b>'+v+'%</b> · 착공까지 '+s+'/6 '+STEPS[s]}</small>`}
function genR(i){if(!i||!i.gen||!i.org)return '미확인';const t=i.org+i.gen;return `조합원 ${i.org} : 일반 ${i.gen}<br><small>일반분양 ${Math.round(i.gen/t*100)}%</small>`}
const V=(i,f)=>i&&i[f]?esc(i[f]):'미확인';
const LV={A:['조합원 입주권 명시','ok'],B:['정비사업 진행 단지','blue'],C:['재건축 기대 언급','warn']};


/* ---------- 폰 비교표처럼 옆으로 넘겨 보는 비교표 ---------- */
function cmpTable(el,items,rows,title){
  if(!items.length){el.innerHTML='<p class="note">비교할 매물을 하나 이상 고르세요.</p>';return}
  el.innerHTML=`<div class="cmph"><b>${title}</b> <small>${items.length}개 비교 · 옆으로 밀어서 보세요</small></div><div class="cmpw"><table class="cmpt"><thead><tr><th class="rl">항목</th>${items.map(it=>'<th>'+esc(it._t)+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr><th class="rl">'+r[0]+'</th>'+items.map(it=>'<td>'+r[1](it)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
}
const py=ex=>ex?(ex/3.3058).toFixed(1)+'평':'-';
const pyNum=s=>parseFloat(String(s).replace(/[^0-9.]/g,''))||0;
/* ---------- 분석 버튼 ---------- */
$('#go').addEventListener('click',()=>{
  const b=$('#go'),pg=$('#prog'),bar=$('#pbar i'),tx=$('#ptxt');b.disabled=true;pg.hidden=false;
  const steps=['저장된 자료 불러오기 (2027-01-02 수집)','정비사업 단지 '+PROJECTS.length+'곳 정리','당근 매물 1,157건에서 찾아 둔 조합원 문구 매물 정리','시세·시나리오 계산'];let p=0;
  const t=setInterval(()=>{p+=4;bar.style.width=p+'%';tx.textContent=p+'%';$('#pmsg').textContent=steps[Math.min(3,Math.floor(p/26))];
    if(p>=100){clearInterval(t);b.disabled=false;b.textContent='저장된 자료 다시 보기';renderAll();$('#out').hidden=false;$('#out').scrollIntoView({behavior:'smooth'})}},45);
});

function renderAll(){renderSummary();renderListings();renderProjects();renderScen();renderApts()}

function renderSummary(){
  const a=LISTINGS.filter(x=>x.lv==='A').length,b=LISTINGS.filter(x=>x.lv==='B').length;
  $('#sum').innerHTML=`<div class="conds">
   <div class="cond"><b>조합원 입주권 명시 매물</b><p>${a}건</p><small>“조합원 입주권” 문구가 있는 매물</small></div>
   <div class="cond"><b>정비사업 진행 단지 매물</b><p>${b}건</p><small>구역 안이지만 조합원 문구 없음</small></div>
   <div class="cond"><b>반경 안 정비사업</b><p>${PROJECTS.length}곳</p><small>부천 3개 구 · 인천 부평·계양·남동</small></div>
   <div class="cond"><b>방 3개 후보</b><p>${APTS.length}곳</p><small>실거래·매물 기준, 예산으로 적합도 계산</small></div></div>`;
}

/* ---------- 매물 (법원경매정보 물건 카드 구성) ---------- */
/* ---------- 선택 · 찜 · 비교 ---------- */
const FKEY='samik3_fav';
const getFav=()=>{try{return JSON.parse(localStorage.getItem(FKEY)||'[]')}catch(e){return []}};
const setFav=a=>localStorage.setItem(FKEY,JSON.stringify(a));
const SEL={L:new Set(),A:new Set(),F:new Set()},VIS={L:[],A:[],F:[]};
const fc=f=>f>=75?'var(--green)':f>=50?'var(--blue)':'#b45309';
function N(k){
  if(k[0]==='L'){const x=LISTINGS[+k.slice(1)];if(!x)return null;const url=x.id?DG+'/articles/'+x.id:DG+'/complexes/'+x.cpx;
    return {k,t:x.apt,kind:'매물',tag:'<span class="badge '+LV[x.lv][1]+'">'+LV[x.lv][0]+'</span>',price:x.price,ex:pyNum(x.py)*3.3058,area:esc(x.py),loc:esc(x.dong),rooms:/방3/.test(x.quote)?'3개 확인':'미확인',yr:'미확인',proj:esc(x.proj),note:'“'+esc(x.quote)+'”',fit:'-',mf:'미확인',pk:'미확인',pi:PI(LPK[x.id]||LPK[x.cpx]),
      links:'<a class="pbtn sm" href="'+url+'" target="_blank" rel="noopener">원문·사진</a><br>'+go2(x.dong.split(' ').pop()+' '+x.apt.replace(/ \(.*\)/,''),x.dong,x.cpx)}}
  const a=APTS[+k.slice(1)];if(!a)return null;const f=fit(a,(+$('#bud').value||0)*10000);
  return {k,t:a.n,kind:'아파트',tag:a.remodel?'<span class="badge warn">리모델링 후보</span>':(a.re?'<span class="badge">정비사업</span>':''),price:a.p,ex:a.ex,area:a.ex+'㎡ ('+py(a.ex)+')',loc:esc(a.a)+'<br><small>삼익 3동까지 약 '+a.d+'km</small>',rooms:a.rooms===3?'3개 확인':'미확인',yr:a.yr?a.yr+'년':'미확인',proj:a.re?esc(a.re):'-',note:esc(a.k)+' · '+esc(a.src),
    fit:'<b style="color:'+fc(f)+'">'+f+'%</b>',mf:esc(a.mf||'미확인'),pk:esc(a.pk||'미확인'),pi:null,
    links:(a.link?'<a class="pbtn sm" href="'+DG+a.link+'" target="_blank" rel="noopener">매물</a><br>':'')+go2(a.a.split(' ').pop()+' '+a.n.replace(/\(.*\)/,''),a.a)}
}
const ROWS=[['구분',n=>n.kind+(n.tag?'<br>'+n.tag:'')],['가격',n=>'<b class="neg">'+won(n.price)+'</b>'],['면적',n=>n.area],['방 수',n=>n.rooms],['연식',n=>n.yr],['위치',n=>n.loc],['적합도',n=>n.fit],['관리비',n=>n.mf],['주차',n=>n.pk],['정비사업',n=>'<small>'+n.proj+'</small>'],['진행률',n=>n.pi?pbar(n.pi.st):'-'],['시공사',n=>n.pi?'<small>'+V(n.pi,'cons')+'</small>':'-'],['도급액',n=>n.pi?V(n.pi,'amt'):'-'],['분담금',n=>n.pi?'<small>'+V(n.pi,'contrib')+'</small>':'-'],['세대 구성',n=>n.pi?'<small>'+V(n.pi,'units')+'</small><br>'+genR(n.pi):'-'],['입주 예정',n=>n.pi?'<small>'+V(n.pi,'move')+'</small>':'-'],['설명·출처',n=>'<small>'+n.note+'</small>'],['바로 보기',n=>n.links]];
function ctl(k,g){const on=getFav().includes(k);return `<span class="ctl"><label class="pick"><input type="checkbox" data-g="${g}" data-k="${k}" ${SEL[g].has(k)?'checked':''}> 선택</label><button type="button" class="fav${on?' on':''}" data-k="${k}">${on?'♥ 찜함':'♡ 찜'}</button></span>`}
function cmpBar(g){return `<div class="cbar"><button type="button" class="go sm" data-cmp="${g}">선택한 매물 비교하기 (<span class="cn" data-g="${g}">${SEL[g].size}</span>)</button><button type="button" class="pbtn l" data-all="${g}">모두 선택</button><button type="button" class="pbtn l" data-none="${g}">선택 해제</button></div>`}
function syncCtl(g){$$('.pick input[data-g="'+g+'"]').forEach(c=>c.checked=SEL[g].has(c.dataset.k));$$('.cn[data-g="'+g+'"]').forEach(x=>x.textContent=SEL[g].size)}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(window.__tt);window.__tt=setTimeout(()=>e.classList.remove('on'),2600)}
function runCmp(g,scroll){const so=($('#csort'+g)||{}).value||'p';const items=[...SEL[g]].map(N).filter(Boolean).sort((a,b)=>so==='a'?b.ex-a.ex:a.price-b.price);
  items.forEach(n=>n._t=n.t);const el=$('#cmp'+g);
  if(!items.length){el.innerHTML='<p class="note center">비교할 매물의 “선택”을 먼저 체크하세요.</p>';return}
  cmpTable(el,items,ROWS,'비교표');
  el.querySelector('.cmph').insertAdjacentHTML('beforeend',`<select id="csort${g}" class="csel" aria-label="비교표 정렬"><option value="p"${so==='p'?' selected':''}>금액 낮은 순</option><option value="a"${so==='a'?' selected':''}>면적 큰 순</option></select>`);
  $('#csort'+g).onchange=()=>runCmp(g);if(scroll)el.scrollIntoView({behavior:'smooth',block:'start'})}
document.addEventListener('change',e=>{const c=e.target;if(c.matches&&c.matches('.pick input')){const g=c.dataset.g;c.checked?SEL[g].add(c.dataset.k):SEL[g].delete(c.dataset.k);syncCtl(g)}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.classList.contains('fav')){let f=getFav();const k=b.dataset.k;
    if(f.includes(k)){f=f.filter(x=>x!==k);SEL.F.delete(k);toast('찜을 뺐어요')}else{if(f.length>=10){toast('찜은 10개까지 할 수 있어요. 찜한 매물에서 하나를 빼 주세요.');return}f.push(k);toast('찜했어요 ('+f.length+'/10)')}
    setFav(f);$$('.fav[data-k="'+k+'"]').forEach(x=>{const on=f.includes(k);x.classList.toggle('on',on);x.textContent=on?'♥ 찜함':'♡ 찜'});renderFav();return}
  if(b.dataset.cmp){runCmp(b.dataset.cmp,true);return}
  if(b.dataset.all){const g=b.dataset.all;VIS[g].forEach(k=>SEL[g].add(k));syncCtl(g);return}
  if(b.dataset.none){const g=b.dataset.none;SEL[g].clear();syncCtl(g);$('#cmp'+g).innerHTML='';return}
});
function renderFav(){const f=getFav().filter(k=>N(k));VIS.F=f;$('#fcnt').textContent=f.length;$('#hfav').textContent='찜 '+f.length+'/10';
  $('#flist').innerHTML=f.length?f.map(k=>{const n=N(k);return `<div class="arow"><div class="ainfo">${ctl(k,'F')} <b>${esc(n.t)}</b> <small>${n.kind}</small><div class="meta2">${won(n.price)} · ${n.area} · ${n.loc.replace(/<br>.*$/,'')}</div></div></div>`}).join('')+cmpBar('F'):'<p class="note center">아직 찜한 매물이 없어요. 매물이나 아파트 옆 “♡ 찜”을 누르면 여기 모여요. 이 브라우저에 최대 10개까지 저장돼요.</p>';
  if(!f.length)$('#cmpF').innerHTML='';}

function renderListings(){
  const f=$('#lvf .on').dataset.v,so=$('#lsort').value;
  const L=LISTINGS.map((x,i)=>Object.assign({_k:'L'+i},x)).filter(x=>f==='all'||x.lv===f).sort((a,b)=>so==='p'?a.price-b.price:so==='a'?pyNum(b.py)-pyNum(a.py):a.lv.localeCompare(b.lv));
  VIS.L=L.map(x=>x._k);
  $('#lst').innerHTML=L.map(x=>{const[lb,tn]=LV[x.lv];const url=x.id?DG+'/articles/'+x.id:DG+'/complexes/'+x.cpx;
   return `<article class="acard"><div class="ahead">${ctl(x._k,'L')}<span>당근부동산 ${x.id?'매물번호 '+x.id:'삼익 단지 페이지'}</span><span class="badge ${tn}">${lb}</span></div>
   <table class="atbl"><tr><th>소재지</th><td>${esc(x.dong)}</td><th>물건 종류</th><td>${esc(x.type)}</td></tr>
   <tr><th>단지</th><td>${esc(x.apt)}</td><th>면적</th><td>${esc(x.py)}</td></tr>
   <tr><th>매매가</th><td class="pr">${won(x.price)}</td><th>확인일</th><td>${BASE_DATE}</td></tr>
   <tr><th>정비사업</th><td colspan="3">${esc(x.proj)}</td></tr>
   ${(()=>{const i=PI(LPK[x.id]||LPK[x.cpx]);return i?`<tr><th>진행률</th><td colspan="3">${pbar(i.st)}</td></tr><tr><th>시공사</th><td>${V(i,'cons')}</td><th>도급액</th><td>${V(i,'amt')}</td></tr><tr><th>분담금</th><td>${V(i,'contrib')}</td><th>세대 구성</th><td>${V(i,'units')}<br>${genR(i)}</td></tr><tr><th>입주 예정</th><td colspan="3">${V(i,'move')}</td></tr>`:''})()}
   <tr><th>매물 설명</th><td colspan="3" class="q">“${esc(x.quote)}”</td></tr>
   <tr><th>메모</th><td colspan="3">${esc(x.note)}</td></tr></table>
   <a class="pbtn" href="${url}" target="_blank" rel="noopener">원문과 사진 보기</a> ${go2(x.dong.split(' ').pop()+' '+x.apt.replace(/ \(.*\)/,''),x.dong,x.cpx)}</article>`}).join('')||'<p class="note">조건에 맞는 매물이 없어요.</p>';
  $('#lbar').innerHTML=cmpBar('L');
}
$('#lsort').addEventListener('change',renderListings);

$$('#lvf button').forEach(b=>b.onclick=()=>{$$('#lvf button').forEach(x=>x.classList.remove('on'));b.classList.add('on');renderListings()});

/* ---------- 정비사업 단지 목록 ---------- */
function renderProjects(){
  const rg=$('#pr').value,st=+$('#ps').value;
  const P=PROJECTS.filter(p=>(rg==='all'||p[1].startsWith(rg))&&p[3]>=st);
  $('#pcnt').textContent=P.length+'곳';
  $('#ptb').innerHTML=P.map(p=>{const i=PI(p[0]);return `<tr${p[6]?' class="me"':''}><td class="l"><b>${esc(p[0])}</b>${p[6]?' <span class="badge">기준 단지</span>':''}</td><td class="l">${esc(p[1])}</td><td>${esc(p[2])}</td><td class="l" style="min-width:150px">${pbar(stepOf(p))}</td><td class="l"><small>${V(i,'cons')}</small></td><td><small>${V(i,'amt')}</small></td><td class="l"><small>${V(i,'contrib')}</small></td><td class="l"><small>${V(i,'units')}</small>${i&&i.gen?'<br>'+genR(i):''}</td><td>${esc(p[4]||'-')}</td><td class="l"><small>${esc(p[5]||'')}${i&&i.move&&i.move!=='미확인'?'<br>입주: '+esc(i.move):''}${i&&i.price&&i.price!=='미확인'?'<br>일반분양가: '+esc(i.price):''}${i&&i.etc?'<br>'+esc(i.etc):''}</small></td><td>${go2(p[1].split(' ').pop()+' '+p[0].replace(/\s*\(.*\)/,''),p[1],p[6]?'15045106':'')}</td></tr>`}).join('');
}
['#pr','#ps'].forEach(s=>$(s).addEventListener('change',renderProjects));

/* ---------- 시나리오 ---------- */
const KEYS=['sa','sb','sfee','stax','sdebt','buyR','contrib','rentDep','rentMon','jeonse','buyA','buyO','sup','ppy'];
const DEF={sa:20000,sb:19000,sfee:160,stax:0,sdebt:0,buyR:25000,contrib:20000,rentDep:1000,rentMon:48,jeonse:4000,buyA:33500,buyO:25000,sup:30,ppy:225};
function vals(){const v={};KEYS.forEach(k=>{const e=$('#'+k);v[k]=e?(+e.value||0):DEF[k]});return v}
function loadS(){let s={};try{s=JSON.parse(localStorage.getItem('samik3v2')||'{}')}catch(e){}KEYS.forEach(k=>{const e=$('#'+k);if(e)e.value=s[k]!=null?s[k]:DEF[k]})}
function renderScen(){
  const v=vals();localStorage.setItem('samik3v2',JSON.stringify(v));
  const cash=v.sa+v.sb-v.sfee-v.stax-v.sdebt;const acq=p=>p*0.011+100; // 6억 이하 1주택 1.1% + 등기·법무 약 100만 가정
  renderSoha(cash);renderRank(v,cash);
  const S=[
   {t:'A. 입주권 사서 직접 입주',tag:'조합 이주 전까지 거주',need:v.buyR+acq(v.buyR),later:v.contrib,mon:'관리비만 (노후 단지)',
    pro:['전세금이 묶이지 않아 현금이 가장 많이 남아요','이주가 시작되면 조합 이주비 대출을 쓸 수 있어요(조합 확인)'],
    con:['48년 된 집에 사시다가 이주 때 한 번 더 이사해야 해요','분담금이 늘면 그만큼 현금이 더 필요해요'],
    plan:['실거래 근거로 2억 1,800만~2억 3,000만원부터 협상','조합에서 권리가액·신청 평형·예상 분담금을 서면으로 받기','보유 주택 잔금을 먼저 받고 이 집 잔금을 나중에']},
   {t:'B. 입주권 사서 월세 주고, 본인은 전세',tag:'이사 부담 없이 기다리기',need:v.buyR+acq(v.buyR)-v.rentDep+v.jeonse,later:v.contrib,mon:'월세 +'+v.rentMon+'만원',
    pro:['사업이 늦어지는 동안 월세가 들어와요','철거 때 본인은 이사할 필요가 없어요'],
    con:['전세금만큼 현금이 묶여요','임대차 계약에 “재건축 이주 시 퇴거” 특약이 꼭 필요해요'],
    plan:['월세는 주변 확인값(1,000/48만원) 기준으로 보수적으로','전세는 보증보험 가입 가능한 집으로','이주 일정이 나오면 세입자에게 바로 알리기']},
   {t:'C. 방 3개 일반 아파트 사서 바로 입주',tag:'어머니 편의 우선',need:v.buyA+acq(v.buyA),later:0,mon:'관리비 (단지마다 다름)',
    pro:['이사 한 번으로 끝나요','분담금 걱정이 없어요'],con:['새 아파트로 바뀌는 시세 차익은 기대하기 어려워요'],
    plan:['위 메뉴 “방 3개 조회”에서 예산 맞는 곳 고르기','엘리베이터·계단 유무를 꼭 확인(어머니 동선)','관리비·주차는 매물에서 확인']},
   {t:'D. 구축 사서 리모델링 후 입주',tag:'두리하이츠 같은 집',need:v.buyO+acq(v.buyO)+v.sup*v.ppy,later:0,mon:'관리비 (대표님이 본 두리하이츠 매물은 2만원)',
    pro:['넓은 평수를 싸게 사서 새집처럼 쓸 수 있어요','공사 범위를 조절해 비용을 맞출 수 있어요'],
    con:['공사 기간(보통 4~6주) 동안 머물 곳이 필요해요','배관·샷시 상태에 따라 비용이 늘 수 있어요'],
    plan:['공급 평수 × 평당 200만~250만원(2026 업체 안내 기준)으로 예산 잡기','견적은 3곳 이상 비교','욕실·주방·샷시 먼저, 나머지는 나중에']},
  ];
  $('#scen').innerHTML=`<div class="cashbar">매도 후 쓸 수 있는 돈 <b>${won(cash)}</b> <small>(매도가 합계 − 중개보수 − 양도세 − 보증금·대출 상환)</small></div>`+
  S.map(s=>{const left=cash-s.need;return `<div class="mini"><span class="badge ${left<0?'warn':''}">${s.tag}</span><h4>${s.t}</h4>
   <div class="nums"><div><small>지금 필요한 돈</small><b>${won(s.need)}</b></div><div><small>남는 현금</small><b class="${left<0?'neg':'okc'}">${won(left)}</b></div><div><small>나중에 필요한 돈</small><b>${s.later?won(s.later):'없음'}</b></div></div>
   <p class="note">매달: ${esc(s.mon)}</p>
   <div class="pc"><div><b class="okc">좋은 점</b><ul>${s.pro.map(x=>'<li>'+x+'</li>').join('')}</ul></div><div><b class="neg">조심할 점</b><ul>${s.con.map(x=>'<li>'+x+'</li>').join('')}</ul></div></div>
   <b>전략</b><ol class="plan">${s.plan.map(x=>'<li>'+x+'</li>').join('')}</ol></div>`}).join('');
}
KEYS.forEach(k=>{const e=$('#'+k);if(e)e.addEventListener('input',renderScen)});
$('#sreset').onclick=()=>{localStorage.removeItem('samik3v2');loadS();renderScen()};

/* ---------- 방 3개 아파트 조회 ---------- */
function fit(a,bud){
  const sp=a.p<=bud?100:Math.max(0,100-(a.p-bud)/bud*300);
  let sz=a.ex>=84?100:a.ex>=75?90:a.ex>=59?75:45;if(a.rooms===3)sz=Math.min(100,sz+15);
  const sd=Math.max(0,100-a.d*12);
  const sa=!a.yr?60:a.yr>=2010?100:a.yr>=2000?75:a.yr>=1990?55:40;
  return Math.max(1,Math.min(100,Math.round(sp*.45+sz*.25+sd*.15+sa*.15)));
}
function renderApts(){
  const bud=(+$('#bud').value||0)*10000,min=+$('#minex').value,so=$('#asort').value;
  const A=APTS.map((a,i)=>Object.assign({f:fit(a,bud),_k:'A'+i},a)).filter(a=>a.ex>=min||a.rooms===3).sort((x,y)=>so==='p'?x.p-y.p:so==='a'?y.ex-x.ex:y.f-x.f);
  VIS.A=A.map(a=>a._k);$('#acnt').textContent=A.length+'곳';
  $('#alist').innerHTML=A.map(a=>`<div class="arow"><div class="ainfo">${ctl(a._k,'A')} <b>${esc(a.n)}</b> <small>${esc(a.a)}</small>${a.remodel?' <span class="badge warn">리모델링 후보</span>':''}${a.re?' <span class="badge">'+esc(a.re)+'</span>':''}
   <div class="meta2">전용 ${a.ex}㎡ · ${won(a.p)} (${esc(a.k)}) · 방 ${a.rooms===3?'3개 확인':'미확인'} · ${a.yr?a.yr+'년':'연식 미확인'} · 삼익 3동에서 약 ${a.d}km${a.mf?' · 관리비 '+esc(a.mf):''}</div>
   <div style="margin-top:6px">${go2(a.a.split(' ').pop()+' '+a.n.replace(/\(.*\)/,''),a.a)}</div><small class="src">출처: ${esc(a.src)}${a.link?' · <a href="'+DG+a.link+'" target="_blank" rel="noopener">매물 보기</a>':''}</small></div>
   <div class="fit"><div class="fbar"><i style="width:${a.f}%;background:${fc(a.f)}"></i></div><b>${a.f}%</b></div></div>`).join('');
  $('#abar').innerHTML=cmpBar('A');if($('#cmpA').innerHTML)runCmp('A');
}
$('#asort').addEventListener('change',renderApts);

$('#agoBtn').onclick=()=>{renderApts();$('#alist').scrollIntoView({behavior:'smooth',block:'start'})};
['#bud','#minex'].forEach(s=>$(s).addEventListener('change',renderApts));

/* ---------- 고정 정보 ---------- */
$('#tfacts').innerHTML=TARGET.facts.map(f=>`<tr><th class="l">${f[0]}</th><td class="l">${esc(f[1])}</td><td><span class="dot ${f[2]}"></span></td><td class="l"><small>${esc(f[3])}</small></td></tr>`).join('');
$('#chk').innerHTML=CHECKS.map(c=>`<tr><td class="l">${esc(c[0])}</td><td class="l">${esc(c[1])}</td><td><span class="dot ${c[2]}"></span></td></tr>`).join('');
loadS();renderFav();

function renderSpec(){const C=['삼익아파트 3동','삼익아파트 1동','삼익아파트 2동','삼익아파트 5동','부천동성아파트','송내동 성우아파트','청천대진아파트'];
 const I=C.map(PI);const R=[['진행률',i=>pbar(i.st)],['시공사',i=>V(i,'cons')],['도급액(공사비)',i=>V(i,'amt')],['조합원 분담금',i=>V(i,'contrib')],['세대 구성',i=>V(i,'units')],['조합원 : 일반분양',i=>genR(i)],['입주 예정',i=>V(i,'move')],['일반분양가',i=>V(i,'price')],['그 밖에 알아둘 점',i=>V(i,'etc')],['근거',i=>'<small>'+V(i,'src')+'</small>']];
 $('#spech').innerHTML='<tr><th class="l">항목</th>'+C.map(c=>'<th>'+esc(c.replace('아파트',''))+'</th>').join('')+'</tr>';
 $('#spec').innerHTML=R.map(r=>'<tr><td class="l">'+r[0]+'</td>'+I.map(i=>'<td class="l"><small>'+r[1](i)+'</small></td>').join('')+'</tr>').join('')+
 '<tr><td class="l">시행</td><td colspan="7" class="l">각 정비사업조합 (조합 시행)</td></tr><tr><td class="l">마감재 업체</td><td colspan="7" class="l">공개 자료 없음 · 조합 총회 자료에서 확인</td></tr><tr><td class="l">예상 관리비 (전용 59㎡)</td><td colspan="7" class="l">월 약 16만~22만원 추정 · 경기도 소규모 신축 공용관리비 ㎡당 약 2,700~3,700원으로 잡은 일반 추정이라 단지마다 달라요</td></tr>';}
renderSpec();
function openSec(id){const s=$(id);s.hidden=false;if(id==='#sc')renderScen();setTimeout(()=>s.scrollIntoView({behavior:'smooth'}),30)}
$('#hst').onclick=e=>{e.preventDefault();openSec('#sc')};
$('#hrb').onclick=e=>{e.preventDefault();openSec('#rb')};
$$('.secx').forEach(b=>b.onclick=()=>{b.closest('section').hidden=true;window.scrollTo({top:0,behavior:'smooth'})});
(function(){const T0=2024*12,T1=2032*12,W=T1-T0,m=s=>{const[y,mm]=s.split('-').map(Number);return y*12+mm-1};
 const R=[['송내1-1구역','대단지 · 지하2~지상23층 12개 동','2024-02','2026-09',0,'공사 계약기간 약 31개월 (대우건설 전자공시, 변경 가능)'],
  ['송내동 성우아파트','소규모재건축 128세대','2026-09','2028-08',0,'착공(부천시 정비사업 현황 2026-09) → 입주 예정 2028-08(입주자모집공고) 약 23개월'],
  ['삼익아파트 3동','가로주택 156세대','2028-11','2030-11',1,'추정: 착공 기한(인가 후 72개월, 2028-11경) + 보통 2년. 실제 착공일은 미확인']];
 const now=m('2027-01');let g='<div class="gx">'+[2024,2025,2026,2027,2028,2029,2030,2031].map(y=>`<span style="left:${(y*12-T0)/W*100}%">${y}</span>`).join('')+`<i class="now" style="left:${(now-T0)/W*100}%"><b>지금</b></i></div>`;
 g+=R.map(r=>{const l=(m(r[2])-T0)/W*100,w=(m(r[3])-m(r[2]))/W*100;return `<div class="gr"><div class="gn"><b>${r[0]}</b><small>${r[1]}</small></div><div class="gt"><i class="now" style="left:${(now-T0)/W*100}%"></i><div class="gb${r[4]?' est':''}" style="left:${l}%;width:${w}%"><span>착공 ${r[2]}</span><span>${r[0]==='송내1-1구역'?'계약 끝':'준공'} ${r[3]}</span></div></div><div class="gm"><small>${r[5]}</small></div></div>`}).join('');
 $('#gantt').innerHTML=g;})();
const SOHA=[
 ['LH 분양 단지 59㎡ 매매','buy',70850,0,'광명소하휴먼시아5단지(2009년, LH) 전용 59.9㎡ 최근 1년 21건 평균','59㎡는 방 3개가 많지만 매물에서 꼭 확인'],
 ['LH 분양 단지 84㎡ 매매','buy',85000,0,'같은 5단지 33평형 2026년 21건 중앙값(최근 신고가 10억 3,000만원)','방 3개'],
 ['LH 분양 단지 59㎡ 전세','jeonse',44594,0,'5단지 59.9㎡ 전세 최근 1년 평균',''],
 ['LH 분양 단지 84㎡ 전세','jeonse',55000,0,'5단지 33평형 전세 2026년 22건 중앙값',''],
 ['LH 국민임대 59형','rent',6463,38.9,'광명소하휴먼시아4·6단지 2025-09 예비입주자 공고. 월 임대료 38만 8,580원','무주택·소득·자산 기준이 있어요(아래 참고)'],
 ['신축빌라 방 3개 매매','buy',50000,0,'소하동 신축빌라 분양 광고 약 5억원. 실거래는 확인 못 함','광고값이라 실제로는 더 낮을 수 있어요'],
 ['빌라 방 3개 전세 (소하동)','jeonse',19000,0,'소하동 빌라 전세 가운데 값은 1억 4,700만원(전용 50㎡ 기준, 33건). 방 3개는 매물 글 기준 1억 8천~2억','신축은 더 비쌀 수 있어요'],
 ['서면초 근처 빌라 방 3개 매매 (소하동, 기아 공장 쪽)','buy',29000,0,'소하동 빌라 최근 24개월 191건을 전용 59㎡로 환산한 가운데 값 2억 9,000만원(범위 2억 6,000만~3억 4,000만원). 서면초 일대만 따로 뽑은 값은 아니에요','구축이 많아 엘리베이터 없는 집이 많아요'],
 ['광명시장 근처 빌라 방 3개 매매 (광명동)','buy',36000,0,'광명동 쓰리룸 매물 2억 7,000만~3억 6,000만원, 2026-12 블로썸광명 58㎡ 4억 5,000만원 거래. 광명동 빌라 1년 매매 가운데 값 4억 2,000만원(544건, 모든 크기)','재개발 구역 안이면 나중에 이주해야 할 수 있어요'],
 ['철산역 근처 빌라 방 3개 매매 (철산동)','buy',35000,0,'철산동 빌라 국토부 실거래 1,638건 중 전용 60㎡대 평균 3억 5,138만원, 50㎡대 3억 5,572만원. 2026-02 헤라펠리스 48.84㎡ 4억 8,000만원','빌라 평균 준공이 1994년이라 구축이 많아요'],
 ['철산역 근처 빌라 전세 (철산동)','jeonse',28000,0,'서동에이스빌(2018년, 52.67㎡) 전세 2억 8,000만원. 2026-08 철산동 빌라 보증금 범위 1,000만~3억 5,000만원','거래가 적어 시세 확인이 더 필요해요'],
 ['광명시장 근처 빌라 전세 (광명동)','jeonse',19000,0,'광명동 빌라 전세 가운데 값 1억 9,000만원(전용 50㎡ 기준, 150건). 방 3개는 더 비쌀 수 있어요','']];
function acqT(p){let r=p<=60000?0.011:p<=90000?((p/10000)*2/3-3)/100+0.002:0.033;return Math.round(p*r)+100}
function renderSoha(cash){const el=$('#soha');if(!el)return;
 el.innerHTML=SOHA.map(s=>{const fee=s[1]==='buy'?Math.round(s[2]*0.004)+acqT(s[2]):s[1]==='jeonse'?Math.round(s[2]*0.003):0;const need=s[2]+fee,left=cash-need;
  return `<tr><td class="l"><b>${s[0]}</b><br><small>${s[5]}</small></td><td>${won(s[2])}${s[3]?'<br><small>월 '+s[3]+'만원</small>':''}</td><td>${fee?won(fee):'-'}</td><td><b>${won(need)}</b></td><td><b class="${left<0?'neg':'pos'}">${left<0?'모자람 '+won(-left):'남음 '+won(left)}</b></td><td class="l"><small>${s[4]}</small></td></tr>`}).join('');
 $('#sohacash').textContent=won(cash);}
const CRIT=[['stage','재건축이 얼마나 진행됐나',20],['right','조합원 권리·이주비 대출',20],['cash','돈이 얼마나 남나',20],['mom','어머니 생활 편의',15],['time','새 집에 사는 시기',10],['risk','나중에 돈이 더 들 위험',15]];
function cashScore(l){return l>=10000?10:l>=5000?8:l>=0?6:l>=-5000?4:l>=-15000?2:0}
function renderRank(v,cash){const el=$('#rank');if(!el)return;const acq=p=>p*0.011+100;
 const R=[
 {t:'역곡 동성아파트 조합원 입주권 사기',rel:'dongsung',need:25000+acq(25000),s:{stage:7,right:9,mom:5,time:5,risk:4},
  easy:'역곡에 있는 오래된 동성아파트를 사서 나중에 새 아파트를 받는 방법이에요. 지금이 이사 나가는 기간이라, 1월 안에 사면 조합이 이사할 돈을 빌려줘요(이주비 대출). 새 아파트는 2029년쯤으로 알려져 있지만 확실하지 않아요. 새 집을 받을 때 돈이 얼마 더 드는지(분담금)는 아직 몰라요.',
  chk:'매물 글에 “조합원 입주권”과 “1월까지 이주기간”이 적혀 있어요. 살 사람이 이주비 대출을 그대로 받을 수 있는지, 현금청산이 아닌지 조합에 꼭 물어보세요.'},
 {t:'삼익 3동 입주권 사서, 세 주고 본인은 전세 살기',rel:'samik',need:v.buyR+acq(v.buyR)-v.rentDep+v.jeonse,s:{stage:6,right:7,mom:6,time:3,risk:3},
  easy:'삼익 3동을 사서 다른 사람에게 월세를 주고, 어머니는 살기 편한 전셋집에서 지내는 방법이에요. 오래된 집에 살지 않아도 되고, 공사할 때 또 이사할 필요가 없어요. 대신 전세금만큼 돈이 묶이고, 새 아파트는 2030년 이후로 보여요.',
  chk:'세입자와 계약할 때 “재건축 이주하면 나간다”는 약속을 꼭 넣어야 해요.'},
 {t:'삼익 3동 입주권 사서 직접 살기',rel:'samik',need:v.buyR+acq(v.buyR),s:{stage:6,right:7,mom:3,time:3,risk:3},
  easy:'삼익 3동을 사서 어머니가 그대로 사시다가, 공사가 시작되면 잠깐 다른 곳으로 옮겼다가 새 아파트로 들어가는 방법이에요. 돈은 가장 많이 남지만, 48년 된 집에 사셔야 하고 이사를 두 번 해야 해요.',
  chk:'시공사와 분담금이 아직 확실하지 않아요. 조합에 서면으로 받아 두세요.'},
 {t:'방 3개 일반 아파트 사서 바로 살기',rel:'apt3',need:v.buyA+acq(v.buyA),s:{stage:5,right:2,mom:9,time:10,risk:9},
  easy:'재건축을 기다리지 않고, 지금 살 만한 방 3개 아파트를 사서 바로 들어가는 방법이에요. 이사 한 번으로 끝나고 나중에 돈이 더 들 걱정이 없어요. 대신 새 아파트로 바뀌면서 값이 오르는 것은 기대하기 어려워요.',
  chk:'엘리베이터가 있는지, 병원·버스가 가까운지 꼭 확인하세요.'},
 {t:'넓은 구축 사서 고쳐서 살기 (두리하이츠 같은 집)',rel:'remodel',need:v.buyO+acq(v.buyO)+v.sup*v.ppy,s:{stage:5,right:2,mom:8,time:9,risk:7},
  easy:'오래됐지만 넓은 집을 싸게 사서 욕실·주방·창을 새로 고친 뒤 들어가는 방법이에요. 새집처럼 깨끗하게 살 수 있어요. 공사하는 한두 달은 다른 곳에 머물러야 해요.',
  chk:'배관과 창틀 상태에 따라 공사비가 늘 수 있어요. 견적은 세 곳 이상 받아 보세요.'},
 {t:'광명 소하동 빌라 방 3개 전세',rel:'soha_j',need:19057,s:{stage:5,right:2,mom:8,time:10,risk:6},
  easy:'광명 소하동에서 방 3개 빌라를 전세로 얻는 방법이에요. 돈이 많이 남고 바로 이사할 수 있어요. 집을 사는 것이 아니라서 값이 올라도 내 것이 되지 않아요.',
  chk:'전세 사기를 막으려면 전세보증보험에 들 수 있는 집인지 먼저 확인하세요. 전세 시세는 아직 확인이 더 필요해요.'},
 {t:'서면초 근처 빌라 사기 (소하동 기아 공장 쪽)',rel:'seomyeon',need:29000+acq(29000)+116,s:{stage:5,right:2,mom:6,time:10,risk:7},
  easy:'광명 소하동 아래쪽, 기아 공장과 서면초등학교 근처의 빌라를 사는 방법이에요. 광명에서 빌라 값이 싼 편이라 돈이 남아요. 다만 큰 전통시장은 가깝지 않고, 오래된 빌라가 많아 엘리베이터가 없는 집이 많아요.',
  chk:'엘리베이터 유무, 버스 정류장·병원까지 거리를 직접 확인하세요. 서면초 일대만의 시세는 따로 확인하지 못했어요.'},
 {t:'광명시장 근처 빌라 사기 (광명동)',rel:'gmsijang',need:36000+acq(36000)+144,s:{stage:5,right:2,mom:9,time:10,risk:6},
  easy:'광명의 큰 전통시장인 광명시장 근처 빌라를 사는 방법이에요. 부천시장 근처처럼 장 보기 편하고, 7호선 광명사거리역이 가까워요. 소하동보다 비싸서 남는 돈이 적어요.',
  chk:'광명동에는 재개발 구역이 많아요. 사려는 집이 구역 안이면 나중에 이사해야 할 수 있으니 시청에서 꼭 확인하세요.'},
 {t:'철산역 근처 빌라 사기 (철산동)',rel:'cheolsan',need:35000+acq(35000)+140,s:{stage:5,right:2,mom:8,time:10,risk:6},
  easy:'7호선 철산역 근처 빌라를 사는 방법이에요. 역과 시청 주변 상가가 가까워 다니기 편해요. 소하동보다 비싸서 남는 돈이 적고, 오래된 빌라가 많아 엘리베이터가 없는 집이 많아요.',
  chk:'철산동은 재건축·재개발이 많은 동네예요. 사려는 집이 정비구역 안인지 시청에서 확인하고, 엘리베이터 유무를 꼭 보세요.'},
 {t:'광명 소하동 LH 아파트 59㎡ 전세',rel:'lh_j',need:44728,s:{stage:5,right:2,mom:9,time:10,risk:8},
  easy:'LH가 지은 소하동 아파트를 전세로 얻는 방법이에요. 엘리베이터와 관리사무소가 있는 큰 단지라 생활이 편해요. 다만 집 판 돈보다 약 6천만원이 더 필요해요.',
  chk:'모자란 돈은 전세대출로 채울 수 있는지 은행에 물어보세요.'},
 {t:'광명 소하동 LH 국민임대',rel:'lh_r',need:6463,s:{stage:5,right:0,mom:8,time:3,risk:5},
  easy:'LH가 싸게 빌려주는 아파트에 사는 방법이에요. 보증금이 작고 월세도 낮아요. 다만 집이 없고 소득·재산이 기준보다 적어야 해서, 집 판 돈을 그대로 갖고 있으면 못 들어갈 수 있어요. 차례를 기다려야 할 수도 있어요.',
  chk:'총재산 3억 3,700만원 이하 등 조건이 있어요(2025-09 공고). LH 청약플러스에서 공고를 확인하세요.'}];
 R.forEach(r=>{r.left=cash-r.need;r.s.cash=cashScore(r.left);r.score=Math.round(CRIT.reduce((t,c)=>t+r.s[c[0]]*c[2]/10,0))});
 R.sort((x,y)=>y.score-x.score); renderMomPrompt(R,cash);
 el.innerHTML=R.map((r,i)=>`<div class="rk"><div class="rkh"><span class="rkn">${i+1}위</span><b>${esc(r.t)}</b><span class="rks">${r.score}점</span></div>
  <p class="rke">${esc(r.easy)}</p><p class="rkm">집 판 돈 기준: <b class="${r.left<0?'neg':'pos'}">${r.left<0?won(-r.left)+' 모자라요':won(r.left)+' 남아요'}</b></p>
  <div class="rkc">${CRIT.map(c=>`<div><small>${c[1]}</small><div class="pgb"><i style="width:${r.s[c[0]]*10}%"></i></div></div>`).join('')}</div>
  <p class="rkx">확인할 점: ${esc(r.chk)}</p><button type="button" class="rkb" data-rel="${i}">관련 매물·후기 보기 ▾</button><div class="rkl" id="rkl${i}" hidden>${relHTML(r.rel,v)}</div></div>`).join('');
 $('#crit').innerHTML=CRIT.map(c=>`<li>${c[1]} <b>${c[2]}점</b></li>`).join('');}
const GMAP=dong=>DG+'/map/'+['경기도','광명시',dong].map(encodeURIComponent).join('/');
function sbadges(dg,dgKind,nvq){return `<div class="rls">${dg?`<a class="sb dg" href="${dg}" target="_blank" rel="noopener">당근부동산<small>${dgKind}</small></a>`:''}${nvq?`<a class="sb nv" href="${NV(nvq)}" target="_blank" rel="noopener">네이버부동산<small>검색</small></a>`:''}</div>`}
const HG='https://hogangnono.com/apt/5xuff';
const OTH=`<div class="rl"><div class="rli"><b>다른 사이트에서 더 찾기</b><small>지도에서 부천·광명으로 옮겨 보세요</small></div><div class="rls"><a class="sb hg" href="https://hogangnono.com" target="_blank" rel="noopener">호갱노노<small>지도</small></a><a class="sb zb" href="https://www.zigbang.com/home/apt/map" target="_blank" rel="noopener">직방<small>지도</small></a><a class="sb db" href="https://www.dabangapp.com/map/onetwo" target="_blank" rel="noopener">다방<small>지도</small></a><a class="sb pp" href="https://www.peterpanz.com" target="_blank" rel="noopener">피터팬<small>바로가기</small></a></div></div>`;
const HGS=[['삼익 2동 1층 · 매매 2억 2,500','85B타입(62㎡) · 즉시입주 · 방2 화1 · 호갱노노 2027-01-02 확인',HG+'/0/0/item-catalog/6744344/0'],['삼익 5동 8층 · 매매 1억 7,000','55타입(51㎡) · 세입자 있음(2027년 2월 말 만기) · 호갱노노 2027-01-02 확인',HG+'/0/0/item-catalog/6744458/0'],['삼익 1동 6층 · 매매 1억 7,000','54타입(39㎡) · 세입자 있음 · 호갱노노 2027-01-02 확인',HG+'/0/0/item-catalog/6744015/0'],['삼익 2동 2층 · 매매 1억 6,000','54타입(39㎡) · 세입자 있음 · 호갱노노 2027-01-02 확인',HG+'/0/0/item-catalog/6744160/0'],['삼익 전체 매물 보기','3동(가로주택) 매물은 호갱노노 목록에 따로 없었어요 · 단지 전체 목록',HG+'/item-catalog']];
function hgRow(name,sub,url){return `<div class="rl"><div class="rli"><b>${esc(name)}</b><small>${esc(sub)}</small></div><div class="rls"><a class="sb hg" href="${url}" target="_blank" rel="noopener">호갱노노<small>매물</small></a></div></div>`}
function relRow(name,sub,dg,dgKind,nvq){return `<div class="rl"><div class="rli"><b>${esc(name)}</b><small>${sub}</small></div>${sbadges(dg,dgKind,nvq)}</div>`}
function relL(i){const x=LISTINGS[i];if(!x)return '';const dg=x.id?DG+'/articles/'+x.id:DG+'/complexes/'+x.cpx;return relRow(x.apt,won(x.price)+' · '+esc(x.py)+' · '+esc(x.dong),dg,x.id?'매물':'단지',x.dong.split(' ').pop()+' '+x.apt.replace(/ \(.*\)/,''))}
function relA(a){return relRow(a.n,won(a.p)+' · 전용 '+a.ex+'㎡ · '+esc(a.a)+(a.rooms===3?' · 방 3개 확인':''),a.link?DG+a.link:'','매물',a.a.split(' ').pop()+' '+a.n.replace(/\(.*\)/,''))}
function relArea(name,dong,nvq){return relRow(name,'이 동네 매물은 아래 버튼으로 바로 열어 보세요',GMAP(dong),'지도',nvq)}

const REV={
 dongsung:{t:'역곡 동성아파트 (1987년, 90세대)',pro:['온수역(1·7호선) 걸어서 약 10분, 역곡역 약 13~15분이라 서울 가기 좋아요','동곡초가 걸어서 3분이에요'],con:['엘리베이터가 없어요','앞 1호선 철로 정비 때 창이 오래돼서 소리가 많이 들려요','근처에 가게가 적고, 재건축 예정이라 관리가 느슨하다는 후기가 있어요'],src:'당근부동산 살아본 후기 5건 중 웹에 보이는 3건(2026-07~11)',url:'https://realty.daangn.com/complexes/15061083/reviews'},
 samik:{t:'송내동 삼익아파트 (1979년, 647세대)',pro:['부천역까지 단지 셔틀버스가 있고 중동역·부천역도 걸어갈 수 있어요','병원·약국·마트·주민센터·체육관이 가까워요','어르신이 많이 사셔서 조용하다는 평이 많아요','오래됐지만 녹물 걱정이 없고 관리가 잘된다는 평이 있어요'],con:['여름에 덥고 겨울에 추워서 창틀(샷시) 상태를 꼭 보라는 후기가 있어요','한파 때 베란다 배관이 얼 수 있어요','하수구 냄새, 엘리베이터가 멈춘 적이 있다는 후기가 있어요','밤에는 주차 자리가 부족해요','배관이 낡아 물이 샌다, 재건축 진행이 더디다는 후기가 있어요(당근 2026-07)'],src:'아파트위키 입주민 한줄평 정리(2026-11) · 당근부동산 살아본 후기 8건 중 웹에 보이는 3건',url:'https://apt.wiki/wiki/%EC%82%BC%EC%9D%B5'},
 lh5:{t:'광명소하휴먼시아5단지 (2009년, 731세대)',pro:['한내천 산책로가 바로 옆이라 걷기 좋아요','동 사이가 넓고 조용해요','이마트와 소하복지관(어르신 점심 제공)이 가까워요','버스 정류장이 많아요'],con:['금천구청역까지 걸어서 10~15분이에요','지하주차장이 동과 이어지지 않아 비·눈 오는 날 불편해요','일부 집은 결로와 층간소음 얘기가 있어요','관리사무소 응대가 아쉽다는 후기가 있어요(당근 2026-11)'],src:'자리톡 실거주 평점 4.3/5점(9건) · 아파트위키 정리 · 당근부동산 살아본 후기 20건 중 일부(2026-10~11, 두 건 모두 또 살고 싶어요)',url:'https://apt.wiki/wiki/%ED%9C%B4%EB%A8%BC%EC%8B%9C%EC%95%845%EB%8B%A8%EC%A7%80'},
 soha:{t:'광명 소하동 (동네 후기)',pro:['동네 평점 4.43/5점(134건), 광명시 5개 동 중 1위','공원 96점, 마트 93점, 치안 93점으로 높아요'],con:['대중교통 점수가 85점으로 가장 낮아요(지하철역이 멀어요)'],src:'자리톡 동네 후기(2026년 4분기)',url:''},
 cheolsan:{t:'광명 철산동 (동네 후기)',pro:['동네 평점 4.25/5점(164건)','대중교통 93점, 치안 90점, 공원 90점으로 높아요'],con:['마트 76점, 병원 79점으로 상대적으로 낮아요'],src:'자리톡 동네 후기(2026년 4분기)',url:''},
 gm:{t:'광명 광명동 (동네 후기)',pro:['동네 평점 4.17/5점(193건)'],con:['광명시 5개 동 중 평점이 가장 낮은 편이에요. 항목별 점수는 확인하지 못했어요'],src:'자리톡 동네 후기(2026년 4분기)',url:''}};
const REVK={dongsung:'dongsung',samik:'samik',apt3:null,remodel:null,soha_j:'soha',seomyeon:'soha',gmsijang:'gm',cheolsan:'cheolsan',lh_j:'lh5',lh_r:'soha'};
function revHTML(k){const r=REV[REVK[k]];if(!r)return '<div class="rv"><b>살아본 후기</b><p class="note">후기 없음 · 이 후보 단지들의 거주 후기는 찾지 못했어요.</p></div>';
 return `<div class="rv"><b>살아본 후기 · ${esc(r.t)}</b><div class="rvg"><div><span class="okc">좋은 점</span><ul>${r.pro.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul></div><div><span class="neg">아쉬운 점</span><ul>${r.con.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul></div></div><small class="src">출처: ${r.url?'<a href="'+r.url+'" target="_blank" rel="noopener">'+esc(r.src)+'</a>':esc(r.src)} · 여러 후기를 짧게 줄였어요</small></div>`}
function relHTML(k,v){let h='';
 if(k==='dongsung')h=relL(0);
 else if(k==='samik')h=relL(7)+relL(8)+HGS.map(x=>hgRow(x[0],x[1],x[2])).join('');
 else if(k==='apt3'){const bud=(+(($('#bud')||{}).value)||3.5)*10000;h=APTS.map(a=>Object.assign({f:fit(a,bud)},a)).filter(a=>!a.remodel).sort((x,y)=>y.f-x.f).slice(0,5).map(relA).join('')}
 else if(k==='remodel')h=APTS.filter(a=>a.remodel||(a.ex>=75&&a.p<=27000)).sort((x,y)=>(y.remodel?1:0)-(x.remodel?1:0)||x.p-y.p).map(relA).join('');
 else if(k==='soha_j')h=relArea('광명 소하동 빌라 전세','소하동','광명 소하동 빌라 전세');
 else if(k==='seomyeon')h=relArea('소하동 서면초 근처 빌라','소하동','광명 소하동 서면초 빌라');
 else if(k==='gmsijang')h=relArea('광명동 광명시장 근처 빌라','광명동','광명동 광명시장 빌라');
 else if(k==='cheolsan')h=relArea('철산동 철산역 근처 빌라','철산동','광명 철산동 빌라');
 else if(k==='lh_j')h=relRow('광명소하휴먼시아5단지','LH 분양 단지 · 전세 매물은 버튼으로 확인',GMAP('소하동'),'지도','광명소하휴먼시아5단지');
 else if(k==='lh_r')h=`<div class="rl"><div class="rli"><b>광명소하휴먼시아 4·6단지 국민임대</b><small>입주자 모집 공고는 LH 청약플러스에서 확인</small></div><div class="rls"><a class="sb lh" href="https://apply.lh.or.kr" target="_blank" rel="noopener">LH 청약플러스<small>공고</small></a></div></div>`;
 return (h||'<p class="note">관련 매물이 아직 없어요.</p>')+OTH+revHTML(k)+'<p class="note rln">‘당근부동산 매물’·‘호갱노노 매물’은 제가 직접 확인한 매물 페이지예요. 네이버부동산은 여기서 매물을 직접 읽지 못해 <b>검색 바로가기</b>로 연결해요. 두 곳에 모두 올라온 것이 확인되면 두 배지가 함께 붙어요.</p>'}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.rkb');if(!b)return;const l=$('#rkl'+b.dataset.rel);l.hidden=!l.hidden;b.textContent=l.hidden?'관련 매물·후기 보기 ▾':'관련 매물·후기 접기 ▴';b.closest('.rk').classList.toggle('open',!l.hidden)});

function renderMomPrompt(R,cash){const el=$('#momp');if(!el)return;const T=R.slice(0,5);
 const lines=T.map((r,i)=>`${i+1}위. ${r.t} (100점 중 ${r.score}점)
 - 쉬운 설명: ${r.easy}
 - 필요한 돈: 약 ${won(r.need)}. 집 판 돈에서 ${r.left<0?won(-r.left)+'이 모자라요':won(r.left)+'이 남아요'}.
 - 확인할 점: ${r.chk}`).join('\n\n');
 el.value=`너는 연세 있는 어머니께 집 문제를 말로 보고하는 다정한 비서야. 아래 [자료]만 가지고 어머니께 소리 내어 보고해 줘.

[말하는 방법]
- 천천히, 짧은 문장으로, 한 번에 한 가지씩 말해 줘.
- 어려운 말은 풀어서 말해 줘. 입주권은 "나중에 새 아파트를 받을 수 있는 권리", 분담금은 "새 아파트를 받을 때 더 내는 돈", 이주비 대출은 "공사 동안 이사할 돈을 빌려주는 것", 전세는 "큰 보증금을 맡기고 월세 없이 사는 것"이라고 말해 줘.
- 숫자는 "2억 5천만 원"처럼 읽기 쉽게 말해 줘.
- 먼저 지금 상황을 한 문장으로 말하고, 1위부터 5위까지 차례로 말한 뒤, 종합 의견으로 마무리해 줘. 전부 4분 안쪽으로.
- 끝에 "어느 쪽이 마음에 드세요?" 한 가지만 여쭤봐 줘.
- 어머니가 물으시면 [자료] 안에서만 답하고, 자료에 없는 건 "확인해서 다시 알려 드릴게요"라고 해 줘. 없는 사실을 지어내지 마.

[자료]
지금 상황: 지금 가진 집 두 채를 팔면, 중개수수료와 세금 등을 빼고 손에 쥐는 돈이 약 ${won(cash)}이에요. 이 돈으로 어머니가 사실 집을 고르려고 해요. 여러 방법을 재건축 진행, 조합원 권리, 남는 돈, 어머니 생활 편의, 새 집에 사는 시기, 나중에 돈이 더 들 위험으로 점수를 매겼어요.

${lines}

[종합 의견]
점수로는 "${T[0].t}"가 ${T[0].score}점으로 가장 앞서고, "${T[1].t}"가 ${T[1].score}점으로 뒤를 이어요. 재건축 입주권은 나중에 새 아파트를 받을 수 있지만, 기다리는 시간과 더 내는 돈이 아직 확실하지 않아요. 바로 사는 집이나 전세는 마음 편히 바로 사실 수 있지만, 집값이 오르는 기대는 적어요. 어머니께서 "지금 바로 편하게 사는 것"과 "시간이 걸려도 새 아파트를 받는 것" 중 어느 쪽을 더 원하시는지에 따라 고르시면 돼요.

[꼭 함께 말씀드릴 것]
이 점수와 금액은 참고용이에요. 세금은 세무사, 계약은 법무사, 조합 내용은 조합 사무실에 꼭 확인한 뒤에 정해요.`;}
document.addEventListener('click',e=>{if(!(e.target&&e.target.id==='mompcopy'))return;const t=$('#momp'),m=$('#mompmsg');const ok=()=>{m.textContent='복사했어요. AI 대화창에 붙여 넣으세요.'};
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t.value).then(ok,()=>{t.select();document.execCommand('copy');ok()})}else{t.select();document.execCommand('copy');ok()}});

})();
