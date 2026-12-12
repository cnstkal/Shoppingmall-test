// 세무회계: 부가세·종합소득세를 직접 신고하거나 세무사에게 맡긴다.
import {watch} from "./live.js";
import {taxItems,taxDue,taxPay,taxTick,acctState,acctCands,acctHire,acctFire,taxInstall} from "./taxlib.js";
const $=s=>document.querySelector(s),money=n=>Math.round(Number(n)||0).toLocaleString("ko-KR")+"원",esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const toast=m=>{const t=$("#jbToast");t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,2200)},day=t=>new Date(t).toLocaleDateString("ko-KR");
let orders=[],cands=null;taxInstall();
function draw(){const a=acctState(),items=taxItems(orders).sort((x,y)=>y.due-x.due);
 $("#jbBody").innerHTML='<section class="jb-card"><h3>세무사</h3>'+(a.acct?'<div class="jb-row"><span><b>'+esc(a.acct.name)+'</b><small>실력 '+a.acct.skill+' · 월 '+money(a.acct.fee)+' · 기한 7일 전 자동 신고, 세금 약 '+(a.acct.skill*.08).toFixed(1)+'% 절감</small></span><button class="jb-btn sm gray" data-fire>해임</button></div>'
  :(cands?cands.map((c,i)=>'<div class="jb-row"><span><b>'+esc(c.name)+'</b> · '+c.tier+'<small>실력 '+c.skill+' · 월 '+money(c.fee)+'</small></span><button class="jb-btn sm" data-hire="'+i+'">선임</button></div>').join(""):'<p class="jb-empty">없으면 직접 신고해야 해요. 늦으면 가산세 20%!</p><button class="jb-btn" data-find>세무사 구하기</button>'))+'</section>'
 +'<section class="jb-card"><h3>신고·납부 내역</h3>'+(items.length?items.map(i=>'<div class="jb-row"><span><b>'+i.kind+' · '+i.label+'</b><small>매출 '+money(i.sales)+' · 매입 '+money(i.purchases)+(i.expenses!=null?' · 경비 '+money(i.expenses):'')+'<br>기한 '+day(i.due)+(i.open?' (기간 진행 중)':'')+'</small></span><span style="text-align:right">'
  +(i.paid?'<small>납부 '+money(i.paid.amount+(i.paid.pen||0))+'</small>':i.open?'<small>예상 '+money(taxDue(i))+'</small>':'<b'+(i.late?' style="color:#e5484d"':'')+'>'+money(taxDue(i))+'</b><br><button class="jb-btn sm" data-pay="'+i.id+'">'+(i.late?'늦은 납부':'납부')+'</button>')+'</span></div>').join(""):'<p class="jb-empty">아직 신고할 세금이 없어요</p>')+'</section>'
 +(a.log.length?'<section class="jb-card"><h3>기록</h3>'+a.log.slice(0,8).map(l=>'<div class="jb-row"><small>'+esc(l.t)+'</small></div>').join("")+'</section>':"")}
$("#jbBody").onclick=e=>{const b=e.target.closest("button");if(!b)return;
 if(b.dataset.find!==undefined){cands=acctCands()}else if(b.dataset.hire){toast(acctHire(cands[+b.dataset.hire]));cands=null}else if(b.dataset.fire!==undefined)toast(acctFire());else if(b.dataset.pay)toast(taxPay(b.dataset.pay,orders));draw()};
watch("shoppingmall_orders",r=>{orders=r;taxTick(orders);draw()},e=>{toast("주문 불러오기 오류: "+(e.code||e.message));draw()});draw();
