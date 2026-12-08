import { db } from "./firebase.js";
import { collection, doc, getDoc, getDocs, addDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),won=n=>Number(n||0).toLocaleString("ko-KR")+"원";
const params=new URLSearchParams(location.search),id=params.get("id");
const localGet=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},localSet=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
async function init(){
 const root=$("#productDetail");if(!id){root.textContent="상품 정보가 없습니다.";return}
 try{
  const snap=await getDoc(doc(db,"shoppingmall_products",String(id)));if(!snap.exists()){root.textContent="상품을 찾을 수 없습니다.";return}
  const p={...snap.data(),id:snap.id};document.title=p.name+" · OBJECT CAPSULE CLUB";$("#detailCategory").textContent=p.category||"GOODS";
  const options=(p.options||[]).map((o,i)=>'<label>'+esc(o.name)+'<select data-opt="'+i+'">'+(o.values||[]).map(v=>'<option>'+esc(v)+'</option>').join("")+'</select></label>').join("");
  const wish=localGet("object_wishlist",[]).includes(String(id));
  root.innerHTML='<div class="product-detail-image" style="background:'+esc(p.tone||"#fff1f6")+'">'+(p.image?'<img src="'+esc(p.image)+'" alt="'+esc(p.name)+'">':'<svg viewBox="0 0 300 300" aria-hidden="true"><rect x="45" y="45" width="210" height="210" rx="28" fill="#f5dce7"/><circle cx="150" cy="130" r="52" fill="none" stroke="#d17b9e" stroke-width="5"/><path d="M110 190h80" stroke="#d17b9e" stroke-width="5" stroke-linecap="round"/></svg>')+'</div><section class="product-detail-info"><p class="eyebrow">OBJECT GOODS / '+esc(p.category||"GOODS")+'</p><h1>'+esc(p.name)+'</h1><strong class="product-detail-price">'+won(p.price)+'</strong><p class="product-detail-desc">'+esc(p.desc||"")+'</p><p class="product-detail-stock">'+(Number(p.stock)>0?"재고 "+Number(p.stock)+"개":"품절")+'</p>'+options+'<label>수량<input id="detailQuantity" type="number" min="1" max="'+Math.max(1,Number(p.stock)||1)+'" value="1"></label><div class="product-detail-actions"><button id="detailAddToCart" class="dark-button" '+(Number(p.stock)<=0?"disabled":"")+'>장바구니 담기</button><button id="detailWish" class="light-button">'+(wish?"찜 해제":"찜하기")+'</button></div><div class="product-detail-notes"><p>상품 유형: '+esc(({normal:"일반 상품",preorder:"예약 판매",random:"랜덤 상품",bundle:"세트 상품",group:"공동구매"}[p.type]||"일반 상품"))+'</p><p>배송 및 상세 문의는 고객센터를 이용해 주세요.</p></div></section>';
  $("#detailAddToCart").onclick=()=>{const qty=Math.max(1,Math.min(Number($("#detailQuantity").value)||1,Number(p.stock)||1)),optionText=[...root.querySelectorAll("[data-opt]")].map(s=>(p.options[Number(s.dataset.opt)].name)+":"+s.value).join(" / ")||"기본",cart=localGet("object_cart",[]),key=String(p.id)+"_"+optionText,old=cart.find(x=>x.cartKey===key);if(old)old.qty+=qty;else cart.push({...p,qty,optionText,cartKey:key});localSet("object_cart",cart);alert("장바구니에 담았어요.");};
  $("#detailWish").onclick=()=>{let list=localGet("object_wishlist",[]);list.includes(String(id))?list=list.filter(x=>x!==String(id)):list.push(String(id));localSet("object_wishlist",list);$("#detailWish").textContent=list.includes(String(id))?"찜 해제":"찜하기"};
  const rs=await getDocs(collection(db,"shoppingmall_reviews"));const reviews=rs.docs.map(d=>d.data()).filter(x=>String(x.productId)===String(id)&&x.type==="review");
  const section=document.createElement("section");section.className="product-detail-reviews";section.innerHTML='<h2>구매 후기</h2>'+(reviews.length?reviews.map(r=>'<article><b>'+esc(r.name||"구매자")+' · '+esc(r.rating||5)+'점</b><p>'+esc(r.text)+'</p></article>').join(""):'<p>등록된 후기가 없습니다.</p>');root.appendChild(section);
 }catch(e){console.error(e);root.textContent="상품 정보를 불러오지 못했습니다."}
}
init();
