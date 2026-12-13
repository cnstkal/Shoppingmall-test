// WeChat 스타일 메신저: 매입 발주 협상은 여기서 한다.
import {db} from "./firebase.js";
import {watch} from "./live.js";
import {doc,updateDoc} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import {negoOf,sceneOf,NEGO_TRIES,negoStep,activeDeal,LOG_MAX} from "./nego.js";
const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),money=n=>Number(n||0).toLocaleString("ko-KR")+"원";
const COL="shoppingmall_procurement",COLORS=["#576b95","#e0715d","#3aa86a","#8a6fd1","#d99a2b","#2b9ab8"],CHO="ㄱㄱㄴㄷㄷㄹㅁㅂㅂㅅㅅㅇㅈㅈㅊㅋㅌㅍㅎ";
let prods={},local={},sh=null,rows=[],ids=null,allRows=[],P=new URLSearchParams(location.search),curS=P.get("supplier")||"",selP=P.get("room")||"",tab="chat",q="",busy=false,typing=false,tmpLog=null;
const toast=m=>{const t=$("#mgToast");t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,2200)};
const LOW=0,SK="object_wc_seen";
const name=r=>r.supplier||"공급처",color=s=>COLORS[[...String(s)].reduce((h,c)=>h+c.charCodeAt(0),0)%COLORS.length];
const stk=r=>{const p=prods[String(r.productId)];return p?Number(p.stock||0):Infinity},stkTxt=r=>{const v=stk(r);return v===Infinity?"":"재고 "+v+"개"};
const seen=()=>{try{return JSON.parse(localStorage.getItem(SK)||"{}")}catch{return{}}};
const lowNew=r=>stk(r)<=LOW&&stk(r)!==Infinity&&seen()[r.productId]!==stk(r),unread=r=>(negoOf(r).pending?1:0)+(lowNew(r)?1:0);
const markSeen=r=>{if(stk(r)===Infinity)return;const m=seen();m[r.productId]=stk(r);try{localStorage.setItem(SK,JSON.stringify(m))}catch{}};
const optKeys=p=>(p.options||[]).length===1?p.options[0].values.map(v=>p.options[0].name+":"+v).filter(k=>Object.prototype.hasOwnProperty.call(p.variantStock||{},k)):Object.keys(p.variantStock||{});
const optAvail=(r,keys)=>{const total=Math.max(0,Number(r.availableQty||0)),base=r.optionAvail||{};if(keys.length&&keys.every(k=>base[k]!==undefined)&&keys.reduce((a,k)=>a+Math.max(0,Number(base[k])||0),0)===total)return Object.fromEntries(keys.map(k=>[k,Math.max(0,Number(base[k])||0)]));const even=Math.floor(total/Math.max(1,keys.length)),rem=total-even*keys.length;return Object.fromEntries(keys.map((k,i)=>[k,even+(i<rem?1:0)]))};

const sups=()=>{const by={};rows.forEach(r=>(by[name(r)]??=[]).push(r));return Object.entries(by).map(([n,rs])=>({n,rs,min:Math.min(...rs.map(stk)),un:rs.reduce((a,r)=>a+unread(r),0)})).sort((a,b)=>a.min-b.min)};
const supOf=n=>sups().find(x=>x.n===n),prodRow=()=>rows.find(r=>r.id===selP&&name(r)===curS);
const av=(s,extra="")=>'<i class="wc-av" style="background:'+color(s)+'">'+esc([...s][0]||"?")+extra+'</i>';
const grp=s=>{const c=[...s][0]||"#",k=c.charCodeAt(0);return k>=0xAC00&&k<=0xD7A3?CHO[Math.floor((k-0xAC00)/588)]:/[a-z]/i.test(c)?c.toUpperCase():"#"};
const totalUn=()=>rows.reduce((a,r)=>a+unread(r),0);
const bubbles=log=>log.map(m=>m.who==="sys"?'<p class="wc-sys">'+esc(m.text)+'</p>':'<div class="wc-m '+(m.who==="me"?"me":"")+'">'+(m.who==="me"?'<i class="wc-av" style="background:#9aa5b8">나</i>':av(curS))+'<span>'+esc(m.text)+'</span></div>').join("");
const searchBox='<div class="wc-search"><label><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input id="mgQ" placeholder="검색"></label></div>';
function lastLine(x){const w=[...x.rs].sort((a,b)=>Number(b.nego?.v||0)-Number(a.nego?.v||0)).find(r=>negoOf(r).log.some(m=>m.who!=="sys"));
 if(x.rs.some(r=>negoOf(r).pending)){const r=x.rs.find(r=>negoOf(r).pending);return negoOf(r).log.filter(m=>m.who==="seller").at(-1)?.text||"["+r.productName+"] 제안이 도착했어요"}
 const l=x.rs.find(lowNew);if(l)return ""+l.productName+" 재고 "+stk(l)+"개 남음";
 return w?"["+w.productName+"] "+negoOf(w).log.filter(m=>m.who!=="sys").at(-1).text:x.rs.length+"개 상품 거래 가능";}
