import{auth,db}from"./firebase.js";
import{onAuthStateChanged}from"https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import{collection,getDocs,query,where}from"https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),won=n=>Number(n||0).toLocaleString("ko-KR")+"원";
const rd=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const page=document.body.dataset.page,today=new Date().toISOString().slice(0,10);
const cc=rd("object_cart",[]).reduce((s,x)=>s+Number(x.qty||0),0);if(cc){$("#catCartCount").hidden=false;$("#catCartCount").textContent=cc}
$("#spBack").onclick=()=>history.length>1?history.back():location.href="mypage.html";
onAuthStateChanged(auth,user=>{
 if(!user){location.replace("account.html?next="+page+".html");return}
 document.body.classList.remove("auth-pending");
 page==="points"?points(user):coupons(user);
});
const ymd=t=>{const d=new Date(t);return d.getFullYear()+"."+String(d.getMonth()+1).padStart(2,"0")+"."+String(d.getDate()).padStart(2,"0")};

async function points(user){
 let months=1,rows=[];
 const draw=()=>{
  const from=new Date();from.setMonth(from.getMonth()-months);
  const list=rows.filter(r=>r.t>=from.getTime()).sort((a,b)=>b.t-a.t);
  $("#pointList").innerHTML=list.length?list.map(r=>'<article class="sp-row"><small>'+ymd(r.t)+'</small><div><b>'+esc(r.title)+'</b><strong class="'+(r.amt>0?"plus":"minus")+'">'+(r.amt>0?"+":"-")+Math.abs(r.amt).toLocaleString("ko-KR")+'P</strong></div><small>온라인몰 ㅣ '+esc(r.sub)+'</small></article>').join(""):'<p class="sp-empty">포인트 내역이 없어요.</p>';
 };
 document.querySelectorAll("#pointRange button").forEach(b=>b.onclick=()=>{months=Number(b.dataset.m);document.querySelectorAll("#pointRange button").forEach(x=>x.classList.toggle("on",x===b));draw()});
 try{
  const snap=await getDocs(query(collection(db,"shoppingmall_orders"),where("userId","==",user.uid)));
  snap.docs.forEach(d=>{
   const o=d.data(),st=String(o.status||""),ps=String(o.paymentStatus||"");
   if(st.includes("취소")||ps.includes("실패")||ps.includes("환불"))return;
   const t=o.createdAt||0;
   if(Number(o.pointsEarned)>0)rows.push({t,title:"주문 적립",amt:Number(o.pointsEarned),sub:"주문번호 : "+d.id});
   if(Number(o.pointUsed)>0)rows.push({t,title:"포인트 사용",amt:-Number(o.pointUsed),sub:"주문번호 : "+d.id});
  });
  $("#pointBalance").textContent=Math.max(0,rows.reduce((s,r)=>s+r.amt,0)).toLocaleString("ko-KR")+"P";
  draw();
 }catch(e){console.error(e);$("#pointList").innerHTML='<p class="sp-empty">포인트 내역을 불러오지 못했어요.</p>'}
}

async function coupons(user){
 const key="object_my_coupons_"+user.uid;let mine=rd(key,[]),all=[];
 const ok=c=>c.active!==false&&(!c.expiresAt||c.expiresAt>=today);
 const mineList=()=>all.filter(c=>ok(c)&&((c.memberUid&&c.memberUid===user.uid)||(!c.memberUid&&mine.includes(c.code))));
 const val=c=>c.kind==="percent"?'<span>'+Number(c.value)+'</span><small>%</small>':'<span>'+Number(c.value).toLocaleString("ko-KR")+'</span><small>원</small>';
 const sub=c=>(Number(c.minimumOrder)>0?won(c.minimumOrder)+' 이상 구매 시':'구매 금액 제한 없음')+(c.kind==="percent"&&Number(c.maxDiscount)>0?' · 최대 '+won(c.maxDiscount)+' 할인':'')+'<br>사용기간 : '+(c.expiresAt?'~ '+c.expiresAt.slice(2).replace(/-/g,"."):'기간 제한 없음');
 const draw=()=>{const l=mineList();$("#couponList").innerHTML=l.length?l.map(c=>'<article class="cp"><div class="cp-main"><p class="cp-name">['+esc(c.code)+'] '+(c.kind==="percent"?Number(c.value)+'% 할인':won(c.value)+' 할인')+'</p><div class="cp-val">'+val(c)+'</div><p class="cp-sub">'+sub(c)+'</p></div><button type="button" class="cp-stub" data-copy="'+esc(c.code)+'"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg><span>코드 복사</span></button></article>').join(""):'<p class="sp-empty">사용할 수 있는 쿠폰이 없어요.</p>'};
 const msg=(t,err)=>{const m=$("#couponMsg");m.hidden=!t;m.textContent=t||"";m.classList.toggle("err",!!err)};
 $("#couponForm").onsubmit=e=>{
  e.preventDefault();const code=$("#couponCode").value.trim().toUpperCase();if(!code)return msg("쿠폰 번호를 입력해주세요.",true);
  const c=all.find(x=>x.code===code);
  if(!c||c.active===false)return msg("존재하지 않는 쿠폰 번호예요.",true);
  if(c.expiresAt&&c.expiresAt<today)return msg("사용기간이 지난 쿠폰이에요.",true);
  if(c.memberUid&&c.memberUid!==user.uid)return msg("등록할 수 없는 쿠폰이에요.",true);
  if(c.memberUid||mine.includes(code))return msg("이미 등록된 쿠폰이에요.",true);
  mine=[...mine,code];localStorage.setItem(key,JSON.stringify(mine));$("#couponCode").value="";msg("쿠폰이 등록됐어요.");draw();
 };
 document.addEventListener("click",async e=>{const b=e.target.closest("[data-copy]");if(!b)return;try{await navigator.clipboard.writeText(b.dataset.copy)}catch{}const s=b.querySelector("span"),o=s.textContent;s.textContent="복사됨";setTimeout(()=>s.textContent=o,1200)});
 try{const snap=await getDocs(collection(db,"shoppingmall_coupons"));all=snap.docs.map(d=>({id:d.id,...d.data()}));draw()}catch(e){console.error(e);$("#couponList").innerHTML='<p class="sp-empty">쿠폰을 불러오지 못했어요.</p>'}
}