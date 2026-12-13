// 도매몰: 내가 직접 도매 상품을 골라 담고 주문한다. 주문하면 원가만큼 현금이 나가고 쇼핑몰 상품 재고가 바로 늘어난다. 장바구니는 이 기기(localStorage).
import {db} from "./firebase.js";
import {doc,setDoc,increment} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import {cash} from "./ops.js";
import {ic} from "./icons.js";
import {ask} from "./dlg.js";
import {catalog} from "./pool.js";
const K="object_wholesale_cart_v1",$=s=>document.querySelector(s);
const money=n=>Math.round(Number(n)||0).toLocaleString("ko-KR")+"원";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const toast=m=>{const t=$("#wsToast");t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,2400)};
const cart=()=>{try{return JSON.parse(localStorage.getItem(K)||"{}")}catch{return{}}};
const saveCart=c=>{for(const k of Object.keys(c))if(!c[k])delete c[k];localStorage.setItem(K,JSON.stringify(c))};
// 쇼핑몰 상품 번호: 카탈로그 번호(c46 → 90046). 같은 상품은 항상 같은 문서에 쌓인다.
const pid=x=>90000+Number(String(x.id).slice(1));
const price=x=>Math.round(x.cost*1.8/100)*100; // 손님 판매가 = 원가×1.8 (도매 제안 승인과 같은 규칙)
let ITEMS=[],cat="전체",view="shop";

function line(c){const n=Object.values(c).reduce((a,b)=>a+b,0),sum=ITEMS.filter(x=>c[x.id]).reduce((a,x)=>a+x.cost*c[x.id],0);return{n,sum}}

function shopHtml(c){const {n}=line(c),cats=["전체",...new Set(ITEMS.map(x=>x.category))],f=ITEMS.filter(x=>cat==="전체"||x.category===cat);
 return'<div class="ws-h"><span>'+ic("basket",22)+' 도매몰</span><button type="button" data-go="cart">'+ic("bag",18)+' 담은 상품 <b>'+n+'</b></button></div>'
 +'<div class="ws-cats">'+cats.map(k=>'<button type="button" data-cat="'+esc(k)+'" class="'+(k===cat?"on":"")+'">'+esc(k)+'</button>').join("")+'</div>'
 +'<div class="ws-g">'+(f.map(x=>{const q=c[x.id]||0;return'<div class="ws-c"><div class="ws-t">'+(x.image?'<img src="'+esc(x.image)+'" alt="" loading="lazy" onerror="this.remove()">':"")+'</div><b>'+esc(x.name)+'</b><strong>'+money(x.cost)+'</strong><small>'+esc(x.maker||"")+'</small><button type="button" class="ws-add'+(q?" on":"")+'" data-add="'+x.id+'">'+(q?"담김 "+q+"개 (+1)":"담기")+'</button></div>'}).join("")||'<p class="ws-e">상품 목록을 불러오지 못했어요</p>')+'</div>'}

function cartHtml(c){const {n,sum}=line(c),lines=ITEMS.filter(x=>c[x.id]);
 return'<div class="ws-back"><button type="button" data-go="shop">← 도매몰로</button></div><div class="ws-h"><span>담은 상품</span></div>'
 +(lines.map(x=>'<div class="ws-line"><div class="ws-t">'+(x.image?'<img src="'+esc(x.image)+'" alt="" onerror="this.remove()">':"")+'</div><span><b>'+esc(x.name)+'</b><small>'+money(x.cost)+' × '+c[x.id]+' = '+money(x.cost*c[x.id])+'</small><div class="ws-q"><button type="button" data-dec="'+x.id+'">−</button><em>'+c[x.id]+'</em><button type="button" data-add="'+x.id+'">+</button><button type="button" class="ws-del" data-del="'+x.id+'">삭제</button></div></span></div>').join("")||'<p class="ws-e">담은 상품이 없어요. 도매몰에서 골라 담아 보세요</p>')
 +'<div class="ws-sum"><div><small>'+n+'개 · 원가 합계</small><b>'+money(sum)+'</b></div><button type="button" data-order="1"'+(n?"":" disabled")+'>주문하기</button></div>'}

function draw(){const c=cart();$("#wsBody").innerHTML=view==="cart"?cartHtml(c):shopHtml(c)}

function setQty(id,q){const c=cart();c[id]=Math.max(0,Math.min(999,q));saveCart(c)}

async function order(){const c=cart(),lines=ITEMS.filter(x=>c[x.id]);if(!lines.length)return;
 const {n,sum}=line(c);
 if(!await ask(lines.length+"종 "+n+"개를 "+money(sum)+"에 주문할까요?\n주문하면 바로 쇼핑몰에 입고돼요","주문"))return;
 try{
  for(const x of lines){const id=pid(x);await setDoc(doc(db,"shoppingmall_products",String(id)),{id,name:x.name,category:x.category,price:price(x),cost:x.cost,stock:increment(c[x.id]),sold:increment(0),wishCount:increment(0),image:x.image||"",updatedAt:Date.now()},{merge:true})}
  cash("purchase",-sum,"도매몰 주문 · "+lines.length+"종 "+n+"개");
  for(const k of Object.keys(localStorage))if(/^(live_|cat_products_cache)/.test(k))localStorage.removeItem(k);
  saveCart({});view="shop";draw();toast("주문 완료! 쇼핑몰에 입고됐어요");
 }catch(e){toast("주문 실패 ("+(e.code||"E")+"): "+e.message)}
}

document.addEventListener("click",e=>{const t=e.target.closest("button");if(!t)return;const d=t.dataset;
 if(d.go){view=d.go;draw()}
 else if(d.cat!==undefined){cat=d.cat;draw()}
 else if(d.add){const id=d.add,c=cart();setQty(id,(c[id]||0)+1);draw()}
 else if(d.dec){const id=d.dec,c=cart();setQty(id,(c[id]||0)-1);draw()}
 else if(d.del){setQty(d.del,0);draw()}
 else if(d.order)order()});

catalog().then(a=>{ITEMS=a.map(x=>({...x}));draw()});
draw();
