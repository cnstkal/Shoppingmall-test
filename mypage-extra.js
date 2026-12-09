import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const norm = s => s.replace(/\s+/g, " ").trim();

const deepest = re => {
  let hit = null;
  document.querySelectorAll("body *").forEach(e => {
    if (hit || e.closest("svg,nav,script,style")) return;
    if (re.test(norm(e.innerText || e.textContent)) && ![...e.children].some(c => re.test(norm(c.innerText || c.textContent)))) hit = e;
  });
  return hit;
};

const isRow = p => p.children.length >= 3 && [...p.children].every(k => k.querySelector("svg"));

const cellOf = e => {
  let c = e;
  while (c.parentElement && !isRow(c.parentElement)) c = c.parentElement;
  return c.parentElement ? c : null;
};

const ICON = {
  p: '<circle cx="12" cy="12" r="9"/><path d="M10 16V8h3a2.5 2.5 0 010 5h-3"/>',
  c: '<path d="M4 7h16v3a2 2 0 000 4v3H4v-3a2 2 0 000-4z"/><path d="M14 8v8" stroke-dasharray="2 2"/>'
};

function fill(cell, E, ic, label, val) {
  const s = cell.querySelector("svg");
  if (s) {
    const w = s.getAttribute("width") || Math.round(s.getBoundingClientRect().width) || 36;
    s.outerHTML = '<svg class="' + (s.getAttribute("class") || "") + '" width="' + w + '" height="' + w + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[ic] + '</svg>';
  }
  if (E !== cell && !E.querySelector("svg")) E.innerHTML = label + "<br>" + val;
  else {
    [...cell.childNodes].forEach(n => {
      if (!(n.nodeType === 1 && (n.tagName === "svg" || n.querySelector("svg")))) n.remove();
    });
    cell.insertAdjacentHTML("beforeend", "<span>" + label + "<br>" + val + "</span>");
  }
}

const today = () => new Date().toISOString().slice(0, 10);

async function load(uid) {
  const addr = JSON.parse(localStorage.getItem("object_addresses_" + uid) || "[]").at(-1);
  const book = JSON.parse(localStorage.getItem("object_points") || "{}");
  const point = Number(book[String(addr?.phone || "").trim()] || 0);

  let list = (await getDocs(collection(db, "shoppingmall_coupons"))).docs
    .map(d => ({ id: d.id, ...d.data() }))
    .filter(c => c.active !== false && (!c.expiresAt || c.expiresAt >= today()) && (!c.memberUid || c.memberUid === uid));

  const mine = (await getDocs(query(collection(db, "shoppingmall_member_coupons"), where("userId", "==", uid)))).docs
    .map(d => d.data());

  if (mine.length) list = list.filter(c => mine.some(u => u.couponId === c.id || u.code === c.code));
  return { point, coupon: list.length };
}

onAuthStateChanged(auth, async u => {
  if (!u) return;
  let d = { point: 0, coupon: 0 };
  try { d = await load(u.uid); } catch (e) { console.warn(e); }

  let n = 0;
  const t = setInterval(() => {
    const w = deepest(/^찜한 상품\s*\d+개$/);
    const o = deepest(/^주문 내역\s*\d+건$/);
    const cw = w && cellOf(w);
    const co = o && cellOf(o);

    if (cw) fill(cw, w, "p", "포인트", d.point.toLocaleString("ko-KR") + "P");
    if (co) fill(co, o, "c", "쿠폰", d.coupon + "장");
    if (++n > 80) clearInterval(t);
  }, 250);
});

function addBenefitLinks(){
 const profile=document.querySelector("#mp .mp-prof");
 if(!profile||document.querySelector("#mp .mypage-benefits"))return;
 profile.insertAdjacentHTML("afterend",'<section class="mypage-benefits"><a href="orders.html"><span>주문/배송</span><b>›</b></a><a href="points.html"><span>포인트</span><b>›</b></a><a href="coupons.html"><span>쿠폰</span><b>›</b></a></section>');
}
new MutationObserver(addBenefitLinks).observe(document.querySelector("#mp")||document.body,{childList:true,subtree:true});
addBenefitLinks();
