// X: 트위터 스타일 화면. 홈=타임라인(내 홍보글+가짜 글), 탐색=장르 트렌드, 알림=홍보 결과, 프로필=내 글. 로직은 xlib.js.
import {watch} from "./live.js";
import {ic} from "./icons.js";
import {xSync,xTick,xTrends,xState,xPost,TONES,LEVELS} from "./xlib.js";
const $=s=>document.querySelector(s),money=n=>Math.round(Number(n)||0).toLocaleString("ko-KR")+"원",esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const toast=m=>{const t=$("#jbToast");t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,2600)},gk=p=>String(p.genre||p.category||"").trim();
const XL='<svg width="26" height="26" viewBox="0 0 24 24" fill="#0f1419"><path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.2-8.3L2 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.3 4.7H5.5z"/></svg>';
const BM='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 4h12v17l-6-4-6 4z"/></svg>',SH='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5M5 12v8h14v-8"/></svg>',CK='<svg class="ck" width="17" height="17" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2l2.4 2 3.1-.3 1 3 2.7 1.6-.9 3 .9 3-2.7 1.6-1 3-3.1-.3-2.4 2-2.4-2-3.1.3-1-3L2.8 14l.9-3-.9-3 2.7-1.6 1-3 3.1.3z"/><path d="M8 12l3 3 5-6" fill="none" stroke="#fff" stroke-width="2"/></svg>';
let ps=[],tab="home",sub="추천",compose=false,typing=false,seen=+localStorage.getItem("object_x_seen")||0;
const COL=["#1d9bf0","#7856ff","#f91880","#ff7a00","#00ba7c","#536471"];
const USERS=[["루","rxzcos"],["렙","desorry_"],["파프리카","mad_mangnani"],["밍구","mingu_01"],["도토리","dotori_pic"],["하늘","sky_haneul"],["코코아","cocoa_zip"],["모카","moca_ddi"]];
const TPL=["#G 굿즈 또 품절이래ㅠㅠ 어디서 사요","#G 신작 나오면 바로 지른다","#G 이거 요즘 진짜 핫하다","#G 팝업스토어 가고 싶다","#G 중고가 미쳤어 ㄷㄷ","오늘도 #G 보면서 버티는 중","#G 덕질하면 통장이 텅장 됨","#G 입문하려는데 뭐부터 사요?"];
const av=(n,c,s)=>'<span class="av" style="background:'+c+(s?";width:"+s+"px;height:"+s+"px;font-size:"+s*.4+"px":"")+'">'+esc(n[0])+'</span>';
const ago=t=>{const m=Math.max(1,Math.round((Date.now()-t)/6e4));return m<60?m+"분":m<1440?Math.floor(m/60)+"시간":Math.floor(m/1440)+"일"};
const num=n=>n>=1e4?(n/1e4).toFixed(1)+"만":n?String(n):"";
const acts=(c,l,r,on)=>'<div class="tw-a"><span>'+ic("chat",18)+num(c)+'</span><span class="rt">'+ic("repeat",18)+num(r)+'</span><span class="'+(on?"on":"")+'">'+ic("heart",18,on)+num(l)+'</span><span>'+BM+'</span><span>'+SH+'</span></div>';
const tag=t=>esc(t).replace(/#[^\s#]+/g,m=>"<em>"+m+"</em>");
function mine(X){return X.posts.map(x=>{const hot=x.res?Math.round(x.mult*100):0,likes=x.res?Math.round(X.followers*.04*x.mult*(1+LEVELS[x.level].b)):0;
 return'<div class="tw">'+av("O","#0f1419")+'<div class="tw-b"><div class="tw-n"><b>OBJECT</b>'+CK+'<span>@object_shop · '+ago(x.at||x.revealAt-36e5)+'</span></div><p class="tw-x">'+tag(x.text)+'</p><span class="cd">'+esc(x.pname)+' · '+TONES[x.tone].n+' · '+LEVELS[x.level].n+'</span>'+(x.res?'<div class="res"><b>'+esc(x.msg)+'</b><br>수요 ×'+x.mult+' · '+(Date.now()<x.until?Math.ceil((x.until-Date.now())/36e5)+"시간 남음":"종료")+' · 홍보비 '+money(x.cost)+'</div>':'<div class="res">반응 집계 중… '+Math.max(1,Math.ceil((x.revealAt-Date.now())/6e4))+'분 · 홍보비 '+money(x.cost)+'</div>')+acts(Math.round(likes/12),likes,Math.round(likes/4),x.res&&hot>100)+'</div></div>'}).join("")}
function fake(tr){const b=Math.floor(Date.now()/36e5);return tr.flatMap((t,i)=>[0,1].map(k=>{const u=USERS[(i*2+k+b)%USERS.length],lk=Math.round(t.v*(k?180:620)*(1+((i*7+k*3+b)%5)/4));return'<div class="tw">'+av(u[0],COL[(i+k+b)%COL.length])+'<div class="tw-b"><div class="tw-n"><b>'+esc(u[0])+'</b><span>@'+u[1]+' · '+((i*13+k*29+b)%58+2)+'분</span></div><p class="tw-x">'+tag(TPL[(i*2+k+b)%TPL.length].replace("#G","#"+t.g))+'</p>'+acts(Math.round(lk/14),lk,Math.round(lk/5),false)+'</div></div>'}))}
const nav=()=>'<nav class="nav">'+[["home","home"],["search","search"],["bell","bell"],["user","user"]].map(([k,i])=>'<button data-nav="'+k+'" aria-label="'+k+'">'+ic(i,26)+(k==="bell"&&X0.posts.some(x=>x.res&&x.revealAt>seen)?"<i></i>":"")+'</button>').join("")+'</nav>';
let X0={posts:[],followers:0};
function head(){const t=tab==="home"?["추천","내 홍보글"]:tab==="search"?["탐색","실시간 트렌드"]:null;
 return'<header class="xh">'+(tab==="search"?av("O","#0f1419")+'<div class="sb">'+ic("search",18)+'<input placeholder="검색" disabled></div>':av("O","#0f1419")+'<span class="logo">'+XL+'</span>')+'</header>'+(t?'<div class="tabs">'+t.map(l=>'<button data-sub="'+l+'" class="'+(sub===l?"on":"")+'"><span>'+l+'</span></button>').join("")+'</div>':"")}
function body(tr,X){X0=X;const mk=ps.filter(p=>p.type!=="kuji"&&p.type!=="gacha");
 if(tab==="home")return sub==="추천"?mine(X)+fake(tr).join(""):(mine(X)||'<div class="empty">아직 올린 글이 없어요.<br>아래 버튼을 눌러 상품을 홍보해 보세요.</div>');
 if(tab==="search")return tr.map((t,i)=>{const n=mk.filter(p=>gk(p)===t.g).length;return'<div class="tr"><div><small>'+(i+1)+' · 대한민국에서 트렌드 중</small><b>#'+esc(t.g)+'</b><small>게시물 '+Math.round(t.v*3200).toLocaleString("ko-KR")+'개 · 우리 상품 '+n+'개</small></div><span class="sp">'+(t.steady?ic("trend",16)+" 꾸준히":t.rise?ic("up",16)+" 상승":"")+'</span></div>'}).join("")||'<div class="empty">트렌드를 모으는 중이에요</div>';
 if(tab==="bell"){const r=X.posts.filter(x=>x.res);return'<div class="hd">알림</div>'+(r.map(x=>'<div class="nt"><span class="ni">'+ic(x.mult>=1?"heart":"warn",24,x.mult>=1)+'</span><div><b>'+esc(x.pname)+'</b> 홍보 결과<p>'+esc(x.msg)+' · 수요 ×'+x.mult+'</p><small>'+ago(x.revealAt)+' 전</small></div></div>').join("")||'<div class="empty">홍보글 반응이 모이면 여기에 알려드려요.</div>')}
 return'<div class="pf">'+av("O","#0f1419",68)+'<h2>OBJECT '+CK+'</h2><small>@object_shop</small><p><span><b>'+X.followers.toLocaleString("ko-KR")+'</b> 팔로워</span><span><b>'+X.posts.length+'</b> 게시물</span></p></div>'+(mine(X)||'<div class="empty">아직 올린 글이 없어요</div>')}
function cp(mk){return'<div class="cp"><div class="cp-h"><button data-close>취소</button><button class="pbtn" data-post>게시하기</button></div><div class="cp-t">'+av("O","#0f1419")+'<textarea id="xX" maxlength="140" placeholder="무슨 일이 일어나고 있나요? (길고 정성스러울수록 유리)"></textarea></div><div class="cp-c" id="cnt">0 / 140</div><div class="cp-o"><label>홍보할 상품<select id="xP">'+mk.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+' (재고 '+(Number(p.stock)||0)+')</option>').join("")+'</select></label><label>글 성격<select id="xT">'+Object.entries(TONES).map(([k,v])=>'<option value="'+k+'">'+v.n+'</option>').join("")+'</select></label><label>홍보 방식<select id="xL">'+Object.entries(LEVELS).map(([k,v])=>'<option value="'+k+'">'+v.n+' · '+money(v.cost)+'</option>').join("")+'</select></label></div></div>'}
function draw(){if(typing)return;const tr=xTrends(),X=xState(),mk=ps.filter(p=>p.type!=="kuji"&&p.type!=="gacha");
 if(tab==="bell"){seen=Date.now();localStorage.setItem("object_x_seen",seen)}
 $("#xa").innerHTML=head()+'<main class="xm">'+body(tr,X)+'</main>'+(tab==="home"?'<button class="fab" data-new aria-label="글쓰기">'+ic("plus",28)+'</button>':"")+nav()+(compose?cp(mk):"")}
document.addEventListener("click",e=>{const g=s=>e.target.closest(s);let b;
 if(b=g("[data-nav]")){tab=b.dataset.nav;compose=false;return draw()}if(b=g("[data-sub]")){sub=b.dataset.sub;return draw()}
 if(g("[data-new]")){compose=true;return draw()}if(g("[data-close]")){compose=false;typing=false;return draw()}
 if(g("[data-post]")){const m=xPost({pid:$("#xP").value,tone:$("#xT").value,level:$("#xL").value,text:$("#xX").value},ps);toast(m);if(!/기다|골라|써 주|부족/.test(m)){compose=false;sub="내 홍보글"}typing=false;draw()}});
document.addEventListener("input",e=>{if(e.target.id==="xX")$("#cnt").textContent=e.target.value.length+" / 140"});
document.addEventListener("focusin",e=>{if(e.target.matches("textarea,input,select"))typing=true});document.addEventListener("focusout",()=>{typing=false});
watch("shoppingmall_products",r=>{ps=r;xSync(ps);draw()},e=>{toast("상품 불러오기 오류: "+(e.code||e.message));draw()});
setInterval(()=>{xTick(ps);draw()},8000);draw();
