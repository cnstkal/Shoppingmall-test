import {bumpWish} from "./wishcount.js";
function thumbUrl(u,w){u=String(u||"");return u.includes("res.cloudinary.com/")&&u.includes("/image/upload/")?u.replace("/image/upload/","/image/upload/f_auto,q_auto:good,c_limit,w_"+w+"/"):u}
import{db}from"./firebase.js";import{collection,onSnapshot,getDocs}from"https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
if(document.querySelector("#catRoot")){
const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),money=n=>Number(n||0).toLocaleString("ko-KR")+"원";
const rd=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const P=new URLSearchParams(location.search),type=P.get("type"),cat=P.get("cat")||"",q=(P.get("q")||"").trim().toLowerCase(),isList=P.has("type")||P.has("q");
const GROUPS=[{key:"normal",name:"일반 상품"},{key:"kuji",name:"쿠지"}];
const today=()=>new Date().toISOString().slice(0,10);
let gachaProductIds=new Set();
const grp=p=>gachaProductIds.has(String(p.id))||String(p.category||"").includes("가챠")||String(p.type||"").toLowerCase()==="gacha"?"gacha":String(p.category||"").includes("쿠지")||String(p.type||"").toLowerCase()==="kuji"?"kuji":"normal";
const sub=p=>grp(p)==="normal"?(p.genre||p.category||"기타"):(p.genre||p.theme||"");
const price=p=>{const s=Number(p.salePrice||0);return s>0&&s<Number(p.price)?s:Number(p.price||0)};
const url=(t,c)=>"categories.html?type="+t+(c?"&cat="+encodeURIComponent(c):"");
let reviewCounts={};const loadReviews=()=>getDocs(collection(db,"shoppingmall_reviews")).then(snap=>{const m={};snap.docs.forEach(d=>{const r=d.data();if(r.type==="review"&&r.productId!=null)m[String(r.productId)]=(m[String(r.productId)]||0)+1});reviewCounts=m;if(live.length){isList?renderList():renderBrowse()}}).catch(e=>console.warn("review count sync",e));setTimeout(loadReviews,1500);
const discountOf=p=>{const base=Number(p.price)||0;return base>0?(base-price(p))/base:0};
const SORT={popular:(a,b)=>Number(b.sold||0)-Number(a.sold||0),sales:(a,b)=>Number(b.sold||0)-Number(a.sold||0),reviews:(a,b)=>(reviewCounts[String(b.id)]||0)-(reviewCounts[String(a.id)]||0),discount:(a,b)=>discountOf(b)-discountOf(a),new:(a,b)=>Number(b.createdAt||b.id||0)-Number(a.createdAt||a.id||0),low:(a,b)=>price(a)-price(b),high:(a,b)=>price(b)-price(a)};
let live=[],shown=[],sel=sessionStorage.getItem("cat_sel")||"normal",brand="",productKind="",sort="popular",wl=rd("object_wishlist",[]).map(String);
const cc=rd("object_cart",[]).reduce((s,x)=>s+Number(x.qty||0),0);if(cc){$("#catCartCount").hidden=false;$("#catCartCount").textContent=cc}
$("#browseView").hidden=isList;$("#listView").hidden=!isList;
$("#catBack").onclick=()=>isList?(history.length>1?history.back():location.href="categories.html"):(location.href="./");
$("#catSearch").onclick=()=>document.querySelector("#siteSearchBtn")?.click();
$("#catTitle").onclick=()=>{if($("#catCaret").hidden)return;const open=$("#catDrop").hidden;$("#catDrop").hidden=!open;$("#catTitle").classList.toggle("open",open)};
$("#fBrand").onchange=e=>{brand=e.target.value;drawGrid()};
$("#fProduct").onchange=e=>{productKind=e.target.value;drawGrid()};
$("#fSort").onchange=e=>{sort=e.target.value;drawGrid()};
function renderBrowse(){
 $("#catLeft").innerHTML=GROUPS.map(g=>'<button type="button" data-g="'+g.key+'" class="'+(g.key===sel?"on":"")+'">'+g.name+'</button>').join("");
 const items=live.filter(p=>grp(p)===sel),collator=new Intl.Collator("ko-KR",{numeric:true,sensitivity:"base"}),subs=[...new Set(items.map(sub).filter(Boolean))].sort((a,b)=>collator.compare(a,b)),g=GROUPS.find(x=>x.key===sel),thumb=items.find(p=>p.image)?.image;
 $("#catRight").innerHTML='<a class="cat-group-head" href="'+url(sel)+'"><span class="cat-thumb">'+(thumb?'<img src="'+esc(thumb)+'" alt="">':'')+'</span>'+g.name+' ›</a><div class="cat-sub"><a href="'+url(sel)+'">전체</a>'+subs.map(s=>'<a href="'+url(sel,s)+'">'+esc(s)+'</a>').join("")+'</div>';
}
function renderList(){
 const t=type||"normal",special=type==="wish"||!!q;
 const base=live.filter(p=>type==="wish"?wl.includes(String(p.id)):q?([p.name,p.desc,p.brand,p.category,p.genre,p.theme,p.type].some(v=>String(v||"").toLowerCase().includes(q))):grp(p)===t);
 const subs=special?[]:[...new Set(base.map(sub).filter(Boolean))],cur=subs.includes(cat)?cat:"",gname=(GROUPS.find(g=>g.key===t)||GROUPS[0]).name;
 $("#catTitleText").textContent=q?"검색 결과":type==="wish"?"찜한 상품":gname;
 $("#catCaret").hidden=!subs.length;$("#catTabs").hidden=!subs.length;
 const collator=new Intl.Collator("ko-KR",{numeric:true,sensitivity:"base"}),links=[["","전체"],...subs.slice().sort((a,b)=>collator.compare(a,b)).map(s=>[s,s])],html=links.map(([v,l])=>'<a class="'+(v===cur?"on":"")+'" href="'+url(t,v)+'">'+esc(l)+'</a>').join("");
 $("#catTabs").innerHTML=html;$("#catDrop").innerHTML=html;$("#catTabs .on")?.scrollIntoView({inline:"center",block:"nearest"});
 const kinds=[...new Set(base.map(p=>p.category).filter(Boolean))].sort((a,b)=>collator.compare(a,b)),brands=[...new Set(base.map(p=>p.brand).filter(Boolean))].sort((a,b)=>collator.compare(a,b));
 $("#fProduct").hidden=!kinds.length;$("#fProduct").innerHTML='<option value="">전체 상품</option>'+kinds.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join("");$("#fProduct").value=productKind;
 $("#fBrand").hidden=!brands.length;$("#fBrand").innerHTML='<option value="">브랜드</option>'+brands.map(b=>'<option value="'+esc(b)+'">'+esc(b)+'</option>').join("");$("#fBrand").value=brand;
 drawGrid(base.filter(p=>(!cur||sub(p)===cur)&&(!productKind||p.category===productKind)));
}
function drawGrid(items){
 if(items)shown=items;
 const list=shown.filter(p=>(!brand||p.brand===brand)&&(!productKind||p.category===productKind)).sort(SORT[sort]);
 $("#catCount").textContent="총 "+list.length+"개";
 $("#catGrid").innerHTML=list.length?list.map(card).join(""):'<p class="empty-state">'+(type==="wish"?"찜한 상품이 없어요.":q?"검색 결과가 없어요.":"등록된 상품이 없습니다.")+'</p>';
}
function card(p){
 const pr=price(p),off=pr<Number(p.price)?Math.round((1-pr/Number(p.price))*100):0,g=grp(p),n=Number(p.stock??0),href="product.html?id="+encodeURIComponent(p.id),isNewP=!!p.createdAt&&Date.now()-Number(p.createdAt)<86400000;
 const hotSold=Number(p.sold||0),hot=hotSold>=5&&hotSold/(hotSold+Math.max(0,Number(p.stock)||0))>=.7;
 return'<article class="cg-card"><a href="'+href+'"><div class="cg-img">'+(p.image?'<img loading="lazy" decoding="async" src="'+esc(thumbUrl(p.image,900))+'" alt="'+esc(p.name)+'" loading="lazy">':'')+(g==="normal"&&n<=0?'<em class="cg-sold">SOLD OUT</em>':'')+(hot?'<span class="cg-hot" style="position:absolute;top:8px;left:8px;background:#e53935;color:#fff;font-size:12px;font-weight:800;padding:3px 8px;border-radius:6px;z-index:2">HOT</span>':'')+(off?'<span class="cg-sale" style="position:absolute;top:'+(hot?36:8)+'px;left:8px;background:#2478e5;color:#fff;font-size:12px;font-weight:800;padding:3px 8px;border-radius:6px;z-index:2">SALE</span>':'')+(isNewP?'<span class="cg-new" style="position:absolute;top:8px;right:8px;z-index:2;background:#facc15;color:#111;font-size:12px;font-weight:800;padding:3px 8px;border-radius:6px">NEW</span>':'')+'</div><h3>'+esc(p.name)+'</h3>'+(off?'<del>'+money(p.price)+'</del>':'')+'<div class="cg-price">'+(off?'<b class="cg-off">'+off+'%</b> ':'')+money(pr)+'</div>'+(g==="normal"&&n>0&&n<=5?'<span class="cg-tag">SOLD OUT 임박 · '+n+'개</span>':'')+'</a><button type="button" class="cg-wish'+(wl.includes(String(p.id))?" on":"")+'" data-wish="'+esc(p.id)+'" aria-label="찜"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M20.5 8.8c0 5.1-8.5 11-8.5 11s-8.5-5.9-8.5-11A4.5 4.5 0 0 1 12 6.2a4.5 4.5 0 0 1 8.5 2.6Z"/></svg></button></article>';
}
document.addEventListener("click",e=>{
 const w=e.target.closest("[data-wish]");if(w){const id=w.dataset.wish;const on0=wl.includes(id);wl=on0?wl.filter(x=>x!==id):[...wl,id];bumpWish(id,on0?-1:1);localStorage.setItem("object_wishlist",JSON.stringify(wl));w.classList.toggle("on");if(type==="wish")renderList()}
 const g=e.target.closest("[data-g]");if(g){sel=g.dataset.g;sessionStorage.setItem("cat_sel",sel);renderBrowse()}
});
onSnapshot(collection(db,"shoppingmall_gacha_config"),snap=>{gachaProductIds=new Set(snap.docs.map(d=>String(d.id)));if(live.length){isList?renderList():renderBrowse()}},e=>console.warn("gacha catalog sync",e));
try{const c=JSON.parse(localStorage.getItem("cat_products_cache")||"null");if(Array.isArray(c)&&c.length){live=c;Promise.resolve().then(()=>isList?renderList():renderBrowse())}}catch{}
onSnapshot(collection(db,"shoppingmall_products"),snap=>{live=snap.docs.map(d=>({...d.data(),id:d.id})).filter(p=>grp(p)!=="gacha").filter(p=>grp(p)!=="normal"||!p.endDate||p.endDate>=today());try{localStorage.setItem("cat_products_cache",JSON.stringify(live))}catch{}isList?renderList():renderBrowse()},e=>{console.error(e);($("#catGrid")||$("#catRight")).innerHTML='<p class="empty-state">상품을 불러오지 못했습니다.</p>'});
}

