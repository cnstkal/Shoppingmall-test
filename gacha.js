import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "./localauth.js";
import { doc, getDoc, setDoc, onSnapshot, runTransaction } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
let prizes=[];
const $=s=>document.querySelector(s),get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const params=new URLSearchParams(location.search),gachaId=params.get("id"),orderId=params.get("orderId");let inventory=get("object_gacha_collection",{}),busy=false,drawCount=1,entitlement=null;
let total=prizes.reduce((s,p)=>s+p.weight,0);
const gachaConfigRef=gachaId?doc(db,"shoppingmall_gacha_config",String(gachaId)):null,entitlementRef=orderId&&gachaId?doc(db,"shoppingmall_gacha_orders",String(orderId)+"_"+String(gachaId)):null;
async function syncMemberData(){const user=auth.currentUser;if(!user)return;try{const ref=doc(db,"shoppingmall_gacha",user.uid),snap=await getDoc(ref);if(snap.exists()){const data=snap.data();inventory={...data.inventory,...inventory};set("object_gacha_collection",inventory);render()}}catch(e){console.error("gacha member sync",e)}}
async function saveMemberData(){const user=auth.currentUser;if(!user)return;try{await setDoc(doc(db,"shoppingmall_gacha",user.uid),{uid:user.uid,inventory,updatedAt:Date.now()},{merge:true})}catch(e){console.error("gacha save",e)}}
function art(shape){
 const common='fill="none" stroke="#86566e" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"';
 const shapes={
 rabbit:'<path '+common+' d="M17 27C9 2 22 1 27 26M37 27C33 2 48 5 41 29"/><circle cx="30" cy="39" r="17" fill="#fff" stroke="#86566e" stroke-width="3"/><circle cx="24" cy="37" r="1.8" fill="#86566e"/><circle cx="36" cy="37" r="1.8" fill="#86566e"/><path '+common+' d="M27 45q3 3 6 0"/>' ,
 strawberry:'<path d="M30 13q-13-12-17 1 7 5 17 1 10 4 17-1-4-13-17-1" fill="#79a879" stroke="#527e58" stroke-width="2"/><path d="M12 19q18 3 36 0l-5 25q-13 18-26 0Z" fill="#ed7797" stroke="#a84f70" stroke-width="3"/><path '+common+' d="M23 27l-2 3m13-3 2 3M28 38l-1 3"/>' ,
 bear:'<circle cx="17" cy="19" r="9" fill="#d9a98c" stroke="#86566e" stroke-width="3"/><circle cx="43" cy="19" r="9" fill="#d9a98c" stroke="#86566e" stroke-width="3"/><circle cx="30" cy="34" r="20" fill="#d9a98c" stroke="#86566e" stroke-width="3"/><ellipse cx="30" cy="40" rx="10" ry="7" fill="#fff0e6"/><circle cx="24" cy="31" r="2" fill="#5f4050"/><circle cx="36" cy="31" r="2" fill="#5f4050"/><path '+common+' d="M28 38h4m-2 0v4"/>' ,
 cat:'<path d="M12 27 10 8l16 10q5-2 9 0L51 8l-2 21q6 23-19 25Q7 51 12 27Z" fill="#c5b5e9" stroke="#765e9d" stroke-width="3"/><circle cx="23" cy="32" r="2" fill="#51415f"/><circle cx="37" cy="32" r="2" fill="#51415f"/><path '+common+' d="M27 40h6m-3 0-3 3m3-3 3 3"/>' ,
 cherry:'<path d="M28 29Q18 2 37 7M29 27Q40 1 49 11" '+common+'/><circle cx="20" cy="37" r="13" fill="#d86c83" stroke="#8e405c" stroke-width="3"/><circle cx="42" cy="39" r="13" fill="#e98b9d" stroke="#8e405c" stroke-width="3"/><path d="M15 31q4-5 8-3" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>' ,
 duck:'<path d="M10 38q0-19 20-19 17 0 20 18l8 4-9 5H18Q8 46 10 38Z" fill="#f1d98c" stroke="#987b3d" stroke-width="3"/><circle cx="37" cy="29" r="2" fill="#594a37"/><path d="m48 34 13 4-13 5" fill="#df986d" stroke="#987b3d" stroke-width="2"/><path d="M18 48v5m18-5v5" '+common+'/>' ,
 clover:'<path d="M30 28C5 27 11 3 25 12q5 3 5 11 0-17 13-14 15 6-1 20 19-8 20 7-1 15-24 5 8 19-7 22-15 1-9-22-18 12-25-1-7-14 18-12-14-13-2-25 12-11 17 15Z" fill="#92bd8a" stroke="#557e57" stroke-width="3"/><path d="M30 37q-2 12 4 18" '+common+'/>'
 };
 return '<svg viewBox="0 0 64 64" aria-hidden="true" class="gacha-vector">'+(shapes[shape]||shapes.clover)+'</svg>';
}
const capsule=(shape)=>'<span class="capsule-art">'+art(shape)+'</span>';
function choose(pool=prizes){const available=pool.filter(p=>Number(p.remaining??p.quantity??0)>0&&Number(p.weight||0)>0);const sum=available.reduce((s,p)=>s+Number(p.weight||0),0);if(!available.length||sum<=0)return null;let n=Math.random()*sum;for(const p of available){n-=Number(p.weight||0);if(n<0)return p}return available.at(-1)}
function render(){
 const count=$("#gachaTicketCount");if(count)count.textContent=Math.max(0,Number(entitlement?.quantity||0)-Number(entitlement?.used||0));
 const list=$("#gachaCollection");if(list)list.innerHTML=prizes.filter(p=>!tab||p.rarity===tab).map(p=>{const n=Number(inventory[p.id]||0),r=Number(p.remaining??0);return '<article class="gacha-owned'+(n?'':' is-missing')+(r<=0?' is-out':'')+'"><span class="gm-thumb" style="background:'+p.color+'">'+(p.image?'<img src="'+p.image+'" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">':art(p.shape))+(r<=0?'<em>품절</em>':'')+'</span><div class="gacha-owned-info"><h4>'+p.name+'</h4><b>'+p.rarity+' · '+(Math.round(1/prizes.length*1000)/10)+'%</b><i class="gm-left">'+(r>=99?'99+':r)+'개 남음</i><small>'+(n?n+'개 보유':'미보유')+'</small></div>'+(n?'<button class="gacha-claim" data-claim="'+p.id+'">장바구니 담기</button>':'')+(n>1?'<button class="gacha-exchange" data-exchange="'+p.id+'">중복 1개를 티켓으로</button>':'')+'</article>'}).join("");
 const unique=$("#gachaUnique");if(unique)unique.textContent=prizes.filter(p=>inventory[p.id]).length+" / "+prizes.length+"종 수집";
}
function result(items){
 const modal=$("#gachaResult");if(!modal)return;
 modal.className="gacha-result show";
 modal.innerHTML='<div class="gacha-result-card gacha-batch-card"><button class="gacha-result-close" aria-label="닫기">×</button><h3>'+items.length+'회 뽑기 결과</h3><div class="gacha-batch-grid">'+items.map(p=>'<article class="gacha-batch-item rarity-n"><span class="gacha-batch-art" style="--prize-color:'+p.color+'">'+(p.image?'<img src="'+p.image+'" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">':art(p.shape))+'</span><b>'+p.name+'</b></article>').join("")+'</div><p class="gacha-batch-summary">캡슐을 획득했어요!</p><button class="gacha-confirm">확인</button></div>';
 modal.querySelector(".gacha-result-close").onclick=()=>modal.classList.remove("show");
 modal.querySelector(".gacha-confirm").onclick=()=>modal.classList.remove("show");
}
async function spin(){
 if(busy)return;
 if(!entitlement||Number(entitlement.quantity||0)-Number(entitlement.used||0)<drawCount){$("#gachaMessage").textContent="결제한 가챠 횟수가 부족합니다.";return}if(!prizes.length){$("#gachaMessage").textContent="등록된 경품 정보가 없습니다.";return}
 busy=true;const machine=$("#gachaMachine"),capsuleEl=$("#gachaOutput"),handle=$("#gachaHandle"),button=$("#gachaSpin");button.disabled=true;document.querySelectorAll(".gacha-draw-choice").forEach(b=>b.disabled=true);
 try{
 const drawn=await runTransaction(db,async tx=>{const snap=await tx.get(gachaConfigRef),accessSnap=await tx.get(entitlementRef);if(!snap.exists()||!accessSnap.exists())throw Error("결제 내역 또는 가챠 설정을 찾을 수 없습니다.");const access=accessSnap.data();if(access.userId!==auth.currentUser?.uid||access.productId!==gachaId||Number(access.quantity||0)-Number(access.used||0)<drawCount)throw Error("결제한 가챠 횟수를 확인할 수 없습니다.");const data=snap.data();const pool=(data.prizes||[]).map(p=>({...p,remaining:Number(p.remaining??p.quantity??0),drawnCount:Number(p.drawnCount||0)}));const selected=[];for(let i=0;i<drawCount;i++){const p=choose(pool);if(!p)throw Error("당첨 가능한 경품이 없습니다.");const target=pool.find(x=>x.id===p.id);target.remaining--;target.drawnCount++;selected.push({...target})}tx.set(gachaConfigRef,{...data,prizes:pool,updatedAt:Date.now()},{merge:true});tx.update(entitlementRef,{used:Number(access.used||0)+drawCount,updatedAt:Date.now()});return selected});
 entitlement.used=Number(entitlement.used||0)+drawCount;render();machine.classList.remove("is-spinning","is-release","is-opening");void machine.offsetWidth;machine.classList.add("is-spinning");handle.classList.add("turning");$("#gachaMessage").textContent=drawCount+"개 캡슐을 뽑는 중입니다.";
 setTimeout(()=>{machine.classList.remove("is-spinning");machine.classList.add("is-release");capsuleEl.hidden=false;capsuleEl.innerHTML=capsule(drawn[0].shape)},1500*fx());
 setTimeout(()=>{machine.classList.remove("is-release");machine.classList.add("is-opening")},2350*fx());
 setTimeout(()=>{drawn.forEach(p=>inventory[p.id]=(inventory[p.id]||0)+1);set("object_gacha_collection",inventory);set("object_gacha_log",[{createdAt:Date.now(),items:drawn.map(p=>({id:p.id,name:p.name,rarity:p.rarity}))},...get("object_gacha_log",[])].slice(0,200));saveMemberData();render();result(drawn);machine.classList.remove("is-opening");capsuleEl.hidden=true;handle.classList.remove("turning");button.disabled=false;document.querySelectorAll(".gacha-draw-choice").forEach(b=>b.disabled=false);busy=false;$("#gachaMessage").textContent=drawCount+"회 뽑기 완료!"},3150*fx());
 }catch(err){busy=false;button.disabled=false;document.querySelectorAll(".gacha-draw-choice").forEach(b=>b.disabled=false);$("#gachaMessage").textContent=err.message||"가챠 진행에 실패했습니다."}
}
function claimPrize(id){
 if(busy)return;const p=prizes.find(x=>x.id===id);if(!p||Number(inventory[id]||0)<1)return;
 const cart=(()=>{try{return JSON.parse(localStorage.getItem("object_cart")||"[]")}catch{return []}})();
 const key="gacha_"+p.id,old=cart.find(x=>x.cartKey===key);
 if(old)old.qty+=1;else cart.push({id:key,cartKey:key,name:p.name,price:0,qty:1,optionText:"가챠 당첨 상품",kind:"gachaPrize",symbol:"O",image:""});
 localStorage.setItem("object_cart",JSON.stringify(cart));if(Number(inventory[id])<=1)delete inventory[id];else inventory[id]-=1;set("object_gacha_collection",inventory);saveMemberData();render();
 const message=$("#gachaMessage");if(message)message.textContent=p.name+"을 장바구니에 담았습니다.";
}
function exchangeDuplicate(id){
 if(busy)return;const p=prizes.find(x=>x.id===id);if(!p||Number(inventory[id]||0)<=1)return;
 inventory[id]-=1;tickets+=1;set("object_gacha_collection",inventory);set("object_gacha_tickets",tickets);saveMemberData();render();$("#gachaMessage").textContent=p.name+" 중복 1개를 티켓 1장으로 교환했습니다.";
}
let tab="";const td=()=>new Date().toISOString().slice(0,10);
function fx(){return get("object_gacha_skip","")===td()?.25:1}
function mount(){
 const root=$("#gachaSection");if(!root)return;
 if(!gachaId||!orderId){root.innerHTML='<p class="empty-state">결제 완료 후 주문 완료 페이지에서 가챠를 진행할 수 있어요.</p>';return}
 const cols=["#f7a8d0","#f4b58a","#c9a2f5","#9cc7f2","#a8e0c4","#f5a3c1","#b8a6f5","#8fd3c8","#f6c77e","#d59cf0","#9fb8f5","#f2a0b5"];
 root.innerHTML='<div class="gm-stage"><div class="gm-chip"><span>🎁</span><b>OBJECT 캡슐 뽑기</b><small>남은 뽑기 <em id="gachaTicketCount">0</em>회</small></div><div class="gm-machine" id="gachaMachine"><div class="gm-knob"></div><div class="gm-lid"></div><div class="gm-dome">'+cols.map((c,i)=>'<i class="gm-cap" style="--c:'+c+';--d:'+(i%5)*.05+'s"></i>').join("")+'</div><div class="gm-base"><div class="gm-dial" id="gachaHandle"><i></i></div></div><div class="gm-output" id="gachaOutput" hidden></div></div><div class="gm-choices"><button type="button" class="gacha-draw-choice active" data-draw="1" aria-pressed="true">1회</button><button type="button" class="gacha-draw-choice" data-draw="5" aria-pressed="false">5회</button><button type="button" class="gacha-draw-choice" data-draw="10" aria-pressed="false">10회</button></div><label class="gm-skip"><input type="checkbox" id="gmSkip"><span></span>오늘 하루 이펙트 보지 않기</label><button id="gachaSpin" class="gm-hide">1회 뽑기</button><div class="gm-slide" id="gmSlide"><b class="gm-slide-handle" id="gmHandle" role="button" tabindex="0" aria-label="밀어서 결과 확인">»</b><span>밀어서 결과 확인</span></div><small id="gachaMessage" aria-live="polite"></small><p class="gm-note">결제 완료된 횟수만큼 가챠를 진행할 수 있습니다.</p></div><section class="gacha-collection" id="gachaCollectionSection"><div class="gm-tabs"><button class="on" data-tab="">전체</button></div><div class="gacha-collection-head"><h3>라인업과 내 컬렉션</h3><b id="gachaUnique"></b></div><div class="gacha-collection-grid" id="gachaCollection"></div></section>';
 const modal=document.createElement("div");modal.id="gachaResult";modal.className="gacha-result";document.body.appendChild(modal);
 root.addEventListener("click",e=>{const choice=e.target.closest("[data-draw]");if(choice){drawCount=Number(choice.dataset.draw);root.querySelectorAll(".gacha-draw-choice").forEach(b=>{const a=b===choice;b.classList.toggle("active",a);b.setAttribute("aria-pressed",String(a))});$("#gachaMessage").textContent=drawCount+"회 뽑기에 티켓 "+drawCount+"장이 필요합니다."}const tb=e.target.closest("[data-tab]");if(tb){tab=tb.dataset.tab;root.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("on",b===tb));render()}const ex=e.target.closest("[data-exchange]");if(ex)exchangeDuplicate(ex.dataset.exchange);const cl=e.target.closest("[data-claim]");if(cl)claimPrize(cl.dataset.claim)});
 const sk=$("#gmSkip");sk.checked=get("object_gacha_skip","")===td();sk.onchange=()=>set("object_gacha_skip",sk.checked?td():"");
 const sl=$("#gmSlide"),hd=$("#gmHandle");let x0=null;
 hd.addEventListener("pointerdown",e=>{if(busy)return;x0=e.clientX;hd.setPointerCapture(e.pointerId);hd.style.transition="none"});
 hd.addEventListener("pointermove",e=>{if(x0===null)return;const max=sl.clientWidth-hd.offsetWidth-8,d=Math.max(0,Math.min(max,e.clientX-x0));hd.style.transform="translateX("+d+"px)";sl.style.setProperty("--p",d/max)});
 const end=()=>{if(x0===null)return;x0=null;const p=+sl.style.getPropertyValue("--p")||0;hd.style.transition="transform .25s";hd.style.transform="";sl.style.setProperty("--p",0);if(p>.85)spin()};
 hd.addEventListener("pointerup",end);hd.addEventListener("pointercancel",end);hd.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();spin()}});
 render();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount);else mount();
