import { db } from "./firebase.js";
import {
  collection, doc, setDoc, deleteDoc, addDoc, updateDoc,
  onSnapshot, getDocs
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const CLOUDINARY_CLOUD = "dbljkloal";
const CLOUDINARY_PRESET = "Everything";
const PRODUCT_COLLECTION = "shoppingmall_products";
const ORDER_COLLECTION = "shoppingmall_orders";

const seedProducts = [
  {id:1,name:"데일리 체크 노트",category:"문구",price:6800,desc:"매일의 생각을 가볍게 기록하는 노트",stock:32,tag:"BEST",symbol:"✳",tone:"#e7e9df"},
  {id:2,name:"오브제 세라믹 컵",category:"생활소품",price:18500,desc:"손에 편안하게 감기는 작은 세라믹 컵",stock:18,tag:"NEW",symbol:"◒",tone:"#e8dfd1"},
  {id:3,name:"소프트 파우치",category:"패션잡화",price:12900,desc:"작은 소지품을 담기 좋은 데일리 파우치",stock:24,tag:"",symbol:"▱",tone:"#e8dfe0"},
  {id:4,name:"미니 데스크 램프",category:"생활소품",price:32900,desc:"책상 위에 은은한 빛을 더하는 조명",stock:9,tag:"NEW",symbol:"◉",tone:"#dce4d7"},
  {id:5,name:"컬러 메모 패드",category:"문구",price:4500,desc:"생각을 붙잡아두는 다섯 가지 색",stock:55,tag:"",symbol:"▤",tone:"#eee5d7"},
  {id:6,name:"데스크 오거나이저",category:"생활소품",price:21900,desc:"복잡한 책상 위를 정돈하는 작은 도구",stock:13,tag:"",symbol:"⌑",tone:"#dfe5e5"},
  {id:7,name:"코튼 에코백",category:"패션잡화",price:15800,desc:"가볍고 넉넉하게, 매일 드는 에코백",stock:27,tag:"",symbol:"◡",tone:"#e7e4dc"},
  {id:8,name:"우드 트레이",category:"생활소품",price:24000,desc:"자주 쓰는 물건을 담아두는 원목 트레이",stock:11,tag:"",symbol:"▱",tone:"#e9dfd1"}
];
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const money=n=>Number(n||0).toLocaleString("ko-KR")+"원";
const toast=m=>{const t=document.getElementById("toast");if(!t)return;t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2400)};
const escapeHtml=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let products=[], cart=read("object_cart",[]), orders=[], dataReady=false;