function chatList(){
 const list=sups().filter(x=>!q||(x.n+x.rs.map(r=>r.productName).join(" ")).toLowerCase().includes(q.toLowerCase()));
 return list.length?list.map(x=>'<button type="button" class="wc-row" data-sup="'+esc(x.n)+'">'+av(x.n,x.un?'<u>'+x.un+'</u>':"")+'<div class="wc-meta"><b>'+esc(x.n)+'</b><span>'+esc(lastLine(x))+'</span></div>'+(x.min!==Infinity?'<em class="wc-date'+(x.min<=LOW?' low':'')+'">재고 '+x.min+'</em>':"")+'</button>').join(""):'<p class="wc-empty">대화할 공급처가 없어요.</p>';
}
function contacts(){
 const secs={};sups().map(x=>x.n).sort((a,b)=>a.localeCompare(b,"ko")).forEach(n=>(secs[grp(n)]??=[]).push(n));
 const keys=Object.keys(secs).sort((a,b)=>a==="#"?1:b==="#"?-1:a.localeCompare(b,"ko"));
 return keys.length?keys.map(k=>'<div class="wc-sec">'+esc(k)+'</div>'+secs[k].map(n=>'<button type="button" class="wc-row" data-sup="'+esc(n)+'">'+av(n)+'<div class="wc-meta"><b>'+esc(n)+'</b><span>'+supOf(n).rs.length+'개 상품 공급</span></div></button>').join("")).join("")+'<div class="wc-idx">'+keys.map(esc).join("<br>")+'</div>':'<p class="wc-empty">대화할 공급처가 없어요.</p>';
}
function renderMain(){
 $("#mgRoom").hidden=true;$("#mgMain").hidden=false;
 const T={chat:"채팅",contacts:"대화 상대",find:"검색",me:"나"};$("#mgTitle").textContent=T[tab];
 document.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("on",b.dataset.tab===tab));
 const p=totalUn(),bd=$("#mgBadge");bd.hidden=!p;bd.textContent=p;
 const body=$("#mgBody");
 if(tab==="chat"){body.innerHTML=searchBox+'<div id="mgList">'+chatList()+'</div>';$("#mgQ").value=q}
 else if(tab==="contacts")body.innerHTML=searchBox+contacts();
 else body.innerHTML='<p class="wc-me">'+(tab==="me"?"내 프로필은 준비 중이에요.":"검색은 준비 중이에요.")+'</p>';
}
function pick(r){selP=r.id;markSeen(r)}
function renderRoom(){
 const x=curS&&supOf(curS);if(!x){if(curS&&!allRows.length)return;curS="";return render()}
 if(!selP){const f=x.rs.find(r=>negoOf(r).pending)||(x.rs.length===1?x.rs[0]:null);if(f)pick(f)}
 $("#mgMain").hidden=true;const el=$("#mgRoom");el.hidden=false;
 const r=prodRow(),back='<button type="button" class="wc-back" data-back aria-label="뒤로">‹'+(totalUn()?'<i>'+totalUn()+'</i>':"")+'</button>';
 if(!r){
  el.innerHTML='<header class="wc-h">'+back+'<b>'+esc(curS)+'</b></header><div class="wc-log">'+bubbles([{who:"seller",text:"어서 오세요! 어떤 상품으로 이야기할까요? 상품마다 협상 기회가 3번씩 있어요."}])+'</div><div class="wc-plist">'+[...x.rs].sort((a,b)=>stk(a)-stk(b)).map(r=>{const n=negoOf(r);return '<button type="button" class="wc-prod" data-pick="'+esc(r.id)+'"><span><b>'+esc(r.productName)+'</b><small>'+money(r.currentCost)+' · '+stkTxt(r)+'</small></span><em>'+(n.pending?'<u>오퍼</u>':lowNew(r)?'<u>재고 부족</u>':"")+'기회 '+"●".repeat(n.left)+"○".repeat(Math.max(0,NEGO_TRIES-n.left))+'</em></button>'}).join("")+'</div>';
  return;
 }
 const n=negoOf(r),cost=Number(r.currentCost||0),deal=n.deal,offer=n.pending?.type==="offer",
  base=tmpLog||(n.log.length?n.log:[{who:"seller",text:sceneOf(r)[2]}]),
  log=stk(r)<=LOW&&stk(r)!==Infinity&&!tmpLog?[{who:"seller",text:""+r.productName+" 재고가 "+(stk(r)?stk(r)+"개 남았어요.":"다 떨어졌어요.")+" 지금 주문하시겠어요?"},...base]:base,
  ok=(r.status==="available"||r.status==="limited")&&Number(r.availableQty)>=Number(r.minOrder||1),
  chips=n.pending?(offer?[["수락","수락"],["거절","거절"]]:[["좋아요","좋아요 · 수락"],["싫어요","싫어요 · 거절"]]):[["5%","5% 인하"],["10%","10% 인하"],["15%","15% 인하"],[Math.round(cost)+"원","현재가로"],["재고 더 주세요","덤 요청"],["독점 거래 원해요","독점"]];
 const keep=el.querySelector("#mgIn")?.value||"";
 el.innerHTML='<header class="wc-h">'+back+'<b>'+esc(curS)+(stkTxt(r)?' · '+stkTxt(r):'')+'</b></header>' +(offer&&prods[String(r.productId)]?.image?'<div class="wc-offer"><img src="'+esc(prods[String(r.productId)].image)+'" alt=""><b>'+esc(r.productName)+'</b></div>':'')+'<div class="wc-info"><button type="button" class="wc-swap" data-pick="">'+esc(r.productName)+' ▾</button><span>'+money(cost)+'</span><span class="wc-bar"><i style="width:'+n.rel+'%"></i></span><span>기회 '+"●".repeat(n.left)+"○".repeat(Math.max(0,NEGO_TRIES-n.left))+'</span></div>' +'<div class="wc-log" id="mgLog">'+bubbles(log)+(typing?'<div class="wc-m">'+av(curS)+'<span class="wc-dots"><span></span><span></span><span></span></span></div>':"")+(n.pending&&!typing?'<p class="wc-sys">'+(offer?'오퍼예요 · 수락 또는 거절만 할 수 있어요':'제안 대기 중 · 답변을 선택해 주세요')+'</p>':"")+'</div>' +(deal?'<div class="wc-deal"><span>합의가 <b>'+money(deal.price)+'</b>'+(deal.bonus?' · 덤 '+deal.bonus+'개':"")+(deal.min>1?' · '+deal.min+'개 이상':"")+'</span><button type="button" data-order>주문하기</button></div>':(!n.pending&&ok?'<div class="wc-deal wc-plain"><span>현재가 <b>'+money(cost)+'</b></span><button type="button" data-order>바로 매입</button></div>':""))
  +(n.cool&&!n.pending?'<p class="wc-rest">협상 재개 '+new Date(n.resetAt).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit"})+'</p>':'<div class="wc-chips'+(n.pending?' two':'')+'">'+chips.map(c=>'<button type="button" data-send="'+esc(c[0])+'">'+esc(c[1])+'</button>').join("")+'</div>')
  +(offer?"":'<form class="wc-form" id="mgForm"><svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="12"/><path d="M12 11q4 4 0 8M16 9q6 6 0 12"/></svg><input id="mgIn" autocomplete="off" placeholder="메시지 입력 (예: 7000원, 10%)"><button>전송</button></form>');
 const inp=el.querySelector("#mgIn");if(inp)inp.value=keep;const lg=$("#mgLog");lg.scrollTop=lg.scrollHeight;
}
function render(){curS?renderRoom():renderMain()}
async function send(text){
 const r=prodRow();if(!r||busy)return;const res=negoStep(r,text);if(res.err)return toast(res.err);if(!res.nego)return;
 res.nego.v=Date.now();
 busy=true;const before=negoOf(r).log.length;tmpLog=res.nego.log.slice(0,before+1);typing=true;renderRoom();
 const save=updateDoc(doc(db,COL,r.id),{nego:res.nego,...(res.rowPatch||{})}).then(()=>{Object.assign(r,{nego:res.nego},res.rowPatch||{});local[r.id]=res.nego});
 try{await Promise.all([save,new Promise(ok=>setTimeout(ok,700))])}catch(e){toast("저장 실패: "+(e.code||e.message))}
 busy=false;typing=false;tmpLog=null;renderRoom();
}
document.addEventListener("click",e=>{
 const g=e.target.closest("[data-sup]");if(g){curS=g.dataset.sup;selP="";history.replaceState(null,"","?supplier="+encodeURIComponent(curS));return render()}
 const pk=e.target.closest("[data-pick]");if(pk){const r=rows.find(x=>x.id===pk.dataset.pick);if(r)pick(r);else selP="";return renderRoom()}
 if(e.target.closest("[data-back]")){curS="";selP="";history.replaceState(null,"","messenger.html");return render()}
 const t=e.target.closest("[data-tab]");if(t){tab=t.dataset.tab;q="";return render()}
 const s=e.target.closest("[data-send]");if(s)return send(s.dataset.send);
 if(e.target.closest("[data-order]"))return openBuy();
 if(!sh)return;
 if(e.target.closest("[data-sx]")||e.target.id==="mgSheet"){sh=null;return drawSheet()}
 if(e.target.closest("[data-sok]"))return buyNow();
 const d=e.target.closest("[data-sm],[data-sp]");if(d){sh.qty=Math.min(sh.max,Math.max(sh.min,sh.qty+(d.dataset.sp!==undefined?1:-1)));drawSheet()}
});
document.addEventListener("input",e=>{if(sh&&(e.target.id==="mgQty"||e.target.dataset.ov)){const v=Math.max(0,Math.round(Number(e.target.value)||0));if(e.target.id==="mgQty")sh.qty=v;else sh.qtys[e.target.dataset.ov]=Math.min(sh.cap[e.target.dataset.ov]||0,v);$("#mgTot").textContent=money(sh.price*shQ());return}
 if(e.target.id!=="mgQ"||tab!=="chat")return;q=e.target.value.trim();$("#mgList").innerHTML=chatList()});
document.addEventListener("submit",e=>{if(e.target.id!=="mgForm")return;e.preventDefault();const i=$("#mgIn"),t=i.value.trim();if(t){i.value="";send(t)}});
function openBuy(){const r=prodRow(),p=r&&prods[String(r.productId)],d=r&&(activeDeal(r)||((r.status==="available"||r.status==="limited")&&{price:Number(r.currentCost||0),min:1,bonus:0}));if(!d||!p)return toast("지금은 매입할 수 없어요.");
 const opts=optKeys(p);let cap=opts.length?optAvail(r,opts):{},avail=opts.length?Object.values(cap).reduce((a,b)=>a+b,0):Number(r.availableQty||0);
 if(avail<=0){avail=30;if(opts.length){cap=Object.fromEntries(opts.map(k=>[k,30]));avail=30*opts.length}}// 합의 후 공급처 물량이 0이면 기본 30개까지 허용
 const min=Math.min(Math.max(Number(r.minOrder||1),d.min||1),avail),bonus=Math.min(d.bonus||0,Math.max(0,avail-min)),max=avail-bonus;
 if(max<min)return toast("공급처 남은 물량이 "+avail+"개라서 최소 "+min+"개 조건을 못 채워요.");
 sh={id:r.id,min,max,bonus,price:Number(d.price),opts,cap,qty:min,qtys:Object.fromEntries(opts.map(k=>[k,0]))};drawSheet()}
const shQ=()=>sh.opts.length?Object.values(sh.qtys).reduce((a,b)=>a+b,0):sh.qty;
function drawSheet(){const el=$("#mgSheet");if(!sh){el.hidden=true;el.innerHTML="";return}const p=prods[String(rows.find(x=>x.id===sh.id)?.productId)]||{};el.hidden=false;
 el.innerHTML='<div><h3>'+esc(p.name||"주문")+'</h3><p>합의가 '+money(sh.price)+(sh.bonus?' · 덤 '+sh.bonus+'개':'')+' · '+sh.min+'~'+sh.max+'개 주문 가능</p>' +(sh.opts.length?sh.opts.map(k=>'<label class="wc-opt"><span>'+esc(k.replace(/^[^:]*:/,""))+'</span><small>재고 '+Number(p.variantStock?.[k]||0)+' · 가능 '+sh.cap[k]+'</small><input type="number" inputmode="numeric" min="0" max="'+sh.cap[k]+'" data-ov="'+esc(k)+'" value="'+sh.qtys[k]+'"></label>').join(""):'<div class="wc-qty"><button type="button" data-sm>−</button><input id="mgQty" type="number" inputmode="numeric" value="'+sh.qty+'"><button type="button" data-sp>＋</button></div>')
 +'<div class="wc-tot"><span>총 금액</span><b id="mgTot">'+money(sh.price*shQ())+'</b></div><div class="wc-act"><button type="button" data-sx>취소</button><button type="button" class="go" data-sok>주문 확정</button></div></div>'}
async function buyNow(){const r=rows.find(x=>x.id===sh.id),p=prods[String(r?.productId)],q=shQ(),{min,max,bonus,price,opts,cap,qtys}=sh;if(!r||!p||busy)return;
 if(!Number.isInteger(q)||q<min||q>max)return toast(min+"~"+max+"개 사이로 입력해 주세요.");
 const lines=opts.filter(k=>qtys[k]>0);if(lines.some((k,i)=>qtys[k]+(i?0:bonus)>cap[k]))return toast("옵션별 가능 수량을 넘었어요.");
 busy=true;try{
  const have=Math.max(0,Number(p.stock)||0),add=q+bonus,old=Number(p.cost)||price;let bad=0;for(let i=0;i<q;i++)if(Math.random()<.03)bad++;
  const ch={stock:have+add-bad,cost:Math.round((old*have+price*q)/Math.max(1,have+add))};let pr;
  if(opts.length){const vs={...(p.variantStock||{})},nc={...cap};let bl=bad;lines.forEach((k,i)=>{const b=Math.min(bl,qtys[k]);bl-=b;vs[k]=Number(vs[k]||0)+qtys[k]-b+(i?0:bonus);nc[k]=Math.max(0,cap[k]-qtys[k]-(i?0:bonus))});ch.variantStock=vs;pr={availableQty:Object.values(nc).reduce((a,b)=>a+b,0),optionAvail:nc}}
  else pr={availableQty:Math.max(0,Number(r.availableQty||0)-add)};
  await updateDoc(doc(db,"shoppingmall_products",String(p.id)),ch);
  const ev="매입 "+q+"개"+(bonus?" (+덤 "+bonus+")":"")+" · "+money(price*q),pn=r.nego||{},n0=negoOf(r);
  const nego={...pn,deal:null,rel:Math.min(100,n0.rel+5),deals:n0.deals+1,log:[...n0.log,{who:"sys",text:"주문 완료 · "+ev}].slice(-LOG_MAX),v:Date.now()};
  const patch={nego,...pr,lastEvent:ev,history:[{at:Date.now(),event:ev,currentCost:price},...(r.history||[])].slice(0,20)};
  await updateDoc(doc(db,COL,r.id),patch);Object.assign(r,patch);Object.assign(p,ch);local[r.id]=nego;
  try{const K="object_cash_ledger_v1",L=JSON.parse(localStorage.getItem(K)||"null")||{settings:null,entries:{}};L.entries={...L.entries,["e_"+Date.now()+"_m"]:{type:"purchase",amount:-price*q,note:p.name+" "+q+"개"+(bonus?" (+덤 "+bonus+")":""),at:Date.now()}};localStorage.setItem(K,JSON.stringify(L));localStorage.removeItem("object_cash_cache");
   const o=JSON.parse(localStorage.getItem("object_ops")||"null");if(o){o.purchases=[...(o.purchases||[]),{at:Date.now(),amount:price*q}];o.defectLoss=(o.defectLoss||0)+price*bad;localStorage.setItem("object_ops",JSON.stringify(o))}}catch{}
  sh=null;drawSheet();toast("주문 완료! 재고 "+ch.stock+"개");
 }catch(e){toast("주문 실패: "+(e.code||e.message))}busy=false;renderRoom()}
const fix=x=>local[x.id]&&Number(x.nego?.v||0)<local[x.id].v?{...x,nego:local[x.id]}:x;
const apply=()=>{if(!curS&&selP){const r=rows.find(x=>x.id===selP);if(r)curS=name(r)}if(ids&&!busy&&!sh&&!document.activeElement?.matches("#mgQ,#mgIn"))render()};
watch(COL,rs=>{allRows=rs;rows=ids?allRows.filter(x=>ids.has(String(x.productId))).map(fix):[];apply()},e=>{console.error(e);$("#mgBody").innerHTML='<p class="wc-empty">불러오지 못했어요. ['+esc(e.code||e.message)+']</p>'});
watch("shoppingmall_products",ps=>{prods=Object.fromEntries(ps.map(p=>[String(p.id),p]));ids=new Set(Object.keys(prods).filter(k=>prods[k].category!=="희귀매물"));rows=allRows.filter(x=>ids.has(String(x.productId))).map(fix);apply()},e=>console.error(e));
