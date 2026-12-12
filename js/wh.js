import {watch} from "./live.js";
import {ic} from "./icons.js";
import {whState,whTick,usage,cap,rent,whExpand,whCands,moveCost,whMove,whAcceptHike,EXPAND} from "./whlib.js";
const $=s=>document.querySelector(s),money=n=>Math.round(Number(n)||0).toLocaleString("ko-KR")+"원",esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const toast=m=>{const t=$("#jbToast");t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,2400)},day=t=>new Date(t).toLocaleDateString("ko-KR");
let ps=[],cands=null;
function draw(){const W=whState(),u=usage(ps),c=cap(),p=Math.min(100,Math.round(u/c*100)),n=W.notice,over=Math.max(0,u-c);
 const top=[...ps].map(x=>[x.name,usage([x])]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,5);
 $("#jbBody").innerHTML=(n?'<section class="jb-card" style="border:1px solid #e5484d"><h3 style="color:#e5484d">'+ic("warn",18)+' '+(n.type==="hike"?"월세 인상 통보":"재개발 이전 통보")+'</h3><p style="margin:0">'+esc(n.why)+(n.type==="hike"?' · 새 평당 월세 '+money(n.rate):'')+'<br><small>기한 '+day(n.until)+(n.type==="hike"?" (넘기면 자동 적용)":" (넘기면 강제 이전: 운송비 1.5배 + 재고 3% 파손)")+'</small></p>'+(n.type==="hike"?'<button class="jb-btn" data-act="hike">인상 수락</button>':"")+'</section>':"")
 +'<section class="jb-card"><h3>'+esc(W.loc.name)+'</h3><div class="pp-grid"><div><small>면적</small><b>'+W.loc.pyeong+'평</b></div><div><small>월세</small><b>'+money(rent())+'</b></div><div><small>보증금</small><b>'+money(W.deposit)+'</b></div><div><small>평당 월세</small><b>'+money(W.loc.rate)+'</b></div></div>'
 +'<p style="margin:12px 0 0">보관 '+u+' / '+c+'개 ('+p+'%)</p><div class="pp-bar"><i style="width:'+p+'%;background:'+(over?"#d33":"")+'"></i></div>'+(over?'<small style="color:#d33">'+over+'개 초과! 월세 때 개당 1,500원 보관료가 붙어요.</small>':'<small style="color:#888">남은 자리 '+(c-u)+'개</small>')
 +'<button class="jb-btn" data-act="expand">+'+EXPAND.py+'평 확장 (공사 '+money(EXPAND.build)+' + 보증금 '+money(EXPAND.dep)+')</button></section>'
 +'<section class="jb-card"><h3>창고 이전</h3>'+(cands?cands.map((x,i)=>'<div class="jb-row"><span><b>'+esc(x.name)+'</b><small>'+x.pyeong+'평 · 월세 '+money(x.pyeong*x.rate)+' · '+x.km+'km<br>운송비 '+money(moveCost(x,ps))+' + 보증금 '+money(x.pyeong*4e5)+'</small></span><button class="jb-btn sm" data-mv="'+i+'">이전</button></div>').join(""):'<p class="jb-empty">더 싼 곳이 있을지도 몰라요</p><button class="jb-btn gray" data-act="find">이전할 곳 알아보기</button>')+'</section>'
 +'<section class="jb-card"><h3>많이 쌓인 재고</h3>'+(top.map(x=>'<div class="jb-row"><span>'+esc(x[0])+'</span><b>'+x[1]+'개</b></div>').join("")||'<p class="jb-empty">재고가 없어요</p>')+'</section>'
 +(W.log.length?'<section class="jb-card"><h3>기록</h3>'+W.log.slice(0,8).map(l=>'<div class="jb-row"><small>'+day(l.at)+' · '+esc(l.t)+'</small></div>').join("")+'</section>':"")}
document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;try{if(b.dataset.act==="expand")toast(whExpand());else if(b.dataset.act==="hike")toast(whAcceptHike());else if(b.dataset.act==="find")cands=whCands();else if(b.dataset.mv){toast(whMove(cands[+b.dataset.mv],ps));cands=null}}catch(x){toast("오류: "+(x.code||x.message))}draw()});
watch("shoppingmall_products",r=>{ps=r;whTick(ps);draw()},e=>{toast("상품 불러오기 오류: "+(e.code||e.message));draw()});draw();