onAuthStateChanged(auth,user=>{if(!user)return;syncMemberData();if(gachaConfigRef&&entitlementRef)Promise.all([getDoc(entitlementRef),getDoc(gachaConfigRef)]).then(([a,c])=>{if(!a.exists()||!c.exists())throw Error("결제 내역 또는 가챠 설정을 찾을 수 없습니다.");entitlement=a.data();if(entitlement.userId!==auth.currentUser?.uid||entitlement.productId!==gachaId)throw Error("이 결제 내역으로는 가챠를 진행할 수 없습니다.");const next=c.data().prizes;if(!Array.isArray(next)||!next.length)throw Error("관리자에 등록된 경품이 없습니다.");prizes=next.filter(p=>p&&p.id&&String(p.name||"").trim()&&Number(p.weight||0)>0).map(p=>({...p,weight:Number(p.weight),quantity:Number(p.quantity||0),remaining:Number(p.remaining??p.quantity??0)}));if(!prizes.length)throw Error("추첨 가능한 경품이 없습니다.");total=prizes.reduce((sum,p)=>sum+p.weight,0);render();onSnapshot(gachaConfigRef,s=>{if(!s.exists())return;prizes=(s.data().prizes||[]).filter(p=>p&&p.id&&String(p.name||"").trim()&&Number(p.weight||0)>0).map(p=>({...p,weight:Number(p.weight),quantity:Number(p.quantity||0),remaining:Number(p.remaining??p.quantity??0)}));render()});}).catch(e=>{console.error("gacha config/access",e);});
if(gachaConfigRef&&entitlementRef)Promise.all([getDoc(entitlementR