if(document.querySelector("#campaignProducts")){
const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),won=n=>Number(n||0).toLocaleString("ko-KR")+"원";
let products=[],type=new URLSearchParams(location.search).get("type")||"new",filter="";
function price(p){return Number(p.salePrice)>0&&Number(p.salePrice)<Number(p.price)?Number(p.salePrice):Number(p.price)}
function render(){const list=products.filter(p=>{if(type==="new")return p.tag==="NEW"||p.createdAt>Date.now()-30*86400000;if(type==="popular")return Number(p.sold||0)>0;if(type==="sale")return price(p)<Number(p.price);if(type==="brand")return !filter||p.brand===filter;if(type==="theme")return !filter||p.theme===filter;return true}).sort((a,b)=>type==="popular"?Number(b.sold||0)-Number(a.sold||0):Number(b.createdAt||b.id||0)-Number(a.createdAt||a.id||0));$("#campaignTitle").textContent=({new:"신상품",popular:"인기 상품",sale:"할인 상품",brand:"브랜드별 상품",theme:"테마별 상품"})[type]||"기획전";document.querySelectorAll("[data-type]").forEach(b=>b.classList.toggle("active",b.dataset.type===type));const values=[...new Set(products.map(p=>type==="brand"?p.brand:type==="theme"?p.theme:null).filter(Boolean))];$("#campaignFilters").innerHTML=values.length?'<select id="campaignFilter"><option value="">전체</option>'+values.map(v=>'<option '+(v===filter?"selected":"")+'>'+esc(v)+'</option>').join("")+'</select>':"";$("#campaignProducts").innerHTML=list.length?list.map(p=>'<a class="product-card" href="product.html?id='+encodeURIComponent(p.id)+'"><div class="product-image">'+(p.image?'<img loading="lazy" decoding="async" src="'+esc(thumbUrl(p.image,900))+'" alt="'+esc(p.name)+'">':'<span class="art-placeholder">OBJECT</span>')+'</div><div class="product-info"><h3>'+esc(p.name)+'</h3><p>'+esc(p.brand||p.category||"")+'</p><div class="product-price">'+(price(p)<Number(p.price)?'<del>'+won(p.price)+'</del> ':'')+won(price(p))+'</div></div></a>').join(""):'<p class="empty-state">해당 상품이 아직 없어.</p>';$("#campaignFilter")?.addEventListener("change",e=>{filter=e.target.value;render()})}
document.querySelectorAll("[data-type]").forEach(b=>b.onclick=()=>{type=b.dataset.type;filter="";history.replaceState(null,"","?type="+type);render()});getDocs(collection(db,"shoppingmall_products")).then(s=>{products=s.docs.map(d=>({id:d.id,...d.data()}));render()}).catch(()=>$("#campaignProducts").textContent="상품을 불러오지 못했어.");
}