async function initializeProducts(){
  const snap=await getDocs(collection(db,PRODUCT_COLLECTION));
  if(snap.empty){
    await Promise.all(seedProducts.map(p=>setDoc(doc(db,PRODUCT_COLLECTION,String(p.id)),p)));
  }
}
function startLiveData(){
  onSnapshot(collection(db,PRODUCT_COLLECTION),snap=>{
    products=snap.docs.map(d=>({...d.data(),id:Number(d.id)})).sort((a,b)=>a.id-b.id);
    dataReady=true;
    if(document.body.dataset.page==="store"){renderStore();renderCart()}
    if(document.body.dataset.page==="admin")adminRender();
  },err=>{console.error(err);toast("상품 데이터를 불러오지 못했어요. Firestore 규칙을 확인해 주세요.")});
  onSnapshot(collection(db,ORDER_COLLECTION),snap=>{
    orders=snap.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
    if(document.body.dataset.page==="admin")adminRender();
  },err=>{console.error(err);toast("주문 데이터를 불러오지 못했어요.")});
}
function art(p){return p.image?'<img src="'+escapeHtml(p.image)+'" alt="'+escapeHtml(p.name)+'" onerror="this.style.display=\'none\'">':'<span class="art-placeholder">'+escapeHtml(p.symbol||"O")+'</span>'}
function productCard(p){return '<article class="product-card"><div class="product-image" style="background:'+escapeHtml(p.tone||"#f1f2ed")+'">'+art(p)+(p.tag?'<span class="product-tag">'+escapeHtml(p.tag)+'</span>':'')+'<button class="add-quick" data-add="'+p.id+'" aria-label="장바구니 담기">＋</button></div><div class="product-info"><h3>'+escapeHtml(p.name)+'</h3><p>'+escapeHtml(p.desc)+'</p><div class="product-price">'+money(p.price)+'</div></div></article>'}
function renderStore(){
  if(!document.getElementById("allProducts"))return;
  const category=document.querySelector(".category-tabs .active")?.dataset.category||"전체";
  const q=(document.getElementById("productSearch")?.value||"").toLowerCase();
  const sort=document.getElementById("sortSelect")?.value||"recommended";
  let list=products.filter(p=>(category==="전체"||p.category===category)&&(p.name+" "+p.desc).toLowerCase().includes(q));
  if(sort==="low")list.sort((a,b)=>a.price-b.price);
  if(sort==="high")list.sort((a,b)=>b.price-a.price);
  document.getElementById("allProducts").innerHTML=list.length?list.map(productCard).join(""):'<div class="empty-state">'+(dataReady?"검색 결과가 없습니다.":"상품을 불러오는 중이에요…")+'</div>';
  document.getElementById("newProducts").innerHTML=products.slice().reverse().slice(0,4).map(productCard).join("");
  document.getElementById("cartCount").textContent=cart.reduce((s,x)=>s+x.qty,0);
}
function renderCart(){
  const wrap=document.getElementById("cartItems");if(!wrap)return;
  const count=cart.reduce((s,x)=>s+x.qty,0),total=cart.reduce((s,x)=>s+x.qty*x.price,0);
  document.getElementById("cartCount").textContent=count;document.getElementById("drawerCount").textContent=count;document.getElementById("cartTotal").textContent=money(total);
  wrap.innerHTML=cart.length?cart.map(x=>'<div class="cart-row"><div class="cart-thumb">'+(x.image?'<img src="'+escapeHtml(x.image)+'" alt="" style="width:100%;height:100%;object-fit:cover">':escapeHtml(x.symbol||"O"))+'</div><div class="cart-row-info"><b>'+escapeHtml(x.name)+'</b><p>'+money(x.price)+'</p><div class="qty-controls"><button data-qty="'+x.id+'" data-delta="-1">−</button>'+x.qty+'<button data-qty="'+x.id+'" data-delta="1">＋</button><button data-remove="'+x.id+'" style="margin-left:auto;border:0">삭제</button></div></div></div>').join(""):'<div class="empty-state">장바구니가 비어 있어요.</div>';
}
function addCart(id){
  const p=products.find(x=>x.id===Number(id));if(!p)return;
  const found=cart.find(x=>x.id===p.id);if(found)found.qty++;else cart.push({...p,qty:1});
  write("object_cart",cart);renderCart();toast("장바구니에 담았어요.");
}
if(document.body.dataset.page==="store"){
  renderStore();renderCart();
  document.addEventListener("click",async e=>{
    const add=e.target.closest("[data-add]");if(add)addCart(add.dataset.add);
    if(e.target.closest("#cartOpen")){document.getElementById("cartDrawer").classList.add("show");document.getElementById("cartOverlay").classList.add("show")}
    if(e.target.closest("#cartClose")||e.target.id==="cartOverlay"){document.getElementById("cartDrawer").classList.remove("show");document.getElementById("cartOverlay").classList.remove("show")}
    const qty=e.target.closest("[data-qty]");if(qty){const item=cart.find(x=>x.id===Number(qty.dataset.qty));if(item){item.qty+=Number(qty.dataset.delta);if(item.qty<1)cart=cart.filter(x=>x.id!==item.id)}write("object_cart",cart);renderCart()}
    const rm=e.target.closest("[data-remove]");if(rm){cart=cart.filter(x=>x.id!==Number(rm.dataset.remove));write("object_cart",cart);renderCart()}
    const tab=e.target.closest("[data-category]");if(tab){document.querySelectorAll("[data-category]").forEach(x=>x.classList.remove("active"));tab.classList.add("active");renderStore()}
    if(e.target.closest("#checkoutBtn")){
      if(!cart.length)return toast("장바구니가 비어 있어요.");
      const order={items:cart.map(x=>({...x})),total:cart.reduce((s,x)=>s+x.price*x.qty,0),status:"주문 접수",date:new Date().toLocaleDateString("ko-KR"),createdAt:Date.now()};
      try{await addDoc(collection(db,ORDER_COLLECTION),order);cart=[];write("object_cart",cart);renderCart();document.getElementById("cartDrawer").classList.remove("show");document.getElementById("cartOverlay").classList.remove("show");toast("테스트 주문이 접수됐어요.")}
      catch(err){console.error(err);toast("주문 저장에 실패했어요. Firestore 규칙을 확인해 주세요.")}
    }
  });
  document.getElementById("productSearch").addEventListener("input",renderStore);
  document.getElementById("sortSelect").addEventListener("change",renderStore);
}

