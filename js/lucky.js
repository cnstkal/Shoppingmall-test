import { ask } from "./dlg.js";
// 럭키백: 기존 상품 재고를 옮겨 담아 새 상품으로 판매한다. 삭제하면 안 팔린 몫만큼 원래 재고로 돌아간다.
import {db} from "./firebase.js";
import {doc,setDoc,updateDoc,deleteDoc} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const money=n=>Math.round(Number(n)||0).toLocaleString("ko-KR")+"원",esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const isBag=p=>Array.isArray(p.luckyItems),usable=p=>!isBag(p)&&Number(p.stock)>0&&p.type!=="kuji"&&p.type!=="gacha"&&!Object.keys(p.variantStock||{}).length;
export function luckyPanel(ctx){const ps=(ctx.products||[]),bags=ps.filter(isBag),src=ps.filter(usable);
 return '<div class="panel"><h3>럭키백 만들기</h3><p class="form-note">상품에서 구성품과 수량을 고르면 그만큼 기존 재고가 빠져서 럭키백 재고로 옮겨가요. 럭키백을 삭제하면 안 팔린 몫이 원래 재고로 돌아가요.</p>'
 +'<div style="display:grid;gap:8px;grid-template-columns:1fr 1fr 1fr"><label>이름<input id="lkName" placeholder="예: 봄맞이 럭키백"></label><label>판매가(원)<input id="lkPrice" type="number" inputmode="numeric" step="1000"></label><label>만들 개수<input id="lkCount" type="number" inputmode="numeric" value="5" min="1"></label></div>'
 +(src.length?'<div style="margin-top:10px">'+src.map(p=>'<div style="display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid #eee">'+(p.image?'<img src="'+esc(p.image)+'" alt="" style="width:52px;height:52px;object-fit:cover;border-radius:8px;flex:none">':'')+'<span style="flex:1;min-width:0"><b style="display:block;font-size:15px;line-height:1.35">'+esc(p.name)+'</b><small style="color:#777">재고 '+p.stock+'개 · 정가 '+money(p.price)+'</small></span><label style="display:flex;flex-direction:column;align-items:center;gap:2px;font-size:11px;color:#888">1팩당<input type="number" min="0" inputmode="numeric" data-lk-q="'+esc(p.id)+'" value="0" style="width:64px;text-align:center;font-size:16px"></label></div>').join("")+'</div>':'<p class="form-note">담을 수 있는 상품이 없어요. (옵션·가챠·쿠지 상품은 제외)</p>')
 +'<p id="lkSum" class="form-note" style="margin-top:8px">구성품을 골라 주세요.</p><button class="small-btn" data-lk-make>럭키백 만들기</button></div>'
 +'<div class="panel"><h3>만든 럭키백</h3>'+(bags.length?bags.map(b=>'<div style="padding:8px 0;border-top:1px solid #eee"><b>'+esc(b.name)+'</b> · '+money(b.price)+' · 남은 '+b.stock+'팩 · 판매 '+Number(b.sold||0)+'팩<br><small>'+b.luckyItems.map(i=>esc(i.name)+' ×'+i.qty).join(", ")+'</small><br><button class="small-btn" data-lk-del="'+esc(b.id)+'">삭제 (남은 '+b.stock+'팩 재고 복귀)</button></div>').join(""):'<p class="form-note">아직 만든 럭키백이 없어요.</p>')+'</div>';
}
export function luckyBind(el,rerender,ctx){
 const calc=()=>{const n=Number(el.querySelector("#lkCount")?.value)||0,rows=[...el.querySelectorAll("[data-lk-q]")].map(i=>({p:(ctx.products||[]).find(x=>String(x.id)===i.dataset.lkQ),q:Number(i.value)||0})).filter(x=>x.q>0&&x.p),cost=rows.reduce((s,x)=>s+(Number(x.p.cost)||0)*x.q,0),list=rows.reduce((s,x)=>s+Number(x.p.price)*x.q,0),pr=Number(el.querySelector("#lkPrice")?.value)||0;
  const s=el.querySelector("#lkSum");if(s)s.textContent=rows.length?"1팩 원가 "+money(cost)+" · 정가 합계 "+money(list)+(pr?" · 판매가 "+money(pr)+" (원가 대비 "+(cost?Math.round((pr/cost-1)*100):0)+"%, 정가 대비 "+(list?Math.round((pr/list-1)*100):0)+"%)":""):"구성품을 골라 주세요.";return{rows,n,cost,pr}};
 el.oninput=e=>{if(e.target.matches("[data-lk-q],#lkPrice,#lkCount"))calc()};
 el.onclick=async e=>{const m=e.target.closest("[data-lk-make],[data-lk-del]");if(!m)return;
  if("lkMake" in m.dataset){const {rows,n,cost,pr}=calc(),name=el.querySelector("#lkName").value.trim();if(!name||!rows.length||n<1||pr<1)return alert("이름·판매가·개수와 구성품을 입력해 주세요.");
   const bad=rows.find(x=>x.q*n>Number(x.p.stock));if(bad)return alert(bad.p.name+" 재고가 부족해요. (필요 "+bad.q*n+"개 / 재고 "+bad.p.stock+"개)");
   if(!await ask(name+" "+n+"팩을 만들까요? 구성품 재고가 그만큼 줄어요."))return;
   try{for(const x of rows)await updateDoc(doc(db,"shoppingmall_products",String(x.p.id)),{stock:Number(x.p.stock)-x.q*n});rows.forEach(x=>{x.p.stock=Number(x.p.stock)-x.q*n});
    const id=Date.now(),bag={id,name,category:"럭키백",genre:"",price:pr,salePrice:0,cost:cost,stock:n,sold:0,desc:"무엇이 들어있을지 모르는 럭키백! 구성: "+rows.map(x=>x.p.name+" ×"+x.q).join(", "),image:rows[0].p.image||"",images:[],tone:"#fff1f6",options:[],type:"normal",tag:"LUCKY",luckyItems:rows.map(x=>({pid:String(x.p.id),name:x.p.name,qty:x.q})),wishCount:0,createdAt:Date.now(),updatedAt:Date.now()};
    await setDoc(doc(db,"shoppingmall_products",String(id)),bag);(ctx.products||[]).push(bag)}catch(x){return alert("실패: "+(x.code||x.message))}}
  else{const b=(ctx.products||[]).find(x=>String(x.id)===m.dataset.lkDel);if(!b)return;if(!await ask(b.name+" 삭제: 남은 "+b.stock+"팩의 구성품이 원래 재고로 돌아가요. 진행할까요?"))return;
   try{for(const i of b.luckyItems){const s=(ctx.products||[]).find(x=>String(x.id)===i.pid);if(s){const add=i.qty*Number(b.stock);await updateDoc(doc(db,"shoppingmall_products",i.pid),{stock:Number(s.stock)+add});s.stock=Number(s.stock)+add}}
    await deleteDoc(doc(db,"shoppingmall_products",String(b.id)));ctx.products.splice(ctx.products.indexOf(b),1)}catch(x){return alert("실패: "+(x.code||x.message))}}
  rerender()}}
