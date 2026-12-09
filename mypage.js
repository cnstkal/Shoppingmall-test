import { auth, db } from "./firebase.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { collection, getDocs, getDoc, doc, query, where, addDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),won=n=>Number(n||0).toLocaleString("ko-KR")+"원";
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};

const addressKey=()=> "object_addresses_"+(auth.currentUser?.uid||"");
function addressList(){try{return JSON.parse(localStorage.getItem(addressKey())||"[]")}catch{return []}}
function renderAddresses(){const root=$("#savedAddresses");if(!root)return;const list=addressList();root.innerHTML=list.length?list.map((a,i)=>'<article class="saved-address"><b>'+esc(a.label)+'</b><p>'+esc(a.recipient)+' / '+esc(a.phone)+'</p><p>'+esc(a.postcode)+' '+esc(a.address)+' '+esc(a.detail)+'</p><button type="button" data-address-delete="'+i+'">삭제</button></article>').join(""):'<p>저장된 배송지가 없어.</p>'}
$("#addressForm").onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget),list=addressList();list.push({label:f.get("label"),postcode:f.get("postcode"),address:f.get("address"),detail:f.get("detail"),recipient:f.get("recipient"),phone:f.get("phone")});localStorage.setItem(addressKey(),JSON.stringify(list));e.currentTarget.reset();renderAddresses()};
document.addEventListener("click",async e=>{
 const del=e.target.closest("[data-address-delete]");if(del){const list=addressList();list.splice(Number(del.dataset.addressDelete),1);localStorage.setItem(addressKey(),JSON.stringify(list));renderAddresses()}
 const claim=e.target.closest("[data-order-claim]");if(claim){const type=prompt("신청 유형: 취소 / 교환 / 반품");if(!type||!["취소","교환","반품"].includes(type))return;const reason=prompt("신청 사유");if(!reason)return;try{await addDoc(collection(db,"shoppingmall_claims"),{orderId:claim.dataset.orderClaim,userId:auth.currentUser.uid,type,reason,status:"접수",createdAt:Date.now()});alert("신청이 접수됐어.")}catch(err){alert("신청 저장에 실패했어.")}}
});
$("#logoutButton").onclick=async()=>{await signOut(auth);location.href="account.html"};
onAuthStateChanged(auth,async user=>{
 if(!user){location.replace("account.html?next=mypage.html");return}document.body.classList.remove("auth-pending");
 $("#memberName").textContent=user.displayName||"OBJECT MEMBER";$("#memberEmail").textContent=user.email||"";
 const ordersBox=$("#myOrderList");ordersBox.innerHTML='<p>주문 내역을 불러오는 중입니다.</p>';
 try{
  const [orderSnap,productSnap]=await Promise.all([getDocs(query(collection(db,"shoppingmall_orders"),where("userId","==",user.uid))),getDocs(collection(db,"shoppingmall_products"))]);
  const orders=orderSnap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  const products=productSnap.docs.map(d=>({id:d.id,...d.data()}));
  let inventory=get("object_gacha_collection",{});try{const capsuleDoc=await getDoc(doc(db,"shoppingmall_gacha",user.uid));if(capsuleDoc.exists())inventory={...capsuleDoc.data().inventory,...inventory}}catch(e){console.warn("capsule sync unavailable",e)}
  const names={p1:"핑크 토끼 캡슐",p2:"딸기 우유 키링",p3:"하트 곰돌이",p4:"별빛 고양이",p5:"체리 마카롱",p6:"구름 오리",p7:"행운 네잎클로버"};try{const c=await getDoc(doc(db,"shoppingmall_gacha_config","current"));if(c.exists())(c.data().prizes||[]).forEach(x=>names[x.id]=x.name)}catch(e){console.warn(e)}
  renderAddresses();$("#myOrders").textContent=orders.length;$("#myCapsules").textContent=Object.values(inventory).reduce((a,b)=>a+Number(b),0);const wishes=get("object_wishlist",[]);$("#myWishlist").textContent=wishes.length;
  $("#myCollection").innerHTML=Object.keys(inventory).length?Object.entries(inventory).map(([id,count])=>'<article class="mypage-collection-item"><b>'+esc(names[id]||id)+'</b><span>'+Number(count)+'개</span></article>').join(""):'<p class="mypage-empty">아직 모은 캡슐이 없습니다.</p>';
  $("#myOrderList").innerHTML=orders.length?orders.map(o=>'<article class="mypage-order"><div><b>주문번호 '+esc(o.id)+'</b><small>'+esc(o.date||"")+'</small></div><strong>'+won(o.total||o.requestedTotal)+'</strong><span>'+esc(o.status||"주문 접수")+'</span><small>결제: '+esc(o.paymentStatus||"확인 중")+' · 배송비 '+won(o.shippingFee||0)+'</small><button type="button" data-order-claim="'+esc(o.id)+'">취소·교환·반품 신청</button></article>').join(""):'<p class="mypage-empty">아직 주문 내역이 없습니다.</p>';
  const wishProducts=products.filter(p=>wishes.includes(String(p.id)));
  $("#myWishList").innerHTML=wishProducts.length?wishProducts.map(p=>'<a class="mypage-wish" href="product.html?id='+encodeURIComponent(p.id)+'"><span>'+esc(p.name)+'</span><b>'+won(p.price)+'</b></a>').join(""):'<p class="mypage-empty">찜한 상품이 없습니다.</p>';
 }catch(e){console.error(e);ordersBox.innerHTML='<p class="mypage-empty">정보를 불러오지 못했어요. Firestore 설정을 확인해 주세요.</p>'}
});
