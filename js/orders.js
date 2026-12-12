import{auth,db}from"./firebase.js";
import{onAuthStateChanged}from"https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import{collection,getDocs,query,where,addDoc}from"https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),won=n=>Number(n||0).toLocaleString("ko-KR")+"원";
const rd=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const cc=rd("object_cart",[]).reduce((s,x)=>s+Number(x.qty||0),0);if(cc){$("#catCartCount").hidden=false;$("#catCartCount").textContent=cc}
$("#spBack").onclick=()=>history.length>1?history.back():location.href="mypage.html";
const dow=["일","월","화","수","목","금","토"];
const fmt=t=>{const d=new Date(t);return String(d.getFullYear()).slice(2)+"."+String(d.getMonth()+1).padStart(2,"0")+"."+String(d.getDate()).padStart(2,"0")+"("+dow[d.getDay()]+")"};
let rows=[];
function item(r){
 return'<article class="od-item"><h2 class="od-date">'+fmt(r.t)+'</h2><p class="od-state">'+esc(r.state)+'</p><div class="od-row"><div class="od-thumb">'+(r.img?'<img src="'+esc(r.img)+'" alt="">':esc(r.thumb))+'</div><div class="od-info"><b>'+esc(r.brand)+'</b><span>'+esc(r.title)+'</span>'+r.sub.map(s=>'<small>'+esc(s)+'</small>').join("")+'<strong>'+won(r.price)+'</strong></div></div>'+r.btn+'</article>';
}
function draw(){
 const ty=$("#fType").value,st=$("#fStat").value;
 const list=rows.filter(r=>(!ty||r.type===ty)&&(!st||(st==="cancel"?/취소|환불|실패/.test(r.state):r.state.includes(st)))).sort((a,b)=>b.t-a.t);
 $("#odList").innerHTML=list.length?list.map(item).join(""):'<p class="sp-empty od-empty">주문 내역이 없어요.</p>';
}
$("#fType").onchange=draw;$("#fStat").onchange=draw;
document.addEventListener("click",async e=>{
 const c=e.target.closest("[data-order-claim]");if(!c)return;
 const type=await __dlg.pick("신청 유형을 골라 주세요",["취소","교환","반품"]);if(!type||!["취소","교환","반품"].includes(type))return;
 const reason=await __dlg.text("신청 사유","어떤 이유인지 적어 주세요","");if(!reason)return;
 try{await addDoc(collection(db,"shoppingmall_claims"),{orderId:c.dataset.orderClaim,userId:auth.currentUser.uid,type,reason,status:"접수",createdAt:Date.now()});alert("신청이 접수됐어요.")}catch(err){alert("신청 저장에 실패했어요.")}
});
onAuthStateChanged(auth,async user=>{
 if(!user){location.replace("account.html?next=orders.html");return}
 document.body.classList.remove("auth-pending");
 try{
  const [os,ks]=await Promise.all([
   getDocs(query(collection(db,"shoppingmall_orders"),where("userId","==",user.uid))),
   getDocs(query(collection(db,"shoppingmall_kuji_draws"),where("userId","==",user.uid)))
  ]);
  os.docs.forEach(d=>{
   const o=d.data(),its=o.items||[],first=its[0]||{},gacha=its.length>0&&its.every(i=>i.kind==="gachaPrize"),qty=its.reduce((s,i)=>s+Number(i.qty||0),0);
   rows.push({t:o.createdAt||0,type:gacha?"gacha":"normal",state:(o.status||"주문 접수")+(o.cancelRequested?" · 취소 요청":""),img:first.image||"",thumb:String(first.name||"O").slice(0,1),brand:"OBJECT",title:(first.name||"주문 상품")+(its.length>1?" 외 "+(its.length-1)+"건":""),sub:["수량 "+qty+"개"+(first.optionText&&first.optionText!=="기본"?" · "+first.optionText:""),"주문번호 : "+d.id].concat(o.tracking?["운송장 : "+o.tracking]:[]),price:o.total??o.requestedTotal??0,btn:'<button type="button" class="od-btn" data-order-claim="'+esc(d.id)+'">취소·교환·반품 신청</button>'});
  });
  ks.docs.forEach(d=>{
   const x=d.data(),wins=x.wins||[],w=wins[0]||{};
   rows.push({t:x.createdAt||0,type:"kuji",state:"쿠지 추첨 완료",img:w.image||"",thumb:w.tier||"KUJI",brand:"OBJECT KUJI",title:x.title||"쿠지",sub:[(x.count||wins.length)+"회 · "+wins.map(p=>p.tier+" "+p.name).join(", ")+(x.lastOne?" · LAST ONE "+x.lastOne.name:"")],price:x.amount||0,btn:'<a class="od-btn" href="mypage.html#myCollection">컬렉션 보기</a>'});
  });
  draw();
 }catch(e){console.error(e);$("#odList").innerHTML='<p class="sp-empty od-empty">주문 내역을 불러오지 못했어요.</p>'}
});