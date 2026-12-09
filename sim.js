import { db } from "./firebase.js";
import { collection, getDocs, addDoc, updateDoc, doc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const R = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = a => a[R(0, a.length - 1)];
const won = n => Number(n).toLocaleString("ko-KR") + "원";
const NAMES = ["김하늘", "이서준", "박지우", "최민서", "정유나", "강도윤", "조하린", "윤시우", "장예은", "임준호", "한소율", "오세린"];
const PAY = ["가상 카드 결제", "카카오페이", "네이버페이", "토스페이", "계좌이체"];
// 손님 유형: 구매확률(buy), 담는 개수(qty), 쿠폰 사용확률(coupon), 취소확률(cancel)
const TYPES = [
  { n: "구경만 하는 손님", w: 40, buy: 0.05, qty: [1, 1], coupon: 0, cancel: 0 },
  { n: "신중한 손님", w: 25, buy: 0.4, qty: [1, 2], coupon: 0.3, cancel: 0.1 },
  { n: "충동구매 손님", w: 20, buy: 0.8, qty: [1, 3], coupon: 0.1, cancel: 0.05 },
  { n: "단골 손님", w: 10, buy: 0.9, qty: [2, 4], coupon: 0.5, cancel: 0.02 },
  { n: "변덕쟁이 손님", w: 5, buy: 0.6, qty: [1, 2], coupon: 0.2, cancel: 0.4 }
];
const typeRoll = () => { let r = R(1, 100); for (const t of TYPES) { if ((r -= t.w) <= 0) return t; } return TYPES[0]; };

const S = { on: false, timer: null, products: [], coupons: [], visit: 0, cart: 0, order: 0, cancel: 0, sales: 0, speed: 3000 };

async function loadData() {
  S.products = (await getDocs(collection(db, "shoppingmall_products"))).docs.map(d => ({ id: d.id, ...d.data() }))
    .filter(p => Number(p.stock) > 0 && p.category !== "가챠" && p.category !== "쿠지");
  S.coupons = (await getDocs(collection(db, "shoppingmall_coupons"))).docs.map(d => ({ id: d.id, ...d.data() })).filter(c => c.active !== false);
}

const panel = document.createElement("div");
panel.style.cssText = "position:fixed;right:10px;bottom:10px;z-index:9999;width:260px;background:#111;color:#fff;border-radius:14px;padding:12px;font-size:13px;box-shadow:0 4px 20px #0006";
panel.innerHTML = '<b>🧪 손님 시뮬레이션</b><div id="simStat" style="margin:8px 0;line-height:1.6"></div><div style="display:flex;gap:6px"><button id="simGo" style="flex:1;padding:8px;border:0;border-radius:8px;background:#4f46e5;color:#fff">시작</button><select id="simSp" style="padding:6px;border-radius:8px"><option value="6000">느리게</option><option value="3000" selected>보통</option><option value="1000">빠르게</option></select></div><div id="simLog" style="margin-top:8px;max-height:110px;overflow:auto;font-size:12px;color:#bbb"></div>';
document.body.appendChild(panel);
const $ = s => panel.querySelector(s);

function render() {
  $("#simStat").innerHTML = "방문 " + S.visit + "명 · 장바구니 " + S.cart + "명<br>주문 " + S.order + "건 · 취소요청 " + S.cancel + "건<br>매출 " + won(S.sales) + " · 전환율 " + (S.visit ? Math.round(S.order / S.visit * 100) : 0) + "%";
  $("#simGo").textContent = S.on ? "정지" : "시작";
}
const log = t => { const d = document.createElement("div"); d.textContent = new Date().toLocaleTimeString("ko-KR") + " " + t; $("#simLog").prepend(d); };

async function customer() {
  const t = typeRoll(), name = pick(NAMES);
  S.visit++;
  const p = pick(S.products);
  if (!p || Number(p.stock) <= 0) { render(); return; }
  if (Math.random() > 0.5) { log(name + "(" + t.n + ") 둘러보고 나감"); render(); return; }
  S.cart++;
  if (Math.random() > t.buy) { log(name + " 장바구니만 담고 이탈 🛒"); render(); return; }

  const items = [], n = R(1, Math.min(3, S.products.length));
  for (let i = 0; i < n; i++) {
    const q = S.products[R(0, S.products.length - 1)];
    if (!q || Number(q.stock) <= 0 || items.some(x => x.id === q.id)) continue;
    const qty = Math.min(R(t.qty[0], t.qty[1]), Number(q.stock));
    items.push({ id: q.id, name: q.name, price: Number(q.salePrice) || Number(q.price) || 0, qty, optionText: "기본", variantKey: "", image: q.image || "", kind: "goods", _p: q });
  }
  if (!items.length) { render(); return; }

  const subtotal = items.reduce((s, x) => s + x.price * x.qty, 0);
  const c = Math.random() < t.coupon && S.coupons.length ? pick(S.coupons) : null;
  let discount = 0;
  if (c) discount = c.type === "percent" || c.rate ? Math.round(subtotal * Number(c.rate || c.value || 0) / 100) : Number(c.amount || c.value || 0);
  discount = Math.min(discount, subtotal);
  const ship = subtotal - discount >= 50000 ? 0 : 3000, total = subtotal - discount + ship;
  const cancelReq = Math.random() < t.cancel;

  const order = {
    userId: null, items: items.map(({ _p, ...x }) => x), subtotal, discount, shippingFee: ship, pointUsed: 0, pointsEarned: Math.floor(total * 0.01),
    total, requestedTotal: total, coupon: c?.code || "", status: "결제 완료", paymentStatus: "가상 결제 완료", paymentMethod: pick(PAY),
    paymentReference: "SIM-" + Date.now(), paymentMode: "simulation", date: new Date().toLocaleString("ko-KR"), createdAt: Date.now(),
    customer: { name, phone: "010" + R(1000, 9999) + R(1000, 9999), postcode: String(R(10000, 63000)), address: "서울시 시뮬레이션구 " + R(1, 99) + "번길", memo: "" },
    simulated: true, customerType: t.n, cancelRequested: cancelReq
  };
  await addDoc(collection(db, "shoppingmall_orders"), order);
  for (const x of items) {
    x._p.stock = Number(x._p.stock) - x.qty; x._p.sold = Number(x._p.sold || 0) + x.qty;
    await updateDoc(doc(db, "shoppingmall_products", String(x.id)), { stock: x._p.stock, sold: x._p.sold });
  }
  S.order++; S.sales += total; if (cancelReq) S.cancel++;
  log("💰 " + name + "(" + t.n + ") " + won(total) + (cancelReq ? " · 취소 요청 ⚠️" : ""));
  render();
}

$("#simSp").onchange = e => { S.speed = Number(e.target.value); if (S.on) { clearInterval(S.timer); S.timer = setInterval(() => customer().catch(console.warn), S.speed); } };
$("#simGo").onclick = async () => {
  if (S.on) { clearInterval(S.timer); S.on = false; log("영업 종료"); return render(); }
  $("#simGo").textContent = "준비 중...";
  await loadData();
  if (!S.products.length) { log("재고 있는 상품이 없어요"); return render(); }
  S.on = true; log("영업 시작! 손님이 들어옵니다");
  S.timer = setInterval(() => customer().catch(console.warn), S.speed);
  render();
};
render();
