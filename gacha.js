import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { doc, getDoc, setDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
let prizes=[
 {id:"p1",name:"핑크 토끼 캡슐",rarity:"SSR",shape:"rabbit",color:"#f5b7cf",weight:2,desc:"반짝이는 핑크 토끼 피규어"},
 {id:"p2",name:"딸기 우유 키링",rarity:"SR",shape:"strawberry",color:"#f7c3d1",weight:8,desc:"말랑한 딸기 우유 미니 키링"},
 {id:"p3",name:"하트 곰돌이",rarity:"SR",shape:"bear",color:"#eac5dc",weight:8,desc:"하트 리본을 단 작은 곰돌이"},
 {id:"p4",name:"별빛 고양이",rarity:"R",shape:"cat",color:"#d8c8f1",weight:17,desc:"별 장식이 달린 고양이"},
 {id:"p5",name:"체리 마카롱",rarity:"R",shape:"cherry",color:"#f4c3b8",weight:17,desc:"체리 컬러의 미니 마카롱"},
 {id:"p6",name:"구름 오리",rarity:"N",shape:"duck",color:"#f5e4a8",weight:24,desc:"폭신폭신 구름 오리"},
 {id:"p7",name:"행운 네잎클로버",rarity:"N",shape:"clover",color:"#c9dfbd",weight:24,desc:"오늘의 행운을 가져다줄 클로버"}
];
const $=s=>document.querySelector(s),get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
let tickets=get("object_gacha_tickets",5),inventory=get("object_gacha_collection",{}),busy=false,drawCount=1;
let total=prizes.reduce((s,p)=>s+p.weight,0);
async function syncMemberData(){const user=auth.currentUser;if(!user)return;try{const ref=doc(db,"shoppingmall_gacha",user.uid),snap=await getDoc(ref);if(snap.exists()){const data=snap.data();inventory={...data.inventory,...inventory};tickets=Number(data.tickets??tickets);set("object_gacha_collection",inventory);set("object_gacha_tickets",tickets);render()}await setDoc(ref,{uid:user.uid,inventory,tickets,updatedAt:Date.now()},{merge:true})}catch(e){console.error("gacha member sync",e)}}
async function saveMemberData(){const user=auth.currentUser;if(!user)return;try{await setDoc(doc(db,"shoppingmall_gacha",user.uid),{uid:user.uid,inventory,tickets,updatedAt:Date.now()},{merge:true})}catch(e){console.error("gacha save",e)}}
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
function choose(){let n=Math.random()*total;for(const p of prizes){n-=p.weight;if(n<=0)return p}return prizes.at(-1)}
function renderPrizeGuide(){const root=$(".gacha-prize-guide");if(!root)return;root.innerHTML='<div><b>COLLECTION LINEUP</b><span>이번 캡슐 라인업</span></div>'+prizes.map(p=>'<article><span style="background:'+p.color+'">'+art(p.shape)+'</span><b>'+p.name+'</b><small>'+p.rarity+'</small></article>').join("")}
function render(){
 const count=$("#gachaTicketCount");if(count)count.textContent=tickets;
 const list=$("#gachaCollection");if(list){const entries=Object.entries(inventory).map(([id,n])=>({p:prizes.find(x=>x.id===id),n})).filter(x=>x.p);list.innerHTML=entries.length?entries.map(({p,n})=>'<article class="gacha-owned"><span style="background:'+p.color+'">'+art(p.shape)+'</span><div class="gacha-owned-info"><b>'+p.name+'</b><small>'+p.rarity+' · '+n+'개 보유</small></div>'+(n>0?'<button class="gacha-claim" data-claim="'+p.id+'">장바구니에 담기</button>':'')+(n>1?'<button class="gacha-exchange" data-exchange="'+p.id+'">중복 1개를 티켓 1장으로 교환</button>':'')+'</article>').join(""):'<p class="gacha-empty">아직 모은 캡슐이 없습니다. 첫 번째 캡슐을 뽑아보세요.</p>'}
 const unique=$("#gachaUnique");if(unique)unique.textContent=Object.keys(inventory).length+" / "+prizes.length;
}
function result(items){
 const modal=$("#gachaResult");if(!modal)return;
 modal.className="gacha-result show";
 modal.innerHTML='<div class="gacha-result-card gacha-batch-card"><button class="gacha-result-close" aria-label="닫기">×</button><p class="gacha-overline">YOUR CAPSULE RESULTS</p><h3>'+items.length+'회 연속 뽑기 결과</h3><div class="gacha-batch-grid">'+items.map(p=>'<article class="gacha-batch-item rarity-'+p.rarity.toLowerCase()+'"><span class="gacha-batch-art" style="--prize-color:'+p.color+'">'+art(p.shape)+'</span><small>'+p.rarity+'</small><b>'+p.name+'</b></article>').join("")+'</div><p class="gacha-batch-summary">획득한 캡슐이 컬렉션에 반영됐어.</p><button class="gacha-confirm">컬렉션 확인</button></div>';
 modal.querySelector(".gacha-result-close").onclick=()=>modal.classList.remove("show");
 modal.querySelector(".gacha-confirm").onclick=()=>{modal.classList.remove("show");$("#gachaCollectionSection")?.scrollIntoView({behavior:"smooth"})};
}
function spin(){
 if(busy)return;
 if(tickets<drawCount){$("#gachaMessage").textContent="티켓이 부족해. 보유 티켓 수를 확인해줘.";return}
 busy=true;tickets-=drawCount;set("object_gacha_tickets",tickets);render();
 const machine=$("#gachaMachine"),capsuleEl=$("#gachaOutput"),handle=$("#gachaHandle"),button=$("#gachaSpin");
 machine.classList.remove("is-spinning","is-release","is-opening");void machine.offsetWidth;machine.classList.add("is-spinning");handle.classList.add("turning");button.disabled=true;document.querySelectorAll(".gacha-draw-choice").forEach(b=>b.disabled=true);$("#gachaMessage").textContent=drawCount+"개 캡슐을 뽑는 중이야.";
 const items=Array.from({length:drawCount},choose);
 setTimeout(()=>{machine.classList.remove("is-spinning");machine.classList.add("is-release");capsuleEl.hidden=false;capsuleEl.innerHTML=capsule(items[0].shape);},1500);
 setTimeout(()=>{machine.classList.remove("is-release");machine.classList.add("is-opening");},2350);
 setTimeout(()=>{items.forEach(p=>inventory[p.id]=(inventory[p.id]||0)+1);set("object_gacha_collection",inventory);saveMemberData();render();result(items);machine.classList.remove("is-opening");capsuleEl.hidden=true;handle.classList.remove("turning");button.disabled=false;document.querySelectorAll(".gacha-draw-choice").forEach(b=>b.disabled=false);busy=false;$("#gachaMessage").textContent=drawCount+"회 뽑기 완료! 결과를 확인해봐.";},3150);
}
function claimPrize(id){
 if(busy)return;const p=prizes.find(x=>x.id===id);if(!p||Number(inventory[id]||0)<1)return;
 const cart=(()=>{try{return JSON.parse(localStorage.getItem("object_cart")||"[]")}catch{return []}})();
 const key="gacha_"+p.id,old=cart.find(x=>x.cartKey===key);
 if(old)old.qty+=1;else cart.push({id:key,cartKey:key,name:p.name,price:0,qty:1,optionText:"가챠 당첨 상품",kind:"gachaPrize",symbol:"O",image:""});
 localStorage.setItem("object_cart",JSON.stringify(cart));if(Number(inventory[id])<=1)delete inventory[id];else inventory[id]-=1;set("object_gacha_collection",inventory);saveMemberData();render();
 const message=$("#gachaMessage");if(message)message.textContent=p.name+"을 장바구니에 담았어. 일반 굿즈와 함께 주문할 수 있어.";
}
function exchangeDuplicate(id){
 if(busy)return;const p=prizes.find(x=>x.id===id);if(!p||Number(inventory[id]||0)<=1)return;
 inventory[id]-=1;tickets+=1;set("object_gacha_collection",inventory);set("object_gacha_tickets",tickets);saveMemberData();render();$("#gachaMessage").textContent=p.name+" 중복 1개를 티켓 1장으로 교환했어.";
}
function mount(){
 const root=$("#gachaSection");if(!root)return;
 root.innerHTML='<div class="gacha-heading"><div><p class="eyebrow">OBJECT CAPSULE CLUB</p><h2>오늘의 행운을 뽑아보세요.</h2><p>어떤 캡슐이 나올지는 열어보기 전까지 비밀입니다.</p></div><div class="gacha-ticket"><span>MY TICKETS</span><b id="gachaTicketCount">5</b><small>DEMO TICKET</small></div></div><div class="gacha-play-area"><div class="gacha-machine-wrap"><div class="gacha-machine" id="gachaMachine"><div class="gacha-top"><div class="gacha-dome"><div class="gacha-dome-shine"></div><div class="gacha-capsule capsule-a">'+capsule("rabbit")+'</div><div class="gacha-capsule capsule-b">'+capsule("strawberry")+'</div><div class="gacha-capsule capsule-c">'+capsule("cat")+'</div><div class="gacha-capsule capsule-d">'+capsule("duck")+'</div><div class="gacha-capsule capsule-e">'+capsule("cherry")+'</div><div class="gacha-capsule capsule-f">'+capsule("clover")+'</div></div></div><div class="gacha-body"><div class="gacha-brand">OBJECT<span><svg class="ui-vector-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M2 12h20M5 5l14 14M19 5 5 19" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></span>CAPSULE</div><div class="gacha-window"><span>CAPSULE TOY</span><b><svg class="ui-vector-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 8.8c0 5.1-8.5 11-8.5 11s-8.5-5.9-8.5-11A4.5 4.5 0 0 1 12 6.2a4.5 4.5 0 0 1 8.5 2.6Z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></b></div><div class="gacha-knob" id="gachaHandle"><i></i></div><div class="gacha-slot"><div class="gacha-slot-inner"></div></div><div class="gacha-output" id="gachaOutput" hidden></div></div><div class="gacha-foot"></div></div><div class="gacha-shadow"></div></div><div class="gacha-controls"><span class="gacha-step">01 — TURN THE HANDLE</span><h3>행운의 캡슐을 만나볼까요?</h3><p>손잡이를 돌리면 랜덤 캡슐이 하나 나옵니다.</p><div class="gacha-draw-choices"><button type="button" class="gacha-draw-choice active" data-draw="1" aria-pressed="true">1회</button><button type="button" class="gacha-draw-choice" data-draw="5" aria-pressed="false">5회</button><button type="button" class="gacha-draw-choice" data-draw="10" aria-pressed="false">10회</button></div><button id="gachaSpin" class="gacha-spin-button">캡슐 뽑기 <span><svg class="ui-vector-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6M7 6h11v11" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></span></button><small id="gachaMessage">체험용 티켓 5장으로 시작합니다.</small><p class="gacha-demo-note">무료 체험용 가챠 · 테스트 주문만 가능하며 실제 결제와 배송은 진행되지 않아</p><p class="gacha-exchange-note">중복 캡슐은 첫 보유분을 제외하고 1개당 티켓 1장으로 교환할 수 있어.</p></div></div><div class="gacha-prize-guide"><div><b>COLLECTION LINEUP</b><span>이번 캡슐 라인업</span></div>'+prizes.map(p=>'<article><span style="background:'+p.color+'">'+art(p.shape)+'</span><b>'+p.name+'</b><small>'+p.rarity+'</small></article>').join("")+'</div><section class="gacha-collection" id="gachaCollectionSection"><div class="gacha-collection-head"><div><p class="eyebrow">MY COLLECTION</p><h3>내가 모은 캡슐</h3></div><b id="gachaUnique">0 / 7</b></div><div class="gacha-collection-grid" id="gachaCollection"></div></section>';
 const modal=document.createElement("div");modal.id="gachaResult";modal.className="gacha-result";document.body.appendChild(modal);$("#gachaSpin").addEventListener("click",spin);renderPrizeGuide();root.addEventListener("click",e=>{const choice=e.target.closest("[data-draw]");if(choice){drawCount=Number(choice.dataset.draw);root.querySelectorAll(".gacha-draw-choice").forEach(b=>{const active=b===choice;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active))});$("#gachaSpin").textContent=drawCount+"회 연속 뽑기";$("#gachaMessage").textContent=drawCount+"회 뽑기에 티켓 "+drawCount+"장이 필요해.";}const exchange=e.target.closest("[data-exchange]");if(exchange)exchangeDuplicate(exchange.dataset.exchange);const claim=e.target.closest("[data-claim]");if(claim)claimPrize(claim.dataset.claim)});render();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount);else mount();
onAuthStateChanged(auth,user=>{if(user)syncMemberData()});
onSnapshot(doc(db,"shoppingmall_gacha_config","current"),snap=>{if(!snap.exists())return;const allowed=["rabbit","strawberry","bear","cat","cherry","duck","clover"],next=snap.data().prizes;if(!Array.isArray(next)||!next.length)return;prizes=next.filter(p=>p&&p.id&&p.name&&allowed.includes(p.shape)&&Number(p.weight)>0).map(p=>({...p,weight:Number(p.weight)}));if(!prizes.length)return;total=prizes.reduce((sum,p)=>sum+p.weight,0);renderPrizeGuide();render()},err=>console.error("gacha config",err));
