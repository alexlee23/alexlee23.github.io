(function(){
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const won=m=>{m=Math.round(m);const s=m<0?'-':'';m=Math.abs(m);const e=Math.floor(m/10000),r=m%10000;return s+(e?e+'억'+(r?' '+r.toLocaleString()+'만':''):r.toLocaleString()+'만')+'원'};
const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const NV=q=>'https://m.land.naver.com/search/result/'+encodeURIComponent(q);
const dgPath=a=>{const w=a.replace(/^부천 /,'').split(' ');let sd='경기도',sg,dg;if(a.startsWith('인천')){sd='인천광역시';sg=w[1];dg=w[2]}else if(a.startsWith('서울')){sd='서울특별시';sg=w[1];dg=w[2]}else{sg='부천시 '+w[0];dg=w[1]}return DG+'/map/'+[sd,sg].concat(dg?[dg]:[]).map(encodeURIComponent).join('/')};
const go2=(q,a,cpx)=>`<span class="go2"><a class="nv" href="${NV(q)}" target="_blank" rel="noopener">네이버부동산</a><a class="dg" href="${cpx?DG+'/complexes/'+cpx:dgPath(a)}" target="_blank" rel="noopener">당근부동산</a></span>`;
const STG=['후보지','구역지정·추진위','조합설립','사업시행인가','관리처분인가','착공·이주'];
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
  const steps=['정비사업 단지 '+PROJECTS.length+'곳 확인','매물 1,157건 설명 읽기','조합원 문구 찾기','시세·시나리오 계산'];let p=0;
  const t=setInterval(()=>{p+=4;bar.style.width=p+'%';tx.textContent=p+'%';$('#pmsg').textContent=steps[Math.min(3,Math.floor(p/26))];
    if(p>=100){clearInterval(t);b.disabled=false;b.textContent='다시 분석하기';renderAll();$('#out').hidden=false;$('#out').scrollIntoView({behavior:'smooth'})}},45);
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
function renderListings(){
  const f=$('#lvf .on').dataset.v;
  const so=$('#lsort').value;const L=LISTINGS.filter(x=>f==='all'||x.lv===f).map(x=>Object.assign({_k:'L'+LISTINGS.indexOf(x),_t:x.apt},x)).sort((a,b)=>so==='p'?a.price-b.price:so==='a'?pyNum(b.py)-pyNum(a.py):a.lv.localeCompare(b.lv));window.__LS=L;
  $('#lst').innerHTML=L.map(x=>{const[lb,tn]=LV[x.lv];const url=x.id?DG+'/articles/'+x.id:DG+'/complexes/'+x.cpx;
   return `<article class="acard"><div class="ahead"><label class="pick"><input type="checkbox" data-k="${x._k}" ${window.__off&&__off[x._k]?'':'checked'}> 비교</label><span>당근부동산 ${x.id?'매물번호 '+x.id:'삼익 단지 페이지'}</span><span class="badge ${tn}">${lb}</span></div>
   <table class="atbl"><tr><th>소재지</th><td>${esc(x.dong)}</td><th>물건 종류</th><td>${esc(x.type)}</td></tr>
   <tr><th>단지</th><td>${esc(x.apt)}</td><th>면적</th><td>${esc(x.py)}</td></tr>
   <tr><th>매매가</th><td class="pr">${won(x.price)}</td><th>확인일</th><td>${BASE_DATE}</td></tr>
   <tr><th>정비사업</th><td colspan="3">${esc(x.proj)}</td></tr>
   <tr><th>매물 설명</th><td colspan="3" class="q">“${esc(x.quote)}”</td></tr>
   <tr><th>메모</th><td colspan="3">${esc(x.note)}</td></tr></table>
   <a class="pbtn" href="${url}" target="_blank" rel="noopener">원문과 사진 보기</a> ${go2((x.dong.split(' ').pop())+' '+x.apt.replace(/ \(.*\)/,''),x.dong,x.cpx)}</article>`}).join('')||'<p class="note">조건에 맞는 매물이 없어요.</p>';
  $$('#lst .pick input').forEach(c=>c.onchange=()=>{window.__off=window.__off||{};__off[c.dataset.k]=!c.checked;lcmp()});lcmp();
}
function lcmp(){const off=window.__off||{};cmpTable($('#lcmp'),(window.__LS||[]).filter(x=>!off[x._k]),[
 ['구분',x=>'<span class="badge '+LV[x.lv][1]+'">'+LV[x.lv][0]+'</span>'],['매매가',x=>'<b class="neg">'+won(x.price)+'</b>'],['면적',x=>esc(x.py)],['물건 종류',x=>esc(x.type)],['소재지',x=>esc(x.dong)],
 ['정비사업',x=>'<small>'+esc(x.proj)+'</small>'],['설명 핵심',x=>'<small>'+esc(x.quote)+'</small>'],['확인일',()=>BASE_DATE],
 ['바로 보기',x=>'<a class="pbtn sm" href="'+(x.id?DG+'/articles/'+x.id:DG+'/complexes/'+x.cpx)+'" target="_blank" rel="noopener">원문·사진</a><br>'+go2(x.dong.split(' ').pop()+' '+x.apt.replace(/ \(.*\)/,''),x.dong,x.cpx)]],'매물 비교표')}
$('#lsort').addEventListener('change',renderListings);

$$('#lvf button').forEach(b=>b.onclick=()=>{$$('#lvf button').forEach(x=>x.classList.remove('on'));b.classList.add('on');renderListings()});

/* ---------- 정비사업 단지 목록 ---------- */
function renderProjects(){
  const rg=$('#pr').value,st=+$('#ps').value;
  const P=PROJECTS.filter(p=>(rg==='all'||p[1].startsWith(rg))&&p[3]>=st);
  $('#pcnt').textContent=P.length+'곳';
  $('#ptb').innerHTML=P.map(p=>`<tr${p[6]?' class="me"':''}><td class="l"><b>${esc(p[0])}</b>${p[6]?' <span class="badge">기준 단지</span>':''}</td><td class="l">${esc(p[1])}</td><td>${esc(p[2])}</td><td><span class="stg s${p[3]}">${STG[p[3]]}</span></td><td>${esc(p[4]||'-')}</td><td class="l"><small>${esc(p[5]||'')}</small></td><td>${go2(p[1].split(' ').pop()+' '+p[0].replace(/\s*\(.*\)/,''),p[1],p[6]?'15045106':'')}</td></tr>`).join('');
}
['#pr','#ps'].forEach(s=>$(s).addEventListener('change',renderProjects));

/* ---------- 시나리오 ---------- */
const KEYS=['sa','sb','sfee','stax','sdebt','buyR','contrib','rentDep','rentMon','jeonse','buyA','buyO','sup','ppy'];
const DEF={sa:19000,sb:19000,sfee:160,stax:0,sdebt:0,buyR:25000,contrib:20000,rentDep:1000,rentMon:48,jeonse:4000,buyA:33500,buyO:25000,sup:30,ppy:225};
function vals(){const v={};KEYS.forEach(k=>{const e=$('#'+k);v[k]=e?(+e.value||0):DEF[k]});return v}
function loadS(){let s={};try{s=JSON.parse(localStorage.getItem('samik3')||'{}')}catch(e){}KEYS.forEach(k=>{const e=$('#'+k);if(e)e.value=s[k]!=null?s[k]:DEF[k]})}
function renderScen(){
  const v=vals();localStorage.setItem('samik3',JSON.stringify(v));
  const cash=v.sa+v.sb-v.sfee-v.stax-v.sdebt;const acq=p=>p*0.011+100; // 6억 이하 1주택 1.1% + 등기·법무 약 100만 가정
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
    plan:['아래 “방 3개 아파트 조회”에서 예산 맞는 곳 고르기','엘리베이터·계단 유무를 꼭 확인(어머니 동선)','관리비·주차는 매물에서 확인']},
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
$('#sreset').onclick=()=>{localStorage.removeItem('samik3');loadS();renderScen()};

/* ---------- 방 3개 아파트 조회 ---------- */
function fit(a,bud){
  const sp=a.p<=bud?100:Math.max(0,100-(a.p-bud)/bud*300);
  let sz=a.ex>=84?100:a.ex>=75?90:a.ex>=59?75:45;if(a.rooms===3)sz=Math.min(100,sz+15);
  const sd=Math.max(0,100-a.d*12);
  const sa=!a.yr?60:a.yr>=2010?100:a.yr>=2000?75:a.yr>=1990?55:40;
  return Math.max(1,Math.min(100,Math.round(sp*.45+sz*.25+sd*.15+sa*.15)));
}
function renderApts(){
  const bud=(+$('#bud').value||0)*10000,min=+$('#minex').value;
  const so=$('#asort').value;const A=APTS.filter(a=>a.ex>=min||a.rooms===3).map(a=>Object.assign({f:fit(a,bud),_k:a.n+a.a,_t:a.n},a)).sort((x,y)=>so==='p'?x.p-y.p:so==='a'?y.ex-x.ex:y.f-x.f);window.__AS=A;
  $('#acnt').textContent=A.length+'곳';
  $('#alist').innerHTML=A.map(a=>`<div class="arow"><div class="ainfo"><label class="pick"><input type="checkbox" data-k="${esc(a._k)}" ${window.__aoff&&__aoff[a._k]?'':'checked'}> 비교</label> <b>${esc(a.n)}</b> <small>${esc(a.a)}</small>${a.remodel?' <span class="badge warn">리모델링 후보</span>':''}${a.re?' <span class="badge">'+esc(a.re)+'</span>':''}
   <div class="meta2">전용 ${a.ex}㎡ · ${won(a.p)} (${esc(a.k)}) · 방 ${a.rooms===3?'3개 확인':'미확인'} · ${a.yr?a.yr+'년':'연식 미확인'} · 삼익 3동에서 약 ${a.d}km${a.mf?' · 관리비 '+esc(a.mf):''}</div>
   <div style="margin-top:6px">${go2(a.a.split(' ').pop()+' '+a.n.replace(/\(.*\)/,''),a.a)}</div><small class="src">출처: ${esc(a.src)}${a.link?' · <a href="'+DG+a.link+'" target="_blank" rel="noopener">매물 보기</a>':''}</small></div>
   <div class="fit"><div class="fbar"><i style="width:${a.f}%;background:${a.f>=75?'var(--green)':a.f>=50?'var(--blue)':'#b45309'}"></i></div><b>${a.f}%</b></div></div>`).join('');
  $$('#alist .pick input').forEach(c=>c.onchange=()=>{window.__aoff=window.__aoff||{};__aoff[c.dataset.k]=!c.checked;acmp()});acmp();
}
function acmp(){const off=window.__aoff||{};cmpTable($('#acmp'),(window.__AS||[]).filter(a=>!off[a._k]),[
 ['적합도',a=>'<b style="color:'+(a.f>=75?'var(--green)':a.f>=50?'var(--blue)':'#b45309')+'">'+a.f+'%</b>'],['가격',a=>'<b class="neg">'+won(a.p)+'</b>'],['가격 기준',a=>'<small>'+esc(a.k)+'</small>'],
 ['전용면적',a=>a.ex+'㎡ ('+py(a.ex)+')'],['방 수',a=>a.rooms===3?'3개 확인':'미확인'],['연식',a=>a.yr?a.yr+'년':'미확인'],['위치',a=>esc(a.a)],['삼익 3동까지',a=>'약 '+a.d+'km'],
 ['관리비',a=>esc(a.mf||'미확인')],['주차',a=>esc(a.pk||'미확인')],['정비사업',a=>a.re?'<small>'+esc(a.re)+'</small>':'-'],['리모델링 후보',a=>a.remodel?'예':'-'],['출처',a=>'<small>'+esc(a.src)+'</small>'],
 ['바로 보기',a=>(a.link?'<a class="pbtn sm" href="'+DG+a.link+'" target="_blank" rel="noopener">매물</a><br>':'')+go2(a.a.split(' ').pop()+' '+a.n.replace(/\(.*\)/,''),a.a)]],'아파트 비교표')}
$('#asort').addEventListener('change',renderApts);

$('#agoBtn').onclick=()=>{renderApts();$('#alist').scrollIntoView({behavior:'smooth',block:'start'})};
['#bud','#minex'].forEach(s=>$(s).addEventListener('change',renderApts));

/* ---------- 고정 정보 ---------- */
$('#tfacts').innerHTML=TARGET.facts.map(f=>`<tr><th class="l">${f[0]}</th><td class="l">${esc(f[1])}</td><td><span class="dot ${f[2]}"></span></td><td class="l"><small>${esc(f[3])}</small></td></tr>`).join('');
$('#chk').innerHTML=CHECKS.map(c=>`<tr><td class="l">${esc(c[0])}</td><td class="l">${esc(c[1])}</td><td><span class="dot ${c[2]}"></span></td></tr>`).join('');
loadS();
})();
