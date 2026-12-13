// 줍줍마켓 경매 마감 처리 (폰 셸·줍줍마켓 앱 공통). 내가 열어 본/입찰한 경매는 결과를 알림으로 알려 준다(입찰 못 했어도).
const K="object_used_v2",QK="object_notif_queue",money=n=>Math.round(Number(n)||0).toLocaleString("ko-KR")+"원";
export function pushNotif(n){try{const q=JSON.parse(localStorage.getItem(QK)||"[]");q.push({title:n.title,text:n.text,app:"used",hash:n.hash||"",at:Date.now()});localStorage.setItem(QK,JSON.stringify(q.slice(-10)))}catch{}}
export function settleAuction(l,now=Date.now()){
 if(l.kind!=="auction"||l.status!=="open"||now<l.exp)return null;
 const w=(l.bids||[]).slice(-1)[0];l.status=l.mine?"won":"lost";
 if(!(l.seen||l.myMax))return null;
 return l.mine?{hash:"au:"+l.id,title:"경매 낙찰!",text:l.title+" · "+money(l.cur)+"에 낙찰됐어요"}:{hash:"au:"+l.id,title:"경매 종료",text:l.title+" · "+(w&&!w.me?w.w+" 님이 ":"")+money(l.cur)+"에 낙찰됐어요"}}
// 폰 셸이 주기적으로 호출: 줍줍마켓 앱을 닫아 둬도 마감되고 알림이 간다
export function usedSweep(){try{const raw=localStorage.getItem(K);if(!raw)return;const S=JSON.parse(raw);let ch=false;for(const l of S.list||[]){const had=l.status,n=settleAuction(l);if(l.status!==had){ch=true;n&&pushNotif(n)}}if(ch)localStorage.setItem(K,JSON.stringify(S))}catch{}}
