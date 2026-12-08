import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { doc, getDoc, setDoc, onSnapshot, runTransaction } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
let prizes=[
 {id:"p1",name:"핑크 토끼 캡슐",rarity:"SSR",shape:"rabbit",color:"#f5b7cf",weight:2,desc:"반짝이는 핑크 토끼 피규어",quantity:5,remaining:5},
 {id:"p2",name:"딸기 우유 키링",rarity:"SR",shape:"strawberry",color:"#f7c3d1",weight:8,desc:"말랑한 딸기 우유 미니 키링",quantity:10,remaining:10},
 {id:"p3",name:"하트 곰돌이",rarity:"SR",shape:"bear",color:"#eac5dc",weight:8,desc:"하트 리본을 단 작은 곰돌이",quantity:10,remaining:10},
 {id:"p4",name:"별빛 고양이",rarity:"R",shape:"cat",color:"#d8c8f1",weight:17,desc:"별 장식이 달린 고양이",quantity:20,remaining:20},
 {id:"p5",name:"체리 마카롱",rarity:"R",shape:"cherry",color:"#f4c3b8",weight:17,desc:"체리 컬러의 미니 마카롱",quantity:20,remaining:20},
 {id:"p6",name:"구름 오리",rarity:"N",shape:"duck",color:"#f5e4a8",weight:24,desc:"폭신폭신 구름 오리",quantity:25,remaining:25},
 {id:"p7",name:"행운 네잎클로버",rarity:"N",shape:"clover",color:"#c9dfbd",weight:24,desc:"오늘의 행운을 가져다줄 클로버",quantity:25,remaining:25}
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
function choose(pool=prizes){const available=pool.filter(p=>Number(p.remaining??1)>0);const sum=available.reduce((v,p)=>v+Number(p.weight||0),0);if(!available.length||sum<=0)return null;let n=Math.random()*sum;for(const p of available){n-=Number(p.weight||0);if(n<=0)return p}return available.at(-1)}
function render(){
 const count=$("#gachaTicketCount");if(count)count.textContent=tickets;
 const list=$("#gachaCollection");if(list)list.innerHTML=prizes.map(p=>{const n=Number(inventory[p.id]||0);return '<article class="gacha-owned'+(n?'':' is-missing')+'"><span style="background:'+p.color+'">'+art(p.shape)+'</span><div class="gacha-owned-info"><b>'+p.name+'</b><small>'+p.rarity+' '+(Math.round(p.weight/total*1000)/10)+'% · 남은 재고 '+Number(p.remaining??0)+'개 · '+(n?n+'개 보유':'미보유')+'</small></div>'+(n?'<button class="gacha-claim" data-claim="'+p.id+'">장바구니 담기</button>':'')+(n>1?'<button class="gacha-exchange" data-exchange="'+p.id+'">중복 1개를 티켓으로</button>':'')+'</article>'}).join("");
 const unique=$("#gachaUnique");if(unique)unique.textContent=prizes.filter(p=>inventory[p.id]).length+" / "+prizes.length+"종 수집";
}
function result(items){
 const modal=$("#gachaResult");if(!modal)return;
 modal.className="gacha-result show";
 modal.innerHTML='<div class="gacha-result-card gacha-batch-card"><button class="gacha-result-close" aria-label="닫기">×</button><h3>'+items.length+'회 뽑기 결과</h3><div class="gacha-batch-grid">'+items.map(p=>'<article class="gacha-batch-item rarity-'+p.rarity.toLowerCase()+'"><span class="gacha-batch-art" style="--prize-color:'+p.color+'">'+art(p.shape)+'</span><small>'+p.rarity+'</small><b>'+p.name+'</b></article>').join("")+'</div><p class="gacha-batch-summary">획득한 캡슐이 컬렉션에 담겼습니다.</p><button class="gacha-confirm">컬렉션 확인</button></div>';
 modal.querySelector(".gacha-result-close").onclick=()=>modal.classList.remove("show");
 modal.querySelector(".gacha-confirm").onclick=()=>{modal.classList.remove("show");$("#gachaCollectionSection")?.scrollIntoView({behavior:"smooth"})};
}
async function spin(){
 if(busy)return;if(tickets<drawCount){$("#gachaMessage").textContent="티켓이 부족합니다. 중복 캡슐을 티켓으로 바꿀 수 있어요.";return}
 busy=true;const machine=$("#gachaMachine"),capsuleEl=$("#gachaOutput"),handle=$("#gachaHandle"),button=$("#gachaSpin");button.disabled=true;document.querySelectorAll(".gacha-draw-choice").forEach(b=>b.disabled=true);$("#gachaMessage").textContent="남은 재고를 확인하고 캡슐을 준비하고 있습니다.";
 try{const configRef=doc(db,"shoppingmall_gacha_config","current");const items=await runTransaction(db,async tx=>{const snap=await tx.get(configRef);const data=snap.exists()?snap.data():{prizes};const pool=(data.prizes||prizes).map(p=>({...p,remaining:Number(p.remaining??p.quantity??0)}));const wins=[];for(let i=0;i<drawCount;i++){const p=choose(pool);if(!p)throw Error("남은 캡슐 재고가 없습니다.");pool.find(x=>x.id===p.id).remaining--;wins.push({...p})}tx.set(configRef,{prizes:pool,updatedAt:Date.now()},{merge:true});return wins});tickets-=drawCount;set("object_gacha_tickets",tickets);items.forEach(p=>inventory[p.id]=(inventory[p.id]||0)+1);set("object_gacha_collection",inventory);saveMemberData();const fresh=await getDoc(configRef);prizes=fresh.data().prizes;total=prizes.reduce((v,p)=>v+Number(p.weight||0),0);render();
 machine.classList.remove("is-spinning","is-release","is-opening");void machine.offsetWidth;machine.classList.add("is-spinning");handle.classList.add("turning");$("#gachaMessage").textContent=drawCount+"개 캡슐을 뽑는 중입니다.";
 setTimeout(()=>{machine.classList.remove("is-spinning");machine.classList.add("is-release");capsuleEl.hidden=false;capsuleEl.innerHTML=capsule(items[0].shape)},1500);
 setTimeout(()=>{machine.classList.remove("is-release");machine.classList.add("is-opening")},2350);
 setTimeout(()=>{result(items);machine.classList.remove("is-opening");capsuleEl.hidden=true;handle.classList.remove("turning");button.disabled=false;document.querySelectorAll(".gacha-draw-choice").forEach(b=>b.disabled=false);busy=false;$("#gachaMessage").textContent=drawCount+"회 뽑기 완료!"},3150);
 }catch(e){console.error(e);$("#gachaMessage").textContent=e.message||"추첨에 실패했습니다.";button.disabled=false;document.querySelectorAll(".gacha-draw-choice").forEach(b=>b.disabled=false);busy=false}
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
function mount(){
 const root=$("#gachaSection");if(!root)return;
 root.innerHTML='<div class="gacha-play-area"><div class="gacha-machine" id="gachaMachine"><div class="gacha-top"><div class="gacha-dome"><div class="gacha-dome-shine"></div><div class="gacha-capsule capsule-a">'+capsule("rabbit")+'</div><div class="gacha-capsule capsule-b">'+capsule("strawberry")+'</div><div class="gacha-capsule capsule-c">'+capsule("cat")+'</div><div class="gacha-capsule capsule-d">'+capsule("duck")+'</div><div class="gacha-capsule capsule-e">'+capsule("cherry")+'</div><div class="gacha-capsule capsule-f">'+capsule("clover")+'</div></div></div><div class="gacha-body"><div class="gacha-knob" id="gachaHandle"><i></i></div><div class="gacha-slot"></div><div class="gacha-output" id="gachaOutput" hidden></div></div></div><div class="gacha-controls"><h2>캡슐 뽑기</h2><p>티켓 1장으로 캡슐 1개를 뽑습니다. 당첨 상품은 장바구니에 담을 수 있어요.</p><p class="gacha-ticket">남은 티켓 <b id="gachaTicketCount">5</b>장</p><div class="gacha-draw-choices"><button type="button" class="gacha-draw-choice active" data-draw="1" aria-pressed="true">1회</button><button type="button" class="gacha-draw-choice" data-draw="5" aria-pressed="false">5회</button><button type="button" class="gacha-draw-choice" data-draw="10" aria-pressed="false">10회</button></div><button id="gachaSpin" class="gacha-spin-button">1회 뽑기</button><small id="gachaMessage" aria-live="polite"></small><p class="gacha-demo-note">무료 체험이며 실제 결제와 배송은 없습니다.</p></div></div><section class="gacha-collection" id="gachaCollectionSection"><div class="gacha-collection-head"><h3>라인업과 내 컬렉션</h3><b id="gachaUnique"></b></div><div class="gacha-collection-grid" id="gachaCollection"></div></section>';
 const modal=document.createElement("div");modal.id="gachaResult";modal.className="gacha-result";document.body.appendChild(modal);$("#gachaSpin").addEventListener("click",spin);root.addEventListener("click",e=>{const choice=e.target.closest("[data-draw]");if(choice){drawCount=Number(choice.dataset.draw);root.querySelectorAll(".gacha-draw-choice").forEach(b=>{const active=b===choice;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active))});$("#gachaSpin").textContent=drawCount+"회 뽑기";$("#gachaMessage").textContent=drawCount+"회 뽑기에 티켓 "+drawCount+"장이 필요합니다.";}const exchange=e.target.closest("[data-exchange]");if(exchange)exchangeDuplicate(exchange.dataset.exchange);const claim=e.target.closest("[data-claim]");if(claim)claimPrize(claim.dataset.claim)});render();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount);else mount();
onAuthStateChanged(auth,user=>{if(user)syncMemberData()});
onSnapshot(doc(db,"shoppingmall_gacha_config","current"),snap=>{if(!snap.exists())return;const allowed=["rabbit","strawberry","bear","cat","cherry","duck","clover"],next=snap.data().prizes;if(!Array.isArray(next)||!next.length)return;prizes=next.filter(p=>p&&p.id&&p.name&&allowed.includes(p.shape)&&Number(p.weight)>0).map(p=>({...p,weight:Number(p.weight),quantity:Number(p.quantity??p.remaining??0),remaining:Number(p.remaining??p.quantity??0)}));if(!prizes.length)return;total=prizes.reduce((sum,p)=>sum+p.weight,0);render()},err=>console.error("gacha config",err));
