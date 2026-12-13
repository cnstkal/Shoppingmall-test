import {watch} from "./live.js";
import { db } from "./firebase.js";
import { collection, onSnapshot, addDoc, updateDoc, doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
function thumbUrl(u,w){u=String(u||"");return u.includes("res.cloudinary.com/")&&u.includes("/image/upload/")?u.replace("/image/upload/","/image/upload/f_auto,q_auto:good,c_limit,w_"+w+"/"):u}

const $ = (s, root=document) => root.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const won = n => Number(n||0).toLocaleString("ko-KR")+"원";
const admin = document.body.dataset.page === "admin";
let products=[], orders=[], notices=[], restocks=[], claims=[], kujiDraws=[], aiCustomers=[], reviewsAll=[], selectedProduct=null, extraView="";
let renderToken=0;

function csv(name, headers, rows){
  const body=[headers,...rows].map(row=>row.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");
  const url=URL.createObjectURL(new Blob(["\ufeff"+body],{type:"text/csv;charset=utf-8"}));
  const a=document.createElement("a");a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);
}
// 상품·공지 외에는 관리자 화면에서만 쓰이므로 일반 화면에서는 구독하지 않는다
function listen(path, cb){if(!admin&&path!=="shoppingmall_products"&&path!=="shoppingmall_notices")return;watch(path,cb,e=>console.error("feature listener",path,e))}
listen("shoppingmall_products",v=>{products=v; if(!admin){renderRecent();renderReleaseSchedule();decorateLowStock()} else {renderExtra();markDotIds("procurement",v.filter(p=>Number(p.stock)<=0).map(p=>p.id),"품절 상품 있음")}});
listen("shoppingmall_orders",v=>{orders=v; if(admin)renderExtra()});
listen("shoppingmall_notices",v=>{notices=v; if(!admin)showPopup()});
listen("shoppingmall_restock",v=>{restocks=v; if(admin)renderExtra()});
listen("shoppingmall_kuji_draws",v=>{kujiDraws=v;if(admin)renderExtra()});listen("shoppingmall_claims",v=>{claims=v;if(admin)renderExtra()});
listen("shoppingmall_ai_customers",v=>{aiCustomers=v;if(admin)renderExtra()});
listen("shoppingmall_reviews",v=>{reviewsAll=v;if(admin){renderExtra();markUnanswered(v)}});
// 관리자 메뉴 빨간 점: 해당 메뉴를 한 번 열어 확인하면 지워지고, 새로 생긴 항목이 있을 때만 다시 뜸
const menuDots={};
const seenKey=v=>"admin_dot_seen_"+v;
function seenOf(v){try{return JSON.parse(localStorage.getItem(seenKey(v))||"[]")}catch{return[]}}
function dotOn(v){const m=menuDots[v];if(!m||!m.ids.length)return false;const seen=seenOf(v);return m.ids.some(x=>!seen.includes(x))}
function syncMenuDots(){
  const put=(el,on,label)=>{const ds=[...el.querySelectorAll(":scope > .admin-dot")];ds.slice(on?1:0).forEach(x=>x.remove());if(on&&!ds.length){const n=document.createElement("span");n.className="admin-dot";n.setAttribute("aria-label",label);el.appendChild(n)}};
  document.querySelectorAll('.admin-sidebar nav a[data-view]').forEach(a=>{const v=a.dataset.view;put(a,dotOn(v),menuDots[v]?.label||"")});
  document.querySelectorAll(".admin-nav-group").forEach(g=>{const views=[...g.querySelectorAll("a[data-view]")].map(a=>a.dataset.view).filter(dotOn);const sm=g.querySelector("summary");put(sm,views.length>0,"알림 있음");[...sm.querySelectorAll(".admin-dot")].slice(1).forEach(x=>x.remove())});
}
function markDotIds(view,ids,label){menuDots[view]={ids:ids.map(String),label};syncMenuDots()}
function ackDot(v){const m=menuDots[v];if(m){try{localStorage.setItem(seenKey(v),JSON.stringify(m.ids))}catch{}}syncMenuDots()}
document.addEventListener("click",e=>{const a=e.target.closest(".admin-sidebar nav a[data-view]");if(a)setTimeout(()=>ackDot(a.dataset.view),0)});
function markUnanswered(list){markDotIds("reviews",list.filter(r=>r.type!=="review"&&r.status!=="답변 완료").map(r=>r.id),"미답변 문의 있음")}
function decorateLowStock(){return;
  if(admin)return;
  ["#allProducts","#recentProducts"].forEach(sel=>{
    const root=$(sel);if(!root)return;
    root.querySelectorAll(".product-image[data-detail]").forEach(node=>{
      const id=String(node.dataset.detail),p=products.find(x=>String(x.id)===id);
      if(!p||Number(p.stock)<=0||Number(p.stock)>5||node.querySelector(".low-stock-tag"))return;
      const tag=document.createElement("span");tag.className="low-stock-tag";tag.textContent="SOLD OUT 임박 · "+p.stock+"개 남음";node.appendChild(tag);
    });
  });
}


function renderReleaseSchedule(){
  let section=$("#releaseSchedule");if(!section){section=document.createElement("section");section.id="releaseSchedule";section.className="section release-schedule";const anchor=$("#shop");if(anchor)anchor.after(section);}
  if(!section)return;const today=new Date().toISOString().slice(0,10);
  const upcoming=products.filter(p=>p.releaseDate&&p.releaseDate>=today).sort((a,b)=>a.releaseDate.localeCompare(b.releaseDate));
  section.innerHTML=upcoming.length?'<div class="section-heading"><div><h2>입고 예정 상품</h2></div></div><div class="release-grid">'+upcoming.map(p=>'<article class="release-card"><div class="release-image">'+(p.image?'<img loading="lazy" decoding="async" src="'+esc(thumbUrl(p.image,900))+'" alt="'+esc(p.name)+'">':'<span>OBJECT.</span>')+'</div><div><small>'+esc(p.releaseDate)+'</small><b>'+esc(p.name)+'</b><span>'+won(p.price)+'</span></div></article>').join("")+'</div>':'';
  section.hidden=!upcoming.length;
}
function recentIds(){try{return JSON.parse(localStorage.getItem("object_recent")||"[]")}catch{return []}}
function renderRecent(){
  let section=$("#recentSection");
  if(!section){
    section=document.createElement("section");section.id="recentSection";section.className="section extra-recent";
    section.innerHTML='<div class="section-heading"><div><h2>최근 본 상품</h2></div></div><div class="product-grid" id="recentProducts"></div>';
    const anchor=$("#shop"); if(anchor)anchor.after(section);
  }
  const ids=recentIds(), list=ids.map(id=>products.find(p=>String(p.id)===String(id))).filter(Boolean).slice(0,4);section.hidden=!list.length;
  $("#recentProducts",section).innerHTML=list.length?list.map(p=>'<article class="product-card"><div class="product-image" data-detail="'+esc(p.id)+'">'+(p.image?'<img loading="lazy" decoding="async" src="'+esc(thumbUrl(p.image,900))+'" alt="'+esc(p.name)+'">':'<span class="art-placeholder">O.</span>')+'</div><div class="product-info" data-detail="'+esc(p.id)+'"><h3>'+esc(p.name)+'</h3><div class="product-price">'+won(p.price)+'</div></div></article>').join(""):'<p class="empty-state">상품을 둘러보면 최근 본 상품이 여기에 표시돼요.</p>';
}
document.addEventListener("click",e=>{
  const card=e.target.closest("[data-detail]");
  if(card && !admin){const id=String(card.dataset.detail);const ids=recentIds().filter(x=>String(x)!==id);localStorage.setItem("object_recent",JSON.stringify([id,...ids].slice(0,8)));selectedProduct=products.find(p=>String(p.id)===id);setTimeout(attachRestock,100)}
});
function attachRestock(){
  const modal=$("#detailModal"), content=$("#detailContent");
  if(!modal?.classList.contains("show")||!selectedProduct||Number(selectedProduct.stock)>0||$("#extraRestockForm"))return;
  const box=document.createElement("section");box.className="restock-box";box.innerHTML='<b>품절된 상품이에요</b><p>재입고 알림을 신청해두면 입고 소식을 확인할 수 있어요.</p><form id="extraRestockForm"><input name="phone" required placeholder="알림 받을 연락처"><button class="light-button">재입고 알림 신청</button></form>';
  const target=content.querySelector(".detail-status");(target?.parentNode||content).appendChild(box);
  $("#extraRestockForm").onsubmit=async e=>{e.preventDefault();const phone=new FormData(e.target).get("phone");try{await addDoc(collection(db,"shoppingmall_restock"),{productId:String(selectedProduct.id),productName:selectedProduct.name,phone,status:"대기",createdAt:Date.now()});alert("재입고 알림 신청이 완료됐어요.");e.target.reset()}catch(err){alert("신청에 실패했어요. Firestore 설정을 확인해 주세요.")}};
}
new MutationObserver(attachRestock).observe(document.body,{subtree:true,attributes:true,attributeFilter:["class"]});

function showPopup(){
  const n=notices.find(x=>x.active!==false&&x.kind==="popup");if(!n)return;
  const key="object_popup_seen_"+n.id;if(sessionStorage.getItem(key))return;
  const wrap=document.createElement("div");wrap.className="extra-popup";wrap.innerHTML='<div class="extra-popup-card"><button class="extra-popup-close" aria-label="닫기">×</button><h2>'+esc(n.title)+'</h2><p>'+esc(n.text)+'</p></div>';
  document.body.appendChild(wrap);wrap.querySelector("button").onclick=()=>{sessionStorage.setItem(key,"1");wrap.remove()};
}

function mountAdmin(){
  const nav=$(".admin-sidebar nav"), main=$("#adminContent");if(!nav||!main)return;
  const entries=[["customers","고객 관리"],["analytics","매출 분석"],["popular","인기 설정"],["kujiLog","쿠지 당첨 기록"],["claims","취소·교환·반품"],["ranking","고객 랭킹"]];
  entries.forEach(([key,label])=>{const a=document.createElement("a");a.href="#"+key;a.dataset.extraView=key;a.textContent=label;nav.appendChild(a)});
  const links=[...nav.querySelectorAll("a")], byKey=Object.fromEntries(links.map(a=>[a.dataset.view||a.dataset.extraView,a]));
  const groups=[
    {title:"대시보드",keys:["dashboard"],single:true},
    {title:"상품 · 매입",keys:["products","procurement","auction","lucky"]},
    {title:"주문 · 고객",keys:["orders","customers","claims","ranking"]},
    {title:"콘텐츠 · 혜택",keys:["notices","coupons","reviews","kujiLog"]},
    {title:"분석 · 시뮬레이션",keys:["analytics","popular","biz","rival","ai-simulator"]},
    {title:"운영",keys:["ops","tax"]}
  ];
  if(!byKey.auction){const a=document.createElement("a");a.href="#auction";a.dataset.view="auction";a.textContent="경매 관리";byKey.auction=a}
  nav.replaceChildren();
  groups.forEach(g=>{
    const items=g.keys.map(k=>byKey[k]).filter(Boolean);if(!items.length)return;
    if(g.single){nav.appendChild(items[0]);return}
    const details=document.createElement("details");details.className="admin-nav-group";
    const summary=document.createElement("summary");summary.textContent=g.title;
    const list=document.createElement("div");list.className="admin-nav-items";
    items.forEach(a=>list.appendChild(a));details.append(summary,list);nav.appendChild(details);
  });
  const panel=document.createElement("section");panel.id="extraAdminPanel";panel.hidden=true;main.after(panel);
  nav.addEventListener("click",e=>{const a=e.target.closest("[data-extra-view]");if(!a)return;e.preventDefault();extraView=a.dataset.extraView;nav.querySelectorAll("a").forEach(x=>x.classList.toggle("selected",x===a));main.hidden=true;panel.hidden=false;renderExtra()});
  const originalNavLinks=[...nav.querySelectorAll("a:not([data-extra-view])")];
  originalNavLinks.forEach(a=>a.addEventListener("click",()=>{renderToken++;main.hidden=false;panel.hidden=true;nav.querySelectorAll("a").forEach(x=>x.classList.toggle("selected",x===a))}));
}
async function renderExtra(){
  const panel=$("#extraAdminPanel");if(!panel||panel.hidden)return;
  const token=++renderToken;
  if(extraView==="customers"){
    const map={};orders.forEach(o=>{const phone=o.customer?.phone||"연락처 없음";if(!map[phone])map[phone]={name:o.customer?.name||"이름 없음",phone,count:0,total:0};map[phone].count++;map[phone].total+=Number(o.total||0)});
    const list=Object.values(map);panel.innerHTML='<div class="panel"><div class="panel-head"><h3>고객별 주문 요약</h3><button class="small-btn" id="extraCsv">CSV 내보내기</button></div><table class="admin-table"><thead><tr><th>이름</th><th>연락처</th><th>주문 횟수</th><th>누적 주문액</th></tr></thead><tbody>'+list.map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+esc(x.phone)+'</td><td>'+x.count+'회</td><td>'+won(x.total)+'</td></tr>').join("")+'</tbody></table><p class="form-note">주문 데이터 기준의 게스트 고객 요약이며 회원 계정은 아직 없어요.</p></div>';
    $("#extraCsv").onclick=()=>csv("object-customers.csv",["이름","연락처","주문 횟수","누적 주문액"],list.map(x=>[x.name,x.phone,x.count,x.total]));
  }else if(extraView==="popular"){
    const picks=(()=>{try{return JSON.parse(localStorage.getItem("object_popular_picks")||"{}")}catch(e){return {}}})();
    const cats={};products.forEach(p=>{const c=p.genre||p.category||"미분류";(cats[c]=cats[c]||{pairs:{}});(p.options||[]).forEach(o=>(o.values||[]).forEach(v=>{const k=o.name+"|"+v;cats[c].pairs[v]={opt:"",value:v}}))});
    const isOn=(c,x)=>(picks[c]||[]).some(y=>y.value===x.value);
    const body=Object.keys(cats).sort().map(c=>{const list=Object.values(cats[c].pairs);return '<div style="padding:12px 0;border-bottom:1px solid #eee"><b>'+esc(c)+'</b>'+(list.length?'<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">'+list.map(x=>'<button type="button" class="small-btn" style="'+(isOn(c,x)?'background:#17182b;color:#fff;border-color:#17182b;font-weight:800':'')+'" data-pop-cat="'+esc(c)+'" data-pop-val="'+esc(x.value)+'">'+(isOn(c,x)?'✓ ':'')+esc(x.value)+'</button>').join("")+'</div>':'<p class="form-note" style="margin:6px 0 0">이 카테고리에 옵션 값이 없어요.</p>')+'</div>'}).join("")||'<p>등록된 상품이 없어요.</p>';
    panel.innerHTML='<div class="panel"><h3>장르별 인기 옵션</h3><p class="form-note">선택한 옵션 값(예: 리락쿠마)이 들어간 상품은 시뮬레이션 손님 선택에서 더 자주 뽑혀요. 판매 여부는 여전히 랜덤이에요. 다시 누르면 해제돼요.</p>'+body+'</div>';
  }else if(extraView==="analytics"){
    const valid=orders.filter(o=>!["취소","환불 완료"].includes(o.status)),sales=valid.reduce((s,o)=>s+Number(o.total||0),0),qty={};valid.forEach(o=>(o.items||[]).forEach(i=>qty[i.name]=(qty[i.name]||0)+Number(i.qty||0)));
    panel.innerHTML='<div class="stat-grid"><div class="stat-card"><span>전체 주문</span><strong>'+orders.length+'건</strong></div><div class="stat-card"><span>유효 주문액</span><strong>'+won(sales)+'</strong></div><div class="stat-card"><span>평균 주문액</span><strong>'+won(valid.length?sales/valid.length:0)+'</strong></div><div class="stat-card"><span>취소 요청</span><strong>'+orders.filter(o=>o.cancelRequested).length+'건</strong></div></div><div class="panel"><h3>상품별 판매량</h3><table class="admin-table"><thead><tr><th>상품</th><th>판매량</th><th>현재 재고</th></tr></thead><tbody>'+products.map(p=>'<tr><td>'+esc(p.name)+'</td><td>'+Number(qty[p.name]||0)+'개</td><td>'+Number(p.stock||0)+'개</td></tr>').join("")+'</tbody></table></div>';
  }else if(extraView==="promotions"){
    panel.innerHTML='<div class="panel"><h3>팝업 / 기획전 등록</h3><form id="extraPromoForm"><label>제목<input name="title" required></label><label>내용<textarea name="text" required></textarea></label><label>노출 유형<select name="kind"><option value="popup">접속 팝업</option><option value="banner">메인 배너</option><option value="notice">공지사항</option></select></label><button class="primary-btn">등록하기</button></form><p class="form-note">팝업은 방문 세션당 한 번 표시돼요.</p></div>';
    $("#extraPromoForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);await addDoc(collection(db,"shoppingmall_notices"),{title:f.get("title"),text:f.get("text"),kind:f.get("kind"),active:true,createdAt:Date.now()});e.target.reset();alert("등록했어요.")};

  }else if(extraView==="claims"){
    panel.innerHTML='<div class="panel"><h3>취소·교환·반품 신청 ('+claims.length+')</h3><table class="admin-table"><thead><tr><th>주문번호</th><th>유형</th><th>사유</th><th>처리 상태</th></tr></thead><tbody>'+claims.map(c=>'<tr><td>'+esc(c.orderId)+'</td><td>'+esc(c.type)+'</td><td>'+esc(c.reason)+'</td><td><select data-claim-sel="'+esc(c.id)+'">'+["접수","검토 중","승인","반려","완료"].map(s=>'<option'+(s===c.status?" selected":"")+'>'+s+'</option>').join("")+'</select></td></tr>').join("")+'</tbody></table></div>';
    panel.querySelectorAll("[data-claim-sel]").forEach(s=>s.onchange=()=>updateDoc(doc(db,"shoppingmall_claims",s.dataset.claimSel),{status:s.value,updatedAt:Date.now()}));
    }else if(extraView==="kujiManage"){
    const fallback={title:"OBJECT SPECIAL KUJI",description:"OBJECT 오리지널 굿즈로 구성한 한정 쿠지",ticketPrice:3000,totalTickets:40,remainingTickets:40,lastOne:{name:"LAST ONE PRIZE",description:"마지막 티켓 구매자에게 추가 증정",image:""},prizes:[{id:"A",tier:"A상",name:"스페셜 피규어",description:"메인 피규어",image:"",quantity:2,remaining:2},{id:"B",tier:"B상",name:"아크릴 스탠드 세트",description:"캐릭터 아크릴 스탠드",image:"",quantity:5,remaining:5},{id:"C",tier:"C상",name:"플러시 키링",description:"폭신한 봉제 키링",image:"",quantity:10,remaining:10},{id:"D",tier:"D상",name:"일러스트 보드",description:"컬렉션 일러스트 보드",image:"",quantity:10,remaining:10},{id:"E",tier:"E상",name:"클리어 파일",description:"랜덤 디자인 클리어 파일",image:"",quantity:13,remaining:13}]};
    const snap=await getDoc(doc(db,"shoppingmall_kuji_config","current")),data=snap.exists()?snap.data():fallback,prizes=data.prizes||fallback.prizes,last=data.lastOne||fallback.lastOne;
    if(token!==renderToken)return;
    panel.innerHTML='<div class="panel"><h3>쿠지 라인업 관리</h3><p class="form-note">경품 사진은 직접 업로드한 이미지 URL을 입력해. 수량 합계가 전체 티켓 수와 일치해야 해. 재고를 변경하면 남은 수량도 다시 설정할 수 있어.</p><form id="kujiAdminForm"><label>쿠지 이름<input name="title" required value="'+esc(data.title||"")+'"></label><label>소개<textarea name="description">'+esc(data.description||"")+'</textarea></label><div class="form-two"><label>티켓 가격<input name="ticketPrice" type="number" min="0" required value="'+Number(data.ticketPrice||0)+'"></label><label>전체 티켓 수<input name="totalTickets" type="number" min="1" required value="'+Number(data.totalTickets||0)+'"></label></div><h4>경품 라인업</h4><div id="kujiAdminPrizes">'+prizes.map(p=>'<article class="kuji-admin-prize"><div class="form-two"><label>등급<input data-kuji="tier" value="'+esc(p.tier||p.id)+'" required></label><label>경품명<input data-kuji="name" value="'+esc(p.name)+'" required></label></div><label>설명<input data-kuji="description" value="'+esc(p.description||"")+'"></label><label>경품 사진 URL<input data-kuji="image" value="'+esc(p.image||"")+'" placeholder="https://..."></label><div class="form-two"><label>총 수량<input data-kuji="quantity" type="number" min="0" value="'+Number(p.quantity||0)+'"></label><label>남은 수량<input data-kuji="remaining" type="number" min="0" value="'+Number(p.remaining??p.quantity??0)+'"></label></div></article>').join("")+'</div><button type="button" class="small-btn" id="kujiAddPrize">경품 추가</button><h4>라스트원상</h4><label>상품명<input name="lastName" value="'+esc(last.name||"")+'"></label><label>설명<input name="lastDescription" value="'+esc(last.description||"")+'"></label><label>사진 URL<input name="lastImage" value="'+esc(last.image||"")+'"></label><button class="primary-btn">쿠지 저장</button></form></div>';
    $("#kujiAddPrize").onclick=()=>{const row=document.createElement("article");row.className="kuji-admin-prize";row.innerHTML='<div class="form-two"><label>등급<input data-kuji="tier" required placeholder="F상"></label><label>경품명<input data-kuji="name" required></label></div><label>설명<input data-kuji="description"></label><label>경품 사진 URL<input data-kuji="image" placeholder="https://..."></label><div class="form-two"><label>총 수량<input data-kuji="quantity" type="number" min="0" value="1"></label><label>남은 수량<input data-kuji="remaining" type="number" min="0" value="1"></label></div>';$("#kujiAdminPrizes").appendChild(row)};
    $("#kujiAdminForm").onsubmit=async e=>{e.preventDefault();const form=new FormData(e.target),rows=[...panel.querySelectorAll(".kuji-admin-prize")],next=rows.map((row,index)=>{const v=k=>row.querySelector('[data-kuji="'+k+'"]').value;return{id:v("tier").trim()||String(index+1),tier:v("tier").trim(),name:v("name").trim(),description:v("description").trim(),image:v("image").trim(),quantity:Number(v("quantity")),remaining:Number(v("remaining"))}}),total=Number(form.get("totalTickets")),remaining=next.reduce((sum,p)=>sum+p.remaining,0),quantity=next.reduce((sum,p)=>sum+p.quantity,0);if(!next.length||next.some(p=>!p.name||p.remaining<0||p.quantity<0||p.remaining>p.quantity)||quantity!==total||remaining>total){alert("경품 총 수량 합계가 전체 티켓 수와 같아야 하고, 남은 수량은 총 수량 이하여야 해.");return}await setDoc(doc(db,"shoppingmall_kuji_config","current"),{title:String(form.get("title")).trim(),description:String(form.get("description")).trim(),ticketPrice:Number(form.get("ticketPrice")),totalTickets:total,remainingTickets:remaining,prizes:next,lastOne:{name:String(form.get("lastName")).trim(),description:String(form.get("lastDescription")).trim(),image:String(form.get("lastImage")).trim()},updatedAt:Date.now()});alert("쿠지 라인업을 저장했어.")};
  }else if(extraView==="kujiLog"){
    const list=[...kujiDraws].sort((a,b)=>Number(b.createdAt||0)-Number(a.createdAt||0)),tiers={};list.forEach(d=>(d.wins||[]).forEach(w=>tiers[w.tier]=(tiers[w.tier]||0)+1));
    const prizeTxt=d=>(d.wins||[]).map(w=>w.tier+" "+w.name).join(", ")+(d.lastOne?" · LAST ONE "+d.lastOne.name:"");
    panel.innerHTML='<div class="stat-grid"><div class="stat-card"><span>총 추첨 횟수</span><strong>'+list.length+'건</strong></div><div class="stat-card"><span>뽑힌 티켓</span><strong>'+list.reduce((s,d)=>s+Number(d.count||0),0)+'장</strong></div><div class="stat-card"><span>가상 결제액</span><strong>'+won(list.reduce((s,d)=>s+Number(d.amount||0),0))+'</strong></div><div class="stat-card"><span>등급별</span><strong style="font-size:14px">'+(Object.entries(tiers).sort().map(([k,v])=>esc(k)+" "+v).join(" · ")||"-")+'</strong></div></div><div class="panel"><div class="panel-head"><h3>쿠지 당첨 기록 ('+list.length+')</h3><button class="small-btn" id="kujiLogCsv">CSV 내보내기</button></div><table class="admin-table"><thead><tr><th>일시</th><th>고객</th><th>쿠지</th><th>횟수</th><th>당첨 경품</th><th>금액</th></tr></thead><tbody>'+list.map(d=>'<tr><td>'+new Date(d.createdAt||0).toLocaleString("ko-KR")+'</td><td>'+esc(d.customerEmail||"비회원")+'</td><td>'+esc(d.title)+'</td><td>'+Number(d.count||0)+'</td><td>'+esc(prizeTxt(d))+'</td><td>'+won(d.amount)+'</td></tr>').join("")+'</tbody></table></div>';
    $("#kujiLogCsv").onclick=()=>csv("kuji-draws.csv",["일시","고객","쿠지","횟수","당첨","금액"],list.map(d=>[new Date(d.createdAt||0).toLocaleString("ko-KR"),d.customerEmail||"",d.title,d.count,prizeTxt(d),d.amount]));
  }else if(extraView==="gacha"){
    const defaults=[
      {id:"p1",name:"핑크 토끼 캡슐",rarity:"SSR",shape:"rabbit",color:"#f5b7cf",weight:2,desc:"반짝이는 핑크 토끼 피규어"},
      {id:"p2",name:"딸기 우유 키링",rarity:"SR",shape:"strawberry",color:"#f7c3d1",weight:8,desc:"말랑한 딸기 우유 미니 키링"},
      {id:"p3",name:"하트 곰돌이",rarity:"SR",shape:"bear",color:"#eac5dc",weight:8,desc:"하트 리본을 단 작은 곰돌이"},
      {id:"p4",name:"별빛 고양이",rarity:"R",shape:"cat",color:"#d8c8f1",weight:17,desc:"별 장식이 달린 고양이"},
      {id:"p5",name:"체리 마카롱",rarity:"R",shape:"cherry",color:"#f4c3b8",weight:17,desc:"체리 컬러의 미니 마카롱"},
      {id:"p6",name:"구름 오리",rarity:"N",shape:"duck",color:"#f5e4a8",weight:24,desc:"폭신폭신 구름 오리"},
      {id:"p7",name:"행운 네잎클로버",rarity:"N",shape:"clover",color:"#c9dfbd",weight:24,desc:"오늘의 행운을 가져다줄 클로버"}
    ];
    const snap=await getDoc(doc(db,"shoppingmall_gacha_config","current")),lineup=snap.exists()&&Array.isArray(snap.data().prizes)?snap.data().prizes:defaults;
    if(token!==renderToken)return;
    panel.innerHTML='<div class="panel"><h3>가챠 라인업 및 배출 수량 관리</h3><p class="form-note">상품명, 등급, 모양, 색상, 설명과 추첨 가중치를 수정할 수 있어. 가중치는 확률 비율이며 합계 100일 필요는 없어.</p><form id="gachaConfigForm"><div class="gacha-admin-list">'+lineup.map(p=>'<article class="gacha-admin-row" data-prize-row><input type="hidden" data-field="id" value="'+esc(p.id)+'"><label>상품명<input data-field="name" required value="'+esc(p.name)+'"></label><div class="form-two"><label>등급<select data-field="rarity">'+["SSR","SR","R","N"].map(x=>'<option '+(p.rarity===x?"selected":"")+'>'+x+'</option>').join("")+'</select></label><label>모양<select data-field="shape">'+["rabbit","strawberry","bear","cat","cherry","duck","clover"].map(x=>'<option value="'+x+'" '+(p.shape===x?"selected":"")+'>'+x+'</option>').join("")+'</select></label></div><div class="form-two"><label>가중치<input data-field="weight" type="number" min="0.01" step="0.01" required value="'+Number(p.weight||1)+'"></label><label>색상<input data-field="color" type="color" value="'+esc(p.color||"#f5b7cf")+'"></label></div><div class="form-two"><label>총 캡슐 수량<input data-field="quantity" type="number" min="0" value="'+Number(p.quantity??100)+'"></label><label>남은 캡슐 수량<input data-field="remaining" type="number" min="0" value="'+Number(p.remaining??p.quantity??100)+'"></label></div><p class="form-note">누적 배출 수량: '+Number(p.drawnCount||0)+'개</p><label>설명<input data-field="desc" value="'+esc(p.desc||"")+'"></label></article>').join("")+'</div><button class="primary-btn">가챠 라인업 저장</button></form><p class="form-note">변경 사항은 가챠 화면에 실시간 반영돼. 기존 획득 기록은 유지돼.</p></div>';
    $("#gachaConfigForm").onsubmit=async e=>{e.preventDefault();const rows=[...panel.querySelectorAll("[data-prize-row]")],prizes=rows.map(row=>{const v=k=>row.querySelector('[data-field="'+k+'"]').value;return{id:v("id"),name:v("name").trim(),rarity:v("rarity"),shape:v("shape"),weight:Number(v("weight")),quantity:Number(v("quantity")),remaining:Number(v("remaining")),drawnCount:Math.max(0,Number(v("quantity"))-Number(v("remaining"))),color:v("color"),desc:v("desc").trim()}});if(prizes.some(p=>!p.name||!Number.isFinite(p.weight)||p.weight<=0||p.remaining<0||p.quantity<0||p.remaining>p.quantity)){alert("상품명, 가중치, 총 수량과 남은 수량을 확인해 주세요.");return}await setDoc(doc(db,"shoppingmall_gacha_config","current"),{prizes,updatedAt:Date.now()});alert("가챠 라인업을 저장했습니다.")};
  }else if(extraView==="ranking"){
    const top=(arr,f,n=5)=>[...arr].sort((a,b)=>f(b)-f(a)).slice(0,n);
    const rev={};reviewsAll.filter(r=>r.type==="review").forEach(r=>{const k=r.name||"익명";rev[k]=(rev[k]||0)+1});
    const block=(title,rows)=>'<div class="panel"><h3>'+title+'</h3><table class="admin-table"><thead><tr><th>순위</th><th>이름</th><th>수치</th></tr></thead><tbody>'+(rows.length?rows.map((r,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(r[0])+'</td><td>'+esc(r[1])+'</td></tr>').join(""):'<tr><td colspan="3">데이터 없음</td></tr>')+'</tbody></table></div>';
    const byOrders=top(aiCustomers.filter(c=>(c.orders||0)>0),c=>c.orders||0).map(c=>[c.name,(c.orders||0)+"회 · "+won(c.totalSpent||0)]);
    const byVisits=top(aiCustomers,c=>c.visits||0).map(c=>[c.name,(c.visits||0)+"회"]);
    const revRows=Object.entries(rev).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k,v])=>[k,v+"개"]);
    const loyal=aiCustomers.filter(c=>(c.orders||0)>0).sort((a,b)=>Number(a.createdAt||0)-Number(b.createdAt||0)).slice(0,5).map(c=>[c.name,"가입 "+new Date(c.createdAt||0).toLocaleDateString("ko-KR")+" · "+(c.orders||0)+"회 구매"]);
    panel.innerHTML=block("최다 구매 고객",byOrders)+block("최다 방문 고객",byVisits)+block("리뷰왕",revRows)+block("가장 오래된 단골",loyal);
  }
}
if(admin)mountAdmin();else{
  const lookup=$("#lookupResult");
  if(lookup)new MutationObserver(()=>{const order=lookup.querySelector(".lookup-result");if(!order||order.querySelector("[data-extra-cancel]"))return;const id=order.querySelector("b")?.textContent?.replace("주문 ","");if(!id)return;const b=document.createElement("button");b.className="light-button";b.dataset.extraCancel="1";b.textContent="취소 요청";order.appendChild(b);b.onclick=async()=>{const o=orders.find(x=>x.id===id);if(!o)return alert("주문 정보를 찾지 못했어요.");await updateDoc(doc(db,"shoppingmall_orders",id),{cancelRequested:true,cancelRequestedAt:Date.now()});b.disabled=true;b.textContent="취소 요청 완료"};}).observe(lookup,{childList:true,subtree:true});
}

document.addEventListener("click",e=>{const b=e.target.closest("[data-pop-cat]");if(!b)return;
 let picks={};try{picks=JSON.parse(localStorage.getItem("object_popular_picks")||"{}")}catch(err){}
 const c=b.dataset.popCat,x={opt:"",value:b.dataset.popVal};const list=picks[c]||[];
 const i=list.findIndex(y=>y.value===x.value);if(i>=0)list.splice(i,1);else list.push(x);picks[c]=list;
 try{localStorage.setItem("object_popular_picks",JSON.stringify(picks))}catch(err){}
 renderExtra();});
