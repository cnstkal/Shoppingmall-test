// X: 트위터 스타일 화면. 홈=타임라인(내 홍보글+가짜 글), 탐색=장르 트렌드, 알림=홍보 결과, 프로필=내 글. 로직은 xlib.js.
import {watch} from "./live.js";
import {DAY,GENRE,feed} from "./tweets.js";
import {ic} from "./icons.js";
import {xSync,xTick,xTrends,xState,xPost,TONES,LEVELS,dmRoster,dmThread,dmSend,dmFree,dmDecline} from "./xlib.js";
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),$=s=>document.querySelector(s),money=n=>Math.round(Number(n)||0).toLocaleString("ko-KR")+"원",esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const toast=m=>{const t=$("#jbToast");t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,2600)},gk=p=>String(p.genre||p.category||"").trim();
const XL='<svg width="26" height="26" viewBox="0 0 24 24" fill="#0f1419"><path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.2-8.3L2 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.3 4.7H5.5z"/></svg>';
const BM='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 4h12v17l-6-4-6 4z"/></svg>',SH='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5M5 12v8h14v-8"/></svg>',CK='<svg class="ck" width="17" height="17" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2l2.4 2 3.1-.3 1 3 2.7 1.6-.9 3 .9 3-2.7 1.6-1 3-3.1-.3-2.4 2-2.4-2-3.1.3-1-3L2.8 14l.9-3-.9-3 2.7-1.6 1-3 3.1.3z"/><path d="M8 12l3 3 5-6" fill="none" stroke="#fff" stroke-width="2"/></svg>';
let ps=[],tab="home",sub="추천",compose=false,typing=false,openDm=null,pick=null,selP="",txt="",selT="official",selL="post",fee="",seen=+localStorage.getItem("object_x_seen")||0;
const COL=["#1d9bf0","#7856ff","#f91880","#ff7a00","#00ba7c","#536471"];
const USERS=[["루","rxzcos"],["렙","desorry_"],["파프리카","mad_mangnani"],["밍구","mingu_01"],["도토리","dotori_pic"],["하늘","sky_haneul"],["코코아","cocoa_zip"],["모카","moca_ddi"],["유진","yujin_zz"],["지후","jihu0412"],["나리","nari_nari"],["태오","teo_here"],["소미","somi_note"],["두부","dubu_dubu"],["하루","haru_haru2"],["보리","bori_bori"],["은결","eungyeol_"],["다온","daon_log"],["별이","byeol_i"],["해든","haedn_"],["라온","raon_zip"],["미소","miso_smile"],["온유","onyu_01"],["세아","sea_sea"],["치즈","cheese_cat"],["마루","maru_ya"],["여름","yeoreum_"],["겨울","gyeoul_"],["오리","ori_quack"],["감자","gamja_pt"]];

