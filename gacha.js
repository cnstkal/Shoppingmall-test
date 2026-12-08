import { db } from "./firebase.js";
import { collection, onSnapshot, doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const prizes=[
 {id:"p1",name:"핑크 토끼 캡슐",rarity:"SSR",emoji:"🐰",color:"#f5b7cf",weight:2,desc:"반짝이는 핑크 토끼 피규어"},
 {id:"p2",name:"딸기 우유 키링",rarity:"SR",emoji:"🍓",color:"#f7c3d1",weight:8,desc:"말랑한 딸기 우유 미니 키링"},
 {id:"p3",name:"하트 곰돌이",rarity:"SR",emoji:"🧸",color:"#eac5dc",weight:8,desc:"하트 리본을 단 작은 곰돌이"},
 {id:"p4",name:"별빛 고양이",rarity:"R",emoji:"🐱",color:"#d8c8f1",weight:17,desc:"별 장식이 달린 고양이"},
 {id:"p5",name:"체리 마카롱",rarity:"R",emoji:"🍒",color:"#f4c3b8",weight:17,desc:"체리 컬러의 미니 마카롱"},
 {id:"p6",name:"구름 오리",rarity:"N",emoji:"🐥",color:"#f5e4a8",weight:24,desc:"폭신폭신 구름 오리"},
 {id:"p7",name:"행운 네잎클로버",rarity:"N",emoji:"🍀",color:"#c9dfbd",weight:24,desc:"오늘의 행운을 가져다줄 클로버"}
];
const $=s=>document.querySelector(s);
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const set=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
let tickets=get("object_gacha_tickets",5), inventory=get("object_gacha_collection",{}), busy=false;
const total=prizes.reduce((s,p)=>s+p.weight,0);
function choose(){let n=Math.random()*total;for(const p of prizes){n-=p.weight;if(n<=0)return p}return prizes.at(-1)}
function render(){
 const count=$("#gachaTicketCount");if(count)count.textContent=tickets;
 const list=$("#gachaCollection");if(list){const entries=Object.entries(inventory).map(([id,n])=>({p:prizes.find(x=>x.id===id),n})).filter(x=>x.p);list.innerHTML=entries.length?entries.map(({p,n})=>'<article class="gacha-owned"><span style="background:'+p.color+'">'+p.emoji+'</span><div><b>'+p.name+'</b><small>'+p.rarity+' · '+n+'개 보유</small></div></article>').join(""):'<p class="gacha-empty">아직 모은 캡슐이 없어! 첫 번째 캡슐을 뽑아봐 ✨</p>'}
 const unique=$("#gachaUnique");if(unique)unique.textContent=Object.keys(inventory).length+" / "+prizes.length;
}
function result(p){
 const modal=$("#gachaResult");if(!modal)return;
 modal.className="gacha-result show rarity-"+p.rarity.toLowerCase();
 modal.innerHTML='<div class="gacha-result-card"><button class="gacha-result-close" aria-label="닫기">×</button><p class="gacha-overline">YOU GOT A CAPSULE!</p><div class="gacha-prize-art" style="--prize-color:'+p.color+'"><span>'+p.emoji+'</span></div><span class="gacha-rarity">'+p.rarity+'</span><h3>'+p.name+'</h3><p>'+p.desc+'</p><small>'+((inventory[p.id]||0)>1?"중복 획득! 컬렉션에 하나 더 추가됐어.":"컬렉션에 새로 추가됐어!")+'</small><button class="gacha-confirm">컬렉션 확인</button></div>';
 modal.querySelector(".gacha-result-close").onclick=()=>modal.classList.remove("show");
 modal.querySelector(".gacha-confirm").onclick=()=>{modal.classList.remove("show");$("#gachaCollectionSection")?.scrollIntoView({behavior:"smooth"})};
}
function spin(){
 if(busy)return;
 if(tickets<=0){$("#gachaMessage").textContent="체험용 티켓을 모두 사용했어!";return}
 busy=true;tickets--;set("object_gacha_tickets",tickets);render();
 const machine=$("#gachaMachine"),capsule=$("#gachaOutput"),handle=$("#gachaHandle"),button=$("#gachaSpin");
 machine.classList.remove("is-spinning","is-release","is-opening");void machine.offsetWidth;
 machine.classList.add("is-spinning");handle.classList.add("turning");button.disabled=true;$("#gachaMessage").textContent="캡슐을 고르는 중...";
 const p=choose();
 setTimeout(()=>{machine.classList.remove("is-spinning");machine.classList.add("is-release");capsule.hidden=false;capsule.style.setProperty("--prize-color",p.color);capsule.querySelector("span").textContent="●";},1500);
 setTimeout(()=>{machine.classList.remove("is-release");machine.classList.add("is-opening");capsule.querySelector("span").textContent=p.emoji;},2350);
 setTimeout(()=>{inventory[p.id]=(inventory[p.id]||0)+1;set("object_gacha_collection",inventory);render();result(p);machine.classList.remove("is-opening");capsule.hidden=true;handle.classList.remove("turning");button.disabled=false;busy=false;$("#gachaMessage").textContent="두근두근! 다음 캡슐도 도전해 봐 ✨";},3150);
}
function mount(){
 const root=$("#gachaSection");if(!root)return;
 root.innerHTML='<div class="gacha-heading"><div><p class="eyebrow">OBJECT CAPSULE CLUB</p><h2>오늘의 행운을 뽑아봐!</h2><p>어떤 캡슐이 나올지는 열어보기 전까지 비밀 ✦</p></div><div class="gacha-ticket"><span>MY TICKETS</span><b id="gachaTicketCount">5</b><small>DEMO TICKET</small></div></div><div class="gacha-play-area"><div class="gacha-machine-wrap"><div class="gacha-machine" id="gachaMachine"><div class="gacha-top"><div class="gacha-dome"><div class="gacha-dome-shine"></div><div class="gacha-capsule capsule-a">🐰</div><div class="gacha-capsule capsule-b">🍓</div><div class="gacha-capsule capsule-c">🐱</div><div class="gacha-capsule capsule-d">🐥</div><div class="gacha-capsule capsule-e">🍒</div><div class="gacha-capsule capsule-f">🍀</div></div></div><div class="gacha-body"><div class="gacha-brand">OBJECT<span>✳</span>CAPSULE</div><div class="gacha-window"><span>CAPSULE TOY</span><b>♥</b></div><div class="gacha-knob" id="gachaHandle"><i></i></div><div class="gacha-slot"><div class="gacha-slot-inner"></div></div><div class="gacha-output" id="gachaOutput" hidden><span>●</span></div></div><div class="gacha-foot"></div></div><div class="gacha-shadow"></div></div><div class="gacha-controls"><span class="gacha-step">01 — TURN THE HANDLE</span><h3>행운의 캡슐을 만나볼까?</h3><p>손잡이를 돌리면 랜덤 캡슐이 하나 나와!</p><button id="gachaSpin" class="gacha-spin-button">캡슐 뽑기 <span>↗</span></button><small id="gachaMessage">체험용 티켓 5장으로 시작해!</small><p class="gacha-demo-note">무료 체험용 가챠 · 실제 결제 및 상품 배송 없음</p></div></div><div class="gacha-prize-guide"><div><b>COLLECTION LINEUP</b><span>이번 캡슐 라인업</span></div>'+prizes.map(p=>'<article><span style="background:'+p.color+'">'+p.emoji+'</span><b>'+p.name+'</b><small>'+p.rarity+'</small></article>').join("")+'</div><section class="gacha-collection" id="gachaCollectionSection"><div class="gacha-collection-head"><div><p class="eyebrow">MY COLLECTION</p><h3>내가 모은 캡슐</h3></div><b id="gachaUnique">0 / 7</b></div><div class="gacha-collection-grid" id="gachaCollection"></div></section>';
 const resultModal=document.createElement("div");resultModal.id="gachaResult";resultModal.className="gacha-result";document.body.appendChild(resultModal);\n $("#gachaSpin").addEventListener("click",spin);render();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount);else mount();
