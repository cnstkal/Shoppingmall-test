import { auth, db } from "./firebase.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { collection, getDocs, getDoc, doc, query, where } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),won=n=>Number(n||0).toLocaleString("ko-KR")+"원";
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
$("#logoutButton").onclick=async()=>{await signOut(auth);location.href="account.html"};
onAuthStateChanged(auth,async user=>{
 if(!user){location.replace("account.html?next=mypage.html");return}
 $("#memberName").textContent=user.displayName||"OBJECT MEMBER";$("#memberEmail").textContent=user.email||"";
 const ordersBox=$("#myOrderList");ordersBox.innerHTML='<p>주문 내역을 불러오는 중입니다.</p>';
 try{
  const [orderSnap,productSnap]=await Promise.all([getDocs(query(collection(db,"shoppingmall_orders"),where("userId","==",user.uid))),getDocs(collection(db,"shoppingmall_products"))]);
  const orders=orderSnap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  const products=productSnap.docs.map(d=>({id:d.id,...d.data()}));
  let inventory=get("object_gacha_collection",{});try{const capsuleDoc=await getDoc(doc(db,"shoppingmall_gacha",user.uid));if(capsuleDoc.exists())inventory={...capsuleDoc.data().inventory,...inventory}}catch(e){console.warn("capsule sync unavailable",e)}
  $("#myOrders").textContent=orders.length;$("#myCapsules").textContent=Object.values(inventory).reduce((a,b)=>a+Number(b),0);const wishes=get("object_wishlist",[]);$("#myWishlist").textContent=wishes.length;
  $("#myCollection").innerHTML=Object.keys(inventory).length?Object.entries(inventory).map(([id,count])=>'<article class="mypage-collection-item"><div class="vector-capsule-mark"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="17" fill="#f8dbe7" stroke="#d982a7" stroke-width="2"/><path d="M8 24h32" stroke="#d982a7" stroke-width="2"/><path d="M17 17l14 14m0-14L17 31" stroke="#fff" stroke-width="2"/></svg></div><b>'+esc(id)+'</b><span>'+Number(count)+'개</span></article>').join(""):'<p class="mypage-empty">아직 모은 캡슐이 없습니다.</p>';
  $("#myOrderList").innerHTML=orders.length?orders.map(o=>'<article class="mypage-order"><div><b>주문번호 '+esc(o.id)+'</b><small>'+esc(o.date||"")+'</small></div><strong>'+won(o.total)+'</strong><span>'+esc(o.status||"주문 접수")+'</span></article>').join(""):'<p class="mypage-empty">아직 주문 내역이 없습니다.</p>';
  const wishProducts=products.filter(p=>wishes.includes(String(p.id)));
  $("#myWishList").innerHTML=wishProducts.length?wishProducts.map(p=>'<a class="mypage-wish" href="product.html?id='+encodeURIComponent(p.id)+'"><span>'+esc(p.name)+'</span><b>'+won(p.price)+'</b></a>').join(""):'<p class="mypage-empty">찜한 상품이 없습니다.</p>';
 }catch(e){console.error(e);ordersBox.innerHTML='<p class="mypage-empty">정보를 불러오지 못했어요. Firestore 설정을 확인해 주세요.</p>'}
});