// 관리자 화면
let view="dashboard";
function adminNav(){document.querySelectorAll("[data-view]").forEach(a=>{a.classList.toggle("selected",a.dataset.view===view);a.onclick=e=>{e.preventDefault();view=a.dataset.view;adminRender()}})}
function orderTable(list){
  return list.length?'<table class="admin-table"><thead><tr><th>주문번호</th><th>주문일</th><th>상품 수</th><th>주문 금액</th><th>상태</th><th>관리</th></tr></thead><tbody>'+list.map(o=>'<tr><td><b>'+escapeHtml(o.id)+'</b></td><td>'+escapeHtml(o.date||"")+'</td><td>'+(o.items||[]).reduce((s,x)=>s+x.qty,0)+'개</td><td>'+money(o.total)+'</td><td><span class="status '+(o.status==="주문 접수"?"pending":"")+'">'+escapeHtml(o.status)+'</span></td><td><button class="small-btn" data-order="'+escapeHtml(o.id)+'">상태 변경</button></td></tr>').join("")+'</tbody></table>':'<div class="empty-state">아직 접수된 주문이 없습니다.</div>';
}
function adminRender(){
  if(!document.getElementById("adminContent"))return;
  adminNav();
  const title={dashboard:"대시보드",products:"상품 관리",orders:"주문 관리",store:"스토어 설정"};
  document.getElementById("adminTitle").textContent=title[view];
  const el=document.getElementById("adminContent");
  if(view==="dashboard"){
    const revenue=orders.reduce((s,o)=>s+Number(o.total||0),0);
    el.innerHTML='<div class="stat-grid"><div class="stat-card"><span>누적 주문</span><strong>'+orders.length+'건</strong><small>전체 테스트 주문</small></div><div class="stat-card"><span>누적 주문 금액</span><strong>'+money(revenue)+'</strong><small>실제 결제 금액 아님</small></div><div class="stat-card"><span>등록 상품</span><strong>'+products.length+'개</strong><small>판매 상품 전체</small></div><div class="stat-card"><span>재고 부족</span><strong>'+products.filter(p=>p.stock<10).length+'개</strong><small>재고 10개 미만</small></div></div><div class="panel"><div class="panel-head"><h3>최근 주문</h3><a href="#orders" class="text-link" id="goOrders">전체 보기 ↗</a></div>'+orderTable(orders.slice(0,5))+'</div>';
    document.getElementById("goOrders").onclick=e=>{e.preventDefault();view="orders";adminRender()};
  }else if(view==="products"){
    el.innerHTML='<div class="panel"><div class="table-toolbar"><div><b>상품 목록</b><p style="color:#999;font-size:10px;margin:6px 0 0">총 '+products.length+'개의 상품이 등록되어 있습니다.</p></div><button class="primary-btn" id="addProduct">＋ 상품 등록</button></div><table class="admin-table"><thead><tr><th>상품</th><th>카테고리</th><th>가격</th><th>재고</th><th>관리</th></tr></thead><tbody>'+products.map(p=>'<tr><td><div class="product-cell"><div class="mini-thumb">'+(p.image?'<img src="'+escapeHtml(p.image)+'" style="width:100%;height:100%;object-fit:cover">':escapeHtml(p.symbol||"O"))+'</div><b>'+escapeHtml(p.name)+'</b></div></td><td>'+escapeHtml(p.category)+'</td><td>'+money(p.price)+'</td><td>'+(p.stock<10?'<span style="color:#b77b58">'+p.stock+'개</span>':p.stock+'개')+'</td><td><div class="table-actions"><button class="small-btn" data-edit="'+p.id+'">수정</button><button class="small-btn danger" data-delete="'+p.id+'">삭제</button></div></td></tr>').join("")+'</tbody></table></div>';
    document.getElementById("addProduct").onclick=()=>openProduct();
  }else if(view==="orders"){
    el.innerHTML='<div class="panel"><div class="table-toolbar"><div><b>주문 내역</b><p style="color:#999;font-size:10px;margin:6px 0 0">쇼핑몰에서 발생한 테스트 주문입니다.</p></div><span>'+orders.length+' ORDERS</span></div>'+orderTable(orders)+'</div>';
  }else{
    el.innerHTML='<div class="panel"><div class="panel-head"><h3>기본 정보</h3><span>STORE PROFILE</span></div><div class="setting-row"><div><b>스토어 이름</b><small>쇼핑몰에 표시되는 이름</small></div><strong>OBJECT</strong></div><div class="setting-row"><div><b>스토어 주소</b><small>현재 GitHub Pages 프로젝트</small></div><strong>cnstkal.github.io/Shoppingmall-test</strong></div><div class="setting-row"><div><b>운영 상태</b><small>스토어 공개 여부</small></div><span class="status">운영 중</span></div><div class="setting-row"><div><b>데이터 저장</b><small>Firebase Firestore 실시간 공유</small></div><span class="status">연결 시도 중</span></div><div class="setting-row"><div><b>이미지 저장</b><small>Cloudinary · '+CLOUDINARY_CLOUD+'</small></div><span class="status">업로드 연동</span></div><p style="font-size:11px;color:#999;line-height:1.8;margin-top:20px">테스트용으로 로그인과 결제를 생략했습니다. 관리자 주소를 아는 누구나 상품과 주문 데이터를 변경할 수 있습니다.</p></div>';
  }
}
function openProduct(id){
  const p=products.find(x=>x.id===Number(id));
  document.getElementById("productForm").reset();
  document.getElementById("editId").value=p?.id||"";
  document.getElementById("modalTitle").textContent=p?"상품 수정":"새 상품 등록";
  if(p){document.getElementById("pName").value=p.name;document.getElementById("pPrice").value=p.price;document.getElementById("pCategory").value=p.category;document.getElementById("pDesc").value=p.desc;document.getElementById("pImage").value=p.image||"";document.getElementById("pStock").value=p.stock}
  document.getElementById("productModal").classList.add("show");
}
function closeModal(){document.getElementById("productModal").classList.remove("show")}
async function uploadImage(file){
  const body=new FormData();body.append("file",file);body.append("upload_preset",CLOUDINARY_PRESET);
  const response=await fetch("https://api.cloudinary.com/v1_1/"+CLOUDINARY_CLOUD+"/image/upload",{method:"POST",body});
  const result=await response.json();
  if(!response.ok)throw new Error(result.error?.message||"Cloudinary 업로드 실패");
  return result.secure_url;
}
if(document.body.dataset.page==="admin"){
  adminRender();
  document.getElementById("modalClose").onclick=closeModal;
  document.getElementById("cancelModal").onclick=closeModal;
  document.getElementById("productModal").addEventListener("click",e=>{if(e.target.id==="productModal")closeModal()});
  document.getElementById("productForm").onsubmit=async e=>{
    e.preventDefault();
    const submit=e.submitter; if(submit){submit.disabled=true;submit.textContent="저장 중…"}
    try{
      let image=document.getElementById("pImage").value.trim();
      const file=document.getElementById("pImageFile").files[0];
      if(file){toast("이미지를 업로드하고 있어요…");image=await uploadImage(file)}
      const oldId=document.getElementById("editId").value;
      const id=oldId?Number(oldId):Date.now();
      const p={id,name:document.getElementById("pName").value.trim(),price:Number(document.getElementById("pPrice").value),category:document.getElementById("pCategory").value,desc:document.getElementById("pDesc").value.trim(),stock:Number(document.getElementById("pStock").value),image,symbol:"✳",tone:"#e7e9df",tag:""};
      await setDoc(doc(db,PRODUCT_COLLECTION,String(id)),p);
      closeModal();toast("상품 정보가 저장됐어요.");
    }catch(err){console.error(err);toast("저장 실패: "+(err.message||"설정을 확인해 주세요."))}
    finally{if(submit){submit.disabled=false;submit.textContent="상품 저장 ↗"}}
  };
  document.addEventListener("click",async e=>{
    const edit=e.target.closest("[data-edit]");if(edit)openProduct(edit.dataset.edit);
    const del=e.target.closest("[data-delete]");if(del&&confirm("이 상품을 삭제할까요?")){try{await deleteDoc(doc(db,PRODUCT_COLLECTION,String(del.dataset.delete)));toast("상품을 삭제했어요.")}catch(err){console.error(err);toast("삭제에 실패했어요.")}}
    const order=e.target.closest("[data-order]");if(order){const o=orders.find(x=>x.id===order.dataset.order);if(!o)return;const states=["주문 접수","상품 준비 중","배송 중","배송 완료"];const next=states[(states.indexOf(o.status)+1)%states.length];try{await updateDoc(doc(db,ORDER_COLLECTION,o.id),{status:next});toast("주문 상태를 변경했어요.")}catch(err){console.error(err);toast("상태 변경에 실패했어요.")}}
  });
}

if(document.getElementById("menuToggle"))document.getElementById("menuToggle").onclick=()=>{const nav=document.querySelector(".main-nav");if(!nav)return;nav.style.display=nav.style.display==="flex"?"none":"flex";nav.style.position="absolute";nav.style.top="65px";nav.style.left="0";nav.style.right="0";nav.style.padding="22px 7%";nav.style.background="#fff";nav.style.borderBottom="1px solid #eee";nav.style.zIndex="20"};
if(document.getElementById("searchToggle"))document.getElementById("searchToggle").onclick=()=>{document.getElementById("productSearch")?.focus();document.getElementById("shop")?.scrollIntoView({behavior:"smooth"})};

initializeProducts().then(startLiveData).catch(err=>{console.error(err);toast("Firebase 연결 실패. 프로젝트 설정과 Firestore를 확인해 주세요.")});
