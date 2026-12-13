// 같은 컬렉션을 여러 스크립트가 따로 구독하지 않도록 한 페이지에서 리스너 하나를 공유한다.
// 관리자 화면이 아니면 읽은 결과를 5분간 브라우저에 저장해, 페이지를 옮겨 다녀도 서버를 다시 읽지 않는다.
import {db} from "./firebase.js";
import {collection,onSnapshot} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const SWR=document.body.dataset.page==="messenger",TTL=["admin","messenger","phone"].includes(document.body.dataset.page)?0:300000,subs={},copy=r=>r.map(x=>({...x}));
export function watch(name,cb,onErr){
  const s=subs[name]??={cbs:[],rows:null,err:null,started:false};
  s.cbs.push({cb,onErr});
  if(s.rows)return queueMicrotask(()=>cb(copy(s.rows)));
  if(s.err)return queueMicrotask(()=>onErr?.(s.err));
  if(s.started)return;
  s.started=true;
  const key="live_"+name;
  if(TTL)try{const c=JSON.parse(localStorage.getItem(key));if(c&&Date.now()-c.t<TTL&&Array.isArray(c.rows)){s.rows=c.rows;return queueMicrotask(()=>cb(copy(s.rows)))}}catch{}
  // 메신저: 저장해 둔 이전 결과를 먼저 바로 보여 주고(빠른 첫 화면), 서버 결과가 오면 갱신
  if(SWR)try{const c=JSON.parse(localStorage.getItem(key));if(c&&Array.isArray(c.rows)){const st=c.rows;queueMicrotask(()=>cb(copy(st)))}}catch{}
  onSnapshot(collection(db,name),snap=>{s.rows=snap.docs.map(d=>({...d.data(),id:d.id}));if(TTL||SWR)try{localStorage.setItem(key,JSON.stringify({t:Date.now(),rows:s.rows}))}catch{}s.cbs.forEach(o=>o.cb(copy(s.rows)))},e=>{s.err=e;s.cbs.forEach(o=>o.onErr?.(e))});
}
