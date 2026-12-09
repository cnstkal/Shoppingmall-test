import { auth } from "./firebase.js";
import { onAuthStateChanged } from "./localauth.js";
const path = location.pathname.split("/").pop() || "index.html", type = new URLSearchParams(location.search).get("type");
const icon = n => '<svg class="i ni" width="22" height="22" aria-hidden="true"><use href="icons.svg#i-' + n + '"/></svg>';
const link = (href, ic, label, on, extra = "") => '<a href="' + href + '"' + (on ? ' aria-current="page"' : "") + extra + '>' + icon(ic) + label + '</a>';
const nav = document.createElement("nav");
nav.className = "mobile-bottom-nav";
nav.setAttribute("aria-label", "빠른 메뉴");
nav.innerHTML = link("categories.html?type=normal", "grid", "일반 상품", path === "categories.html" && type === "normal") +
  link("categories.html?type=gacha", "capsule", "가챠", path === "categories.html" && type === "gacha") +
  link("categories.html?type=kuji", "ticket", "쿠지", path === "categories.html" && type === "kuji") +
  link("campaigns.html", "tag", "기획전", path === "campaigns.html") +
  link("support.html", "chat", "고객센터", path === "support.html");
const css=document.createElement("style");
css.textContent='.srch{position:fixed;inset:0;z-index:1000;background:#fff;overflow:auto;padding:env(safe-area-inset-top) 0 40px;color:#111}.srch[hidden]{display:none}.srch-top{display:flex;align-items:center;justify-content:space-between;height:56px;padding:0 16px;position:relative}.srch-top h2{position:absolute;left:0;right:0;text-align:center;margin:0;font-size:17px;font-weight:800;pointer-events:none}.srch-top button,.srch-top a{background:none;border:0;padding:6px;color:#111;position:relative;display:grid;place-items:center}.srch-top svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.srch-top b{position:absolute;right:-2px;top:-2px;min-width:18px;height:18px;border-radius:9px;background:#e63946;color:#fff;font-size:11px;display:grid;place-items:center;padding:0 4px}.srch-box{display:flex;align-items:center;margin:4px 16px 0;padding:0 16px;height:50px;border-radius:25px;background:#f1f2f5}.srch-box input{flex:1;min-width:0;border:0;background:none;outline:0;font-size:16px;height:100%}.srch-box button{background:none;border:0;padding:4px;display:grid}.srch-box svg{width:22px;height:22px;fill:none;stroke:#111;stroke-width:2.2;stroke-linecap:round}.srch-sec{padding:28px 16px 0}.srch-head{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:14px}.srch-head h3{margin:0;font-size:19px;font-weight:800}.srch-head button,.srch-head small{background:none;border:0;color:#999;font-size:13px;padding:0}.srch-chips{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;scrollbar-width:none}.srch-chips::-webkit-scrollbar{display:none}.srch-chip{flex:none;display:flex;align-items:center;gap:6px;height:42px;padding:0 10px 0 18px;border:1px solid #e3e3e6;border-radius:21px;font-size:15px;max-width:240px;cursor:pointer}.srch-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.srch-chip i{font-style:normal;color:#aaa;font-size:15px;padding:4px}.srch-rank{display:grid;grid-auto-flow:column;grid-template-rows:repeat(5,52px);grid-template-columns:1fr 1fr;gap:0 18px}.srch-rank button{display:flex;align-items:center;gap:14px;background:none;border:0;font-size:16px;text-align:left;padding:0;color:#111}.srch-rank em{font-style:normal;width:20px;font-size:17px}.srch-rank span{flex:1}.srch-rank u{text-decoration:none;font-size:10px;color:#e63946}.srch-rank u.dn{color:#3b6cf5}body.srch-open{overflow:hidden}';
document.head.append(css);
const sheet=document.createElement("div");sheet.className="srch";sheet.hidden=true;
document.body.append(sheet);
if(document.body.dataset.page!=="product-detail"){document.body.append(nav);document.body.classList.add("has-bottom-nav")}
const RS="object_recent_search",hot=["가챠","쿠지","키링","스티커","파우치","인형","마스킹테이프","아크릴","엽서","문구"],down=[9];
const rec=()=>{try{return JSON.parse(localStorage.getItem(RS)||"[]")}catch{return[]}},saveRec=a=>localStorage.setItem(RS,JSON.stringify(a.slice(0,10)));
const e2=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cartN=()=>{try{return JSON.parse(localStorage.getItem("object_cart")||"[]").reduce((t,x)=>t+Number(x.qty||0),0)}catch{return 0}};
const go=q=>{q=q.trim();if(!q)return;saveRec([q,...rec().filter(x=>x!==q)]);location.href="categories.html?type=normal&q="+encodeURIComponent(q)};
const draw=()=>{const r=rec(),n=cartN(),t=new Date(),hm=String(t.getHours()).padStart(2,"0")+":"+String(t.getMinutes()).padStart(2,"0");
sheet.innerHTML='<div class="srch-top"><button type="button" data-x aria-label="뒤로"><svg viewBox="0 0 24 24"><path d="M20 12H5M11 5l-7 7 7 7"/></svg></button><h2>검색</h2><a href="cart.html" aria-label="장바구니"><svg viewBox="0 0 24 24"><path d="M5 8h14v13H5zM9 8V6a3 3 0 0 1 6 0v2"/></svg>'+(n?'<b>'+n+'</b>':'')+'</a></div><form class="srch-box" role="search"><input type="search" name="q" placeholder="상품, 브랜드, 키워드 검색" aria-label="상품 검색" autocomplete="off" enterkeyhint="search"><button aria-label="검색"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg></button></form>'+(r.length?'<section class="srch-sec"><div class="srch-head"><h3>최근 검색어</h3><button type="button" data-clear>전체 삭제</button></div><div class="srch-chips">'+r.map((x,i)=>'<div class="srch-chip" data-q="'+e2(x)+'"><span>'+e2(x)+'</span><i data-del="'+i+'">✕</i></div>').join("")+'</div></section>':'')+'<section class="srch-sec"><div class="srch-head"><h3>급상승 검색어</h3><small>'+hm+' 기준</small></div><div class="srch-rank">'+hot.map((x,i)=>'<button type="button" data-q="'+e2(x)+'"><em>'+(i+1)+'</em><span>'+e2(x)+'</span><u'+(down.includes(i)?' class="dn">▼':'>▲')+'</u></button>').join("")+'</div></section>'};
const close=()=>{sheet.hidden=true;document.body.classList.remove("srch-open")};
const open=()=>{draw();sheet.hidden=false;document.body.classList.add("srch-open");sheet.querySelector("input").focus()};
sheet.addEventListener("click",ev=>{const d=ev.target.closest("[data-del]");if(d){ev.stopPropagation();const a=rec();a.splice(+d.dataset.del,1);saveRec(a);const v=sheet.querySelector("input").value;draw();sheet.querySelector("input").value=v;return}if(ev.target.closest("[data-clear]")){saveRec([]);draw();return}if(ev.target.closest("[data-x]")){close();return}const q=ev.target.closest("[data-q]");if(q)go(q.dataset.q)});
sheet.addEventListener("submit",ev=>{ev.preventDefault();go(sheet.querySelector("input").value)});
document.addEventListener("click",e=>{const a=e.target.closest('#searchToggle, a[aria-label="검색"], button[aria-label="검색"]');if(a){e.preventDefault();open()}});
document.addEventListener("keydown",e=>{if(e.key==="Escape")close()});
document.querySelectorAll(".header-actions [data-member-link]").forEach(a => a.remove());
const cartSvg = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round"><path d="M5 8h14v13H5zM9 8V6a3 3 0 0 1 6 0v2"/></svg>';
document.querySelectorAll(".cart-button").forEach(a => { const b = a.querySelector("b"); a.setAttribute("aria-label", "장바구니"); a.innerHTML = cartSvg; if (b) a.append(b); a.style.cssText += "display:inline-flex;align-items:center;gap:6px"; });
document.addEventListener("click",e=>{const a=e.target.closest('a[aria-label="검색"],#searchToggle');if(a){e.preventDefault();open()}});
const cc=document.querySelector("#cartCount");if(cc)cc.textContent=cartN();
onAuthStateChanged(auth, user => {
  document.querySelectorAll("[data-member-link]").forEach(a => { a.href = user ? "mypage.html" : "account.html"; a.textContent = user ? "마이페이지" : "로그인" });
  const my = nav.querySelector("[data-bottom-my]");
  if (my) my.href = user ? "mypage.html" : "account.html";
});
document.querySelectorAll("footer nav a").forEach(a=>{if(/^(배송·교환·반품|자주 묻는 질문|고객센터)$/.test(a.textContent.trim()))a.remove()});
