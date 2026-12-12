import { ask } from "./dlg.js";
import { db, auth } from "./firebase.js";
import { cachedTier, shipFee, prizeVal, loadSpent } from "./tier.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const root=document.querySelector("#cartPage");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const won=n=>Number(n||0).toLocaleString("ko-KR")+"원";
const load=()=>{try{return JSON.parse(localStorage.getItem("object_cart"))||[]}catch{return []}};
let cart=load().map(x=>({...x,cartKey:x.cartKey||String(x.id)+"_기본",qty:Number(x.qty)||1})),products=[];
const save=()=>localStorage.setItem("object_cart",JSON.stringify(cart));
const isOn=x=>x.selected!==false;const closed=x=>x.type==="limited"&&x.saleOpenAt&&Date.now()<new Date(x.saleOpenAt).getTime();
const stockOf=x=>{if(x.kind==="gachaPrize")return x.qty;const p=products.find(p=>String(p.id)===String(x.id));if(!p)return Infinity;return Number(p.variantStock?.[x.variantKey]??p.stock??0)};
const limitOf=x=>{const p=products.find(p=>String(p.id)===String(x.id));return Number(p?.limit||0)};
const productQty=id=>cart.filter(x=>String(x.id)===String(id)&&x.kind!=="gachaPrize").reduce((n,x)=>n+Number(x.qty||0),0);
function render(){
  if(!cart.length){root.innerHTML='<div class="ct-empty"><p>장바구니가 비어 있어요.</p><a class="dark-button" href="./">쇼핑하러 가기</a></div>';return}
  const on=cart.filter(isOn),sum=on.reduce((s,x)=>s+Number(x.price||0)*x.qty,0),tr=cachedTier(),ship=shipFee(sum,tr,prizeVal(on)),count=on.length;
  root.innerHTML='<div class="ct-all"><label><input type="checkbox" data-all'+(count===cart.length?" checked":"")+'>전체 ('+count+'/'+cart.length+')</label><button type="button" data-delete>선택 삭제</button></div>'+
  cart.map((x,i)=>{const left=stockOf(x),origin=Number(x.originalPrice)||0,price=Number(x.price)||0,prize=x.kind==="gachaPrize";return '<article data-i="'+i+'"><div class="ct-main"><div class="ct-thumb" style="background:'+esc(x.tone||"#f4f5fa")+'">'+(x.image?'<img src="'+esc(x.image)+'" alt="">':'')+'<input type="checkbox" data-check aria-label="선택"'+(isOn(x)?" checked":"")+'></div><div><p>'+esc(x.name)+'</p>'+(x.optionText&&x.optionText!=="기본"?'<small>'+esc(x.optionText)+'</small>':'')+'</div><button type="button" data-remove aria-label="삭제">✕</button></div><div class="ct-line"><div class="ct-qty"><button type="button" data-delta="-1" aria-label="수량 줄이기"'+(prize||x.qty<=1?" disabled":"")+'>−</button><span>'+x.qty+'</span><button type="button" data-delta="1" aria-label="수량 늘리기"'+(prize||(limitOf(x)>0&&productQty(x.id)>=limitOf(x))?" disabled":"")+'>+</button></div><div class="ct-price">'+(origin>price&&price>0?'<del>'+won(origin*x.qty)+'</del><em>'+Math.round((1-price/origin)*100)+'%</em>':'')+'<b>'+won(price*x.qty)+'</b></div></div>'+(!prize&&limitOf(x)>0&&productQty(x.id)>limitOf(x)?'<p class="ct-warn">1인 구매 제한은 '+limitOf(x)+'개예요. 수량을 조정해 주세요.</p>':!prize&&left<=0?'<p class="ct-warn">품절된 상품이에요.</p>':!prize&&left<=10?'<p class="ct-warn">품절 임박! '+left+'개 남았어요</p>':'')+'</article>'}).join("")+
  '<div class="ct-bar"><div class="ct-sum"><span>'+(!count?"상품을 선택해 주세요":ship?"배송비 "+won(ship)+" · "+won(tr.free-sum)+" 더 담으면 무료":"무료배송")+(tr.name!=="일반"?" · "+tr.name+" 혜택":"")+'</span><b>총 '+won(sum+ship)+'</b></div><progress max="50000" value="'+Math.min(sum,50000)+'"></progress><button type="button" class="dark-button" data-buy'+(count?"":" disabled")+'>구매하기 ('+count+'건)</button></div>';
}
root.addEventListener("click",async e=>{
  const b=e.target.closest("button");if(!b)return;
  const i=Number(b.closest("article")?.dataset.i);
  if(b.dataset.delta){const next=cart[i].qty+Number(b.dataset.delta),limit=limitOf(cart[i]);if(Number(b.dataset.delta)>0&&limit>0&&productQty(cart[i].id)+1>limit)return alert("이 상품은 1인 최대 "+limit+"개까지 구매할 수 있어요.");cart[i].qty=next;}
  else if("remove" in b.dataset)cart.splice(i,1);
  else if("delete" in b.dataset){if(!cart.some(isOn)||!await ask("선택한 상품을 삭제할까요?"))return;cart=cart.filter(x=>!isOn(x))}
  else if("buy" in b.dataset){if(cart.some(x=>isOn(x)&&closed(x)))return alert("한정수량 상품은 오픈 시간 이후에 구매할 수 있어요.");if(cart.some(x=>isOn(x)&&x.kind!=="gachaPrize"&&x.qty>stockOf(x)))return alert("재고보다 많이 담긴 상품이 있어요. 수량을 확인해 주세요.");save();location.href="checkout.html";return}
  save();render();
});
root.addEventListener("change",e=>{
  if("all" in e.target.dataset)cart.forEach(x=>x.selected=e.target.checked);
  else if("check" in e.target.dataset)cart[Number(e.target.closest("article").dataset.i)].selected=e.target.checked;
  save();render();
});
addEventListener("pageshow",e=>{if(e.persisted){cart=load();render()}});
render();
getDocs(collection(db,"shoppingmall_products")).then(s=>{products=s.docs.map(d=>({...d.data(),id:d.id}));render()}).catch(console.error);
loadSpent().then(()=>{try{render()}catch{}}).catch(()=>{});