/* 찜 페이지 전용 렌더러 */
if(document.querySelector("#catalogProducts")&&new URLSearchParams(location.search).get("type")==="wish"){
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),won=n=>Number(n||0).toLocaleString("ko-KR")+"원",rd=k=>{try{return JSON.parse(localStorage.getItem(k))||[]}catch{return[]}};
const heart=on=>'<svg viewBox="0 0 24 24" fill="'+(on?"currentColor":"none")+'" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 21s-8-5.2-8-11a4.6 4.6 0 018-3 4.6 4.6 0 018 3c0 5.8-8 11-8 11z"/></svg>';
const ph='<span class="ws-ph"><svg viewBox="0 0 160 160"><rect x="18" y="18" width="124" height="124" rx="22" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="80" cy="68" r="25" fill="none" stroke="currentColor" stroke-width="3"/></svg></span>';
const cartN=rd("object_cart").reduce((s,x)=>s+Number(x.qty||1),0);
document.querySelector(".site-header")?.remove();
document.querySelector("main").innerHTML='<header class="ws-head"><div class="ws-title"><button class="on" data-src="object_wishlist">좋아요</button><i></i><button data-src="object_recent">최근 본</button></div><div class="ws-ico"><button id="wsSearch" aria-label="검색"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg></button><a href="cart.html" aria-label="장바구니"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 016 0v2"/></svg>'+(cartN?'<b>'+cartN+'</b>':'')+'</a></div></header><nav class="ws-tabs"><button id="wsCount">상품 0</button></nav><div class="ws-filter"><label class="ws-sw"><input type="checkbox" id="wsSale"><span></span>세일 중</label><label class="ws-sw"><input type="checkbox" id="wsOn"><span></span>판매 중 상품만 보기</label><select id="wsSort"><option value="added">담은순</option><option value="low">낮은 가격순</option><option value="high">높은 가격순</option></select></div><div class="ws-grid" id="catalogProducts"></div>';
const $=s=>document.querySelector(s),price=p=>Number(p.salePrice)>0&&Number(p.salePrice)<Number(p.price)?Number(p.salePrice):Number(p.price);
let all=[],src="object_wishlist";
const card=(p,wl)=>{const pr=price(p),base=Number(p.price),off=pr<base?Math.round((1-pr/base)*100):0,n=Number(p.stock??0),u="product.html?id="+encodeURIComponent(p.id);
return'<article class="ws-card"><div class="ws-top"><a href="'+u+'"><div class="ws-img">'+(p.image?'<img loading="lazy" decoding="async" src="'+esc(thumbUrl(p.image,900))+'" alt="">':ph)+(off?'<em>SALE</em>':'')+'</div></a><button class="ws-heart" data-id="'+esc(p.id)+'" aria-label="찜">'+heart(wl.includes(String(p.id)))+'</button></div><a class="ws-info" href="'+u+'"><small>'+esc(p.brand||"OBJECT")+'</small><h3>'+esc(p.name)+'</h3><div class="ws-price">'+(off?'<del>'+won(base)+'</del>':'')+'<b>'+(off?'<span>'+off+'%</span>':'')+won(pr)+'</b></div>'+(n<=0?'<i class="ws-tag out">품절</i>':n<=5?'<i class="ws-tag low">품절 임박 · '+n+'개 남음</i>':'')+'</a></article>'};
function render(){
const wl=rd("object_wishlist").map(String),today=new Date().toISOString().slice(0,10);
let l=rd(src).map(String).map(id=>all.find(p=>String(p.id)===id)).filter(p=>p&&(!p.endDate||p.endDate>=today));
if(src==="object_wishlist")l.reverse();
$("#wsCount").innerHTML="상품 <em>"+l.length+"</em>";
if($("#wsSale").checked)l=l.filter(p=>price(p)<Number(p.price));
if($("#wsOn").checked)l=l.filter(p=>Number(p.stock)>0);
const s=$("#wsSort").value;if(s==="low")l.sort((a,b)=>price(a)-price(b));if(s==="high")l.sort((a,b)=>price(b)-price(a));
$("#catalogProducts").innerHTML=l.length?l.map(p=>card(p,wl)).join(""):'<p class="empty-state" style="grid-column:1/-1">'+(src==="object_wishlist"?"찜한 상품이 없어요.":"최근 본 상품이 없어요.")+'</p>'}
document.querySelectorAll(".ws-title button").forEach(b=>b.onclick=()=>{src=b.dataset.src;document.querySelectorAll(".ws-title button").forEach(x=>x.classList.toggle("on",x===b));render()});
["#wsSale","#wsOn","#wsSort"].forEach(s=>$(s).onchange=render);
$("#wsSearch").onclick=()=>document.querySelector("#siteSearchBtn")?.click();
$("#catalogProducts").onclick=e=>{const h=e.target.closest(".ws-heart");if(!h)return;const id=h.dataset.id,w=rd("object_wishlist").map(String);const on0=w.includes(id);localStorage.setItem("object_wishlist",JSON.stringify(on0?w.filter(x=>x!==id):[...w,id]));bumpWish(id,on0?-1:1);render()};
onSnapshot(collection(db,"shoppingmall_products"),s=>{all=s.docs.map(d=>({...d.data(),id:d.id}));render()});
}
