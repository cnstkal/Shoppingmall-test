import {bumpWish} from "./wishcount.js";
import { db, auth } from "./firebase.js";
import { collection, doc, setDoc, deleteDoc, addDoc, updateDoc, onSnapshot, getDocs, getDoc, query, where, writeBatch } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
function thumbUrl(u,w){u=String(u||"");return u.includes("res.cloudinary.com/")&&u.includes("/image/upload/")?u.replace("/image/upload/","/image/upload/f_auto,q_auto:good,c_limit,w_"+w+"/"):u}
const CLOUDINARY_CLOUD="dbljkloal", CLOUDINARY_PRESET="Everything";
const COL={products:"shoppingmall_products",orders:"shoppingmall_orders",reviews:"shoppingmall_reviews",notices:"shoppingmall_notices",coupons:"shoppingmall_coupons"};
const bulkSel=new Set();
const AUTO_REPLY_DEFAULTS=[{name:"배송 안내",text:"안녕하세요! 기다려 주셔서 감사합니다. 주문하신 상품은 결제 확인 후 배송 준비가 진행되며, 배송까지는 보통 2~3일 정도 소요되고 있어요. 최대한 빠르고 안전하게 받아보실 수 있도록 꼼꼼히 준비해서 보내드릴게요. 조금만 여유 있게 기다려 주시면 감사하겠습니다. 이용해 주셔서 감사합니다 :)"},{name:"재입고 안내 (재고 있음)",text:"안녕하세요! 문의 주셔서 감사합니다. 확인해 보니 현재 해당 상품은 구매 가능한 재고가 남아 있어요. 별도의 재입고를 기다리실 필요 없이 지금 바로 주문해 주셔도 됩니다. 재고는 주문 상황에 따라 변동될 수 있으니 구매를 원하신다면 편하실 때 주문 부탁드릴게요. 감사합니다 :)"},{name:"재입고 안내 (재고 없음)",text:"안녕하세요! 먼저 해당 상품에 관심 가져주시고 문의 남겨주셔서 감사합니다. 현재는 준비된 재고가 없어 바로 구매가 어려운 상태예요. 현지 거래처와 재입고 가능 여부 및 일정을 확인하며 재입고를 검토하고 있습니다. 다만 아직 확정된 입고 일정은 없는 점 양해 부탁드려요. 상품 페이지에서 재입고 알림을 켜두시면 입고 소식을 확인하실 수 있으니, 알림을 설정해 두시는 것을 추천드립니다. 기다려 주셔서 감사합니다 :)" },{name:"제안 검토",text:"안녕하세요! 소중한 제안 남겨 주셔서 감사합니다. 말씀해 주신 내용 잘 알겠어요. 좋은 의견 주셔서 정말 감사하고, 긍정적으로 검토해 보겠습니다. 앞으로도 편하게 의견 남겨 주세요 :)"}];
const autoReplies=AUTO_REPLY_DEFAULTS;
const MATERIAL_REPLIES=["인형","머그컵","뱃지","키링","아크릴","스티커","파우치","에코백","쿠션","피규어","의류","기타"];
function bulkUpdate(){const c=document.querySelector("#bulkCount");if(c)c.textContent="선택 "+bulkSel.size+"개"}
async function bulkApply(pct){
 const ids=[...bulkSel],targets=ids.map(id=>products.find(x=>String(x.id)===id)).filter(Boolean);
 if(!targets.length)return toast("상품을 먼저 선택해 주세요.");
 const batch=writeBatch(db);
 targets.forEach(p=>batch.update(doc(db,COL.products,String(p.id)),{salePrice:pct>0?Math.round(Number(p.price)*(1-pct/100)):0}));
 try{
  await batch.commit();
  targets.forEach(p=>p.salePrice=pct>0?Math.round(Number(p.price)*(1-pct/100)):0);
  toast(pct>0?targets.length+"개 상품에 "+pct+"% 할인을 적용했어요.":targets.length+"개 상품의 할인을 해제했어요.");
  renderProductRows();
 }catch(err){toast("적용 실패: "+err.message)}
}
document.addEventListener("change",e=>{
 if(e.target.id==="bulkAll"){
  document.querySelectorAll(".bulk-chk").forEach(b=>{b.checked=e.target.checked;e.target.checked?bulkSel.add(b.value):bulkSel.delete(b.value)});
  bulkUpdate();return;
 }
 if(e.target.classList.contains("bulk-chk")){e.target.checked?bulkSel.add(e.target.value):bulkSel.delete(e.target.value);bulkUpdate()}
});
document.addEventListener("click",e=>{
 if(e.target.closest("#bulkApply")){const v=Number($("#bulkPct").value);if(!(v>0&&v<100))return toast("1~99 사이 할인율을 입력해 주세요.");if(!confirm(bulkSel.size+"개 상품에 "+v+"% 할인을 적용할까요?"))return;bulkApply(v)}
 if(e.target.closest("#bulkClear")){if(!bulkSel.size)return toast("상품을 먼저 선택해 주세요.");if(!confirm("선택한 상품의 할인을 해제할까요?"))return;bulkApply(0)}
});

