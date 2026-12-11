import {db,auth} from "./firebase.js";
import {doc,getDoc,setDoc,updateDoc} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const q=new URLSearchParams(location.search);if(q.has("test"))localStorage.setItem("object_test",q.get("test")==="0"?"":"1");
if(localStorage.getItem("object_test")){
const $=s=>document.querySelector(s),isK=!!$("#kujiDrawButton"),bar=document.createElement("div"),msg=document.createElement("small");
bar.style.cssText="position:fixed;left:8px;bottom:8px;z-index:9999;font:12px system-ui;background:#111d;color:#fff;border-radius:12px;padding:8px;display:flex;flex-wrap:wrap;align-items:center;gap:6px;max-width:270px";
msg.style.cssText="width:100%;color:#ffd54a";bar.append("🧪 TEST",msg);
const btn=(t,f)=>{const b=document.createElement("button");b.textContent=t;b.style.cssText="background:#fff;color:#111;border:0;border-radius:8px;padding:7px 9px;font-weight:700";b.onclick=async()=>{b.disabled=true;try{await f();msg.textContent="✔ "+t}catch(e){console.error(e);msg.textContent="실패: "+(e.message||e)}b.disabled=false};bar.appendChild(b)};
if(isK){
 const ref=doc(db,"shoppingmall_kuji_config","current");
 const apply=async left=>{const s=await getDoc(ref);if(!s.exists())throw Error("쿠지 페이지를 먼저 한 번 열어 주세요");let n=left??Infinity;const prizes=(s.data().prizes||[]).map(p=>{const r=Math.min(Number(p.quantity||0),n);n-=r;return{...p,remaining:r}});await updateDoc(ref,{prizes,remainingTickets:prizes.reduce((t,p)=>t+p.remaining,0),updatedAt:Date.now()})};
 btn("재고 전체 복원",()=>apply());btn("3장만 남기기 (A·B상+라스트원)",()=>apply(3));btn("10장만 남기기",()=>apply(10));
 const c=$("#kujiDemoConfirm");if(c)c.checked=true;
}else{
 const K="object_gacha_tickets",gs=async patch=>{const u=auth.currentUser;if(!u)return;const r=doc(db,"shoppingmall_gacha",u.uid);try{await updateDoc(r,patch)}catch{await setDoc(r,{uid:u.uid,...patch},{merge:true})}};
 btn("티켓 +10",async()=>{const n=(Number(JSON.parse(localStorage.getItem(K)||"5"))||0)+10;localStorage.setItem(K,JSON.stringify(n));await gs({tickets:n,updatedAt:Date.now()});location.reload()});
 btn("컬렉션 초기화",async()=>{localStorage.setItem("object_gacha_collection","{}");await gs({inventory:{},updatedAt:Date.now()});location.reload()});
 btn("가챠 재고 복원",async()=>{const r=doc(db,"shoppingmall_gacha_config","current"),s=await getDoc(r);if(!s.exists())throw Error("아직 한 번도 뽑지 않았으면 복원할 게 없어요");await updateDoc(r,{prizes:(s.data().prizes||[]).map(p=>({...p,remaining:Number(p.quantity??100),drawnCount:0})),updatedAt:Date.now()})});
}
document.body.appendChild(bar);
}
