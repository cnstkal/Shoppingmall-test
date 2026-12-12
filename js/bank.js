// 은행: 사업자 통장 잔액·입출금·거래처 송금·대출·계좌별 잔액. 장부는 관리자 현금 패널과 같은 localStorage 장부를 쓴다.
import {watch} from "./live.js";
const LK="object_cash_ledger_v1",BK="object_bank_v1",SUP=["한빛 도매","바다 물류","그린 팩토리","유니 소싱","달빛 공방"];
const $=s=>document.querySelector(s),money=n=>Math.round(Number(n)||0).toLocaleString("ko-KR")+"원",esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const toast=m=>{const t=$("#jbToast");t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,2400)};
const TYPE={sale:"판매",purchase:"매입",interest:"이자",borrow:"대출",repay:"상환",manual:"직접 기록",loss:"손실",expense:"지출"};
const rd=()=>{try{const v=JSON.parse(localStorage.getItem(LK)||"null");return{settings:v?.settings||null,entries:v?.entries||{}}}catch{return{settings:null,entries:{}}}};
const wr=v=>{localStorage.setItem(LK,JSON.stringify(v));localStorage.removeItem("object_cash_cache")};
const rb=()=>{try{return{reserve:0,taxres:0,...JSON.parse(localStorage.getItem(BK)||"{}")}}catch{return{reserve:0,taxres:0}}};
function settings(){const v=rd();if(!v.settings){const now=Date.now();v.settings={startCash:-5000000,startAt:now,loan:2000000,rate:12,monthlyDue:100000,loanStartedAt:now,loanConfigured:true,lastAccrual:now};v.entries.initial_loan={type:"borrow",amount:2000000,at:now,note:"초기 대출 설정"};wr(v)}return v}
const add=(v,e)=>{v.entries["e_"+Date.now()+"_"+Math.random().toString(36).slice(2,7)]={...e,at:Date.now()}};
function margin(o){const rev=Math.max(0,Number(o.subtotal||0)-Number(o.discount||0));let c=0;for(const it of o.items||[])if(it.kind!=="gachaPrize")c+=Number(it.cost||0)*Number(it.qty||1);return Math.round(rev-c-Math.max(0,Number(o.total||0))*.034-3100)}
const okO=o=>o.status!=="결제 실패"&&o.paymentStatus!=="가상 결제 실패"&&!String(o.status||"").includes("취소");
let orders=[],tab="all";
function calc(){const v=settings(),s=v.settings,es=Object.entries(v.entries).map(([id,e])=>({id,...e})).sort((a,b)=>b.at-a.at);
 const sales=orders.filter(o=>Number(o.createdAt||0)>=s.startAt&&okO(o)).reduce((t,o)=>t+margin(o),0),total=Number(s.startCash)+sales+es.reduce((t,e)=>t+Number(e.amount||0),0),b=rb();
 const rev=orders.filter(okO).reduce((t,o)=>t+Number(o.total||0),0),limit=Math.max(0,Math.round((rev*.3+3e6)/1e5)*1e5);
 return{v,s,es,sales,total,b,main:total-b.reserve-b.taxres,limit}}