const GRADE_IDS={"A급":"gA","B급":"gB","불량":"gD"};
function applyGrades(p){
 const list=Object.entries(GRADE_IDS).map(([k,id])=>({k,raw:$("#"+id).value,rate:Number($("#"+id+"Rate").value)||0})).filter(g=>g.raw!=="");
 const vs={...(p.variantStock||{})};
 Object.keys(vs).filter(k=>k.startsWith("등급:")).forEach(k=>delete vs[k]);
 p.options=(p.options||[]).filter(o=>o.name!=="등급");
 if(!list.length){p.variantStock=vs;p.gradeRate={};return;}
 p.options=[...p.options,{name:"등급",values:list.map(g=>g.k)}];
 list.forEach(g=>vs["등급:"+g.k]=Math.max(0,Number(g.raw)||0));
 p.variantStock=vs;
 p.gradeRate=Object.fromEntries(list.map(g=>[g.k,Math.min(100,Math.max(0,g.rate))/100]));
 p.stock=list.reduce((n,g)=>n+Math.max(0,Number(g.raw)||0),0);
}
function gradeFill(p){
 const vs=p?.variantStock||{},gr=p?.gradeRate||{},defaults={"A급":0,"B급":30,"불량":50};
 Object.entries(GRADE_IDS).forEach(([k,id])=>{
  const has=Object.prototype.hasOwnProperty.call(vs,"등급:"+k);
  $("#"+id).value=has?vs["등급:"+k]:"";
  $("#"+id+"Rate").value=has?Math.round(Number(gr[k]||0)*100):defaults[k];
 });
}
const seed=[
{id:1,name:"데일리 체크 노트",category:"문구",price:6800,desc:"매일의 생각을 가볍게 기록하는 노트",stock:32,tag:"BEST",symbol:"O",tone:"#f9e9ef",options:[],type:"normal",limit:0},
{id:2,name:"오브제 세라믹 컵",category:"생활소품",price:18500,desc:"손에 편안하게 감기는 작은 세라믹 컵",stock:18,tag:"NEW",symbol:"◒",tone:"#f7e7ed",options:[],type:"normal",limit:0},
{id:3,name:"소프트 파우치",category:"패션잡화",price:12900,desc:"작은 소지품을 담기 좋은 데일리 파우치",stock:24,tag:"",symbol:"▱",tone:"#f3e5ed",options:[{name:"색상",values:["핑크","아이보리"]}],type:"normal",limit:0},
{id:4,name:"미니 데스크 램프",category:"생활소품",price:32900,desc:"책상 위에 은은한 빛을 더하는 조명",stock:9,tag:"NEW",symbol:"◉",tone:"#f8e8ee",options:[],type:"normal",limit:0},
{id:5,name:"컬러 메모 패드",category:"문구",price:4500,desc:"생각을 붙잡아두는 다섯 가지 색",stock:55,tag:"",symbol:"▤",tone:"#f8e9ef",options:[],type:"normal",limit:0},
{id:6,name:"데스크 오거나이저",category:"생활소품",price:21900,desc:"복잡한 책상 위를 정돈하는 작은 도구",stock:13,tag:"",symbol:"⌑",tone:"#f1e6ed",options:[],type:"normal",limit:0},
{id:7,name:"코튼 에코백",category:"패션잡화",price:15800,desc:"가볍고 넉넉하게, 매일 드는 에코백",stock:27,tag:"",symbol:"◡",tone:"#f7e9ee",options:[],type:"normal",limit:0},
{id:8,name:"우드 트레이",category:"생활소품",price:24000,desc:"자주 쓰는 물건을 담아두는 원목 트레이",stock:11,tag:"",symbol:"▱",tone:"#f4e8ed",options:[],type:"normal",limit:0}
];
const $=s=>document.querySelector(s), money=n=>Number(n||0).toLocaleString("ko-KR")+"원";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}},write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const toast=m=>{const t=$("#toast");if(!t)return;t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),4000)};
const OPERATING_COSTS=Object.freeze({monthlyServer:0,cardRate:3.4,inboundFreight:500,packaging:400,outboundShipping:2700});
let operatingCosts={...OPERATING_COSTS},products=[],orders=[],reviews=[],notices=[],coupons=[],cart=read("object_cart",[]).map(x=>({...x,cartKey:x.cartKey||String(x.id)+"_기본",optionText:x.optionText||"기본"})),wishlist=read("object_wishlist",[]),activeCategory="전체",currentProduct=null;
let promos=[];
const PROMO_COL="shoppingmall_promotions",DAY=86400000;
let procurementRows=[],procurementBusy=false,auctions=[];
const MATERIALS=[{key:"paper",name:"종이",base:1},{key:"plastic",name:"플라스틱",base:1},{key:"fabric",name:"원단",base:1},{key:"metal",name:"금속",base:1}];
let materialPrices=read("object_materials",null)||Object.fromEntries(MATERIALS.map(m=>[m.key,{index:1,at:0}]));
let intlMarket=read("object_intl_market",null)||{cny:{rate:190,at:0},freight:{perUnit:1500,at:0},customs:{rate:0.05,at:0}};
let ops=read("object_ops",null)||{warehouse:1,insured:false,purchases:[],defectLoss:0,accidentLoss:0,lastDay:""};
ops={warehouse:1,insured:false,purchases:[],defectLoss:0,accidentLoss:0,lastDay:"",...ops};
const WAREHOUSE=[{lv:1,cap:50,rent:0},{lv:2,cap:150,rent:300000},{lv:3,cap:400,rent:800000}];
const warehouseNow=()=>WAREHOUSE.find(w=>w.lv===ops.warehouse)||WAREHOUSE[0];
const totalStock=()=>products.reduce((s,p)=>s+Math.max(0,Number(p.stock)||0),0);
const saveOps=()=>write("object_ops",ops);
const PROC_COL="shoppingmall_procurement";
const procStatusLabel={available:"매입 가능",limited:"공급 부족",unavailable:"일시 품절",discontinued:"단종"};
async function ensureProcurement(){
  const now=Date.now(),snap=await getDocs(collection(db,PROC_COL)),known=new Map(snap.docs.map(d=>[d.id,d.data()]));
  for(const p of products){
    const key=String(p.id),old=known.get(key);
    if(!old){const base=Math.max(0,Number(p.cost)||0);await setDoc(doc(db,PROC_COL,key),{productId:key,productName:p.name,baseCost:base,currentCost:base,status:"available",supplier:"기본 공급처",minOrder:1,availableQty:100,lastEvent:"최초 등록",updatedAt:now,nextEventAt:now+Math.floor(20+Math.random()*70)*60000,history:[]});}
    else {const patch={};if(old.productName!==p.name)patch.productName=p.name;if(!old.nextEventAt||Number(old.nextEventAt)-now>4*3600000)patch.nextEventAt=now+Math.floor(20+Math.random()*70)*60000;if(Object.keys(patch).length)await updateDoc(doc(db,PROC_COL,key),patch);}
  }
  const fresh=await getDocs(collection(db,PROC_COL));procurementRows=fresh.docs.map(d=>({...d.data(),id:d.id})).filter(x=>products.some(p=>String(p.id)===String(x.productId)));
}
// 공급처 사건: 가격, 공급량, 공급처, 배송, 품질이 함께 흔들림
const SUPPLIERS=["한빛 도매","바다 물류","그린 팩토리","유니 소싱","달빛 공방"];
function rollMaterials(){
  const now=Date.now();
  for(const m of MATERIALS){
    const state=materialPrices[m.key]||{index:1,at:0};
    if(now-Number(state.at||0)<24*3600000)continue;
    let idx=Number(state.index||1);
    const shock=Math.random()<0.05?(Math.random()<0.5?1.2:0.85):1;
    idx=idx*(1+(Math.random()-0.5)*0.06)*shock;
    materialPrices[m.key]={index:Math.max(0.7,Math.min(1.5,idx)),at:now};
  }
  write("object_materials",materialPrices);
}
function rollIntlMarket(){
  const now=Date.now();
  if(now-Number(intlMarket.cny.at||0)>=24*3600000){
    const r=Number(intlMarket.cny.rate||190)*(1+(Math.random()-0.5)*0.02);
    intlMarket.cny={rate:Math.round(Math.max(170,Math.min(210,r))),at:now};
  }
  if(now-Number(intlMarket.freight.at||0)>=24*3600000){
    const shock=Math.random()<0.08?(Math.random()<0.5?1.4:0.8):1;
    const f=Number(intlMarket.freight.perUnit||1500)*(1+(Math.random()-0.5)*0.1)*shock;
    intlMarket.freight={perUnit:Math.round(Math.max(800,Math.min(3000,f))),at:now};
  }
  if(now-Number(intlMarket.customs.at||0)>=24*3600000){
    const c=Number(intlMarket.customs.rate??0.05)+(Math.random()-0.5)*0.01;
    intlMarket.customs={rate:Math.max(0.02,Math.min(0.1,c)),at:now};
  }
  write("object_intl_market",intlMarket);
}
function isChinaSourced(p){return /중국|China/i.test(String(p?.origin||""));}
function landedCost(p){
  const base=Number(p?.cost||0);
  if(!base||!isChinaSourced(p))return base;
  const krw=base*(Number(intlMarket.cny.rate||190)/190);
  const freight=Number(intlMarket.freight.perUnit||1500);
  const customs=(krw+freight)*Number(intlMarket.customs.rate??0.05);
  return Math.round(krw+freight+customs);
}
function materialMultiplier(category){
  const map={"문구":"paper","패션잡화":"fabric","생활소품":"plastic","키링":"metal","가챠":"plastic","쿠지":"plastic"};
  const key=map[category]||"paper";
  return Number(materialPrices[key]?.index||1);
}
function procurementEvent(row){
  const roll=Math.random(),old=Math.max(0,Number(row.currentCost)||0),base=Math.max(0,Number(row.baseCost)||0),ref=old||base||1000;
  const prod=products.find(x=>String(x.id)===String(row.productId)),mat=materialMultiplier(prod?.category);
  const adjRef=Math.round(ref*mat);

  const span=(a,b)=>a+Math.random()*(b-a),int=(a,b)=>Math.floor(span(a,b+1));
  let status=row.status||"available",cost=old,event="",qty=Number(row.availableQty??100),minOrder=Number(row.minOrder||1),supplier=row.supplier||"기본 공급처";const originalStatus=status,originalQty=qty;
  if(status==="discontinued"){
    if(roll<.12){
      const alternatives=SUPPLIERS.filter(x=>x!==supplier);
      supplier=alternatives[int(0,alternatives.length-1)]||SUPPLIERS[int(0,SUPPLIERS.length-1)];
      cost=Math.max(0,Math.round(adjRef*span(.75,1.4)));
      status=Math.random()<.78?"available":"limited";
      qty=status==="available"?int(15,100):int(1,12);
      minOrder=int(1,5);
      event="대체 공급처 발견 · "+supplier;
    }else{qty=0;event="대체 공급처 탐색 중";}
  }
  else if(roll<.2){cost=Math.round(adjRef*(1+span(.08,.3)));event="매입가 상승";}
  else if(roll<.34){cost=Math.max(0,Math.round(adjRef*(1-span(.05,.23))));event="매입가 하락";}
  else if(roll<.42){cost=Math.round(adjRef*(1+span(.15,.3)));event="원자재값 급등";}
  else if(roll<.48){cost=Math.round(adjRef*.9);qty=int(20,60);minOrder=10;event="시즌 대량 할인";}
  else if(roll<.54){status="limited";qty=int(1,12);event="공급 부족";}
  else if(roll<.6){status="unavailable";qty=0;event="공장 가동 중단";}
  else if(roll<.65){status="unavailable";qty=0;event="품질 불량 리콜";}
  else if(roll<.7){supplier=SUPPLIERS[int(0,SUPPLIERS.length-1)];cost=Math.round(adjRef*span(.9,1.15));qty=int(30,150);event="공급처 변경 · "+supplier;}
  else if(roll<.75){qty=Math.floor(qty/2);event="해외 배송 지연";}
  else if(roll<.8){status="discontinued";qty=0;event="공급처 단종";}
  else if(roll<.82){status="unavailable";qty=0;event="물류 대란";}
  else if(roll<.84){qty=Math.floor(qty/3);event="택배사 파업";}
  else if(roll<.86){qty=Math.floor(qty/2);event="물류센터 처리 지연";}
  else if(roll<.88){status="limited";qty=int(0,10);event="특정 지역 배송 중단";}
  else if(roll<.9){minOrder=int(5,20);event="배송 지연으로 취소율 상승";}
  else if(roll<.95){status="available";qty=int(20,200);event="재입고";}
  else if(roll<.97){minOrder=int(5,20);event="대량 매입 조건 변경";}
  else if(roll<.98){cost=Math.round(adjRef*.5);status="available";qty=int(30,80);minOrder=1;event="재고 대박 · 오래된 재고 특가 제안";}
  else{status="available";qty=Math.max(qty,100);event="생산량 증산 소식";}
  if(status!==originalStatus&&Math.random()<.25){status=originalStatus;qty=originalQty;event="공급 상태 유지 · "+event;}
   if(cost>0&&prod&&isChinaSourced(prod))cost=landedCost({...prod,cost});
  const entry={at:Date.now(),event,previousCost:old,currentCost:cost,status,availableQty:qty,minOrder,supplier};
  return {...row,supplier,currentCost:cost,status,availableQty:qty,minOrder,lastEvent:event,updatedAt:Date.now(),nextEventAt:Date.now()+(status==="discontinued"?Math.floor(30+Math.random()*24):Math.floor(24+Math.random()*24))*3600000,history:[entry,...(row.history||[])].slice(0,20)};
}
const RARE_EVENTS=[
 {p:.003,apply:async row=>{
  const loss=Math.max(0,Number(row.prepaid||0));
  if(loss>0)await window.cashRecord?.({type:"loss",amount:-loss,note:"선입금 손실 · "+row.productName});
  return {status:"discontinued",availableQty:0,prepaid:0,event:"제조사 파산"+(loss?" · 선입금 "+money(loss)+" 손실":"")};
 }},
 {p:.003,apply:async row=>{
  const pid=String(row.productId),p=products.find(x=>String(x.id)===pid),stock=Number(p?.stock||0),cost=Number(row.currentCost||row.baseCost||0);
  const vs=Object.fromEntries(Object.keys(p?.variantStock||{}).map(k=>[k,0]));
  if(p){await updateDoc(doc(db,COL.products,pid),{stock:0,variantStock:vs});p.stock=0;p.variantStock=vs;}
  if(stock*cost>0)await window.cashRecord?.({type:"loss",amount:-stock*cost,note:"결함 회수 폐기 · "+row.productName+" "+stock+"개"});
  return {status:"discontinued",availableQty:0,event:"결함 로트 전량 회수 · "+stock+"개 폐기 · 재매입처 탐색 가능"};
 }},
 {p:.003,apply:async row=>{
  return {status:"unavailable",availableQty:0,event:"통관 보류"};
 }},
 {p:.003,apply:async row=>{
  const ref=Math.max(0,Number(row.currentCost||row.baseCost||0));
  return {status:"available",availableQty:Math.round(60+Math.random()*120),minOrder:1,currentCost:Math.round(ref*.5),event:"경쟁사 폐업 · 재고 헐값 처분"};
 }}
];
async function pickRare(row){
 let r=Math.random(),acc=0;
 for(const ev of RARE_EVENTS){acc+=ev.p;if(r<acc)return ev.apply(row);}
 return null;
}
function rareMerge(row,ev){
 const {event,...patch}=ev,now=Date.now();
 return {...row,...patch,lastEvent:event,updatedAt:now,nextEventAt:now+Math.floor(24+Math.random()*24)*3600000,
  history:[{at:now,event,previousCost:Number(row.currentCost)||0,currentCost:patch.currentCost??(Number(row.currentCost)||0),status:patch.status||row.status,availableQty:patch.availableQty??row.availableQty,minOrder:patch.minOrder??row.minOrder,supplier:row.supplier},...(row.history||[])].slice(0,20)};
}
async function runProcurementMarket(){
  if(procurementBusy)return false;procurementBusy=true;let changed=false;
  try{rollMaterials();rollIntlMarket();rollOps();rollAccidents();rollLifecycle();await ensureProcurement();const now=Date.now();for(const row of procurementRows){if(Number(row.nextEventAt||0)<=now){const rare=await pickRare(row);const next=rare?rareMerge(row,rare):procurementEvent(row);await setDoc(doc(db,PROC_COL,row.id),next);changed=true;if(row.exclusive&&["limited","unavailable","discontinued"].includes(next.status)){const pen=Math.round(Number(row.minOrder||1)*Number(next.currentCost||0)*0.1);window.cashRecord?.({type:"penalty",amount:-pen,note:"독점 계약 위약금"});toast("독점 계약 위약금 "+money(pen));}}}
  if(changed)await ensureProcurement();return changed;}finally{procurementBusy=false;}
}
let procurementTimer=null,procurementBooting=false;
async function bootProcurementAutomation(){
  if(!isAdmin||procurementBooting)return;procurementBooting=true;
  try{
    await ensureProcurement();
    const navType=performance.getEntriesByType("navigation")[0]?.type;
    const manualReload=view==="procurement"&&navType==="reload";
    if(view!=="procurement"||manualReload){await runProcurementMarket();await settleAuctions();}
    if(!procurementTimer)procurementTimer=setInterval(async()=>{
      if(view==="procurement")return;
      try{await settleAuctions();await runProcurementMarket();}
      catch(err){console.error("Procurement automation:",err)}
    },30000);
  }catch(err){console.error("Procurement automation init:",err)}
  finally{procurementBooting=false;}
}
// 쿠지·가챠는 라인업에서 수량을 정하므로 매입 대상에서 제외
// 매입 목록에 보여줄 현재 판매 재고와 썸네일 (상품 관리와 같은 모양)
function refreshProcurementStockCells(){document.querySelectorAll("[data-proc-stock]").forEach(el=>{const p=products.find(x=>String(x.id)===String(el.dataset.procStock));el.textContent=p?Number(p.stock||0)+"개":"-";});}
function stockOf(r){const q=products.find(x=>String(x.id)===String(r.productId));return q?Number(q.stock||0)+"개":"-"}
function catOf(r){const q=products.find(x=>String(x.id)===String(r.productId));return q?(q.category||q.type||"GOODS"):"-"}
function thumbOf(r){const q=products.find(x=>String(x.id)===String(r.productId));return q?.image?'<img loading="lazy" decoding="async" src="'+esc(thumbUrl(q.image,120))+'" alt="" style="width:44px;height:44px;object-fit:cover;border-radius:6px;flex:none">':""}
function buyButton(r){
 const p=products.find(x=>String(x.id)===String(r.productId));
 if(p&&(p.type==="kuji"||p.type==="gacha"||p.category==="가챠"))return '<small>상품 수정에서 수량 변경</small>';
 const ok=(r.status==="available"||r.status==="limited")&&Number(r.availableQty)>=Number(r.minOrder||1);
 if(!ok)return '<button type="button" class="small-btn" data-find="'+esc(r.id)+'">매입처 찾기</button>';
 return '<div style="display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap"><button type="button" class="small-btn" data-nego="'+esc(r.id)+'"'+(ok?'':' disabled')+'>협상</button><button type="button" class="small-btn" data-buy="'+esc(r.id)+'"'+(ok?'':' disabled')+'>'+(ok?'매입하기':'매입 불가')+'</button></div>';
}
async function findSupplier(id){
 const r=procurementRows.find(x=>x.id===id),p=r&&products.find(x=>String(x.id)===String(r.productId));
 if(!r||!p||(p.type==="kuji"||p.type==="gacha"||p.category==="가챠")||!(Number(p.stock||0)<=0||["unavailable","discontinued"].includes(r.status)))return;
 {const until=Number(r.findCooldownUntil||0);if(until>Date.now()+3*60000)r.findCooldownUntil=0;if(Date.now()<Number(r.findCooldownUntil||0)){const left=Math.ceil((Number(r.findCooldownUntil)-Date.now())/1000),mm=Math.floor(left/60),ss=String(left%60).padStart(2,"0"),at=new Date(Number(r.findCooldownUntil)).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit"});return toast("잠깐만 기다려 주세요. "+mm+"분 "+ss+"초 남았어요. ("+at+" 이후 가능)")}}
 const ok=Math.random()<0.5;
 const patch={findCooldownUntil:Date.now()+3*60000};
 if(ok){
  const supplier=SUPPLIERS[Math.floor(Math.random()*SUPPLIERS.length)];
  const cost=Math.round(Number(r.baseCost||r.currentCost||1000)*(0.7+Math.random()*0.9));
  Object.assign(patch,{status:"limited",supplier,currentCost:cost,availableQty:Math.floor(5+Math.random()*15),minOrder:1,lastEvent:"신규 매입처 발견 · "+supplier,history:[{at:Date.now(),event:"신규 매입처 발견 · "+supplier,currentCost:cost,status:"limited"},...(r.history||[])].slice(0,20)});
  toast("매입처를 찾았어: "+supplier);
 }else{
  patch.lastEvent="매입처 찾기 실패";
  toast("매입처를 찾지 못했어.");
 }
 await updateDoc(doc(db,PROC_COL,r.id),patch);
 Object.assign(r,patch);
 if($("#procurementMount"))$("#procurementMount").innerHTML=procurementPanel();
}
let buying=false;
// 옵션별 매입 가능 수량: 매입처 전체 수량(availableQty)을 옵션별로 나눠 보관. 합계가 맞지 않으면(공급 이벤트로 바뀐 경우) 다시 균등 배분.
function optKeysOf(p){return (p.options||[]).length===1?p.options[0].values.map(v=>p.options[0].name+":"+v).filter(k=>Object.prototype.hasOwnProperty.call(p.variantStock||{},k)):Object.keys(p.variantStock||{})}
function optionAvailOf(r,keys){const total=Math.max(0,Number(r.availableQty||0)),base=r.optionAvail||{};const ok=keys.length>0&&keys.every(k=>base[k]!==undefined)&&keys.reduce((s,k)=>s+Math.max(0,Number(base[k])||0),0)===total;if(ok)return Object.fromEntries(keys.map(k=>[k,Math.max(0,Number(base[k])||0)]));const even=Math.floor(total/Math.max(1,keys.length)),rem=total-even*keys.length;return Object.fromEntries(keys.map((k,i)=>[k,even+(i<rem?1:0)]))}
// 매입 창: 옵션·수량을 고르고 총액을 보여준 뒤 확정 (브라우저 팝업 대신 화면 안에 표시)
function buyStock(id){
 const r=procurementRows.find(x=>x.id===id),p=r&&products.find(x=>String(x.id)===String(r.productId));if(!p||buying)return;
 const deal=activeDeal(r),min=Math.max(Number(r.minOrder||1),deal?deal.min:1),bonus=deal?.bonus||0,max=Math.max(0,(optKeysOf(p).length?Object.values(optionAvailOf(r,optKeysOf(p))).reduce((a,b)=>a+b,0):Number(r.availableQty||0))-bonus),price=deal?deal.price:Number(r.currentCost||0);const bulkPct=!deal&&Math.random()<0.5?(3+Math.floor(Math.random()*6)):0;const unitFor=q=>(bulkPct&&q>=10)?Math.round(price*(100-bulkPct)/100):price;
 if(max<min)return alert("지금 매입할 수 있는 수량이 부족해.");
 const opts=optKeysOf(p),cap=opts.length?optionAvailOf(r,opts):{};
 let d=$("#buyDialog");
 if(!d){d=document.createElement("dialog");d.id="buyDialog";d.style.cssText="width:min(92vw,380px);border:0;border-radius:16px;padding:20px;box-shadow:0 12px 50px #0004";document.body.append(d);}
 let qty=min,qtys=Object.fromEntries(opts.map(k=>[k,0]));const totalQ=()=>opts.length?Object.values(qtys).reduce((a,b)=>a+b,0):qty;
 const clamp=v=>Math.min(max,Math.max(min,Math.round(Number(v)||min)));
 const draw=()=>{
  d.innerHTML='<div style="display:flex;justify-content:space-between;gap:8px;align-items:start"><b style="font-size:16px">'+esc(p.name)+'</b><button type="button" data-bc style="border:0;background:none;font-size:20px;line-height:1">✕</button></div>'
   +'<p class="form-note" style="margin:8px 0 14px">'+(deal?'합의가 '+money(price)+(bonus?' · 덤 '+bonus+'개':''):'개당 '+money(price))+' · '+min+'~'+max+'개 매입 가능</p>'
   +(opts.length?'<div style="display:grid;gap:6px;margin-bottom:14px">'+opts.map(k=>'<label style="display:flex;align-items:center;gap:8px;padding:10px 12px;border:1px solid #ddd;border-radius:8px"><span style="flex:1">'+esc(k.replace(/^[^:]*:/,''))+'</span><small style="color:#777">재고 '+Number(p.variantStock[k]||0)+' · 매입가능 '+cap[k]+'</small><input type="number" inputmode="numeric" min="0" max="'+cap[k]+'" data-ov="'+esc(k)+'" value="'+qtys[k]+'" style="width:76px;text-align:center;margin:0"></label>').join("")+'</div>':'')
   +(opts.length?'':'<div style="display:flex;align-items:center;justify-content:center;gap:12px;margin-bottom:14px"><button type="button" data-qm class="small-btn" style="width:46px;height:46px;font-size:22px">−</button><input id="buyQty" type="number" inputmode="numeric" value="'+qty+'" style="width:110px;text-align:center;font-size:20px;font-weight:800;margin:0"><button type="button" data-qp class="small-btn" style="width:46px;height:46px;font-size:22px">＋</button></div>')
   +'<div style="display:flex;justify-content:space-between;font-weight:800;font-size:17px;margin-bottom:16px"><span>총 금액</span><span id="buyTotal">'+money(unitFor(totalQ())*totalQ())+'</span></div>'
   +'<div style="display:grid;grid-template-columns:1fr 1.4fr;gap:8px"><button type="button" class="small-btn" data-bc>취소</button><button type="button" class="dark-button" data-bok>'+totalQ()+'개 매입 확정</button></div>';
 };
 d.onclick=e=>{
  if(e.target.closest("[data-bc]"))return d.close();
  if(e.target.closest("[data-qm]")){qty=clamp(qty-1);return draw();}
  if(e.target.closest("[data-qp]")){qty=clamp(qty+1);return draw();}
  if(e.target.closest("[data-bok]")){
   if(opts.length){const lines=opts.filter(k=>qtys[k]>0).map(k=>({key:k,qty:qtys[k]}));const v=lines.reduce((a,l)=>a+l.qty,0);if(!v||v<min||v>max)return alert(min+"~"+max+"개 사이로 옵션 수량을 입력해 줘.");if(lines.some((l,i)=>l.qty+(i===0?bonus:0)>(cap[l.key]||0)))return alert("옵션별 매입 가능 수량을 넘었어. 옵션마다 표시된 매입가능 수만큼만 담아 줘.");return doBuyMulti(r,p,lines,price,bonus,d,unitFor(v));}
   const v=Number($("#buyQty")?.value);if(!Number.isInteger(v)||v<min||v>max)return alert(min+"~"+max+"개 사이 숫자로 입력해 줘.");return doBuy(r,p,v,"",unitFor(v),bonus,d);}
 };
 d.onchange=e=>{if(e.target.dataset.ov){const k=e.target.dataset.ov;qtys[k]=Math.min(cap[k]||0,Math.max(0,Math.round(Number(e.target.value)||0)));draw();}};
 d.oninput=e=>{if(opts.length&&e.target.dataset.ov&&$("#buyTotal")){const t=totalQ();$("#buyTotal").textContent=money(unitFor(t)*t)}if(e.target.id==="buyQty"){const v=Number(e.target.value);if(Number.isFinite(v)&&$("#buyTotal"))$("#buyTotal").textContent=money(unitFor(Math.max(0,Math.round(v)))*Math.max(0,Math.round(v)));}};
 draw();if(!d.open)d.showModal();
}
async function doBuyMulti(r,p,lines,price,bonus,d,unit){
 buying=true;
 try{
  const max=Number(r.availableQty||0),have=Math.max(0,Number(p.stock)||0),qty=lines.reduce((a,l)=>a+l.qty,0),add=qty+bonus,old=Number(p.cost)||price;
  const cap=optionAvailOf(r,optKeysOf(p)),nextCap={...cap};lines.forEach((l,i)=>{nextCap[l.key]=Math.max(0,(cap[l.key]||0)-l.qty-(i===0?bonus:0))});
  let bad=0;for(let i=0;i<qty;i++)if(Math.random()<0.03)bad++;
  const good=add-bad,vs={...(p.variantStock||{})};let badLeft=bad;
  lines.forEach((l,i)=>{const b=Math.min(badLeft,l.qty);badLeft-=b;vs[l.key]=Number(vs[l.key]||0)+l.qty-b+(i===0?bonus:0)});
  const changes={stock:have+good,cost:Math.round((old*have+price*qty)/Math.max(1,have+add)),variantStock:vs};
  await updateDoc(doc(db,COL.products,String(p.id)),changes);
  const entry={at:Date.now(),event:"매입 "+qty+"개 (옵션별)"+(bonus?" (+덤 "+bonus+")":"")+" · "+money(unit*qty),currentCost:price};
  const prevNego=r.nego||{};const patch={nego:{...prevNego,deal:null,rel:Math.min(100,Number(prevNego.rel||0)+5),deals:Number(prevNego.deals||0)+1},availableQty:Object.values(nextCap).reduce((a,b)=>a+b,0),optionAvail:nextCap,lastEvent:entry.event,history:[entry,...(r.history||[])].slice(0,20)};
  await updateDoc(doc(db,PROC_COL,r.id),patch);Object.assign(r,patch);
  d.close();
  window.cashRecord?.({type:"purchase",amount:-price*qty,note:p.name+" "+qty+"개 (옵션별)"+(bonus?" (+덤 "+bonus+")":"")});
  ops.purchases.push({at:Date.now(),amount:price*qty});ops.defectLoss=(ops.defectLoss||0)+price*bad;saveOps();
  if($("#procurementMount"))$("#procurementMount").innerHTML=procurementPanel();
  toast("매입했어. 재고 "+changes.stock+"개");
 }catch(err){alert("매입 실패: "+err.message)}finally{buying=false}
}
async function doBuy(r,p,qty,variant,price,bonus,d){
 buying=true;
 try{
  const max=Number(r.availableQty||0),have=Math.max(0,Number(p.stock)||0),old=Number(p.cost)||price,add=qty+bonus;
  let bad=0;for(let i=0;i<qty;i++)if(Math.random()<0.03)bad++;
  const good=add-bad;
  const changes={stock:have+good,cost:Math.round((old*have+price*qty)/Math.max(1,have+add))};
  if(variant)changes.variantStock={...p.variantStock,[variant]:Number(p.variantStock[variant]||0)+good};
  await updateDoc(doc(db,COL.products,String(p.id)),changes);
  const entry={at:Date.now(),event:"매입 "+qty+"개"+(bonus?" (+덤 "+bonus+")":"")+" · "+money(price*qty),currentCost:price};
  const prevNego=r.nego||{};const patch={nego:{...prevNego,deal:null,rel:Math.min(100,Number(prevNego.rel||0)+5),deals:Number(prevNego.deals||0)+1},availableQty:Math.max(0,max-qty-bonus),lastEvent:entry.event,history:[entry,...(r.history||[])].slice(0,20)};
  await updateDoc(doc(db,PROC_COL,r.id),patch);Object.assign(r,patch);
  d.close();
  window.cashRecord?.({type:"purchase",amount:-price*qty,note:p.name+" "+qty+"개"+(bonus?" (+덤 "+bonus+")":"")});
  ops.purchases.push({at:Date.now(),amount:price*qty});ops.defectLoss=(ops.defectLoss||0)+price*bad;saveOps();
  if($("#procurementMount"))$("#procurementMount").innerHTML=procurementPanel();
  toast("매입했어. 재고 "+changes.stock+"개");
 }catch(err){alert("매입 실패: "+err.message)}finally{buying=false}
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-buy]");if(b)buyStock(b.dataset.buy)});
document.addEventListener("click",e=>{const f=e.target.closest("[data-find]");if(f)findSupplier(f.dataset.find)});
document.addEventListener("click",e=>{const f=e.target.closest("[data-pfilter]");if(!f)return;procFilter=f.dataset.pfilter;if($("#procurementMount"))$("#procurementMount").innerHTML=procurementPanel();});
document.addEventListener("change",e=>{if(e.target.id==="procCategory")procCategory=e.target.value;else if(e.target.id==="procSort")procSort=e.target.value;else return;if($("#procurementMount"))$("#procurementMount").innerHTML=procurementPanel();});
document.addEventListener("keydown",e=>{if(e.key!=="Enter"&&e.key!==" ")return;const f=e.target.closest("[data-pfilter]");if(!f)return;e.preventDefault();f.click();});
// 공급처 협상: 채팅 방식 (AI 호출 없음)
const NEGO_TRIES=3,NEGO_REST=3*3600000,DEAL_TIME=3600000,EXCL_TIME=6*3600000,LOG_MAX=60;
const pick=a=>a[Math.floor(Math.random()*a.length)];
const YES=/^(좋|네|응|수락|콜|오케이|ok|ㅇㅋ|그래요|그럼요|해요)/i,NO=/^(싫|아니|거절|안할|안 할|취소|패스)/;
const SMALLTALK=["네, 말씀하세요.","요즘 물량이 들쭉날쭉해서 정신없네요.","가격은 숫자로 제안 주시면 검토해 볼게요. 예: 7000원 / 15%","거래를 꾸준히 하시면 조건도 생각해 볼게요."];
const SCENES=[["기분 좋은 날",.2,"어서 오세요! 오늘 기분이 좋네요 😊"],["월말 실적 마감",.25,"마침 잘 오셨어요. 이번 달 실적이 좀 모자라서요..."],["창고 정리 중",.2,"창고 비우는 중이라 정신이 없네요. 많이 가져가실래요?"],["평범한 날",0,"안녕하세요, 무엇을 도와드릴까요?"],["바쁜 시간",-.1,"지금 좀 바빠서요. 용건만 짧게 부탁드려요."],["까칠한 담당자",-.2,"네. 말씀하세요. 가격표는 보셨죠?"],["신입 담당자",.1,"안, 안녕하세요! 제가 들어온 지 얼마 안 돼서요..."],["원자재값 인상",-.25,"요즘 원가가 올라서 저희도 힘들어요."]];
function sceneOf(r){let h=0;for(const c of String(r.id)+Math.floor(Date.now()/NEGO_REST))h=(h*31+c.charCodeAt(0))>>>0;return SCENES[h%SCENES.length]}
const activeDeal=r=>r.nego?.deal&&r.nego.deal.until>Date.now()?r.nego.deal:null;
function negoOf(r){const n=r.nego||{},now=Date.now(),cool=!!n.resetAt&&n.resetAt>now;const left=cool?0:(n.resetAt&&n.resetAt<=now?NEGO_TRIES:(n.left??NEGO_TRIES));return{left,cool,resetAt:n.resetAt||0,deal:activeDeal(r),log:n.log||[],rel:Number(n.rel||0),deals:Number(n.deals||0),pending:n.pending||null}}
function parseOffer(text){const m=text.replace(/,/g,"").match(/(\d+(?:\.\d+)?)\s*(원|%|퍼)?/);if(!m)return null;const n=Number(m[1]);if(m[2]==="%"||m[2]==="퍼")return{pct:n};if(m[2]==="원"||n>=100)return{price:Math.round(n)};return{pct:n}}
let negoBusy=false;
async function negoSend(r,text){
 const n=negoOf(r),t=String(text||"").trim();if(!t||negoBusy)return;
 if(n.cool&&!n.pending)return toast("협상 기회를 모두 썼어요. 잠시 후 다시 얘기해 주세요.");
 negoBusy=true;
 try{
  const cost=Number(r.currentCost||0),now=Date.now(),short=t.length<=12;
  const add=[{who:"me",text:t}],say=s=>add.push({who:"seller",text:s});
  let left=n.left,rel=n.rel,deal=n.deal,pending=n.pending,resetAt=n.resetAt;
  if(pending&&short&&YES.test(t)){
   if(pending.type==="counter")deal={price:pending.price,min:1,bonus:0,until:now+DEAL_TIME};
   if(pending.type==="exclusive")deal={price:Math.round(cost*(1+pending.pct/100)),min:10,bonus:2,until:now+EXCL_TIME,exclusive:true};
   if(pending.type==="bonus")deal={price:cost,min:1,bonus:pending.bonus,until:now+DEAL_TIME};
   rel=Math.min(100,rel+3);pending=null;say(pick(["좋아요, 거래 확정이에요!","그럼 그렇게 해요. 주문 넣어 주세요."]));
  }else if(pending&&short&&NO.test(t)){pending=null;say(pick(["알겠어요. 없던 얘기로 해요.","그럼 다음 기회에요."]))}
  else{
   const offer=parseOffer(t),wantsStock=/재고|더 주|얹|덤|추가로|더 줘/.test(t),wantsExcl=/독점|전속|단독/.test(t);
   if(!offer&&!wantsStock&&!wantsExcl){say(pick(SMALLTALK))}
   else{
    if(n.cool)return toast("협상 기회를 모두 썼어요. 잠시 후 다시 얘기해 주세요.");
    left--;add.push({who:"sys",text:"제안 기회 "+Math.max(0,left)+"번 남음"});
    const mood=sceneOf(r)[1],relBoost=rel/200;
    if(wantsExcl&&!offer&&!wantsStock){
     if(rel>=40&&Math.random()<rel/100){pending={type:"exclusive",pct:-8};say("독점으로 가시겠어요? 대신 최소 10개 이상, 개당 8% 싸게 드릴게요. 좋으면 '좋아요'라고 해주세요.")}
     else say(pick(["독점은 아직 거래가 더 쌓여야 가능해요.","지금 관계로는 어렵겠어요. 거래 먼저 해봐요."]));
    }else if(wantsStock&&!offer){
     if(Math.random()<.15+rel/120+mood){
      if(Math.random()<.5){const bonus=1+Math.floor(Math.random()*(2+Math.floor(rel/20)));deal={price:deal?.price??cost,min:1,bonus,until:now+DEAL_TIME};say(pick(["재고 "+bonus+"개 얹어드릴게요!","창고에 남은 거 "+bonus+"개 챙겨드릴게요."]))}
      else{const pct=5+Math.floor(Math.random()*(rel/10+5)),base=deal?.until>now?Number(deal.price):cost,nextPrice=Math.max(1,Math.round(base*(1-pct/100)));deal={price:nextPrice,min:1,bonus:0,until:now+DEAL_TIME};say(pick(["기존 협상가 "+money(base)+"에서 추가로 "+pct+"% 빼드릴게요!","에이, 기분이다! 기존 가격에서 "+pct+"% 더 깎아 "+money(nextPrice)+"에 드릴게요."]))}
     }else say(pick(["재고는 지금 빠듯해요.","그건 조금 어렵겠어요."]));
    }else{
     const base=deal?.until>now?Number(deal.price):cost,offerPrice=offer.price??Math.round(base*(1-offer.pct/100)),ratio=cost?offerPrice/cost:1;
     if(offerPrice<Math.round(base*.9)){
      const counter=Math.max(1,Math.round(base*.9));
      pending={type:"counter",price:counter};
      say("에이, 너무 깎으셨네. 기분 나빠요 😅 그냥 기존 협상가에서 10% 할인한 "+money(counter)+"원으로 하죠. 괜찮으면 '좋아요'라고 해주세요.");
     }else{
     const chance=Math.min(.95,Math.max(.03,.9-(1-ratio)*4+relBoost+mood+(Math.random()*.2-.1)));
     if(Math.random()<chance){
      let price=offerPrice,bonus=0;
      if(rel>=30&&Math.random()<rel/150)bonus=1+Math.floor(Math.random()*(2+Math.floor(rel/25)));
      let big=false;if(Math.random()<rel/300){price=Math.round(price*.93);big=true}
      deal={price,min:1,bonus,until:now+DEAL_TIME};rel=Math.min(100,rel+2);
      say(pick(["좋아요, "+money(price)+"에 드릴게요!","그 가격 괜찮네요. 거래 가능해요."])+(bonus?" 덤 "+bonus+"개도 얹어드릴게요.":"")+(big?" 사장님이 7% 더 빼주셨어요!":""));
      if(rel>=70&&Math.random()<.25){pending={type:"exclusive",pct:-8};say("혹시 독점으로 거래해 볼 생각 있어요? 좋으면 '좋아요'라고 해주세요.")}
     }else if(ratio<.75&&Math.random()<.25){left=0;resetAt=now+NEGO_REST;deal=null;rel=Math.max(0,rel-5);say("그 가격이면 얘기 끝이에요.")}
     else if(Math.random()<.4){const counter=Math.round((offerPrice+cost)/2);pending={type:"counter",price:counter};say("그럼 "+money(counter)+"는 어때요? 좋으면 '좋아요'라고 해주세요.")}
     else say(pick(["그 가격으로는 어렵겠어요.","저희도 남는 게 없어요.","윗선이 허락 안 할 거예요.","조금만 더 현실적으로 봐 주세요."]));
     }
    }
    if(left<=0&&!(resetAt>now)){resetAt=now+NEGO_REST;say("협상 기회를 모두 썼어요. 3시간 뒤 다시 얘기해요.")}
   }
  }
  const nego={left:Math.max(0,left),resetAt,rel,deals:n.deals,deal,pending,log:[...n.log,...add].slice(-LOG_MAX)};
  await updateDoc(doc(db,PROC_COL,r.id),{nego});Object.assign(r,{nego});
  if($("#procurementMount"))$("#procurementMount").innerHTML=procurementPanel();
  negoOpen(r.id);
 }catch(err){alert("협상 저장 실패: "+err.message)}finally{negoBusy=false}
}
function negoOpen(id){
 const r=procurementRows.find(x=>x.id===id);if(!r)return;
 let d=$("#negoDialog");if(!d){d=document.createElement("dialog");d.id="negoDialog";document.body.append(d)}
 d.style.cssText="width:min(96vw,640px);height:min(88vh,760px);border:0;border-radius:16px;padding:0;box-shadow:0 12px 50px #0005;display:flex;flex-direction:column;overflow:hidden;background:#fff";
 const n=negoOf(r),cost=Number(r.currentCost||0),scene=sceneOf(r),deal=n.deal;
 const log=n.log.length?n.log:[{who:"seller",text:scene[2]}];
 const bubble=m=>m.who==="sys"?'<p style="text-align:center;font-size:12px;color:#666;margin:10px 0">'+esc(m.text)+'</p>':'<div style="display:flex;justify-content:'+(m.who==="me"?"flex-end":"flex-start")+';margin:8px 0"><span style="max-width:75%;padding:10px 13px;border-radius:14px;line-height:1.5;white-space:pre-wrap;background:'+(m.who==="me"?"#fee500":"#fff")+'">'+esc(m.text)+'</span></div>';
 d.innerHTML='<div style="padding:14px 16px;border-bottom:1px solid #eee;display:flex;justify-content:space-between;align-items:center;gap:8px"><div><b style="font-size:16px">'+esc(r.supplier||"공급처")+'</b><div style="font-size:12px;color:#777">'+esc(r.productName)+' · 현재가 '+money(cost)+'</div></div><button type="button" data-nclose style="border:0;background:none;font-size:20px">✕</button></div>'
 +'<div style="padding:10px 16px;border-bottom:1px solid #eee;font-size:13px"><div style="display:flex;justify-content:space-between;margin-bottom:6px"><span>호감도 '+n.rel+' · 거래 '+n.deals+'회</span><span>제안 기회 '+"●".repeat(n.left)+"○".repeat(Math.max(0,NEGO_TRIES-n.left))+'</span></div><div style="height:6px;background:#eee;border-radius:4px;overflow:hidden"><div style="width:'+n.rel+'%;height:100%;background:#f06595"></div></div></div>'
 +'<div id="negoLog" style="flex:1;overflow:auto;padding:12px 14px;background:#b2c7da">'+log.map(bubble).join("")+(n.pending?'<p style="text-align:center;font-size:12px;color:#17182b;margin:10px 0">제안 대기 중 · "좋아요" 또는 "싫어요"로 답해 주세요</p>':'')+'</div>'
 +'<div style="padding:12px;border-top:1px solid #eee;max-height:42vh;overflow:auto"><div style="font-size:13px;font-weight:800;margin-bottom:8px">'+(n.pending?'답변을 선택해 주세요':'원하는 답변을 눌러 주세요')+'</div>'
 +(n.pending?'<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button type="button" class="small-btn" data-nchoice="좋아요">좋아요 · 수락</button><button type="button" class="small-btn" data-nchoice="싫어요">싫어요 · 거절</button></div>':'<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'
 +'<button type="button" class="small-btn" data-nchoice="5%">가격 5% 인하</button><button type="button" class="small-btn" data-nchoice="10%">가격 10% 인하</button><button type="button" class="small-btn" data-nchoice="15%">가격 15% 인하</button><button type="button" class="small-btn" data-nchoice="'+Math.max(0,Math.round(cost))+'원">현재가로 거래</button><button type="button" class="small-btn" data-nchoice="재고 더 주세요">덤 재고 요청</button><button type="button" class="small-btn" data-nchoice="독점">독점 거래 요청</button><button type="button" class="small-btn" data-nchoice="안녕하세요">가볍게 인사하기</button></div>'
 +'<div style="display:grid;grid-template-columns:1fr auto;gap:8px;margin-top:10px;align-items:center"><input id="negoCustomPrice" type="number" min="1" step="1" inputmode="numeric" placeholder="직접 제시할 가격 (원)" style="margin:0;min-width:0"><button type="button" class="dark-button" data-ncustom style="width:auto;padding:0 18px">제시하기</button></div>')
 +(deal?'<button type="button" class="dark-button" data-norder style="width:100%;margin-top:8px">합의가 '+money(deal.price)+'로 주문하기'+(deal.bonus?' (덤 '+deal.bonus+'개)':'')+(deal.min>1?' · '+deal.min+'개 이상':'')+'</button>':'')
 +(n.cool&&!n.pending?'<p style="font-size:12px;color:#777;text-align:center;margin:8px 0 0">협상 재개: '+new Date(n.resetAt).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit"})+'</p>':'')+'</div>';
 const lg=d.querySelector("#negoLog");lg.scrollTop=lg.scrollHeight;
 d.onclick=e=>{
  if(e.target.closest("[data-nclose]"))return d.close();
  const choice=e.target.closest("[data-nchoice]");if(choice){if(choice.disabled)return;return negoSend(r,choice.dataset.nchoice)}
  if(e.target.closest("[data-ncustom]")){const input=d.querySelector("#negoCustomPrice"),price=Math.round(Number(input?.value));if(!(price>0))return toast("제시할 가격을 원 단위로 입력해 주세요.");return negoSend(r,price+"원")}
  if(e.target.closest("[data-norder]")){d.close();buyStock(r.id)}
 };
 if(!d.open)d.showModal();
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-nego]");if(b)negoOpen(b.dataset.nego)});

let procFilter="all",procCategory="",procSort="name";
const PROC_FILTERS={all:()=>true,available:x=>x.status==="available",short:x=>x.status==="limited"||x.status==="unavailable",discontinued:x=>x.status==="discontinued"};
function procurementPanel(){
 const all=[...procurementRows].sort((a,b)=>String(a.productName).localeCompare(String(b.productName),"ko"));
 const cats=[...new Set(all.map(catOf))].sort((a,b)=>a.localeCompare(b,"ko"));
 const filtered=all.filter(PROC_FILTERS[procFilter]||PROC_FILTERS.all).filter(r=>!procCategory||catOf(r)===procCategory);
 const stockCount=r=>Math.max(0,Number(products.find(p=>String(p.id)===String(r.productId))?.stock)||0);
 const wishOf=r=>Number(products.find(p=>String(p.id)===String(r.productId))?.wishCount)||0;
 const sorters={wishDesc:(a,b)=>wishOf(b)-wishOf(a),name:(a,b)=>String(a.productName).localeCompare(String(b.productName),"ko"),stockAsc:(a,b)=>stockCount(a)-stockCount(b),stockDesc:(a,b)=>stockCount(b)-stockCount(a),supplyAsc:(a,b)=>Number(a.availableQty||0)-Number(b.availableQty||0),supplyDesc:(a,b)=>Number(b.availableQty||0)-Number(a.availableQty||0),costAsc:(a,b)=>Number(a.currentCost||0)-Number(b.currentCost||0),costDesc:(a,b)=>Number(b.currentCost||0)-Number(a.currentCost||0),status:(a,b)=>({available:0,limited:1,unavailable:2,discontinued:3}[a.status]??9)-({available:0,limited:1,unavailable:2,discontinued:3}[b.status]??9)};
 const rows=filtered.sort(sorters.stockAsc);
 const count=s=>all.filter(x=>x.status===s).length;
 const card=(key,label,value)=>'<div class="stat-card" data-pfilter="'+key+'" style="cursor:pointer;'+(procFilter===key?'border-color:#2740c9;box-shadow:inset 0 0 0 1px #2740c9':'')+'"><span>'+label+'</span><strong>'+value+'</strong></div>';
 return '<div class="stat-grid">'+card("all","관리 상품",all.length+"개")+card("available","매입 가능",count("available")+"개")+card("short","공급 부족·품절",(count("limited")+count("unavailable"))+"개")+card("discontinued","단종",count("discontinued")+"개")+'</div><div class="panel"><div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><h3>매입 시장</h3><p class="pm-hint">등록된 상품을 기준으로 공급 상황과 매입 단가가 변동돼. 단종 상품도 시간이 지나면 대체 공급처를 탐색하고, 새 공급처를 찾으면 기존보다 낮거나 높은 가격으로 다시 매입할 수 있어. 판매 가격은 자동 변경하지 않아. 매입하면 재고가 늘고 상품 원가는 평균 매입가로 바뀌어.</p></div><span class="pm-hint">시장 상황은 자동으로 랜덤 변동돼</span></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:14px 0"><select id="procCategory" aria-label="카테고리 필터" style="min-width:0;width:100%;padding:11px 12px;border:1px solid var(--line,#ddd);border-radius:8px;background:white;font:inherit"><option value="">전체 카테고리</option>'+cats.map(c=>'<option value="'+esc(c)+'"'+(c===procCategory?' selected':'')+'>'+esc(c)+'</option>').join("")+'</select><div id="procSort" style="padding:11px 12px;font-size:13px;color:#555">정렬: 재고 적은 순 (고정)</div></div><div style="overflow-x:auto"><table class="admin-table"><thead><tr><th>상품</th><th>카테고리</th><th>기준 원가</th><th>현재 매입가</th><th>공급 상태</th><th>매입 가능 수량</th><th>최소 발주</th><th>최근 상황</th><th>현재 재고</th><th>매입</th></tr></thead><tbody>'+rows.map(r=>{const base=Number(r.baseCost||0),cur=Number(r.currentCost||0),delta=base?Math.round((cur/base-1)*100):0;return '<tr><td><span style="display:inline-flex;align-items:center;gap:8px;justify-content:flex-end;max-width:100%">'+thumbOf(r)+'<b>'+esc(r.productName)+'</b> <small style="color:#888">♡ '+wishOf(r)+'</small></span></td><td>'+esc(catOf(r))+'</td><td>'+money(base)+'</td><td><span style="display:inline-flex;gap:6px;align-items:baseline;justify-content:flex-end"><b>'+money(cur)+'</b>'+(base?'<small style="color:'+(delta>0?'#c44':delta<0?'#16834a':'#777')+'">'+(delta>0?'+':'')+delta+'%</small>':'')+'</span></td><td>'+(r.status==="available"?esc(procStatusLabel[r.status]||"매입 가능"):'<b style="font-weight:800">'+esc(procStatusLabel[r.status]||"매입 가능")+'</b>')+'</td><td>'+Number(r.availableQty||0)+'개</td><td>'+Number(r.minOrder||1)+'개</td><td>'+esc(r.lastEvent||"-")+'</td><td data-proc-stock="'+esc(r.productId)+'">'+stockOf(r)+'</td><td>'+buyButton(r)+'</td></tr>'}).join("")+'</tbody></table></div></div><div class="panel"><h3>최근 매입 시장 소식</h3>'+rows.flatMap(r=>(r.history||[]).slice(0,2).map(h=>({name:r.productName,...h}))).sort((a,b)=>b.at-a.at).slice(0,12).map(h=>'<div style="padding:10px 0;border-bottom:1px solid var(--line,#eee)"><b>'+esc(h.name)+'</b> · '+esc(h.event)+' <small>'+new Date(h.at).toLocaleString("ko-KR")+'</small></div>').join("")||'<p class="empty-state">아직 시장 변동 기록이 없어.</p>'+'</div>';
}
const isAdmin=document.body.dataset.page==="admin";
async function seedProducts(){const s=await getDocs(collection(db,COL.products));if(s.empty)await Promise.all(seed.map(p=>setDoc(doc(db,COL.products,String(p.id)),p)))}
function listen(name,cb){onSnapshot(collection(db,name),s=>cb(s.docs.map(d=>({...d.data(),id:d.id}))),e=>{console.error(e);toast("데이터 연결 오류: "+name)})}

const adminInitialSnapshots=new Set();
function adminFirstSnapshot(key){if(!isAdmin)return false;if(adminInitialSnapshots.has(key))return false;adminInitialSnapshots.add(key);return true;}
function start(){listen(COL.products,v=>{products=v.sort((a,b)=>Number(a.id)-Number(b.id));if(!isAdmin)renderStore();else{nav();if(adminFirstSnapshot(COL.products))adminRender()}});listen("shoppingmall_auctions",v=>{auctions=v.sort((a,b)=>Number(b.createdAt||0)-Number(a.createdAt||0));if(adminFirstSnapshot("shoppingmall_auctions")&&view==="auction")adminRender()});listen(COL.orders,v=>{orders=v.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));window.shoppingmallOrders=orders;if(adminFirstSnapshot(COL.orders))adminRender()});listen(COL.reviews,v=>{reviews=v;if(adminFirstSnapshot(COL.reviews)&&view==="reviews")adminRender()});listen(COL.notices,v=>{notices=v.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));if(!isAdmin)renderNotices();else if(adminFirstSnapshot(COL.notices)&&view==="notices")adminRender()});listen(COL.coupons,v=>{coupons=v;if(adminFirstSnapshot(COL.coupons)&&view==="coupons")adminRender()});listen(PROMO_COL,v=>{promos=v;if(adminFirstSnapshot(PROMO_COL)&&view==="dashboard")adminRender()})}
async function disposeStale(){const DAY=86400000,now=Date.now();const stale=products.filter(p=>p.type!=="mystery"&&Number(p.stock)>0&&Number(p.sold||0)===0&&p.updatedAt&&now-Number(p.updatedAt)>60*DAY);if(!stale.length)return;for(const p of stale){const qty=Number(p.stock),loss=Number(p.cost||0)*qty,fee=500*qty;await addDoc(collection(db,"shoppingmall_disposal"),{productId:String(p.id),productName:p.name,qty,loss,fee,createdAt:now,reason:"장기 미판매 폐기"});await updateDoc(doc(db,COL.products,String(p.id)),{stock:0,salePrice:Math.round(Number(p.price)*0.7),updatedAt:now});}toast(stale.length+"개 상품을 폐기 처리했어요.");}
function rollOps(){const today=kstDay(Date.now());if(ops.lastDay===today)return false;ops.lastDay=today;const cost=(ops.insured?Math.round(50000/30):0)+procurementRows.filter(r=>r.exclusive).length*Math.round(100000/30);if(cost>0)window.cashRecord?.({type:"overhead",amount:-cost,note:"일 운영비 (임대·보험·독점 계약)"});saveOps();return true;}
function rollAccidents(){
 const now=Date.now(),DAY=86400000;
 if(!ops.nextAccidentCheckAt){ops.nextAccidentCheckAt=now+(7+Math.random()*7)*DAY;saveOps();return;}
 if(now<ops.nextAccidentCheckAt)return;
 ops.nextAccidentCheckAt=now+(7+Math.random()*7)*DAY;saveOps();
 const value=products.reduce((s,p)=>s+Number(p.cost||0)*Math.max(0,Number(p.stock)||0),0);
 if(!value||Math.random()>=0.1)return;
 const type=["화재","배송 사고","재고 손실"][Math.floor(Math.random()*3)];
 const loss=Math.round(value*(0.02+Math.random()*0.05)),paid=ops.insured?Math.round(loss*0.8):0,out=loss-paid;
 ops.accidentLoss=(ops.accidentLoss||0)+out;saveOps();
 window.cashRecord?.({type:"accident",amount:-out,note:type+" 손실"+(paid?" (보험 보상 "+money(paid)+")":"")});
 toast(type+" 사고 발생 · 손실 "+money(out));
}
function rollLifecycle(){
 const now=Date.now(),DAY=86400000;
 if(!ops.nextLifecycleCheckAt){ops.nextLifecycleCheckAt=now+(21+Math.random()*21)*DAY;saveOps();return;}
 if(now<ops.nextLifecycleCheckAt)return;
 ops.nextLifecycleCheckAt=now+(21+Math.random()*21)*DAY;saveOps();
 if(Math.random()>=0.1)return;
 const cands=products.filter(p=>p.type==="normal"&&!p.lifecycle&&Number(p.stock)>0);if(!cands.length)return;
 const p=cands[Math.floor(Math.random()*cands.length)],renew=Math.random()<0.5;
 const patch=renew?{lifecycle:"리뉴얼",salePrice:Math.round(Number(p.price)*0.85)}:{lifecycle:"생산 중단",rarity:"rare"};
 updateDoc(doc(db,COL.products,String(p.id)),patch).catch(console.error);
 toast(p.name+(renew?" 리뉴얼 · 구형 가치 하락":" 생산 중단 · 희소 상품 전환"));
}
async function renderAuctionAdmin(el){
 const rare=products.filter(p=>p.rarity==="rare"&&Number(p.stock)>0);
 const list=auctions.slice(0,30);
 el.innerHTML='<div class="panel"><h3>경매 등록</h3><p class="pm-hint">희귀 상품을 매입 경매에 올리면 AI 고객이 취향과 예산에 따라 자동 입찰해. 마감 시 최고 입찰가가 매입가로 반영되고, 입찰이 없으면 유찰돼.</p>'+(rare.length?'<form id="aucForm"><label>상품<select name="productId" required>'+rare.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+' (재고 '+Number(p.stock)+')</option>').join("")+'</select></label><div class="form-two"><label>시작가 (최저가, 원)<input name="startPrice" type="number" min="100" step="100" required></label><label>수량<input name="qty" type="number" min="1" value="1" required></label></div><label>마감 일시<input name="endAt" type="datetime-local" min="'+new Date(Date.now()+60000).toISOString().slice(0,16)+'" required></label><button class="primary-btn">경매 등록</button></form>':'<p class="empty-state">경매에 등록할 수 있는 희귀 상품 재고가 없어. 상품 관리에서 희귀도를 rare로 설정해 줘.</p>')+'</div><div class="panel"><h3>경매 목록</h3><div style="overflow-x:auto"><table class="admin-table"><thead><tr><th>상품</th><th>시작가</th><th>최고가</th><th>입찰</th><th>마감</th><th>상태</th></tr></thead><tbody>'+(list.length?list.map(a=>'<tr><td>'+esc(a.productName)+'</td><td>'+money(a.startPrice)+'</td><td>'+money(a.topBid||0)+'</td><td>'+(a.bids||[]).length+'건</td><td>'+new Date(Number(a.endAt)||0).toLocaleString("ko-KR")+'</td><td>'+esc(a.status||"")+(a.winnerName?' · '+esc(a.winnerName):"")+'</td></tr>').join(""):'<tr><td colspan="6">등록된 경매가 없어.</td></tr>')+'</tbody></table></div></div>';
 const form=el.querySelector("#aucForm");if(form)form.onsubmit=async e=>{
  e.preventDefault();const f=new FormData(form),productId=String(f.get("productId")),p=products.find(x=>String(x.id)===productId),startPrice=Number(f.get("startPrice")),qty=Math.floor(Number(f.get("qty"))),endAt=new Date(f.get("endAt")).getTime();
  if(!p||p.rarity!=="rare"||!Number.isFinite(startPrice)||startPrice<1||!Number.isInteger(qty)||qty<1||qty>Number(p.stock)||!Number.isFinite(endAt)||endAt<=Date.now()){toast("상품, 시작가, 수량과 마감 시각을 다시 확인해 줘.");return;}
  const id="auc_"+Date.now()+"_"+Math.random().toString(36).slice(2,7);
  await setDoc(doc(db,"shoppingmall_auctions",id),{id,productId,productName:p.name,startPrice,qty,endAt,bids:[],topBid:0,status:"진행 중",reservedQty:qty,createdAt:Date.now()});
  await updateDoc(doc(db,COL.products,productId),{stock:Number(p.stock)-qty});
  p.stock=Number(p.stock)-qty;toast("경매를 등록했어.");adminRender();
 };
}
async function settleAuctions(){
 const snap=await getDocs(collection(db,"shoppingmall_auctions")),now=Date.now();
 for(const d of snap.docs){
  const a={id:d.id,...d.data()};if(a.status!=="진행 중"||Number(a.endAt)>now)continue;
  const winner=(a.bids||[]).reduce((best,b)=>(!best||Number(b.amount)>Number(best.amount))?b:best,null);
  const productRef=doc(db,COL.products,String(a.productId)),productSnap=await getDoc(productRef);
  if(!winner){
   await updateDoc(doc(db,"shoppingmall_auctions",a.id),{status:"유찰 처리 중",settledAt:now});
   if(productSnap.exists()&&Number(a.reservedQty||a.qty)>0){const current=productSnap.data();await updateDoc(productRef,{stock:Number(current.stock||0)+Number(a.reservedQty||a.qty)});}
   await updateDoc(doc(db,"shoppingmall_auctions",a.id),{status:"유찰",settledAt:now});
   continue;
  }
  await updateDoc(doc(db,"shoppingmall_auctions",a.id),{status:"낙찰 처리 중",winnerId:winner.customerId,winnerName:winner.name,finalPrice:Number(winner.amount),settledAt:now});
  if(productSnap.exists()){
   const current=productSnap.data(),entry={at:now,event:"경매 낙찰 · "+money(winner.amount),previousCost:Number(current.cost||0),currentCost:Number(winner.amount)};
   await updateDoc(productRef,{cost:Number(winner.amount),history:[...(current.history||[]),entry].slice(-20)});
  }
  await updateDoc(doc(db,"shoppingmall_auctions",a.id),{status:"낙찰"});
 }
}
function effectivePrice(p){const sale=Number(p.salePrice||0);return sale>0&&sale<Number(p.price)?sale:Number(p.price||0)}
function productImage(p){return p.image?'<img loading="lazy" decoding="async" src="'+esc(thumbUrl(p.image,900))+'" alt="'+esc(p.name)+'">':'<span class="art-placeholder"><svg viewBox="0 0 160 160" aria-hidden="true"><rect x="18" y="18" width="124" height="124" rx="22" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="80" cy="68" r="25" fill="none" stroke="currentColor" stroke-width="3"/><path d="M45 112h70M57 125h46" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></span>'}
function badges(p){let a=[];if(p.endDate&&p.endDate<new Date().toISOString().slice(0,10))a.push("판매 종료");if(p.tag&&p.tag!=="HOT")a.push(p.tag);const sold=Math.max(0,Number(p.sold)||0),stock=Math.max(0,Number(p.stock)||0),salesRate=sold+stock>0?sold/(sold+stock):0;if(sold>=5&&salesRate>=.7)a.push("HOT");if(effectivePrice(p)<Number(p.price))a.push("SALE");if(p.type==="preorder")a.push("예약판매");if(p.type==="random")a.push("랜덤박스");if(p.type==="bundle")a.push("세트");if(p.type==="group")a.push("공동구매");if(p.type==="limited")a.push("한정수량");if(p.type==="auction")a.push("경매");return a.map(x=>'<span class="product-tag" style="'+(x==="HOT"?"background:#e53935;color:#fff;border-color:#e53935;":x==="SALE"?"background:#2478e5;color:#fff;border-color:#2478e5;":x==="NEW"?"background:#facc15;color:#111;border-color:#facc15;":"")+'">'+esc(x)+'</span>').join("")}
function saleOpenAt(p){return p.type==="limited"&&p.saleOpenAt?new Date(p.saleOpenAt).getTime():0}function isLimitedClosed(p){return !!saleOpenAt(p)&&Date.now()<saleOpenAt(p)}function stockLabel(p){if(isLimitedClosed(p))return '<p class="stock-label">오픈 예정 · '+esc(new Date(saleOpenAt(p)).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit"}))+'</p>';return ""}
const NEW_WINDOW=86400000;
function productIsNew(p){return !!p.createdAt&&Date.now()-Number(p.createdAt)<NEW_WINDOW}
function card(p){const soldOut=Number(p.stock)<=0;return '<article class="product-card"><div class="product-image" data-detail="'+esc(p.id)+'" style="position:relative;overflow:hidden;background:'+esc(p.tone||"#fff1f6")+'">'+productImage(p)+(soldOut?'<div class="soldout-image-overlay" aria-label="SOLD OUT" style="position:absolute;inset:0;background:rgba(0,0,0,.42);display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2"><span style="color:#fff;font-size:clamp(17px,4vw,23px);font-weight:900;letter-spacing:.2em;text-transform:uppercase;text-shadow:0 1px 5px #0008">SOLD OUT</span></div>':'')+'<div class="card-badges">'+badges(p)+'</div>'+(productIsNew(p)?'<span class="new-badge">NEW</span>':'')+'<button class="wish-btn '+(wishlist.includes(String(p.id))?"wished":"")+'" data-wish="'+esc(p.id)+'" aria-label="찜하기"><svg class="ui-vector-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 8.8c0 5.1-8.5 11-8.5 11s-8.5-5.9-8.5-11A4.5 4.5 0 0 1 12 6.2a4.5 4.5 0 0 1 8.5 2.6Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></button><button class="add-quick" data-add="'+esc(p.id)+'" '+(isLimitedClosed(p)||(p.endDate&&p.endDate<new Date().toISOString().slice(0,10))?'disabled':'')+'>＋</button></div><div class="product-info" data-detail="'+esc(p.id)+'"><h3>'+esc(p.name)+'</h3><p>'+esc(p.desc)+'</p><div class="product-price">'+(effectivePrice(p)<Number(p.price)?'<del>'+money(p.price)+'</del> ':'')+money(effectivePrice(p))+'</div>'+stockLabel(p)+'</div></article>'}
function renderStore(){if(!$("#popularProductGrid"))return;const available=products.filter(p=>!p.endDate||p.endDate>=new Date().toISOString().slice(0,10));const popular=available.filter(p=>p.category!=="가챠"&&p.category!=="쿠지"&&p.type!=="kuji").sort((a,b)=>(Number(b.sold||0)+(productIsNew(b)?3:0))-(Number(a.sold||0)+(productIsNew(a)?3:0))||((b.tag==="BEST")-(a.tag==="BEST"))).slice(0,4);$("#popularProductGrid").innerHTML=popular.length?popular.map(card).join(""):'<div class="empty-state">인기 상품을 준비하고 있습니다.</div>';if($("#wishCount"))$("#wishCount").textContent=wishlist.length;renderCart()}
function renderCart(){const w=$("#cartItems");if(!w)return;const count=cart.reduce((s,x)=>s+x.qty,0),sum=cart.reduce((s,x)=>s+x.qty*x.price,0);$("#cartCount").textContent=count;$("#drawerCount").textContent=count;$("#cartTotal").textContent=money(sum);w.innerHTML=cart.length?cart.map(x=>'<div class="cart-row"><div class="cart-thumb">'+(x.image?'<img src="'+esc(x.image)+'">':esc(x.symbol||"O"))+'</div><div class="cart-row-info"><b>'+esc(x.name)+'</b><p>'+money(x.price)+' · '+esc(x.optionText||"기본")+'</p><div class="qty-controls"><button data-qty="'+esc(x.cartKey)+'" data-delta="-1">−</button>'+x.qty+'<button data-qty="'+esc(x.cartKey)+'" data-delta="1">＋</button><button data-remove="'+esc(x.cartKey)+'">삭제</button></div></div></div>').join(""):'<div class="empty-state">장바구니가 비어 있어요.</div>'}
function addCart(p,optionText="기본"){if(isLimitedClosed(p))return toast("아직 한정수량 판매 오픈 전이에요.");if(p.endDate&&p.endDate<new Date().toISOString().slice(0,10))return toast("판매 기간이 종료된 상품이에요.");const key=String(p.id)+"_"+optionText,old=cart.find(x=>x.cartKey===key),next=(old?.qty||0)+1,totalQty=cart.filter(x=>String(x.id)===String(p.id)).reduce((n,x)=>n+Number(x.qty||0),0);if(p.limit&&totalQty+1>Number(p.limit))return toast("이 상품은 1인 최대 "+Number(p.limit)+"개까지 구매할 수 있어요.");if(old)old.qty++;else cart.push({...p,price:effectivePrice(p),originalPrice:p.price,qty:1,optionText,cartKey:key});write("object_cart",cart);renderCart();toast("장바구니에 담았어요.")}
function openDetail(id){const p=products.find(x=>String(x.id)===String(id));if(!p)return;currentProduct=p;const options=(p.options||[]).map((o,i)=>'<label>'+esc(o.name)+'<select class="detail-option" data-option="'+i+'">'+o.values.map(v=>'<option>'+esc(v)+'</option>').join("")+'</select></label>').join("");const rv=reviews.filter(r=>r.productId===String(p.id)&&r.type==="review");$("#detailContent").innerHTML='<div class="modal-head"><div><p class="eyebrow">GOODS DETAIL</p><h2>'+esc(p.name)+'</h2></div><button class="modal-x" data-close-modal="detailModal">✕</button></div><div class="detail-layout"><div class="detail-image">'+productImage(p)+'</div><div><div class="detail-price">'+money(p.price)+'</div><p>'+esc(p.desc)+'</p><p class="detail-status">'+(p.type==="preorder"?"예약 판매":p.type==="random"?"랜덤박스":p.type==="bundle"?"세트 상품":p.type==="group"?"공동구매":"일반 판매")+'</p>'+(p.type==="group"&&p.groupGoal?'<p>공동구매 목표 '+Number(p.groupGoal)+'개 · 현재 판매 '+Number(p.sold||0)+'개</p>':'')+(p.endDate?'<p>판매 종료: '+esc(p.endDate)+'</p>':'')+(p.extra?'<p>'+esc(p.extra)+'</p>':'')+options+'<label>수량<input id="detailQty" type="number" min="1" max="'+(p.limit||p.stock||99)+'" value="1"></label><button class="dark-button full" id="detailAdd" '+(p.endDate&&p.endDate<new Date().toISOString().slice(0,10)?'disabled':'')+'>장바구니 담기</button><button class="light-button full" data-wish="'+esc(p.id)+'"><svg class="ui-vector-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 8.8c0 5.1-8.5 11-8.5 11s-8.5-5.9-8.5-11A4.5 4.5 0 0 1 12 6.2a4.5 4.5 0 0 1 8.5 2.6Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg> 찜하기</button></div></div><section class="detail-reviews"><h3>구매 후기 ('+rv.length+')</h3>'+rv.map(r=>'<div class="review-item"><b>'+esc(r.name||"구매자")+' · '+esc(r.rating||5)+'점</b><p>'+esc(r.text)+'</p></div>').join("")+'<form id="reviewForm"><h4>후기 작성 (테스트)</h4><input name="name" placeholder="작성자"><select name="rating"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select><textarea name="text" required placeholder="상품 후기를 남겨주세요"></textarea><button class="light-button">후기 등록</button></form><form id="inquiryForm"><h4>상품 문의</h4><input name="name" placeholder="작성자"><textarea name="text" required placeholder="상품 문의를 입력해주세요"></textarea><button class="light-button">문의 등록</button></form></section>';$ ("#detailModal").classList.add("show");$("#detailAdd").onclick=()=>{if(isLimitedClosed(p))return toast("아직 한정수량 판매 오픈 전이에요.");const selected=[...document.querySelectorAll(".detail-option")].map((s,i)=>p.options[i].name+":"+s.value).join(" / ")||"기본";const qty=Math.max(1,Number($("#detailQty").value||1));for(let i=0;i<qty;i++)addCart(p,selected);$("#detailModal").classList.remove("show")};$("#reviewForm").onsubmit=e=>submitReview(e,p,"review");$("#inquiryForm").onsubmit=e=>submitReview(e,p,"inquiry")}
async function submitReview(e,p,type){e.preventDefault();const f=new FormData(e.target);try{await addDoc(collection(db,COL.reviews),{productId:String(p.id),productName:p.name,type,name:f.get("name")||"익명",text:f.get("text"),rating:Number(f.get("rating")||5),createdAt:Date.now(),status:"미답변"});toast(type==="review"?"후기가 등록됐어요.":"문의가 등록됐어요.");e.target.reset();}catch(err){toast("등록에 실패했어요.")}}
function renderNotices(){if($("#noticeStrip")){const top=notices.filter(n=>n.active!==false&&n.kind!=="banner"&&n.kind!=="hero"&&n.kind!=="heroConfig").slice(0,1);$("#noticeStrip").hidden=!top.length;$("#noticeStrip").innerHTML=top.map(n=>'<b>공지</b> '+esc(n.title)+'　'+esc(n.text)).join("")}if($("#eventBanners")){const banners=notices.filter(n=>n.active!==false&&n.kind==="banner");$("#eventSection").hidden=!banners.length;$("#eventBanners").innerHTML=banners.map(n=>'<div class="event-banner"><span>EVENT</span><h2>'+esc(n.title)+'</h2><p>'+esc(n.text)+'</p></div>').join("")}if($("#noticeList"))$("#noticeList").innerHTML='<h3>공지사항</h3>'+notices.filter(n=>n.active!==false&&n.kind!=="banner"&&n.kind!=="hero"&&n.kind!=="heroConfig").map(n=>'<p><b>'+esc(n.title)+'</b>　'+esc(n.text)+'</p>').join("")}
function shippingFee(subtotal){return cart.length&&subtotal<30000?3000:0}
function refreshCheckoutSummary(){
 const form=$("#checkoutForm");if(!form)return;
 const subtotal=cart.reduce((s,x)=>s+Number(x.price||0)*x.qty,0),code=String(form.elements.coupon.value||"").trim().toUpperCase(),coupon=coupons.find(c=>c.code===code&&c.active!==false);
 let discount=0;if(coupon&&(!coupon.expiresAt||coupon.expiresAt>=new Date().toISOString().slice(0,10)))discount=coupon.kind==="percent"?Math.floor(subtotal*Number(coupon.value)/100):Math.min(subtotal,Number(coupon.value));
 const phone=form.elements.phone.value.trim(),available=Number(read("object_points",{})[phone]||0),shipping=shippingFee(subtotal),points=Math.min(available,Math.max(0,Number(form.elements.usePoints.value)||0),Math.max(0,subtotal-discount+shipping)),total=Math.max(0,subtotal-discount+shipping-points);
 $("#checkoutSummary").innerHTML='<p>상품 합계: <b>'+money(subtotal)+'</b></p><p>쿠폰 할인: <b>-'+money(discount)+'</b></p><p>배송비: <b>'+money(shipping)+'</b></p><p>사용 적립금: <b>-'+money(points)+'</b></p><p>보유 적립금: <b>'+available.toLocaleString("ko-KR")+'P</b></p><div class="checkout-grand-total"><span>최종 결제 금액</span><strong>'+money(total)+'</strong></div>';
}
function openCheckout(){if(!cart.length)return toast("장바구니가 비어 있어요.");location.href="checkout.html";return;const form=$("#checkoutForm"),uid=auth.currentUser?.uid;if(uid){try{const addresses=JSON.parse(localStorage.getItem("object_addresses_"+uid)||"[]");const a=addresses[addresses.length-1];if(a){form.elements.customerName.value=form.elements.customerName.value||a.recipient||"";form.elements.phone.value=form.elements.phone.value||a.phone||"";form.elements.postcode.value=form.elements.postcode.value||a.postcode||"";form.elements.address.value=form.elements.address.value||a.address||"";form.elements.addressDetail.value=form.elements.addressDetail.value||a.detail||""}}catch(e){console.warn("saved address",e)}}refreshCheckoutSummary();$("#checkoutModal").classList.add("show")}
async function placeOrder(e){
 e.preventDefault();const form=e.currentTarget,f=new FormData(form),code=String(f.get("coupon")||"").trim().toUpperCase(),coupon=coupons.find(c=>c.code===code&&c.active!==false),subtotal=cart.reduce((s,x)=>s+Number(x.price||0)*x.qty,0);
 if(code&&(!coupon||(coupon.expiresAt&&coupon.expiresAt<new Date().toISOString().slice(0,10))))return toast("사용할 수 없거나 만료된 쿠폰 코드예요.");
 let discount=0;if(coupon)discount=coupon.kind==="percent"?Math.floor(subtotal*Number(coupon.value)/100):Math.min(subtotal,Number(coupon.value));
 const shipping=shippingFee(subtotal),phone=String(f.get("phone")||"").trim(),pointBook=read("object_points",{}),available=Number(pointBook[phone]||0),pointUsed=Math.min(available,Math.max(0,Number(f.get("usePoints")||0)),Math.max(0,subtotal-discount+shipping)),total=Math.max(0,subtotal-discount+shipping-pointUsed),paid=f.get("paymentResult")==="success";
 for(const item of cart){if(item.kind==="gachaPrize")continue;const p=products.find(x=>String(x.id)===String(item.id));if(!p||Number(p.stock)<item.qty)return toast(item.name+" 재고가 부족해요.");if(p.limit&&item.qty>Number(p.limit))return toast(item.name+" 구매 제한을 초과했어요.");}
 const paymentNames={virtual_card:"가상 카드 결제",virtual_account:"가상 계좌 이체",bank_transfer:"무통장 입금(테스트)"};
 try{
  const order={userId:auth.currentUser?.uid||null,items:cart.map(x=>({id:x.id,name:x.name,price:Number(x.price||0),qty:x.qty,optionText:x.optionText,image:x.image||"",kind:x.kind||"goods"})),subtotal,discount,shippingFee:shipping,pointUsed:paid?pointUsed:0,pointsEarned:paid?Math.floor(total*0.01):0,total:paid?total:0,requestedTotal:total,coupon:coupon?.code||"",status:paid?"배송 완료":"결제 실패",paymentStatus:paid?"가상 결제 완료":"가상 결제 실패",paymentMethod:paymentNames[f.get("paymentMethod")]||"가상 결제",paymentReference:"SIM-"+Date.now(),paymentMode:"simulation",adminMemo:"",date:new Date().toLocaleString("ko-KR"),createdAt:Date.now(),customer:{name:f.get("customerName"),phone,postcode:f.get("postcode"),address:f.get("address")+" "+f.get("addressDetail"),memo:f.get("memo")||""}};
  const ref=await addDoc(collection(db,COL.orders),order);
  if(paid){pointBook[phone]=Math.max(0,available-pointUsed)+Math.floor(total*0.01);write("object_points",pointBook);for(const item of cart){if(item.kind==="gachaPrize")continue;const p=products.find(x=>String(x.id)===String(item.id));if(p)await updateDoc(doc(db,COL.products,String(p.id)),{stock:Math.max(0,Number(p.stock)-item.qty),sold:Number(p.sold||0)+item.qty})}cart=[];write("object_cart",cart);renderCart()}
  $("#checkoutModal").classList.remove("show");$("#cartDrawer").classList.remove("show");$("#cartOverlay").classList.remove("show");form.reset();alert((paid?"가상 결제가 완료됐어. 실제 결제는 발생하지 않았어.":"가상 결제가 실패한 것으로 기록됐어. 장바구니는 유지했어.")+"\n주문번호: "+ref.id);
 }catch(err){console.error(err);toast("주문 저장에 실패했습니다. Firestore 설정을 확인해 주세요.")}
}
function lookupOrder(){const id=$("#lookupId").value.trim(),phone=$("#lookupPhone").value.trim(),o=orders.find(x=>x.id===id&&x.customer?.phone===phone);$("#lookupResult").innerHTML=o?'<div class="lookup-result"><b>주문 '+esc(o.id)+'</b><p>'+esc(o.status)+'</p><p>'+esc(o.date)+'</p><p>주문 금액 '+money(o.total||o.requestedTotal)+'</p><p>'+esc(o.customer?.address)+'</p><p>운송장: '+esc(o.tracking||"아직 등록되지 않았어요.")+'</p></div>':'<p class="form-note">일치하는 주문이 없어요. 주문번호와 연락처를 확인해주세요.</p>'}
function storeEvents(){document.addEventListener("click",e=>{const d=e.target.closest("[data-detail]");if(d&&!e.target.closest("[data-add]")&&!e.target.closest("[data-wish]"))location.href="product.html?id="+encodeURIComponent(d.dataset.detail);const a=e.target.closest("[data-add]");if(a){const p=products.find(x=>String(x.id)===a.dataset.add);if(p)(p.options||[]).length?(location.href="product.html?id="+encodeURIComponent(p.id)):addCart(p)}const w=e.target.closest("[data-wish]");if(w){const id=String(w.dataset.wish);const on0=wishlist.includes(id);on0?wishlist=wishlist.filter(x=>x!==id):wishlist.push(id);write("object_wishlist",wishlist);bumpWish(id,on0?-1:1);renderStore();toast("찜 목록을 업데이트했어요.")}if(e.target.closest("#mobileSearch")){document.querySelector("#productSearch")?.focus();document.querySelector("#shop")?.scrollIntoView({behavior:"smooth"})}if(e.target.closest("#cartOpen")){$("#cartDrawer").classList.add("show");$("#cartOverlay").classList.add("show")}if(e.target.closest("#cartClose")||e.target.id==="cartOverlay"){$("#cartDrawer").classList.remove("show");$("#cartOverlay").classList.remove("show")}if(e.target.closest("#checkoutBtn"))openCheckout();if(e.target.closest("[data-open-lookup]"))$("#lookupModal").classList.add("show");if(e.target.closest("[data-open-wishlist]")){$("#shop").scrollIntoView();activeCategory="전체";$("#allProducts").innerHTML=products.filter(p=>wishlist.includes(String(p.id))).map(card).join("")||'<p>찜한 상품이 없어요.</p>'}if(e.target.closest("[data-open-notices]"))$("#noticeList").scrollIntoView();if(e.target.dataset.closeModal)$("#"+e.target.dataset.closeModal).classList.remove("show");const q=e.target.closest("[data-qty]");if(q){const x=cart.find(i=>i.cartKey===q.dataset.qty);if(x){x.qty+=Number(q.dataset.delta);if(x.qty<1)cart=cart.filter(i=>i!==x);write("object_cart",cart);renderCart()}}const rm=e.target.closest("[data-remove]");if(rm){cart=cart.filter(i=>i.cartKey!==rm.dataset.remove);write("object_cart",cart);renderCart()}const cat=e.target.closest("[data-category]");if(cat){document.querySelectorAll("[data-category]").forEach(x=>x.classList.remove("active"));cat.classList.add("active");activeCategory=cat.dataset.category;renderStore()}});$("#productSearch")?.addEventListener("input",renderStore);$("#sortSelect")?.addEventListener("change",renderStore);$("#checkoutForm").onsubmit=placeOrder;["phone","coupon","usePoints"].forEach(name=>$("#checkoutForm").elements[name]?.addEventListener("input",refreshCheckoutSummary));$("#checkoutForm").elements.phone.addEventListener("input",()=>{const p=Number(read("object_points",{})[$("#checkoutForm").elements.phone.value.trim()]||0);refreshCheckoutSummary()});if($("#lookupSubmit"))$("#lookupSubmit").onclick=lookupOrder;$("#cartOpen")?.addEventListener("click",()=>renderCart());}
let editing=false;
function formPage(title,fields,save,info=""){
editing=true;history.pushState({fp:1},"","#edit");
$("#adminContent").innerHTML='<div class="panel fp"><button type="button" class="fp-back">← 목록으로</button><h3>'+esc(title)+'</h3>'+info+(title==="문의 답변"?'<div class="fp-auto-replies" style="margin:14px 0;padding:12px;background:#f4f6fb;border-radius:10px"><b style="display:block;margin-bottom:9px">자동응답 선택</b><div style="display:flex;gap:7px;flex-wrap:wrap">'+autoReplies.map((x,i)=>'<button type="button" class="small-btn" data-fp-auto="'+i+'">'+esc(x.name)+'</button>').join('')+'</div></div>':'')+'<form id="fpForm">'+fields.map(f=>'<label>'+f.l+(f.o?'<select name="'+f.n+'">'+(!f.v||f.o.includes(f.v)?f.o:[f.v,...f.o]).map(o=>'<option'+(o===f.v?" selected":"")+'>'+esc(o)+'</option>').join("")+'</select>':f.t?'<textarea name="'+f.n+'" rows="4" placeholder="'+esc(f.p||"")+'">'+esc(f.v||"")+'</textarea>':'<input name="'+f.n+'" value="'+esc(f.v||"")+'" placeholder="'+esc(f.p||"")+'">')+'</label>').join("")+'<div class="fp-bar"><button type="button" class="light-button fp-back">취소</button><button class="dark-button">저장</button></div></form></div>';
document.querySelectorAll(".fp-back").forEach(b=>b.onclick=()=>history.back());
document.querySelectorAll("[data-fp-auto]").forEach(b=>b.onclick=()=>{const reply=autoReplies[Number(b.dataset.fpAuto)],input=$("#fpForm")?.elements.namedItem("reply");if(!reply||!input)return;input.value=reply.text;input.dispatchEvent(new Event("input",{bubbles:true}));input.focus();});
$("#fpForm").onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{await save(Object.fromEntries(new FormData(e.target)));history.back()}catch(err){toast("저장 실패: "+err.message);b.disabled=false}};
scrollTo(0,0)}
function pmShow(on){$("#productModal").classList.toggle("show",on);document.body.style.overflow=on?"hidden":""}
function pmClose(){location.hash==="#product"?history.back():pmShow(false)}
window.addEventListener("popstate",()=>{if($("#productModal")?.classList.contains("show"))pmShow(false);if(editing){editing=false;if(isAdmin)adminRender()}});
window.addEventListener("beforeunload",e=>{if($("#productModal")?.classList.contains("show")){e.preventDefault();e.returnValue=""}});
let plq="";
const TYPE={auction:"경매",normal:"일반",preorder:"예약판매",random:"랜덤박스",bundle:"세트",group:"공동구매"};
function plList(){const q=plq.trim().toLowerCase(),l=products.filter(p=>!q||(p.name+" "+p.category).toLowerCase().includes(q));return l.length?l.map(p=>{const n=Number(p.stock),sc=n<=0?"out":n<=5?"low":"",sl=n<=0?"품절":n<=5?"재고 "+n+" (부족)":"재고 "+n,sale=effectivePrice(p)<Number(p.price);return'<article class="pl-item"><div class="pl-thumb">'+(p.image?'<img loading="lazy" decoding="async" src="'+esc(thumbUrl(p.image,900))+'" alt="">':'')+'</div><div class="pl-main"><b>'+esc(p.name)+'</b><div class="pl-meta"><span>'+esc(p.category)+'</span><span>'+(TYPE[p.type||"normal"]||esc(p.type))+'</span><span class="'+sc+'">'+sl+'</span></div><div class="pl-price">'+(sale?'<del>'+money(p.price)+'</del> ':'')+money(effectivePrice(p))+'</div></div><div class="pl-act"><button class="small-btn" data-edit="'+esc(p.id)+'">수정</button><button class="small-btn danger" data-delete="'+esc(p.id)+'">삭제</button></div></article>'}).join(""):'<p class="empty-state">상품이 없어요.</p>'}
let pmUrls=[],pmFiles=[];
function pmThumbs(){$("#pmThumbs").innerHTML=[...pmUrls.map((u,i)=>[u,"u"+i]),...pmFiles.map((f,i)=>[URL.createObjectURL(f),"f"+i])].map(([s,k])=>'<div class="pm-th"><img src="'+esc(s)+'" alt=""><button type="button" data-rm="'+k+'" aria-label="삭제">✕</button></div>').join("")}
function pmOpen(){window.pmOptLoad&&window.pmOptLoad();pmUrls=$("#pImages").value.split("\n").map(x=>x.trim()).filter(Boolean);pmFiles=[];pmThumbs();pmSync()}
function pmSync(){const ls=$("#limitedSettings");if(ls)ls.hidden=$("#pType").value!=="limited";const as=$("#auctionSettings");if(as)as.hidden=$("#pType").value!=="auction";const pr=Number($("#pPrice").value),sp=Number($("#pSalePrice").value),h=$("#pmDiscount");h.hidden=!(sp>0&&pr>0&&sp<pr);if(!h.hidden)h.textContent=Math.round((1-sp/pr)*100)+"% 할인 · 판매가 "+money(sp);const co=$("#pCost").value,eff=sp>0&&sp<pr?sp:pr,mg=$("#pmMargin");mg.hidden=!(co!==""&&eff>0);if(!mg.hidden){const g=eff-Number(co);mg.textContent="개당 마진 "+money(g)+" ("+Math.round(g/eff*100)+"%)";mg.style.color=g<0?"":"#1a7f4b"}const mf=$("#pImageFile").files[0],u=mf?URL.createObjectURL(mf):$("#pImage").value.trim();$("#pmPreview").innerHTML=u?'<img src="'+esc(u)+'" alt="">':'<span>＋ 대표 이미지 첨부</span>';document.querySelectorAll(".pm-chips").forEach(c=>{const s=document.getElementById(c.dataset.for);c.querySelectorAll("button").forEach(b=>b.classList.toggle("on",b.dataset.v===s.value))})}
function pmSyncVariantTotal(){const raw=$("#pVariantStock").value.trim();if(!raw)return;const sums=raw.split("\n").map(line=>{const k=line.indexOf(":");if(k<0)return 0;return line.slice(k+1).split(",").reduce((n,pair)=>{const v=pair.split("=");return v.length<2||!v[0].trim()?n:n+Math.max(0,Number(v[1])||0)},0)});$("#pStock").value=Math.max(0,...sums)}
function pmInit(){["pType"].forEach(id=>{const s=$("#"+id),c=document.createElement("div");c.className="pm-chips";c.dataset.for=id;c.innerHTML=[...s.options].map(o=>'<button type="button" data-v="'+esc(o.value)+'">'+esc(o.text)+'</button>').join("");s.hidden=true;s.after(c);c.onclick=e=>{const b=e.target.closest("button");if(!b)return;s.value=b.dataset.v;pmSync()}});$("#productForm").addEventListener("input",e=>{if(e.target.id==="pVariantStock")pmSyncVariantTotal();});["pPrice","pSalePrice","pCost"].forEach(id=>$("#"+id).addEventListener("input",pmSync));$("#pImageFile").addEventListener("change",pmSync);$("#pImagesFile").addEventListener("change",e=>{pmFiles.push(...e.target.files);e.target.value="";pmThumbs()});$("#pmThumbs").onclick=e=>{const b=e.target.closest("[data-rm]");if(!b)return;const k=b.dataset.rm,i=Number(k.slice(1));(k[0]==="u"?pmUrls:pmFiles).splice(i,1);pmThumbs()};document.querySelectorAll("[data-step]").forEach(b=>b.onclick=()=>{const i=$("#pStock");i.value=Math.max(0,Number(i.value||0)+Number(b.dataset.step))})}
const ADMIN_VIEWS=["dashboard","products","procurement","auction","orders","notices","coupons","reviews","ai-simulator","store"];
function readAdminView(){const hash=decodeURIComponent(location.hash.replace(/^#/,""));return ADMIN_VIEWS.includes(hash)?hash:"dashboard"}
let view=readAdminView();
let reviewTab="open";
const SEEN_REVIEWS_KEY="object_admin_seen_reviews";
function markReviewsSeen(){try{localStorage.setItem(SEEN_REVIEWS_KEY,JSON.stringify(reviews.map(r=>String(r.id))))}catch{}}
function hasNewReviews(){let seen=null;try{const v=JSON.parse(localStorage.getItem(SEEN_REVIEWS_KEY));if(Array.isArray(v))seen=v}catch{}
 if(seen===null){if(reviews.length)markReviewsSeen();return false}
 const set=new Set(seen);return reviews.some(r=>r.type==="question"&&!set.has(String(r.id)))}
function nav(){document.querySelectorAll("[data-view]").forEach(a=>{a.classList.toggle("selected",a.dataset.view===view);a.onclick=e=>{e.preventDefault();editing=false;view=a.dataset.view;if(location.hash!=="#"+view)history.pushState({adminView:view},"","#"+view);adminRender()}});
 if(view==="reviews")markReviewsSeen();
 document.querySelectorAll('[data-view="'+view+'"] .new-dot').forEach(d=>d.remove());
 const link=document.querySelector('[data-view="reviews"]');
 if(link){let dot=link.querySelector(".new-dot");const show=view!=="reviews"&&hasNewReviews();
  if(show&&!dot){dot=document.createElement("span");dot.className="new-dot";dot.setAttribute("aria-label","새 후기·문의");dot.style.cssText="display:inline-block;width:8px;height:8px;border-radius:50%;background:#e5484d;margin-left:6px;vertical-align:middle";link.appendChild(dot)}
  if(!show&&dot)dot.remove();
  const grp=link?.closest(".admin-nav-group")?.querySelector("summary");
  if(grp){const showG=view!=="reviews"&&hasNewReviews();let gd=grp.querySelector(".new-dot");
   if(showG&&!gd){gd=document.createElement("span");gd.className="new-dot";gd.setAttribute("aria-label","새 후기·문의");gd.style.cssText="display:inline-block;width:8px;height:8px;border-radius:50%;background:#e5484d;margin-left:6px;vertical-align:middle";grp.appendChild(gd)}
   if(!showG&&gd)gd.remove();}
 }
 
 const stockLink=document.querySelector('[data-view="procurement"]');
 if(stockLink){
  const zeroCount=products.filter(p=>Number(p.stock)===0).length;
  let badge=stockLink.querySelector(".stock-zero-badge");
  const ZK="object_admin_seen_zero_stock";let seenZero=Number(localStorage.getItem(ZK)||0);
  if(view==="procurement"){seenZero=zeroCount;try{localStorage.setItem(ZK,String(zeroCount))}catch{}}
  if(zeroCount>seenZero&&view!=="procurement"){
   if(!badge){badge=document.createElement("span");badge.className="stock-zero-badge";badge.setAttribute("aria-label","품절 상품 있음");stockLink.appendChild(badge);}
   badge.textContent="";
  }else if(badge)badge.remove();
  const showDot=zeroCount>seenZero&&view!=="procurement";
  const groupSummary=stockLink.closest("details")?.querySelector("summary");
  if(groupSummary){let gb=groupSummary.querySelector(".stock-zero-badge");if(showDot){if(!gb){gb=document.createElement("span");gb.className="stock-zero-badge";gb.setAttribute("aria-label","품절 상품 있음");groupSummary.appendChild(gb)}}else if(gb)gb.remove();}
 }
}
window.addEventListener("hashchange",()=>{const next=readAdminView();if(next!==view){editing=false;view=next;adminRender()}});
window.addEventListener("popstate",()=>{const next=readAdminView();if(next!==view){editing=false;view=next;adminRender()}});
const kstDay=t=>new Date(t).toLocaleDateString("sv-SE",{timeZone:"Asia/Seoul"});
function marginReport(){
 const paid=orders.filter(o=>Number(o.total)>0&&!String(o.status||"").includes("취소")&&!String(o.status||"").includes("실패")&&!String(o.paymentStatus||"").includes("환불"));
 const monthCounts={};for(const o of paid){const d=new Date(o.createdAt||Date.now()),k=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");monthCounts[k]=(monthCounts[k]||0)+1}
 // 월 발송 건수별 건당 택배비 (택배 계약 단가 구간)
const shippingRate=n=>n>=1000?2300:n>=500?2400:n>=300?2500:n>=100?2700:n>=50?2900:3200;
// 월 주문량별 월 서버비 (자동 계산)
const serverMonthly=n=>n>=3001?99000:n>=1501?69000:n>=701?39900:n>=301?19900:n>=101?9900:0;
  const byDay={};for(const o of paid){let sourcing=0,units=0;for(const it of o.items||[]){if(it.kind==="gachaPrize")continue;const p=products.find(x=>String(x.id)===String(it.id));const raw=it.cost!=null&&it.cost!==""?Number(it.cost):p?.cost;const c=raw!=null&&raw!==""&&p?landedCost({...p,cost:raw}):raw;if(c!=null&&c!=="")sourcing+=Number(c)*Number(it.qty||1);units+=Number(it.qty||1)}
 const day=kstDay(o.createdAt||Date.now()),month=day.slice(0,7),d=byDay[day]||(byDay[day]={day,orders:0,revenue:0,sourcing:0,inbound:0,card:0,packaging:0,outbound:0,server:0,unknownCost:0});
 const revenue=Math.max(0,Number(o.subtotal||0)-Number(o.discount||0));d.orders++;d.revenue+=revenue;d.sourcing+=sourcing;d.inbound+=Number(operatingCosts.inboundFreight||0)*units;d.card+=Math.max(0,Number(o.total||0))*Number(operatingCosts.cardRate||0)/100;d.packaging+=Number(operatingCosts.packaging||0);d.outbound+=shippingRate(monthCounts[month]||0);d.server+=serverMonthly(monthCounts[month]||0)/Math.max(1,monthCounts[month]||1);
 if((o.items||[]).some(it=>it.kind!=="gachaPrize"&&(it.cost==null||it.cost==="")&&!products.find(x=>String(x.id)===String(it.id))?.cost))d.unknownCost++}
 return Object.values(byDay).map(d=>({...d,margin:d.revenue-d.sourcing-d.inbound-d.card-d.packaging-d.outbound-d.server})).sort((a,b)=>b.day.localeCompare(a.day))}
function validSold(o){const s=String(o.status||"");return Number(o.total)>0&&!o.cancelRequested&&!s.includes("취소")&&!s.includes("실패")}
function orderTime(o){const t=o.createdAt;return typeof t==="number"?t:t&&typeof t.toMillis==="function"?t.toMillis():t&&typeof t.seconds==="number"?t.seconds*1000:0}
function soldQty(pid,from,to){let n=0;for(const o of orders){if(!validSold(o))continue;const t=orderTime(o);if(t<from||t>=to)continue;for(const i of o.items||[])if(String(i.id)===String(pid))n+=Number(i.qty||1)}return n}
function seasonOf(m){return m===11||m<=1?"겨울":m<=4?"봄":m<=7?"여름":"가을"}
async function applyPromo(p,pct,type,label){const sale=Math.round(Number(p.price)*(1-pct/100)/100)*100;await updateDoc(doc(db,COL.products,String(p.id)),{salePrice:sale});await addDoc(collection(db,PROMO_COL),{productId:String(p.id),productName:p.name,category:p.category||"기타",pct,salePrice:sale,type,label,startedAt:Date.now()});toast("할인 적용: "+p.name)}
function promoPanel(){
 const now=Date.now(),W=14*DAY,D=90*DAY;
 const cur=p=>soldQty(p.id,now-W,now+1),prev=p=>soldQty(p.id,now-2*W,now-W);
 const onSale=p=>Number(p.salePrice)>0&&Number(p.salePrice)<Number(p.price);
 const catOf2=p=>p.category||"기타";
 const cats=[...new Set(products.map(catOf2))];
 const slow=products.filter(p=>Number(p.stock)>=10&&!onSale(p)).map(p=>({p,c:cur(p)})).filter(x=>x.c<=1).slice(0,8);
 const catRows=cats.map(c=>{const ps=products.filter(p=>catOf2(p)===c);return{c,n:ps.reduce((s,p)=>s+cur(p),0),pv:ps.reduce((s,p)=>s+prev(p),0)}}).sort((a,b)=>a.n-b.n);
 const weak=catRows.find(r=>r.n<r.pv);
 const seasonRows=cats.map(c=>{const ps=products.filter(p=>catOf2(p)===c);const a=ps.reduce((s,p)=>s+soldQty(p.id,now-D,now+1),0),b=ps.reduce((s,p)=>s+soldQty(p.id,now-2*D,now-D),0);return{c,a,b}}).sort((x,y)=>(y.a-y.b)-(x.a-x.b));
 const chg=(a,b)=>b?Math.round((a/b-1)*100)+"%":(a?"신규":"-");
 const effects=promos.slice().sort((a,b)=>Number(b.startedAt)-Number(a.startedAt)).slice(0,8).map(pr=>{const t=Number(pr.startedAt),days=Math.max(1,(now-t)/DAY),before=soldQty(pr.productId,t-7*DAY,t),after=soldQty(pr.productId,t,now+1);return{...pr,bRate:before/7,aRate:after/days,before,after}});
 return '<div class="panel"><h3>자동 프로모션 제안</h3><p class="form-note">규칙 기반 자동 계산이에요. 판매량은 최근 14일 기준이고 취소·실패 주문은 제외해요.</p>'
 +'<h4>판매 부진 상품 (재고 10개 이상, 14일 판매 1개 이하)</h4>'+(slow.length?slow.map(x=>'<div class="promo-row" style="display:flex;justify-content:space-between;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid #eee"><span>'+esc(x.p.name)+' · '+money(x.p.price)+' · 판매 '+x.c+'개</span><button class="small-btn" data-promo-p="'+esc(x.p.id)+'">10% 할인</button></div>').join(""):'<p class="empty-state">해당 상품이 없어요.</p>')
 +'<h4>카테고리 할인 제안</h4>'+(weak?'<div class="promo-row" style="display:flex;justify-content:space-between;gap:8px;align-items:center;padding:8px 0"><span>'+esc(weak.c)+' · 14일 '+weak.n+'개 (직전 '+weak.pv+'개)</span><button class="small-btn" data-promo-cat="'+esc(weak.c)+'">카테고리 10% 할인</button></div>':'<p class="empty-state">판매가 줄어든 카테고리가 없어요.</p>')
 +'<h4>시즌 수요 변화 ('+seasonOf(new Date(now).getMonth())+' · 최근 90일 vs 직전 90일)</h4><div style="overflow-x:auto"><table class="admin-table"><thead><tr><th>카테고리</th><th>최근 90일</th><th>직전 90일</th><th>변화</th></tr></thead><tbody>'+seasonRows.map(r=>'<tr><td>'+esc(r.c)+'</td><td>'+r.a+'개</td><td>'+r.b+'개</td><td>'+chg(r.a,r.b)+'</td></tr>').join("")+'</tbody></table></div></div>'
 +'<div class="panel"><h3>할인 전후 판매량 (일평균)</h3>'+(effects.length?'<div style="overflow-x:auto"><table class="admin-table"><thead><tr><th>상품</th><th>유형</th><th>할인율</th><th>할인 전 7일</th><th>할인 후</th><th>변화</th></tr></thead><tbody>'+effects.map(e=>'<tr><td>'+esc(e.productName)+'</td><td>'+esc(e.label||e.type)+'</td><td>'+e.pct+'%</td><td>'+e.before+'개 ('+e.bRate.toFixed(1)+'/일)</td><td>'+e.after+'개 ('+e.aRate.toFixed(1)+'/일)</td><td>'+chg(e.aRate,e.bRate)+'</td></tr>').join("")+'</tbody></table></div>':'<p class="empty-state">아직 적용한 할인이 없어요.</p>')+'</div>';
}
function marginPanel(rows){const pct=(m,r)=>r>0?(m/r*100).toFixed(1)+"%":"-",clr=m=>m<0?' style="color:#d33"':"";
 return '<div class="panel"><h3>운영비 기준 (고정)</h3><p class="pm-hint">운영비는 아래 기준으로 자동 계산돼. 직접 수정하거나 저장할 필요 없어. 사무실 임대료는 0원으로 계산하고, 월 서버비는 월 주문량에 따라 자동 계산해.</p><div class="pm-two"><div><b>월 서버비</b><p>월 주문량에 따라 0~99,000원 (자동)</p></div><div><b>카드·결제 수수료</b><p>3.4% · 고정</p></div><div><b>사입 운송비</b><p>상품 1개당 500원 · 고정</p></div><div><b>포장비</b><p>주문 1건당 400원 · 고정</p></div><div><b>택배 발송비</b><p>월 발송량에 따라 1건당 2,300~3,200원</p></div></div><h4>월 택배 발송량 할인</h4><div style="overflow-x:auto"><table class="admin-table"><thead><tr><th>월 발송 건수</th><th>건당 택배비</th></tr></thead><tbody><tr><td>1~49건</td><td>3,200원</td></tr><tr><td>50~99건</td><td>2,900원</td></tr><tr><td>100~299건</td><td>2,700원</td></tr><tr><td>300~499건</td><td>2,500원</td></tr><tr><td>500~999건</td><td>2,400원</td></tr><tr><td>1,000건 이상</td><td>2,300원</td></tr></tbody></table></div></div><div class="panel"><h3>일별 순마진 (최근 14일)</h3>'+(rows.length?'<table class="admin-table"><thead><tr><th>날짜</th><th>주문</th><th>상품 매출</th><th>사입비</th><th>사입 운송</th><th>결제 수수료</th><th>포장비</th><th>택배비</th><th>서버비 배분</th><th>순마진</th><th>마진율</th></tr></thead><tbody>'+rows.slice(0,14).map(r=>'<tr><td>'+esc(r.day)+'</td><td>'+r.orders+'건</td><td>'+money(r.revenue)+'</td><td>'+money(r.sourcing)+'</td><td>'+money(r.inbound)+'</td><td>'+money(r.card)+'</td><td>'+money(r.packaging)+'</td><td>'+money(r.outbound)+'</td><td>'+money(r.server)+'</td><td><b'+clr(r.margin)+'>'+money(r.margin)+'</b></td><td>'+pct(r.margin,r.revenue)+'</td></tr>').join("")+'</tbody></table>':'<p class="empty-state">마진을 계산할 주문이 없습니다.</p>')+'<p class="pm-hint">상품 매출은 상품 합계에서 할인액을 뺀 금액이야. 사입비는 상품별 원가(pCost), 사입 운송비·포장비·택배비·결제 수수료·월 서버비를 차감해. 집에서 운영하는 것으로 가정해 사무실 비용은 제외했어. 원가 미입력 상품은 사입비가 0원으로 계산되니 원가를 꼭 입력해.</p></div>'}
function missionPanel(td,tm){
 const real=products.filter(p=>p.category!=="가챠"&&p.category!=="쿠지"&&p.type!=="kuji");
 const m=[
  {t:"품절 상품 0개 유지",n:products.filter(p=>Number(p.stock)<=0).length,go:"procurement",btn:"발주 보기"},
  {t:"재고 5개 이하 상품 발주하기",n:products.filter(p=>Number(p.stock)>0&&Number(p.stock)<=5).length,go:"procurement",btn:"발주 보기"},
  {t:"미답변 후기·문의 답하기",n:reviews.filter(r=>r.type!=="offer"&&(r.status||"미답변")==="미답변").length,go:"reviews",btn:"답변하기"},
  {t:"결제 완료 주문 배송 처리",n:orders.filter(o=>["결제 완료","주문 접수"].includes(o.status)).length,go:"orders",btn:"주문 보기"},
  {t:"취소 요청 주문 확인",n:orders.filter(o=>o.cancelRequested).length,go:"orders",btn:"주문 보기"},
  {t:"원가 미입력 상품 채우기",n:real.filter(p=>p.cost==null||p.cost==="").length,go:"products",btn:"상품 보기"},
  {t:"오늘 마진 플러스 만들기",n:td.orders>0&&tm>=0?0:1,go:"",btn:"",hint:td.orders>0?"오늘 마진 "+money(tm):"오늘 주문 대기 중"}
 ];
 const done=m.filter(x=>x.n===0).length,pct=Math.round(done/m.length*100);
 return '<div class="panel"><h3>오늘의 운영 미션 <small>'+done+' / '+m.length+' 완료</small></h3><div style="height:8px;background:#eee;border-radius:6px;overflow:hidden;margin:8px 0 12px"><div style="width:'+pct+'%;height:100%;background:'+(pct===100?"#2e9e5b":"#f06595")+'"></div></div>'+(pct===100?'<p><b>올클리어! 오늘 운영 완벽해요 🎉</b></p>':'')+m.map(x=>'<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid #f0f0f0"><span>'+(x.n===0?"✅":"⬜")+' '+esc(x.t)+(x.n>0&&x.go?' <b>('+x.n+'건)</b>':'')+(x.hint?' <small>· '+esc(x.hint)+'</small>':'')+'</span>'+(x.n>0&&x.go?'<button class="small-btn" data-goto="'+x.go+'">'+x.btn+'</button>':'')+'</div>').join("")+'</div>';
}
if(isAdmin)document.addEventListener("click",e=>{const g=e.target.closest("[data-goto]");if(g){view=g.dataset.goto;adminRender()}});
async function resetHistory(){
 if(!confirm("주문·후기·문의·취소·재입고·AI 기록, 현금 장부(대출 포함), 매입·손실 기록을 모두 지우고 현금 -300만원(대출 200만원 받은 상태)으로 되돌릴까요?\n상품·재고·가격은 그대로 남아요. 되돌릴 수 없어요."))return;
 if(!confirm("정말 삭제할까요? 마지막 확인입니다."))return;
 const btn=$("#resetHistory");if(btn){btn.disabled=true;btn.textContent="초기화 중…"}
 try{
  const cols=["shoppingmall_orders","shoppingmall_reviews","shoppingmall_claims","shoppingmall_restock","shoppingmall_ai_customers","shoppingmall_ai_activity","shoppingmall_gacha_orders"];
  const snaps=await Promise.all(cols.map(c=>getDocs(collection(db,c))));
  const refs=snaps.flatMap(sn=>sn.docs.map(d=>d.ref));
  refs.push(doc(db,"shoppingmall_ai_clock","current"));
  for(let i=0;i<refs.length;i+=450){const b=writeBatch(db);refs.slice(i,i+450).forEach(r=>b.delete(r));await b.commit()}
  for(let i=0;i<products.length;i+=450){const b=writeBatch(db);products.slice(i,i+450).forEach(p=>b.update(doc(db,COL.products,String(p.id)),{sold:0}));await b.commit()}
  localStorage.removeItem("shoppingmall_ai_simulator_enabled");
  for(const k of ["object_cash_ledger_v1","object_cash_cache"])localStorage.removeItem(k);
  ops={...ops,purchases:[],defectLoss:0,accidentLoss:0,lastDay:""};saveOps();
  toast("초기화 완료. 상품·재고는 그대로예요. 현금 -300만원(대출 200만원 포함)부터 다시 시작해요.");
 }catch(e){console.error(e);toast("초기화 실패: "+(e.message||"오류"))}
 finally{if(btn){btn.disabled=false;btn.textContent="전체 내역 초기화"}}
}
document.addEventListener("click",e=>{if(e.target.closest("#resetHistory,#resetAllBtn"))resetHistory()});
window.resetHistory=resetHistory;
function automaticTaxPanel(){
 const paid=orders.filter(o=>Number(o.total)>0&&!String(o.status||"").includes("취소")&&!String(o.status||"").includes("실패")&&!String(o.paymentStatus||"").includes("환불"));
 const salesTax=Math.round(paid.reduce((s,o)=>s+Number(o.total||0),0)/11);
 const buyTax=Math.round(ops.purchases.reduce((s,x)=>s+Number(x.amount||0),0)/11);
 const due=salesTax-buyTax;
 return '<div class="panel"><h3>세금 자동 계산</h3><div class="stat-grid"><div class="stat-card"><span>예상 매출세액</span><strong>'+money(salesTax)+'</strong></div><div class="stat-card"><span>예상 매입세액</span><strong>'+money(buyTax)+'</strong></div><div class="stat-card"><span>예상 부가세</span><strong>'+money(due)+'</strong></div></div><p class="pm-hint">주문과 매입 기록을 기준으로 자동 계산돼. 별도 정산 버튼은 필요 없어. 실제 세금 신고·납부는 사업자 정보와 증빙 확인이 필요하므로 자동 실행하지 않아.</p></div>';
}
function offerPanelHtml(offers){
 const isDone=r=>!!r.status&&!["미답변","미확인"].includes(r.status);
 const row=(r,done)=>'<div class="review-item"><b>'+esc(r.title||"판매 제안")+' · '+esc(r.name||"")+'</b><p>'+esc(r.text)+'</p>'+(done?'<small style="color:#555">처리: '+esc(r.status)+'</small>':'<div style="display:flex;gap:8px;margin-top:6px"><button class="small-btn" data-offer="'+esc(r.id)+'" data-act="좋아">좋아</button><button class="small-btn" data-offer="'+esc(r.id)+'" data-act="싫어">싫어</button></div>')+'</div>';
 const pending=offers.filter(r=>!isDone(r)),done=offers.filter(isDone);
 const pendingHtml=pending.length?pending.map(r=>row(r,false)).join(""):'<p>처리할 제안이 없어요.</p>';
 const doneHtml=done.length?done.map(r=>row(r,true)).join(""):'<p>처리한 제안이 아직 없어요.</p>';
 return '<div class="panel" style="margin-bottom:14px"><h3>판매 제안 · 처리 대기 ('+pending.length+')</h3>'+pendingHtml+'</div>';
}
document.addEventListener("click",e=>{const rt=e.target.closest("[data-rtab]");if(rt){reviewTab=rt.dataset.rtab;adminRender();}});
document.addEventListener("click",async e=>{const b=e.target.closest("[data-offer]");if(!b)return;const act=b.dataset.act;
 try{await updateDoc(doc(db,COL.reviews,String(b.dataset.offer)),{status:act,decidedAt:Date.now()});reviews=reviews.map(r=>String(r.id)===String(b.dataset.offer)?{...r,status:act}:r);adminRender();toast("제안을 "+act+"로 처리했어요.")}catch(err){console.error(err);toast("처리에 실패했어요.")}});
function isAiOrder(o){
 return o.aiCustomer===true||!!o.aiCustomerId||
  (o.simulated===true&&!!(o.customer?.phone||o.customer?.name))||
  o.paymentMode==="simulation"||
  String(o.paymentReference||"").startsWith("AI-SIM-")||
  String(o.customer?.phone||"").startsWith("SIM-");
}
function aiOrderRowsHtml(rows){
 const list=rows.slice(0,30);
 if(!list.length)return '<div style="padding:18px;text-align:center;color:#888">아직 AI 손님 주문이 없어요.</div>';
 return list.map(o=>{
  const ts=orderTime(o),time=ts?new Date(ts).toLocaleString("ko-KR",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}):"-";
  const items=(o.items||[]).map(i=>esc(i.name||"상품")+" ×"+Math.max(1,Number(i.qty||1))).join(", ");
  const status=String(o.status||"주문 접수");
  return '<article style="padding:12px 2px;border-bottom:1px solid #eee"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b>'+esc(o.customer?.name||o.customerName||"AI 고객")+'</b><small style="color:#888">'+esc(time)+'</small></div><div style="margin:6px 0;color:#555;line-height:1.5">'+(items||"상품 정보 없음")+'</div><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><strong>'+money(Number(o.total||0))+'</strong><span style="font-size:12px;color:'+(status==="배송 완료"?"#16834a":"#666")+'">'+esc(status)+'</span></div></article>';
 }).join("");
}
let aiOrderLogUnsub=null;
function boostState(){try{const b=JSON.parse(localStorage.getItem('object_exposure_boost')||'null');return b&&Date.now()<Number(b.until)?b:null}catch(e){return null}}
function boostPanelHtml(){
 const b=boostState();
 const opts=[...products].sort((a,c)=>String(a.name).localeCompare(String(c.name),'ko')).map(p=>'<option value="'+esc(String(p.id))+'">'+esc(p.name)+'</option>').join('');
const status=b?'<span style="color:#16834a">'+esc(b.name)+' · x'+b.mult+' · '+new Date(b.until).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+'까지</span> <button type="button" data-boost-clear style="margin-left:6px">끄기</button>':'<span style="color:#999">적용 중인 노출 부스트 없음</span>';
return '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:10px;font-size:13px"><b>노출 부스트 (일시적)</b><select id="boostProduct" style="margin:0;max-width:200px">'+opts+'</select><select id="boostHours" style="margin:0"><option value="1">1시간</option><option value="3">3시간</option><option value="6">6시간</option><option value="12" selected>12시간</option><option value="24">24시간</option></select><select id="boostMult" style="margin:0"><option value="2" selected>x2</option><option value="3">x3</option></select><button type="button" data-boost-set>적용</button><div style="width:100%">'+status+'</div><small style="width:100%;color:#888">고객이 고를 확률만 올라가고, 판매 여부는 여전히 랜덤이에요.</small></div>';
}
document.addEventListener("click",e=>{
 const set=e.target.closest("[data-boost-set]"),clr=e.target.closest("[data-boost-clear]");
 if(set){const sel=$("#boostProduct"),p=products.find(x=>String(x.id)===sel?.value);if(!p){toast("상품을 골라 주세요");return}
 const hours=Number($("#boostHours").value)||12,mult=Number($("#boostMult").value)||2;
 try{localStorage.setItem('object_exposure_boost',JSON.stringify({id:String(p.id),name:p.name,mult,until:Date.now()+hours*3600000}))}catch(err){}
 toast(p.name+' 노출 부스트 적용');aiActivityLogRefresh()}
 if(clr){try{localStorage.removeItem('object_exposure_boost')}catch(err){}toast('노출 부스트 해제');aiActivityLogRefresh()}
});
function aiActivityLogRefresh(){const el=$("#boostPanelMount");if(el)el.innerHTML=boostPanelHtml()}
function aiActivityLogHtml(){
 return '<section class="panel" style="margin-bottom:14px"><b style="font-size:14px">AI 고객 활동 기록</b><div id="aiActivityLog" style="max-height:300px;overflow-y:auto;margin-top:8px"></div></section>';
}
function startAiOrderLogListener(){
 if(aiOrderLogUnsub)return;
 aiOrderLogUnsub=onSnapshot(collection(db,COL.orders),snap=>{
  const rows=snap.docs.map(d=>({id:d.id,...d.data()})).filter(isAiOrder).sort((a,b)=>orderTime(b)-orderTime(a));
  const count=$("#aiOrderLogCount"),content=$("#aiOrderLogContent");
  if(count)count.textContent="총 "+rows.length+"건 · 실시간";
  if(content)content.innerHTML=aiOrderRowsHtml(rows);
 },err=>{
  console.error("AI 주문 로그 구독 실패",err);
  const content=$("#aiOrderLogContent");if(content)content.innerHTML='<div style="padding:16px;color:#b33">AI 주문 내역을 불러오지 못했어. 권한과 연결 상태를 확인해 줘.</div>';
 });
}
function renderAiActivityLog(){
 const mount=$("#aiActivityLog");if(!mount)return;
 const rows=Array.isArray(window.shoppingmallAiLogs)?window.shoppingmallAiLogs:[];
 mount.innerHTML=rows.length?rows.slice(0,35).map(x=>'<div style="padding:9px 2px;border-bottom:1px solid #f0f0f0;font-size:13px;line-height:1.55;color:#555">'+esc(x.time||"")+" · "+esc(x.message||"")+'</div>').join(""):'<div style="padding:12px 2px;color:#999;font-size:13px">아직 활동 기록이 없어.</div>';
}
function adminRender(){if(!$("#adminContent")||editing)return;if(view==="reviews"&&document.activeElement?.id==="autoReplyText")return;nav();const titles={dashboard:"대시보드",products:"상품 관리",procurement:"매입·발주 관리",auction:"경매(입찰)",orders:"주문 관리",tax:"세금·운영",notices:"공지·배너",coupons:"쿠폰 관리",reviews:"후기·문의","ai-simulator":"AI 고객 시뮬레이터",store:"스토어 설정"};$("#adminTitle").textContent=titles[view];const el=$("#adminContent");if(view==="dashboard"){try{const revenue=orders.reduce((s,o)=>s+Number(o.total||0),0),cancelled=orders.filter(o=>String(o.status||"").includes("취소")||String(o.paymentStatus||"").includes("환불")).length,cancelRate=orders.length?Math.round(cancelled/orders.length*100):0,lowStock=products.filter(p=>Number(p.stock)<=5&&Number(p.stock)>0).length,mr=marginReport(),td=mr.find(r=>r.day===kstDay(Date.now()))||{orders:0,revenue:0,cost:0,skipped:0},tm=Number(td.margin??0);el.innerHTML=aiActivityLogHtml()+'<div id="cashMount"></div><div style="text-align:right;margin-bottom:12px"><button id="resetHistory" type="button" class="small-btn danger">전체 내역 초기화</button></div><div class="stat-grid"><div class="stat-card"><span>누적 주문</span><strong>'+orders.length+'건</strong></div><div class="stat-card"><span>테스트 주문액</span><strong>'+money(revenue)+'</strong></div><div class="stat-card"><span>등록 상품</span><strong>'+products.length+'개</strong></div><div class="stat-card"><span>품절 상품</span><strong>'+products.filter(p=>Number(p.stock)<=0).length+'개</strong></div><div class="stat-card"><span>재고 부족 (5개 이하)</span><strong>'+lowStock+'개</strong></div><div class="stat-card"><span>취소·환불 비율</span><strong>'+cancelRate+'%</strong></div><div class="stat-card"><span>오늘 마진</span><strong'+(tm<0?' style="color:#d33"':'')+'>'+money(tm)+'</strong>'+(td.skipped?'<small>원가 미입력 '+td.skipped+'건 제외</small>':'')+'</div><div class="stat-card"><span>오늘 마진율</span><strong>'+(td.revenue>0?Math.round(tm/td.revenue*100)+'%':'-')+'</strong></div></div>'+missionPanel(td,tm)+marginPanel(mr)+automaticTaxPanel()+promoPanel()+'<div class="panel"><h3>최근 주문</h3>'+orderTable(orders.slice(0,8))+'</div>';renderAiActivityLog();}catch(err){console.error("Dashboard render failed:",err);el.innerHTML='<div class="panel" style="border:1px solid #f0b4b4"><h3>대시보드 일부를 불러오지 못했어</h3><p style="color:#b33;word-break:break-word">오류: '+esc(err?.message||String(err))+'</p><p>상품·주문 데이터 자체는 삭제되지 않았어. 오류가 발생한 영역을 제외하고 기본 현황을 표시할게.</p></div><div class="stat-grid"><div class="stat-card"><span>누적 주문</span><strong>'+orders.length+'건</strong></div><div class="stat-card"><span>등록 상품</span><strong>'+products.length+'개</strong></div><div class="stat-card"><span>품절 상품</span><strong>'+products.filter(p=>Number(p.stock)<=0).length+'개</strong></div></div><div class="panel"><h3>최근 주문</h3>'+orderTable(orders.slice(0,8))+'</div>'}
}
else if(view==="products"){
const categoryCollator=new Intl.Collator("ko-KR",{usage:"sort",sensitivity:"base",numeric:true});const cats=[...new Set(products.map(p=>String(p.category||"기타").trim()||"기타"))].sort((a,b)=>categoryCollator.compare(a,b));const genresAll=[...new Set(products.map(p=>String(p.genre||"").trim()).filter(Boolean))].sort((a,b)=>categoryCollator.compare(a,b));
el.innerHTML='<div class="panel"><div class="table-toolbar" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap"><b>상품 목록 ('+products.length+')</b><button class="primary-btn" id="addProduct">＋ 상품 등록</button></div><div class="product-list-filters" style="display:flex;gap:8px;flex-wrap:wrap;margin:14px 0"><input id="productListSearch" type="search" placeholder="상품명·장르·카테고리 검색" style="flex:1;min-width:180px;padding:11px 12px;border:1px solid var(--line,#ddd);border-radius:8px;font:inherit"><select id="productListCategory" style="min-width:130px;padding:11px 12px;border:1px solid var(--line,#ddd);border-radius:8px;background:white;font:inherit"><option value="">전체 카테고리</option><optgroup label="상품 종류">'+cats.map(c=>'<option value="cat:'+esc(c)+'">'+esc(c)+'</option>').join("")+'</optgroup>'+(genresAll.length?'<optgroup label="장르">'+genresAll.map(g=>'<option value="genre:'+esc(g)+'">'+esc(g)+'</option>').join("")+'</optgroup>':'')+'</select></div><div id="bulkBar" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 12px;padding:10px;background:#f7f7fa;border-radius:10px"><span id="bulkCount" style="font-weight:700">선택 0개</span><input id="bulkPct" type="number" min="1" max="99" placeholder="할인율 %" style="width:110px;margin:0"><button type="button" class="small-btn" id="bulkApply">% 할인 적용</button><button type="button" class="small-btn" id="bulkClear">할인 해제</button></div><div id="productListTableWrap"></div></div>';
const renderProductRows=()=>{const q=$("#productListSearch").value.trim().toLocaleLowerCase(),cat=$("#productListCategory").value,fv=cat.startsWith("genre:")?["genre",cat.slice(6)]:cat.startsWith("cat:")?["cat",cat.slice(4)]:null;const list=[...products].filter(p=>(!fv||(fv[0]==="genre"?String(p.genre||"").trim()===fv[1]:(String(p.category||"기타").trim()||"기타")===fv[1]))&&(!q||[p.name,p.genre,p.category].some(v=>String(v||"").toLocaleLowerCase().includes(q)))).sort((x,y)=>Number(y.id)-Number(x.id));$("#productListTableWrap").innerHTML=list.length?'<table class="admin-table"><thead><tr><th><input type="checkbox" id="bulkAll" style="width:auto;margin:0"'+(list.length&&list.every(p=>bulkSel.has(String(p.id)))?' checked':'')+'></th><th>상품</th><th>카테고리</th><th>가격</th><th>원가</th><th>재고</th><th>유형</th><th>관리</th></tr></thead><tbody>'+list.map(p=>{const im=p.image||(Array.isArray(p.images)&&p.images[0])||'';const th=im?'<img src="'+esc(im)+'" alt="" style="width:36px;height:36px;object-fit:cover;border-radius:6px;flex:none">':'<span style="width:36px;height:36px;border-radius:6px;background:#eee;flex:none"></span>';return '<tr><td><input type="checkbox" class="bulk-chk" value="'+esc(p.id)+'"'+(bulkSel.has(String(p.id))?' checked':'')+' style="width:auto;margin:0"></td><td><span style="display:flex;align-items:center;gap:10px">'+th+esc(p.name)+'</span></td><td>'+esc(p.category||"기타")+'</td><td>'+money(p.price)+'</td><td>'+(p.cost==null?'-':money(p.cost))+'</td><td>'+p.stock+'</td><td>'+esc(p.type||"normal")+'</td><td><button class="small-btn" data-edit="'+esc(p.id)+'">수정</button> <button class="small-btn danger" data-delete="'+esc(p.id)+'">삭제</button></td></tr>'}).join("")+'</tbody></table>':'<p class="empty-state">조건에 맞는 상품이 없어요.</p>'};
$("#productListSearch").addEventListener("input",renderProductRows);$("#productListCategory").addEventListener("change",renderProductRows);renderProductRows();$("#addProduct").onclick=()=>openProduct();
}
else if(view==="procurement"){el.innerHTML='<div id="procurementMount"></div>';bootProcurementAutomation().then(()=>{if(view==="procurement"&&$("#procurementMount"))$("#procurementMount").innerHTML=procurementPanel()}).catch(err=>toast("매입 정보 불러오기 실패: "+err.message))}
else if(view==="auction"){bootProcurementAutomation();renderAuctionAdmin(el)}
else if(view==="orders"){el.innerHTML='<div class="panel"><h3>주문 내역 ('+orders.length+')</h3><div id="boostPanelMount" style="margin:10px 0">'+boostPanelHtml()+'</div>'+orderTable(orders)+'</div>'}
else if(view==="ai-simulator"){el.innerHTML='<div class="panel"><h3>자율형 AI 고객 시뮬레이터</h3><p class="form-note">가상 고객의 방문·장바구니·주문·후기 흐름을 실시간으로 확인해. 실제 결제는 발생하지 않아.</p><div id="aiSimulatorMount"></div></div>';document.dispatchEvent(new Event("ai-simulator-mount"))}
else if(view==="tax"){const paid=orders.filter(o=>Number(o.total)>0&&!String(o.status||"").includes("취소")&&!String(o.status||"").includes("실패"));const salesTax=Math.round(paid.reduce((s,o)=>s+Number(o.total||0),0)/11),buyTax=Math.round(ops.purchases.reduce((s,x)=>s+Number(x.amount||0),0)/11),due=salesTax-buyTax;el.innerHTML='<div class="stat-grid"><div class="stat-card"><span>매출세액</span><strong>'+money(salesTax)+'</strong></div><div class="stat-card"><span>매입세액</span><strong>'+money(buyTax)+'</strong></div><div class="stat-card"><span>납부 예정</span><strong>'+money(due)+'</strong></div></div><div class="panel"><h3>세금 정산</h3><p class="pm-hint">부가세는 공급가액의 10%야. 매출·매입 금액을 1.1로 나눈 뒤 세액을 계산해.</p><button class="primary-btn" id="taxFile">정산 및 납부</button></div><div class="panel"><h3>보험</h3><p>보험: '+(ops.insured?"가입 중 (월 50,000원)":"미가입")+' <button class="small-btn" id="insToggle">'+(ops.insured?"해지":"가입")+'</button></p><p class="pm-hint">보험에 가입하면 사고 손실의 80%를 보상받아.</p></div><div class="panel"><h3>손실 기록</h3><p>불량 폐기 '+money(ops.defectLoss)+' · 사고 손실 '+money(ops.accidentLoss)+'</p></div>';$("#taxFile").onclick=()=>{window.cashRecord?.({type:"tax",amount:-Math.max(0,due),note:"부가세 납부"});toast("정산 완료 · 납부 "+money(Math.max(0,due)));};$("#insToggle").onclick=()=>{ops.insured=!ops.insured;saveOps();adminRender()};}else if(view==="notices"){el.innerHTML='<div class="panel"><h3>공지사항 / 메인 배너 등록</h3><form id="noticeForm"><label>제목<input name="title" required></label><label>내용<input name="text" required></label><label>종류<select name="kind"><option value="notice">공지사항</option><option value="banner">메인 이벤트 배너</option></select></label><button class="primary-btn">등록</button></form><hr>'+notices.map(n=>'<p><b>'+esc(n.title)+'</b> · '+esc(n.text)+' <button class="small-btn danger" data-delete-notice="'+esc(n.id)+'">삭제</button></p>').join("")+'</div>';$("#noticeForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);await addDoc(collection(db,COL.notices),{title:f.get("title"),text:f.get("text"),kind:f.get("kind"),active:true,createdAt:Date.now()});e.target.reset();toast("등록했어요.")}}
else if(view==="coupons"){el.innerHTML='<div class="panel"><h3>쿠폰 만들기</h3><form id="couponForm"><label>쿠폰 코드<input name="code" required placeholder="WELCOME10"></label><div class="form-two"><label>할인 방식<select name="kind"><option value="percent">할인율 (%)</option><option value="amount">정액 할인 (원)</option></select></label><label>할인 값<input name="value" type="number" min="1" required></label></div><div class="form-two"><label>최소 주문금액 (선택)<input name="minimumOrder" type="number" min="0" placeholder="0"></label><label>최대 할인금액 (선택·% 쿠폰용)<input name="maxDiscount" type="number" min="0" placeholder="0"></label></div><label>지정 회원 UID (선택 · 비우면 회원이 쿠폰 번호로 직접 등록)<input name="memberUid" placeholder="회원 UID"></label><label>만료일 (선택)<input name="expiresAt" type="date"></label><button class="primary-btn">쿠폰 생성</button></form><hr>'+coupons.map(c=>'<p><b>'+esc(c.code)+'</b> · '+(c.kind==="percent"?c.value+"%":money(c.value))+' · 최소 '+money(c.minimumOrder||0)+(c.kind==="percent"&&c.maxDiscount?' · 최대 '+money(c.maxDiscount):'')+' · '+(c.memberUid?'지정 회원':'번호 등록')+' · '+esc(c.expiresAt||"기간 제한 없음")+' · '+(c.active===false?'중지됨':'사용중')+' <button class="small-btn" data-toggle-coupon="'+esc(c.id)+'">'+(c.active===false?'활성화':'중지')+'</button> <button class="small-btn danger" data-delete-coupon="'+esc(c.id)+'">삭제</button></p>').join("")+'</div>';$("#couponForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);await addDoc(collection(db,COL.coupons),{code:String(f.get("code")).trim().toUpperCase(),kind:f.get("kind"),value:Number(f.get("value")),minimumOrder:Number(f.get("minimumOrder")||0),maxDiscount:Number(f.get("maxDiscount")||0),memberUid:String(f.get("memberUid")||"").trim(),expiresAt:f.get("expiresAt")||"",active:true});e.target.reset();toast("쿠폰을 만들었어요.")}}
else if(view==="reviews"){const offers=reviews.filter(r=>r.type==="offer").sort((a,b)=>Number(b.createdAt||0)-Number(a.createdAt||0));const reviewList=reviews.filter(r=>r.type==="review").sort((a,b)=>Number(b.createdAt||0)-Number(a.createdAt||0));const inquiries=reviews.filter(r=>r.type!=="offer"&&r.type!=="review");const openList=inquiries.filter(r=>r.status!=="답변 완료").sort((a,b)=>Number(b.createdAt||0)-Number(a.createdAt||0)),doneList=inquiries.filter(r=>r.status==="답변 완료").sort((a,b)=>Number(b.repliedAt||0)-Number(a.repliedAt||0));const list=reviewTab==="done"?doneList:openList;const tabBtn=(k,label,n)=>'<button class="small-btn" data-rtab="'+k+'" '+(reviewTab===k?'style="background:#2740c9;color:#fff"':'')+'>'+label+' ('+n+')</button>';const inquiryItem=r=>'<div class="review-item"><b>'+esc(r.productName||r.title||"문의")+' · 문의</b><p>'+esc(r.name)+' / '+esc(r.text)+'</p>'+(r.reply?'<p style="background:#f4f6fb;border-radius:8px;padding:8px"><b>내 답변</b> '+esc(r.reply)+'</p>':'')+'<small>'+esc(r.status||"미답변")+'</small><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">'+(r.status!=="답변 완료"?quickReplyBtnsHtml(r):'')+'<button class="small-btn" data-reply="'+esc(r.id)+'">직접 답변/처리</button></div></div>';const reviewItem=r=>'<div class="review-item"><b>'+esc(r.productName||"상품 후기")+' · 후기</b><p>'+esc(r.name)+' / '+esc(r.text)+'</p><small>등록됨</small></div>';el.innerHTML=customReplyPanelHtml()+offerPanelHtml(offers)+'<div class="panel"><h3>상품 문의</h3><div style="display:flex;gap:8px;margin:8px 0;flex-wrap:wrap">'+tabBtn("open","미답변",openList.length)+tabBtn("done","답변 완료",doneList.length)+'</div>'+(list.map(inquiryItem).join("")||'<p>없어요.</p>')+'</div><div class="panel"><h3>등록된 후기</h3>'+(reviewList.map(reviewItem).join("")||'<p>아직 등록된 후기가 없어요.</p>')+'</div>'}
else{el.innerHTML='<div class="panel"><h3>스토어 설정</h3><p>상품, 주문, 후기, 공지, 쿠폰은 Firebase Firestore에 저장됩니다.</p><p>이미지는 Cloudinary에 업로드됩니다. 실제 결제는 연결되지 않은 테스트 모드입니다.</p></div>'}}
function orderDetail(o){const items=(o.items||[]).map(i=>esc(i.name)+" × "+Number(i.qty||1)+" ("+money(i.price)+")"+(i.optionText&&i.optionText!=="기본"?" · "+esc(i.optionText):"")).join("<br>");return '<div class="order-detail" style="font-size:13px;line-height:1.7"><b>상품</b><br>'+(items||"-")+'<br><b>결제수단</b> '+esc(o.paymentMethod||"-")+' · '+esc(o.paymentStatus||"-")+'<br><b>쿠폰</b> '+(o.coupon?esc(o.coupon)+" (−"+money(o.discount||0)+")":"미사용")+'<br><b>포인트</b> 사용 '+(o.pointUsed?"−"+money(o.pointUsed):"미사용")+' · 적립 '+Number(o.pointsEarned||0).toLocaleString("ko-KR")+'P<br><b>배송비</b> '+money(o.shippingFee||0)+'<br><b>주문금액</b> '+money(o.total||0)+' (상품 '+money(o.subtotal||0)+')<br><b>배송지</b> '+esc(o.customer?.address||"-")+'<br><b>고객</b> '+esc(o.customer?.name||"-")+' · '+esc(o.customer?.phone||"-")+(o.customerTier?' · 등급 '+esc(o.customerTier):'')+'</div>'}

function orderTable(list){return list.length?'<div style="overflow-x:auto"><table class="admin-table"><thead><tr><th>주문번호</th><th>주문자</th><th>상품</th><th>결제수단</th><th>쿠폰</th><th>적립</th><th>금액</th><th>상태</th><th>운송장</th><th>관리</th></tr></thead><tbody>'+list.map(o=>'<tr><td>'+esc(o.id)+'</td><td>'+esc(o.customer?.name||"-")+'</td><td>'+(o.items||[]).map(i=>esc(i.name)+" × "+Number(i.qty||1)).join("<br>")+'</td><td>'+esc(o.paymentMethod||"-")+'</td><td>'+(o.coupon?esc(o.coupon)+"<br><small>−"+money(o.discount||0)+"</small>":"-")+'</td><td>'+Number(o.pointsEarned||0).toLocaleString("ko-KR")+'P</td><td>'+money(o.total)+'</td><td>'+esc(o.status)+(o.cancelRequested?" · 취소 요청":"")+"<small>"+esc(o.paymentStatus||"결제 상태 미확인")+"</small></td><td>"+esc(o.tracking||"-")+'</td><td><button class="small-btn" data-order="'+esc(o.id)+'">상세/배송</button></td></tr>').join("")+'</tbody></table></div>':'<p class="empty-state">주문이 없습니다.</p>'}

function setupProductTaxonomy(p){
 const genres=[...new Set(products.map(x=>String(x.genre||"").trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"ko"));
 const fill=(id,values)=>{const el=$("#"+id),value=el.value;el.innerHTML='<option value="">선택</option>'+values.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join("")+'<option value="__new__">＋ 새로 등록</option>';if([...el.options].some(o=>o.value===value))el.value=value;};
 fill("pGenre",genres);
 const refreshCategories=(preferred)=>{
  // 장르를 바꿔도 상품 종류 선택/신규 입력값은 절대 초기화하지 않음
  const categories=[...new Set(products.map(x=>String(x.category||"").trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"ko"));
  const cat=$("#pCategory"),input=$("#pCategoryNew");
  const current=preferred!==undefined?String(preferred||""):cat.value;
  const newValue=preferred!==undefined?"":input.value;
  fill("pCategory",categories);
  if(current==="__new__"){
   cat.value="__new__";input.hidden=false;input.value=newValue;input.required=$("#pType").value!=="kuji";
  }else if(current&&[...cat.options].some(o=>o.value===current)){
   cat.value=current;input.hidden=true;input.value="";input.required=false;
  }else if(current){
   cat.value="__new__";input.hidden=false;input.value=current;input.required=$("#pType").value!=="kuji";
  }else{
   cat.value="";input.hidden=true;input.required=false;
  }
 };
 const genreInput=$("#pGenreNew"),genreSel=$("#pGenre");
 genreSel.onchange=()=>{const fresh=genreSel.value==="__new__";genreInput.hidden=!fresh;genreInput.required=fresh;if(fresh)genreInput.focus();refreshCategories();};
 genreInput.oninput=()=>refreshCategories();
 const catSel=$("#pCategory"),catInput=$("#pCategoryNew");
 catSel.onchange=()=>{const fresh=catSel.value==="__new__";catInput.hidden=!fresh;catInput.required=fresh&&$("#pType").value!=="kuji";if(fresh)catInput.focus();else catInput.value="";};
 const setGenre=String(p?.genre||"");
 if(setGenre&&![...genreSel.options].some(o=>o.value===setGenre)){genreSel.value="__new__";genreInput.hidden=false;genreInput.value=setGenre;}else{genreSel.value=setGenre;genreInput.hidden=true;genreInput.value="";}
 refreshCategories(p?.category||"");
 const syncType=()=>{const kuji=$("#pType").value==="kuji";catSel.required=!kuji;catInput.required=!kuji&&catSel.value==="__new__";};
 $("#pType").onchange=syncType;syncType();
}
function resizeProductName(){const el=$("#pName");if(!el)return;el.style.height="50px";el.style.height=Math.min(140,Math.max(50,el.scrollHeight))+"px";}
// 띄어쓰기·문장부호·대소문자만 다르면 기존 장르/종류로 통합
const taxKey=x=>String(x||"").replace(/[^\p{L}\p{N}]+/gu,"").toLowerCase();
function productTaxonomyValue(id){const sel=$("#"+id);if(sel.value!=="__new__")return sel.value;const raw=$("#"+id+"New").value.trim(),hit=[...sel.options].find(o=>o.value&&o.value!=="__new__"&&taxKey(o.value)===taxKey(raw));return hit?hit.value:raw;}
function openProduct(id){const p=products.find(x=>String(x.id)===String(id));$("#productForm").reset();$("#pImage").value="";$("#pImages").value="";setupProductTaxonomy(p);$("#editId").value=p?.id||"";$("#modalTitle").textContent=p?"상품 수정":"새 상품 등록";if(p){$("#pName").value=p.name;$("#pGenre").value=p.genre||"";$("#pBrand").value=p.brand||"";$("#pTheme").value=p.theme||"";$("#pSize").value=p.size||"";$("#pMaterial").value=p.material||"";$("#pOrigin").value=p.origin||"";$("#pContents").value=p.contents||"";$("#pVariantStock").value=Object.entries(p.variantStock||{}).map(([k,v])=>k+"="+v).join("\n");pmSyncVariantTotal();$("#pPrice").value=p.price;$("#pSalePrice").value=p.salePrice||"";$("#pCost").value=p.cost??"";if($("#pCategory").value!==p.category)$("#pCategory").value=p.category;$("#pDesc").value=p.desc||"";$("#pImage").value=p.image||"";$("#pImages").value=(p.images||[]).join("\n");$("#pStock").value=p.stock;$("#pOptions").value=(p.options||[]).map(o=>o.name+":"+o.values.join(",")).join("\n");$("#pType").value=p.type||"normal";$("#pType").dispatchEvent(new Event("change"));$("#pSaleOpenAt").value=p.saleOpenAt||"";$("#pAuctionStart").value=p.auctionStart||"";$("#pAuctionEnd").value=p.auctionEnd?new Date(p.auctionEnd-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16):"";$("#pDemand").value=p.demand||"normal";$("#pRarity").value=p.rarity||"common";$("#pLimit").value=p.limit||"";$("#pEnd").value=p.endDate||"";$("#pReleaseDate").value=p.releaseDate||"";$("#pExtra").value=p.extra||"";$("#pGroupGoal").value=p.groupGoal||""}resizeProductName();gradeFill(p);pmShow(true);history.pushState({pm:1},"","#product");pmOpen()}
window.pmImg={get:()=>({urls:pmUrls,files:pmFiles}),set:(u,f)=>{pmUrls=u;pmFiles=f;pmThumbs()}};window.pmToast=m=>toast(m);window.pmOpenProduct=id=>openProduct(id);window.pmReady=k=>isAdmin&&!!$("#productForm").onsubmit&&(k==="new"||products.some(x=>String(x.id)===k));
async function upload(file){const f=new FormData();f.append("file",file);f.append("upload_preset",CLOUDINARY_PRESET);const r=await fetch("https://api.cloudinary.com/v1_1/"+CLOUDINARY_CLOUD+"/image/upload",{method:"POST",body:f}),j=await r.json();if(!r.ok)throw Error(j.error?.message||"이미지 업로드 실패");return j.secure_url}
function adminEvents(){pmInit();$("#pName").addEventListener("input",resizeProductName);$("#modalClose").onclick=$("#cancelModal").onclick=pmClose;$("#productForm").onsubmit=async e=>{e.preventDefault();const btn=e.submitter; if(btn)btn.disabled=true;try{const mainFile=$("#pImageFile").files[0],extraFiles=[...pmFiles],totalUploads=(mainFile?1:0)+extraFiles.length;let done=0;const progress=()=>{done++;if(btn)btn.textContent="상품 사진 업로드 중 ("+done+"/"+totalUploads+")";};if(btn)btn.textContent=totalUploads?"사진 업로드 준비 중 (0/"+totalUploads+")":"상품 저장 중...";const [uploadedMain,...uploadedExtras]=await Promise.all([...(mainFile?[upload(mainFile).then(url=>{progress();return url;})]:[]),...extraFiles.map(f=>upload(f).then(url=>{progress();return url;}))]);let image=uploadedMain||$("#pImage").value.trim();const images=[...pmUrls,...uploadedExtras];const draftKey=$("#editId").value||"new",id=$("#editId").value||String(Date.now()),optionData=window.pmOptSync?window.pmOptSync():null,options=optionData?.options?.length?optionData.options:$("#pOptions").value.split("\n").map(line=>{const [name,vals]=line.split(":");return name&&vals?{name:name.trim(),values:vals.split(",").map(x=>x.trim()).filter(Boolean)}:null}).filter(Boolean),variantStock=Object.keys(optionData?.variantStock||{}).length?optionData.variantStock:Object.fromEntries($("#pVariantStock").value.split("\n").flatMap(line=>{const parts=line.split(":");return parts.length<2?[]:parts[1].split(",").map(pair=>{const v=pair.split("=");return v[0]?[parts[0].trim()+":"+v[0].trim(),Math.max(0,Number(v[1])||0)]:null}).filter(Boolean)})),gradeRate={};const p={id:Number(id)||id,name:$("#pName").value.trim(),genre:productTaxonomyValue("pGenre"),brand:$("#pBrand").value.trim(),theme:$("#pTheme").value.trim(),size:$("#pSize").value.trim(),material:$("#pMaterial").value.trim(),origin:$("#pOrigin").value.trim(),contents:$("#pContents").value.trim(),variantStock,gradeRate,price:Number($("#pPrice").value),salePrice:Number($("#pSalePrice").value)||0,cost:$("#pCost").value===""?null:Math.max(0,Number($("#pCost").value)||0),category:$("#pType").value==="kuji"?"":productTaxonomyValue("pCategory"),desc:$("#pDesc").value,image,images,stock:Number($("#pStock").value),options,type:$("#pType").value,saleOpenAt:$("#pType").value==="limited"?$("#pSaleOpenAt").value:"",auctionStart:$("#pType").value==="auction"?Math.max(0,Number($("#pAuctionStart").value)||0):0,auctionEnd:$("#pType").value==="auction"&&$("#pAuctionEnd").value?new Date($("#pAuctionEnd").value).getTime():0,demand:$("#pType").value==="limited"?$("#pDemand").value:"normal",rarity:$("#pType").value==="limited"?$("#pRarity").value:"common",limit:Number($("#pLimit").value)||0,endDate:$("#pEnd").value,releaseDate:$("#pReleaseDate").value,extra:$("#pExtra").value,groupGoal:Number($("#pGroupGoal").value)||0,tag:"",symbol:"O",tone:"#f8e8ef",updatedAt:Date.now(),wishCount:Number(products.find(x=>String(x.id)===String($("#editId").value))?.wishCount)||0,createdAt:(!$("#editId").value)?Date.now():(products.find(x=>String(x.id)===String($("#editId").value))?.createdAt||null)};applyGrades(p);const isNewProduct=!$("#editId").value;await setDoc(doc(db,COL.products,String(id)),p);if(isNewProduct&&p.cost!==null&&p.cost>0&&p.stock>0){const initialOrder=Math.round(p.cost*p.stock);if(initialOrder>0)await window.cashRecord?.({type:"purchase",amount:-initialOrder,note:"신규 상품 초도 발주 · "+p.name+" "+p.stock+"개 × "+money(p.cost)});}localStorage.removeItem("admin_product_draft");await window.pmDraftClear?.(draftKey);await window.pmDraftClear?.("new");pmClose();toast("상품을 저장했어요.")}catch(err){toast("저장 실패: "+err.message)}finally{btn.disabled=false}};if(isAdmin)document.addEventListener("click",async e=>{const b=e.target.closest("[data-promo-p]");if(b){const p=products.find(x=>String(x.id)===b.dataset.promoP);if(p&&confirm(p.name+" 10% 할인 적용할까요?"))await applyPromo(p,10,"부진 상품","판매 부진 자동 할인")}const c=e.target.closest("[data-promo-cat]");if(c&&confirm(c.dataset.promoCat+" 카테고리 전체 10% 할인할까요?")){for(const p of products.filter(x=>(x.category||"기타")===c.dataset.promoCat&&!(Number(x.salePrice)>0)&&Number(x.stock)>0))await applyPromo(p,10,"카테고리","카테고리 할인 행사")}});;document.addEventListener("click",async e=>{const edit=e.target.closest("[data-edit]");if(edit)openProduct(edit.dataset.edit);const del=e.target.closest("[data-delete]");if(del&&confirm("상품을 삭제할까요?"))await deleteDoc(doc(db,COL.products,String(del.dataset.delete)));const ord=e.target.closest("[data-order]");if(ord){const o=orders.find(x=>x.id===ord.dataset.order);formPage("주문 "+o.id,[{l:"주문 상태",n:"status",v:o.status,o:["결제 완료","주문 접수","상품 준비 중","배송 중","배송 완료","취소","결제 실패"]},{l:"택배사 · 운송장 번호",n:"tracking",v:o.tracking,p:"예: CJ대한통운 1234567890"},{l:"결제 상태",n:"paymentStatus",v:o.paymentStatus||"가상 결제 완료",o:["가상 결제 완료","가상 결제 실패","환불 완료"]},{l:"관리자 메모",n:"adminMemo",v:o.adminMemo,t:1}],async f=>{await updateDoc(doc(db,COL.orders,o.id),{status:f.status,tracking:f.tracking||"",adminMemo:f.adminMemo||"",paymentStatus:f.paymentStatus,cancelRequested:false});toast("주문을 업데이트했어요.")},orderDetail(o))}const dn=e.target.closest("[data-delete-notice]");if(dn)await deleteDoc(doc(db,COL.notices,dn.dataset.deleteNotice));const dc=e.target.closest("[data-delete-coupon]");if(dc)await deleteDoc(doc(db,COL.coupons,dc.dataset.deleteCoupon));const tc=e.target.closest("[data-toggle-coupon]");if(tc){const c=coupons.find(x=>x.id===tc.dataset.toggleCoupon);if(c)await updateDoc(doc(db,COL.coupons,c.id),{active:c.active===false})}const ar=e.target.closest("[data-auto-reply]");if(ar){const r=reviews.find(x=>x.id===ar.dataset.autoReply),reply=autoReplies[Number(ar.dataset.autoIndex)];if(!r||!reply)return;try{await updateDoc(doc(db,COL.reviews,r.id),{status:"답변 완료",reply:reply.text,repliedAt:Date.now(),replyTemplate:reply.name});toast("자동응답을 보냈어.")}catch(err){toast("답변 전송 실패: "+err.message)}}const rp=e.target.closest("[data-reply]");if(rp){const r=reviews.find(x=>x.id===rp.dataset.reply);formPage((r.type==="review"?"후기":"문의")+" 답변",[{l:"답변 · 처리 메모",n:"reply",v:r.reply,t:1}],async f=>{await updateDoc(doc(db,COL.reviews,r.id),{status:"답변 완료",reply:f.reply,repliedAt:Date.now()});toast("저장했어요.")},'<p class="fp-info"><b>'+esc(r.productName||r.title||"문의")+'</b><br>'+esc(r.name)+' : '+esc(r.text)+"</p>")}})}
if(isAdmin){adminRender();adminEvents()}else{renderStore();renderNotices();storeEvents();if(location.hash==="#cart")location.replace("cart.html")}
seedProducts().then(start).then(()=>{if(isAdmin)setTimeout(disposeStale,3000)}).catch(e=>{console.error(e);toast("Firebase 연결 실패: Firestore 생성 및 규칙을 확인해 주세요.")});
if(!isAdmin)setInterval(()=>renderStore(),15000);

if(isAdmin)new MutationObserver(()=>document.querySelectorAll(".admin-table").forEach(t=>{const h=[...t.querySelectorAll("thead th")].map(x=>x.textContent.trim());t.querySelectorAll("tbody tr").forEach(r=>[...r.children].forEach((c,i)=>{if(h[i]&&!c.dataset.label)c.dataset.label=h[i]}))})).observe(document.body,{childList:true,subtree:true});(()=>{const nameEl=document.getElementById("pName"),priceEl=document.getElementById("pPrice"),catEl=document.getElementById("pCategory");if(!nameEl||!priceEl)return;const hint=document.createElement("p");hint.id="priceHint";hint.className="form-note";hint.style.cssText="cursor:pointer;color:#2740c9;font-weight:700;margin:6px 0 0";hint.hidden=true;priceEl.parentElement.append(hint);
const suggest=()=>{const all=(typeof products!=="undefined"&&Array.isArray(products))?products:[];const name=nameEl.value.trim();const cat=catEl?catEl.value:"";const tk=name.split(/\s+/).filter(t=>t.length>=2);if(!name){hint.hidden=true;return}
const score=p=>{let s=0;tk.forEach(t=>{if(String(p.name||"").includes(t))s+=2});if(cat&&p.category===cat)s+=1;return s};
const prices=all.map(p=>({p,s:score(p)})).filter(x=>x.s>0&&Number(x.p.price)>0).sort((a,b)=>b.s-a.s).slice(0,8).map(x=>Number(x.p.price)).sort((a,b)=>a-b);
if(!prices.length){hint.hidden=true;return}const med=prices[Math.floor(prices.length/2)];const rec=Math.round(med/100)*100;hint.hidden=false;hint.textContent="추천 가격 "+rec.toLocaleString("ko-KR")+"원 (비슷한 상품 기준) · 클릭하면 적용";hint.onclick=()=>{priceEl.value=rec;priceEl.dispatchEvent(new Event("input"))}};
nameEl.addEventListener("input",suggest);if(catEl)catEl.addEventListener("input",suggest)})();
(()=>{const nameEl=document.getElementById("pName"),descEl=document.getElementById("pDesc"),catEl=document.getElementById("pCategory");if(!nameEl||!descEl)return;const hint=document.createElement("p");hint.id="descHint";hint.className="form-note";hint.style.cssText="cursor:pointer;color:#2740c9;font-weight:700;margin:6px 0 0";hint.hidden=true;descEl.parentElement.append(hint);
const suggest=()=>{const all=(typeof products!=="undefined"&&Array.isArray(products))?products:[];const name=nameEl.value.trim();const cat=catEl?catEl.value:"";const tk=name.split(/\s+/).filter(t=>t.length>=2);if(!name||descEl.value.trim()){hint.hidden=true;return}
const score=p=>{let s=0;tk.forEach(t=>{if(String(p.name||"").includes(t))s+=2});if(cat&&p.category===cat)s+=1;return s};
const best=all.map(p=>({p,s:score(p)})).filter(x=>x.s>0&&x.p.desc).sort((a,b)=>b.s-a.s)[0];
if(!best){hint.hidden=true;return}hint.hidden=false;hint.textContent="추천 설명: "+best.p.desc+" · 클릭하면 적용";hint.onclick=()=>{descEl.value=best.p.desc;descEl.dispatchEvent(new Event("input"))}};
nameEl.addEventListener("input",suggest);if(catEl)catEl.addEventListener("input",suggest);descEl.addEventListener("input",()=>{if(descEl.value.trim())hint.hidden=true})})();

(()=>{const costEl=document.getElementById("pCost"),priceEl=document.getElementById("pPrice");if(!costEl||!priceEl)return;const TARGET=0.5;const hint=document.createElement("p");hint.id="marginPriceHint";hint.className="form-note";hint.style.cssText="cursor:pointer;color:#1a7f4b;font-weight:700;margin:6px 0 0";hint.hidden=true;costEl.parentElement.append(hint);const upd=()=>{const c=Number(costEl.value);if(!(c>0)){hint.hidden=true;return}const rec=Math.ceil(c/(1-TARGET)/100)*100;hint.hidden=false;hint.textContent="마진율 "+Math.round(TARGET*100)+"% 기준 추천 판매가 "+rec.toLocaleString("ko-KR")+"원 · 클릭하면 적용";hint.onclick=()=>{priceEl.value=rec;priceEl.dispatchEvent(new Event("input"))}};costEl.addEventListener("input",upd);})();
// 빠른 답변 버튼: 배송 안내 · 재입고(팝업) · 소재(팝업) · 제안 검토 · 직접 답변
function quickReplyBtnsHtml(r){
 const idx=name=>autoReplies.findIndex(x=>x.name===name);
 const b=(attrs,label)=>'<button class="small-btn" '+attrs+'>'+esc(label)+'</button>';
 return b('data-auto-reply="'+esc(r.id)+'" data-auto-index="'+idx("배송 안내")+'"',"배송 안내")
  +b('data-popup="restock" data-popup-id="'+esc(r.id)+'"',"재입고 안내")
  +b('data-popup="material" data-popup-id="'+esc(r.id)+'"',"소재")
  +b('data-auto-reply="'+esc(r.id)+'" data-auto-index="'+idx("제안 검토")+'"',"제안 검토")
  +customReplies().map((x,i)=>b('data-cr-send="'+i+'" data-cr-id="'+esc(r.id)+'"',x.name)).join("");
}
let replyPopupList=[],replyPopupId="";
function replyPopupOpen(kind,id){
 replyPopupId=id;
 if(kind==="restock")replyPopupList=autoReplies.filter(x=>x.name.startsWith("재입고 안내"));
 else replyPopupList=MATERIAL_REPLIES.map(m=>({name:m,text:"안녕하세요! 문의 주셔서 감사합니다. 해당 상품은 "+m+" 소재로 제작되었어요. 사이즈와 색감 등 자세한 정보는 상품 상세페이지를 참고해 주시고, 더 궁금한 점이 있으면 편하게 남겨 주세요. 감사합니다 :)"}));
 let d=$("#replyPopup");
 if(!d){d=document.createElement("dialog");d.id="replyPopup";d.style.cssText="width:min(92vw,420px);border:0;border-radius:16px;padding:20px;box-shadow:0 12px 50px #0004";document.body.append(d);
  d.onclick=e=>{if(e.target.closest("[data-rp-close]"))return d.close();const pk=e.target.closest("[data-rp-pick]");if(pk){const item=replyPopupList[Number(pk.dataset.rpPick)];d.close();if(item)sendInquiryReply(replyPopupId,item)}};}
 const title=kind==="restock"?"재입고 안내 · 상황 선택":"소재 선택";
 d.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><b style="font-size:16px">'+esc(title)+'</b><button type="button" data-rp-close style="border:0;background:none;font-size:20px">✕</button></div><div style="display:flex;gap:8px;flex-wrap:wrap">'
  +replyPopupList.map((x,i)=>'<button type="button" class="small-btn" data-rp-pick="'+i+'">'+esc(kind==="restock"?x.name.replace("재입고 안내 ",""):x.name)+'</button>').join("")+'</div>';
 d.showModal();
}
async function sendInquiryReply(id,reply){
 const r=reviews.find(x=>x.id===id);if(!r)return;
 try{await updateDoc(doc(db,COL.reviews,r.id),{status:"답변 완료",reply:reply.text,repliedAt:Date.now(),replyTemplate:reply.name});toast("답변을 보냈어.")}catch(err){toast("답변 전송 실패: "+err.message)}
}
document.addEventListener("click",e=>{const pop=e.target.closest("[data-popup]");if(pop){replyPopupOpen(pop.dataset.popup,pop.dataset.popupId)}});

// 직접 추가하는 자동응답 (이 브라우저에 저장)
function customReplies(){try{const v=JSON.parse(localStorage.getItem("object_custom_replies")||"[]");return Array.isArray(v)?v:[]}catch(e){return []}}
function saveCustomReplies(list){try{localStorage.setItem("object_custom_replies",JSON.stringify(list))}catch(e){toast("저장 공간이 부족해요")}}
function customReplyPanelHtml(){
 const list=customReplies();
 return '<div class="panel" style="margin-bottom:14px"><b>자동응답 추가</b><p class="form-note" style="margin:6px 0 10px">버튼 이름과 내용을 하나씩 추가하면 문의 카드의 빠른 답변 버튼으로 나와요.</p>'
  +'<div style="display:grid;gap:8px"><input id="crName" placeholder="버튼 이름 (예: 재고 문의)" style="margin:0"><textarea id="crText" rows="3" placeholder="답변 내용" style="margin:0"></textarea><div><button type="button" class="small-btn" id="crAdd">추가</button></div></div>'
  +(list.length?'<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:12px">'+list.map((x,i)=>'<span style="display:inline-flex;align-items:center;gap:4px;padding:4px 8px;border:1px solid #ddd;border-radius:8px;font-size:13px">'+esc(x.name)+'<button type="button" data-cr-del="'+i+'" style="border:0;background:none;color:#c44;font-size:14px">✕</button></span>').join("")+'</div>':'')
  +'</div>';
}
document.addEventListener("click",e=>{
 if(e.target.closest("#crAdd")){const name=($("#crName")?.value||"").trim(),text=($("#crText")?.value||"").trim();if(!name||!text)return toast("버튼 이름과 내용을 모두 입력해 주세요.");const list=customReplies();list.push({name,text});saveCustomReplies(list);adminRender();return}
 const del=e.target.closest("[data-cr-del]");if(del){const list=customReplies();list.splice(Number(del.dataset.crDel),1);saveCustomReplies(list);adminRender();return}
 const send=e.target.closest("[data-cr-send]");if(send){const x=customReplies()[Number(send.dataset.crSend)];if(x)sendInquiryReply(send.dataset.crId,x);}
});