const av=(n,c,s)=>'<span class="av" style="background:'+c+(s?";width:"+s+"px;height:"+s+"px;font-size:"+s*.4+"px":"")+'">'+esc(n[0])+'</span>';
const ago=t=>{const m=Math.max(1,Math.round((Date.now()-t)/6e4));return m<60?m+"분":m<1440?Math.floor(m/60)+"시간":Math.floor(m/1440)+"일"};
const num=n=>n>=1e4?(n/1e4).toFixed(1)+"만":n?String(n):"";
const acts=(c,l,r,on)=>'<div class="tw-a"><span>'+ic("chat",18)+num(c)+'</span><span class="rt">'+ic("repeat",18)+num(r)+'</span><span class="'+(on?"on":"")+'">'+ic("heart",18,on)+num(l)+'</span><span>'+BM+'</span><span>'+SH+'</span></div>';
const tag=t=>esc(t).replace(/#[^\s#]+/g,m=>"<em>"+m+"</em>");
function mine(X){return X.posts.map(x=>{const hot=x.res?Math.round(x.mult*100):0,likes=x.res?Math.round(X.followers*.04*x.mult*(1+LEVELS[x.level].b)):0;
 return'<div class="tw">'+av("O","#0f1419")+'<div class="tw-b"><div class="tw-n"><b>OBJECT</b>'+CK+'<span>@object_shop · '+ago(x.at||x.revealAt-36e5)+'</span></div><p class="tw-x">'+tag(x.text)+'</p><span class="cd">'+esc(x.pname)+' · '+TONES[x.tone].n+' · '+LEVELS[x.level].n+'</span>'+(x.res?'<div class="res"><b>'+esc(x.msg)+'</b><br>수요 ×'+x.mult+' · '+(Date.now()<x.until?Math.ceil((x.until-Date.now())/36e5)+"시간 남음":"종료")+' · 홍보비 '+money(x.cost)+'</div>':'<div class="res">반응 집계 중… '+Math.max(1,Math.ceil((x.revealAt-Date.now())/6e4))+'분 · 홍보비 '+money(x.cost)+'</div>')+acts(Math.round(likes/12),likes,Math.round(likes/4),x.res&&hot>100)+'</div></div>'}).join("")}
function fake(tr){const b=Math.floor(Date.now()/36e5),g=feed(b,tr.length+2,GENRE),d=feed(b+7,tr.length+8,DAY,400),mk=(u,j,m,text,lk)=>[m,'<div class="tw">'+av(u[0],COL[(j+b)%COL.length])+'<div class="tw-b"><div class="tw-n"><b>'+esc(u[0])+'</b><span>@'+u[1]+' · '+m+'분</span></div><p class="tw-x">'+tag(text)+'</p>'+acts(Math.round(lk/14),lk,Math.round(lk/5),false)+'</div></div>'];
 return [...tr.map((t,i)=>mk(USERS[(i*2+b)%USERS.length],i,(i*13+b)%58+2,g[i].replace("#G","#"+t.g),Math.round(t.v*620*(1+((i*7+b)%5)/4)))),...d.map((x,j)=>mk(USERS[(j*3+b+1)%USERS.length],j+3,(j*7+b)%55+3,x,(j*131+b*17)%380+3))]}
const nav=()=>tab==='dm'&&openDm?'':'<nav class="nav">'+[["home","home"],["search","search"],["bell","bell"],["dm","chat"]].map(([k,i])=>'<button data-nav="'+k+'" aria-label="'+k+'">'+ic(i,26)+(k==="bell"&&X0.posts.some(x=>x.res&&x.revealAt>seen)?"<i></i>":"")+'</button>').join("")+'</nav>';
let X0={posts:[],followers:0};
function head(){if(tab==="dm"){const i=dmRoster().find(x=>x.id===openDm);return'<header class="xh">'+(i?'<button data-dmback aria-label="뒤로">'+ic("back",24)+'</button>'+av(i.n,COL[+i.id.slice(1)%COL.length],34)+'<b>'+esc(i.n)+'</b>':'<b class="xh-t">메시지</b>')+'</header>'}
 const t=tab==="home"?["추천","최신"]:tab==="search"?["탐색","실시간 트렌드"]:null;
 return'<header class="xh">'+(tab==="search"?av("O","#0f1419")+'<div class="sb">'+ic("search",18)+'<input placeholder="검색" disabled></div>':av("O","#0f1419")+'<span class="logo">'+XL+'</span>')+'</header>'+(t?'<div class="tabs">'+t.map(l=>'<button data-sub="'+l+'" class="'+(sub===l?"on":"")+'"><span>'+l+'</span></button>').join("")+'</div>':"")}
function body(tr,X){X0=X;const mk=ps.filter(p=>p.type!=="kuji"&&p.type!=="gacha");
 if(tab==="home"){const f=fake(tr);return mine(X)+(sub==="추천"?f:f.sort((a,b)=>a[0]-b[0])).map(x=>x[1]).join("")}
 if(tab==="search")return tr.map((t,i)=>{const n=mk.filter(p=>gk(p)===t.g).length;return'<div class="tr"><div><small>'+(i+1)+' · 대한민국에서 트렌드 중</small><b>#'+esc(t.g)+'</b><small>게시물 '+Math.round(t.v*3200).toLocaleString("ko-KR")+'개 · 우리 상품 '+n+'개</small></div><span class="sp">'+(t.steady?ic("trend",16)+" 꾸준히":t.rise?ic("up",16)+" 상승":"")+'</span></div>'}).join("")||'<div class="empty">트렌드를 모으는 중이에요</div>';
 if(tab==="bell"){const r=X.posts.filter(x=>x.res);return'<div class="hd">알림</div>'+(r.map(x=>'<div class="nt"><span class="ni">'+ic(x.mult>=1?"heart":"warn",24,x.mult>=1)+'</span><div><b>'+esc(x.pname)+'</b> 홍보 결과<p>'+esc(x.msg)+' · 수요 ×'+x.mult+'</p><small>'+ago(x.revealAt)+' 전</small></div></div>').join("")||'<div class="empty">홍보글 반응이 모이면 여기에 알려드려요.</div>')}
 return dmBody(X)}

const pname=id=>(ps.find(p=>String(p.id)===String(id))||{}).name;
function dmBody(X){const R=dmRoster(),i=R.find(x=>x.id===openDm);if(openDm&&!i)openDm=null;
 if(!i)return !R.length?'<div class="empty">지금은 광고 문의를 받아줄 인플루언서가 없어요.<br>시간이 지나면 새로 올 거예요.</div>':R.map((f,n)=>{const t=dmThread(f),last=t.msgs[t.msgs.length-1];return'<div class="dm-r" data-dm="'+f.id+'">'+av(f.n,COL[+f.id.slice(1)%COL.length],48)+'<div><div class="tw-n"><b>'+esc(f.n)+'</b><span>@'+f.h+'</span></div><small>팔로워 '+num(f.f)+(t.status==="deal"?' · 계약 완료':t.status==="refused"?' · 거절됨':'')+'</small><p>'+esc(last[1])+'</p></div></div>'}).join("");
 const t=dmThread(i);return'<div class="dm-c">'+t.msgs.map(m=>'<div class="bb '+(m[0]==="m"?"me":"")+'">'+esc(m[1])+'</div>').join("")+(t.status==="deal"?'<div class="dm-n">계약이 성사됐어요. 홍보 결과는 알림에서 확인해요.</div>':t.status==="refused"?'<div class="dm-n">대화가 끝났어요. 24시간 뒤에 다시 연락할 수 있어요.</div>':"")+'</div>'}
function dmFoot(){const i=dmRoster().find(x=>x.id===openDm);if(!i)return"";const t=dmThread(i);if(t.status!=="open")return"";
 return'<div class="dmf">'+(t.free?"":'<div class="dmf-t"><span>남은 기회 '+t.tries+'번</span></div>')+'<button class="prow" data-pick="d"><span>홍보할 상품</span><b>'+esc(pname(selP)||"선택하세요")+'</b>'+ic("chev",16)+'</button>'+(t.free?'<div class="dmf-i"><button class="pbtn gh" data-dmno>거절하기</button><button class="pbtn" data-dmfree>무료로 협찬해주기</button></div>':'<div class="dmf-i"><input id="fee" type="number" inputmode="numeric" step="10000" placeholder="광고비 제안 (원)" value="'+esc(fee)+'"><button class="pbtn" data-dmsend>제안하기</button></div>')+'</div>'}
function sheet(){if(pick==="t"||pick==="l"){const T=pick==="t",E=T?Object.entries(TONES).map(([k,v])=>[k,v.n,""]):Object.entries(LEVELS).filter(([k])=>k!=="collab").map(([k,v])=>[k,v.n,v.cost?money(v.cost):"무료"]),cur=T?selT:selL;
  return'<div class="sh"><div class="sh-b" data-shx></div><div class="sh-p"><div class="sh-h"><b>'+(T?"글 성격":"홍보 방식")+'</b><button data-shx>'+ic("x",22)+'</button></div><div id="pl">'+E.map(([k,n,c])=>'<button class="pi'+(k===cur?" on":"")+'" data-opt="'+k+'"><span>'+n+'</span><small>'+c+'</small></button>').join("")+'</div></div></div>'}
 return'<div class="sh"><div class="sh-b" data-shx></div><div class="sh-p"><div class="sh-h"><b>상품 선택</b><button data-shx>'+ic("x",22)+'</button></div><div class="sb sh-s">'+ic("search",18)+'<input id="ps" placeholder="상품 이름 검색" autocomplete="off"></div><div id="pl">'+plist("")+'</div></div></div>'}
function plist(q){q=q.trim().toLowerCase();const r=ps.filter(p=>p.type!=="kuji"&&p.type!=="gacha"&&(!q||String(p.name).toLowerCase().includes(q))).slice(0,40);return r.map(p=>'<button class="pi'+(String(p.id)===String(selP)?" on":"")+'" data-sel="'+esc(p.id)+'"><span>'+esc(p.name)+'<small>재고 '+(Number(p.stock)||0)+'</small></span>'+(p.image?'<img src="'+esc(p.image)+'" alt="" loading="lazy">':'<i class="ph"></i>')+'</button>').join("")||'<div class="empty">검색 결과가 없어요</div>'}
function cp(mk){return'<div class="cp"><div class="cp-h"><button data-close>취소</button><button class="pbtn" data-post>게시하기</button></div><div class="cp-t">'+av("O","#0f1419")+'<textarea id="xX" maxlength="140" placeholder="무슨 일이 일어나고 있나요? (길고 정성스러울수록 유리)">'+esc(txt)+'</textarea></div><div class="cp-c" id="cnt">'+txt.length+' / 140</div><div class="cp-o"><button class="prow" data-pick="c"><span>홍보할 상품</span><b>'+esc(pname(selP)||"선택하세요")+'</b>'+ic("chev",16)+'</button><button class="prow" data-pick="t"><span>글 성격</span><b>'+TONES[selT].n+'</b>'+ic("chev",16)+'</button><button class="prow" data-pick="l"><span>홍보 방식</span><b>'+LEVELS[selL].n+' · '+(LEVELS[selL].cost?money(LEVELS[selL].cost):"무료")+'</b>'+ic("chev",16)+'</button></div></div>'}
function draw(){if(typing)return;if(!ps.some(p=>String(p.id)===String(selP)))selP="";const tr=xTrends(),X=xState(),mk=ps.filter(p=>p.type!=="kuji"&&p.type!=="gacha");
 if(tab==="bell"){seen=Date.now();localStorage.setItem("object_x_seen",seen)}
 $("#xa").innerHTML=head()+'<main class="xm'+(tab==="dm"&&openDm?" chat":"")+'">'+body(tr,X)+'</main>'+(tab==="dm"?dmFoot():"")+(tab==="home"?'<button class="fab" data-new aria-label="글쓰기">'+ic("plus",28)+'</button>':"")+nav()+(compose?cp(mk):"")+(pick?sheet():"")
 const m=$(".xm.chat");if(m)m.scrollTop=m.scrollHeight}
document.addEventListener("click",e=>{const g=s=>e.target.closest(s);let b;
 if(b=g("[data-nav]")){tab=b.dataset.nav;compose=false;return draw()}if(b=g("[data-sub]")){sub=b.dataset.sub;return draw()}
 if(g("[data-new]")){compose=true;return draw()}
 if(b=g("[data-dm]")){openDm=b.dataset.dm;fee="";return draw()}if(g("[data-dmback]")){openDm=null;return draw()}
 if(b=g("[data-pick]")){pick=b.dataset.pick;typing=false;return draw()}if(g("[data-shx]")){pick=null;typing=false;return draw()}
 if(b=g("[data-opt]")){if(pick==="t")selT=b.dataset.opt;else selL=b.dataset.opt;pick=null;typing=false;return draw()}
 if(b=g("[data-sel]")){selP=b.dataset.sel;pick=null;typing=false;return draw()}
 if(g("[data-dmfree]")){toast(dmFree(openDm,selP,ps));return draw()}if(g("[data-dmno]")){dmDecline(openDm);return draw()}
 if(g("[data-dmsend]")){fee=$("#fee").value;toast(dmSend(openDm,selP,fee,ps));typing=false;fee="";return draw()}if(g("[data-close]")){compose=false;typing=false;return draw()}
 if(g("[data-post]")){const m=xPost({pid:selP,tone:selT,level:selL,text:$("#xX").value},ps);toast(m);if(!/기다|골라|써 주|부족/.test(m)){compose=false;sub="최신";txt=""}typing=false;draw()}});
document.addEventListener("input",e=>{const t=e.target;if(t.id==="xX"){txt=t.value;$("#cnt").textContent=txt.length+" / 140"}if(t.id==="fee")fee=t.value;if(t.id==="ps")$("#pl").innerHTML=plist(t.value)});
document.addEventListener("change",e=>{if(e.target.id==="xT")selT=e.target.value;if(e.target.id==="xL")selL=e.target.value});
document.addEventListener("focusin",e=>{if(e.target.matches("textarea,input,select"))typing=true});document.addEventListener("focusout",()=>{typing=false});
watch("shoppingmall_products",r=>{ps=r;xSync(ps);draw()},e=>{toast("상품 불러오기 오류: "+(e.code||e.message));draw()});
setInterval(()=>{xTick(ps);draw()},8000);draw();