function draw(){const {s,es,sales,total,b,main,limit}=calc(),room=Math.max(0,limit-s.loan),list=es.filter(e=>tab==="all"||(tab==="in"?e.amount>0:e.amount<0)).slice(0,30);
 $("#jbBody").innerHTML='<section class="jb-card"><small>사업자 통장 (총 현금 '+money(total)+')</small><div class="pp-big" style="color:'+(main<0?"#d33":"#4b2a99")+'">'+money(main)+'</div>'
 +'<div class="pp-grid" style="margin-top:8px"><div><small>비상금 통장</small><b>'+money(b.reserve)+'</b></div><div><small>세금 적립 통장</small><b>'+money(b.taxres)+'</b></div></div>'
 +'<div class="pp-grid" style="margin-top:8px"><select id="bkFrom"><option value="main">사업자 통장</option><option value="reserve">비상금</option><option value="taxres">세금 적립</option></select><select id="bkTo"><option value="reserve">비상금</option><option value="taxres">세금 적립</option><option value="main">사업자 통장</option></select></div>'
 +'<input id="bkAmt" type="number" inputmode="numeric" placeholder="이체 금액"><button class="jb-btn" data-act="move">계좌 이체</button></section>'
 +'<section class="jb-card"><h3>거래처 송금</h3><select id="spSup">'+SUP.map(x=>'<option>'+x+'</option>').join("")+'</select><input id="spAmt" type="number" inputmode="numeric" placeholder="송금 금액"><input id="spMemo" placeholder="메모 (선결제, 샘플비 등)"><button class="jb-btn" data-act="send">송금하기</button></section>'
 +'<section class="jb-card"><h3>대출</h3><div class="pp-grid"><div><small>대출 잔액</small><b>'+money(s.loan)+'</b></div><div><small>연 이자율</small><b>'+s.rate+'%</b></div><div><small>월 최소 상환</small><b>'+money(s.monthlyDue||1e5)+'</b></div><div><small>추가 한도</small><b>'+money(room)+'</b></div></div>'
 +'<small style="color:#888;display:block;margin-top:6px">한도는 누적 매출 기준이에요. 한도를 많이 쓸수록 이자율이 올라가요.</small><input id="lnAmt" type="number" inputmode="numeric" placeholder="금액">'
 +'<div style="display:flex;gap:8px"><button class="jb-btn" data-act="borrow">대출 신청</button><button class="jb-btn gray" data-act="repay">상환</button><button class="jb-btn gray" data-act="repayAll">전액</button></div></section>'
 +'<section class="jb-card"><h3>입출금 내역</h3><div class="pp-tabs">'+[["all","전체"],["in","입금"],["out","출금"]].map(([k,l])=>'<button data-tab="'+k+'" class="'+(tab===k?"on":"")+'">'+l+'</button>').join("")+'</div>'
 +'<div class="jb-row"><small>판매 마진 누적 (주문 정산)</small><b class="pp-in">+'+money(sales)+'</b></div>'+(list.map(e=>'<div class="jb-row"><span>'+esc(e.note||TYPE[e.type]||e.type)+'<small>'+new Date(e.at).toLocaleString("ko-KR",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})+' · '+(TYPE[e.type]||e.type)+'</small></span><b class="'+(e.amount>0?"pp-in":"pp-out")+'">'+(e.amount>0?"+":"")+money(e.amount)+'</b></div>').join("")||'<p class="jb-empty">내역이 없어요</p>')+'</section>'}
function act(k){const c=calc(),{v,s}=c,val=id=>Math.round(Number($(id)?.value));
 if(k==="move"){const f=$("#bkFrom").value,t=$("#bkTo").value,a=val("#bkAmt");if(f===t)return"같은 계좌예요";if(!(a>0))return"금액을 입력해 주세요";const bal={main:c.main,reserve:c.b.reserve,taxres:c.b.taxres};if(bal[f]<a)return"잔액이 부족해요 (E_BAL)";
  const b=c.b;if(f!=="main")b[f]-=a;if(t!=="main")b[t]+=a;localStorage.setItem(BK,JSON.stringify(b));return"이체 완료"}
 if(k==="send"){const a=val("#spAmt");if(!(a>0))return"금액을 입력해 주세요";if(c.main<a)return"사업자 통장 잔액이 부족해요 (E_BAL)";add(v,{type:"expense",amount:-a,note:"거래처 송금 · "+$("#spSup").value+($("#spMemo").value.trim()?" ("+$("#spMemo").value.trim()+")":"")});wr(v);return $("#spSup").value+"에 "+money(a)+" 송금했어요"}
 if(k==="borrow"){const a=val("#lnAmt"),room=Math.max(0,c.limit-s.loan);if(!(a>0))return"금액을 입력해 주세요";if(a>room)return"한도 초과예요 (추가 한도 "+money(room)+")";
  const nr=Math.round((8+Math.min(10,(s.loan+a)/Math.max(1,c.limit)*10))*10)/10,loan=s.loan+a;s.rate=Math.round((s.loan*s.rate+a*nr)/loan*10)/10;s.loan=loan;s.monthlyDue=Math.max(Number(s.monthlyDue)||1e5,Math.round(loan*.04/1e4)*1e4);
  add(v,{type:"borrow",amount:a,note:"대출 신청 (연 "+nr+"%)"});v.settings=s;wr(v);return money(a)+" 대출 승인!"}
 if(k==="repay"||k==="repayAll"){const a=k==="repayAll"?s.loan:Math.min(val("#lnAmt"),s.loan);if(!(a>0))return s.loan>0?"금액을 입력해 주세요":"갚을 대출이 없어요";add(v,{type:"repay",amount:-a,note:"대출 상환"});s.loan-=a;v.settings=s;wr(v);return money(a)+" 상환했어요"}
 return""}
document.addEventListener("click",e=>{const t=e.target.closest("[data-tab]");if(t){tab=t.dataset.tab;return draw()}const b=e.target.closest("[data-act]");if(!b)return;try{toast(act(b.dataset.act))}catch(x){toast("오류: "+(x.code||x.message))}draw()});
watch("shoppingmall_orders",r=>{orders=r;draw()},e=>{toast("주문 불러오기 오류: "+(e.code||e.message));draw()});draw();
