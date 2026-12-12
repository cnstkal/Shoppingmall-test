// 멤버십 등급: 누적 결제액으로 자동 결정. 등급별 무료배송 기준·전용 쿠폰·VIP 선공개.
import {auth,db} from "./firebase.js";
import {collection,getDocs,query,where} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
export const TIERS=[
 {name:"일반",min:0,free:30000,pct:0},
 {name:"실버",min:100000,free:20000,pct:3},
 {name:"골드",min:300000,free:10000,pct:5},
 {name:"VIP",min:700000,free:0,pct:7},
 {name:"VVIP",min:1500000,free:0,pct:10}
];
export const EARLY_TAG="VIP 선공개",EARLY_HOURS=48;
const key=u=>"object_tier_"+u,ok=o=>!/취소|환불|실패/.test(String(o.status||"")+String(o.paymentStatus||""));
export const tierOf=spent=>[...TIERS].reverse().find(t=>spent>=t.min)||TIERS[0];
// 누적 결제액 (10분간 기기에 저장해 Firestore 읽기를 아낀다)
export async function loadSpent(){
 const u=auth.currentUser?.uid;if(!u)return 0;
 try{const c=JSON.parse(localStorage.getItem(key(u)));if(c&&Date.now()-c.t<600000)return c.spent}catch{}
 let spent=0;try{const s=await getDocs(query(collection(db,"shoppingmall_orders"),where("userId","==",u)));s.docs.forEach(d=>{const o=d.data();if(ok(o))spent+=Number(o.total||0)})}catch{return cachedSpent()}
 try{localStorage.setItem(key(u),JSON.stringify({t:Date.now(),spent}))}catch{}
 return spent;
}
export function cachedSpent(){const u=auth.currentUser?.uid;if(!u)return 0;try{return JSON.parse(localStorage.getItem(key(u))).spent||0}catch{return 0}}
export const cachedTier=()=>tierOf(cachedSpent());
export const rank=t=>TIERS.findIndex(x=>x.name===t.name);
// 신상품 선공개: 관리자가 "VIP 선공개"를 켠 상품은 등록 후 48시간 동안 VIP 이상만 담을 수 있다
export function vipLocked(p,tier=cachedTier()){
 return !!p?.vipEarly&&Date.now()<Number(p.createdAt||0)+EARLY_HOURS*3600000&&rank(tier)<3;
}
export const LOCK_MSG="VIP 선공개 상품이에요. 등록 후 "+EARLY_HOURS+"시간 동안은 VIP·VVIP만 구매할 수 있어요.";
// 쿠지 경품은 한 판 15,000원으로 쳐서 무료배송 기준(3만원)을 계산: 1개면 배송비 3,000원, 2개부터 무료
export const prizeVal=items=>items.reduce((s,x)=>s+(String(x.id).startsWith("kuji_")?15000*Number(x.qty||1):0),0);
export const shipFee=(sum,tier=cachedTier(),v=0)=>sum+v>0&&(tier.free===0?false:sum+v<tier.free)?3000:0;
export const tierCoupon=t=>t.pct?{id:"tier",code:t.name+" 등급 전용",kind:"percent",value:t.pct,maxDiscount:20000,minimumOrder:0}:null;
export function progress(spent){const t=tierOf(spent),n=TIERS[rank(t)+1];return{tier:t,next:n,left:n?n.min-spent:0}}
