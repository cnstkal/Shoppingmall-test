import { db } from "./firebase.js";
import { collection, getDocs, getDoc, addDoc, updateDoc, doc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const R = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = a => a[R(0, a.length - 1)];
const chance = p => Math.random() < p;
const won = n => Number(n).toLocaleString("ko-KR") + "원";
const SUR = "김이박최정강조윤장임한오서신권황안송류전홍고문양손배백허유남심노하곽성차주우구민".split("");
const GIV = ["하늘", "서준", "지우", "민서", "유나", "도윤", "하린", "시우", "예은", "준호", "소율", "세린", "지안", "태양", "나연", "현우", "수아", "건우", "다은", "재민", "은채", "승현", "채원", "유찬"];
const PAY = ["가상 카드 결제", "카카오페이", "네이버페이", "토스페이", "계좌이체", "PAYCO", "휴대폰결제"];
const MEMO = ["", "", "", "문 앞에 놔주세요", "부재시 경비실", "선물이라 포장 부탁드려요", "빨리 보내주세요!", "택배함에 넣어주세요", "배송 전 연락 주세요"];
const ASK = ["재입고 언제 되나요?", "색상이 사진이랑 같나요?", "선물 포장 되나요?", "배송 얼마나 걸려요?", "사이즈 알려주세요", "정품 맞나요?", "묶음배송 가능한가요?", "교환 가능한가요?", "박스 상태 좋은가요?"];
const GOOD = ["완전 귀여워요!", "포장 꼼꼼해요", "배송 빨라요", "선물용으로 딱이에요", "또 살게요", "사진보다 예뻐요"];
const BAD = ["생각보다 작아요", "배송이 늦었어요", "박스가 찌그러져 왔어요", "색이 달라요", "그냥 그래요"];
const name = () => pick(SUR) + pick(GIV);

// [이름, 등장비중, 예산(원), 구매확률, 상품수, 개수, 쿠폰확률, 취소확률, 특기]
const TYPES = [
  ["구경꾼", 45, 0, 0.02, [1, 1], [1, 1], 0, 0, "browse"],
  ["장바구니 방치러", 15, 40000, 0.05, [1, 3], [1, 2], 0, 0, "cart"],
  ["가격 비교러", 12, 20000, 0.2, [1, 1], [1, 1], 0.6, 0.05, "browse"],
  ["학생 손님", 4, 12000, 0.55, [1, 2], [1, 1], 0.1, 0.05, "buy"],
  ["충동구매러", 3, 60000, 0.85, [1, 4], [1, 3], 0.05, 0.08, "buy"],
  ["신중한 손님", 4, 50000, 0.35, [1, 2], [1, 2], 0.3, 0.1, "buy"],
  ["쿠폰 사냥꾼", 2, 50000, 0.7, [1, 3], [1, 2], 0.95, 0.1, "buy"],
  ["단골 VIP", 1.5, 150000, 0.92, [2, 5], [1, 4], 0.4, 0.02, "buy"],
  ["선물 구매자", 1.5, 70000, 0.75, [1, 3], [1, 3], 0.2, 0.03, "buy"],
  ["대량 구매자", 0.3, 400000, 0.8, [3, 6], [3, 10], 0.3, 0.02, "buy"],
  ["변덕쟁이", 2, 40000, 0.6, [1, 3], [1, 2], 0.2, 0.45, "buy"],
  ["진상 손님", 0.7, 50000, 0.7, [1, 3], [1, 2], 0.5, 0.6, "buy"],
  ["문의 폭격러", 3, 30000, 0.15, [1, 1], [1, 1], 0.1, 0, "ask"],
  ["후기 장인", 1.5, 0, 0, [1, 1], [1, 1], 0, 0, "review"],
  ["가챠 중독자", 3, 40000, 0.9, [1, 1], [1, 5], 0, 0.02, "gacha"],
  ["쿠지 도전자", 2, 60000, 0.9, [1, 1], [1, 8], 0, 0, "kuji"],
  ["쿠지 큰손", 0.2, 300000, 1, [1, 1], [10, 30], 0, 0, "kuji"],
  ["새벽 올빼미", 2, 45000, 0.5, [1, 3], [1, 2], 0.1, 0.1, "buy"],
  ["결제 실패러", 0.5, 40000, 0.9, [1, 2], [1, 1], 0, 0, "fail"]
];
const TOTALW = TYPES.reduce((s, t) => s + t[1], 0);
const roll = () => { let r = Math.random() * TOTALW; for (const t of TYPES) { if ((r -= t[1]) <= 0) return t; } return TYPES[0]; };

const S = { on: false, t: null, products: [], coupons: [], kuji: null, hot: null, mood: 1, burst: 0, n: 0, speed: 120, daily: 180, dayMood: 1, day: -1, clock: 0, viral: 0,
  visit: 0, cart: 0, order: 0, fail: 0, ask: 0, rev: 0, cancel: 0, draws: 0, sales: 0, left: 0 };

async function load() {
  S.products = (await getDocs(collection(db, "shoppingmall_products"))).docs.map(d => ({ id: d.id, ...d.data() })).filter(p => Number(p.stock) > 0);
  S.coupons = (await getDocs(collection(db, "shoppingmall_coupons"))).docs.map(d => ({ id: d.id, ...d.data() })).filter(c => c.active !== false);
  try { const k = await getDoc(doc(db, "shoppingmall_kuji_config", "current")); S.kuji = k.exists() ? k.data() : null; } catch { S.kuji = null; }
}
const price = p => Number(p.salePrice) || Number(p.price) || 0;
const isGacha = p => p.category === "가챠";

const panel = document.createElement("div");
panel.style.cssText = "position:fixed;right:10px;bottom:10px;z-index:9999;width:280px;background:#111;color:#fff;border-radius:14px;padding:12px;font-size:13px;box-shadow:0 4px 20px #0006";
panel.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center"><b id="simTitle">🧪 가게 시뮬레이션</b><button id="simMin" style="border:0;background:#333;color:#fff;border-radius:8px;padding:2px 10px;font-size:15px">—</button></div><div id="simBody"><div id="simStat" style="margin:8px 0;line-height:1.6"></div><div style="display:flex;gap:6px"><button id="simGo" style="flex:1;padding:8px;border:0;border-radius:8px;background:#4f46e5;color:#fff">영업 시작</button><select id="simSp" style="padding:6px;border-radius:8px;width:92px;font-size:14px;color:#000;background:#fff"><option value="1">실시간</option><option value="30">30배</option><option value="120" selected>120배</option><option value="600">600배</option></select></div><div id="simLog" style="margin-top:8px;max-height:130px;overflow:auto;font-size:12px;color:#bbb"></div></div>';
document.body.appendChild(panel);
const $ = s => panel.querySelector(s);
$("#simMin").onclick = () => {
  const c = $("#simBody").style.display !== "none";
  $("#simBody").style.display = c ? "none" : "";
  $("#simTitle").textContent = c ? "🧪" : "🧪 가게 시뮬레이션";
  $("#simMin").textContent = c ? "＋" : "—";
  panel.style.width = c ? "auto" : "280px";
  panel.style.opacity = c ? ".55" : "1";
};
function render() {
  $("#simStat").innerHTML = "📅 " + new Date(S.clock || Date.now()).toLocaleString("ko-KR", { month: "numeric", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit" }) + "<br>방문 " + S.visit + " · 장바구니 " + S.cart + " · 이탈 " + S.left + "<br>주문 " + S.order + " · 쿠지 " + S.draws + "회 · 결제실패 " + S.fail + "<br>문의 " + S.ask + " · 후기 " + S.rev + " · 취소요청 " + S.cancel + "<br>매출 <b>" + won(S.sales) + "</b> · 전환 " + (S.visit ? Math.round((S.order + S.draws) / S.visit * 100) : 0) + "%" + (S.hot ? "<br>🔥 요즘 인기: " + S.hot.name : "");
  $("#simGo").textContent = S.on ? "영업 종료" : "영업 시작";
}
const log = t => { const d = document.createElement("div"); d.textContent = new Date(S.clock).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit"}) + " " + t; $("#simLog").prepend(d); while ($("#simLog").children.length > 40) $("#simLog").lastChild.remove(); };

function choose(budget, gachaOnly, noGacha) {
  let pool = S.products.filter(p => Number(p.stock) > 0 && (gachaOnly ? isGacha(p) : noGacha ? !isGacha(p) : true));
  if (budget) { const a = pool.filter(p => price(p) <= budget); if (a.length) pool = a; }
  if (!pool.length) return null;
  if (S.hot && chance(0.3) && pool.includes(S.hot)) return S.hot;
  return pick(pool);
}
function discountOf(c, subtotal) {
  if (!c) return 0;
  const rate = Number(c.rate || c.percent || 0), amt = Number(c.amount || c.value || 0);
  const d = c.type === "percent" || rate ? Math.round(subtotal * (rate || amt) / 100) : amt;
  return Math.max(0, Math.min(d, subtotal));
}

async function saveOrder(who, t, items, failed) {
  const subtotal = items.reduce((s, x) => s + x.price * x.qty, 0);
  const c = chance(t[6]) && S.coupons.length ? pick(S.coupons) : null;
  const discount = discountOf(c, subtotal), ship = subtotal - discount >= 50000 ? 0 : pick([2500, 3000, 3000]);
  const total = subtotal - discount + ship, cancelReq = !failed && chance(t[7]);
  await addDoc(collection(db, "shoppingmall_orders"), {
    userId: null, items: items.map(({ _p, ...x }) => x), subtotal, discount, shippingFee: ship, pointUsed: 0, pointsEarned: failed ? 0 : Math.floor(total * 0.01),
    total: failed ? 0 : total, requestedTotal: total, coupon: c?.code || "", status: failed ? "결제 실패" : "결제 완료", paymentStatus: failed ? "가상 결제 실패" : "가상 결제 완료",
    paymentMethod: pick(PAY), paymentReference: "SIM-" + Date.now() + R(10, 99), paymentMode: "simulation", date: new Date().toLocaleString("ko-KR"), createdAt: Date.now(),
    customer: { name: who, phone: "010" + R(1000, 9999) + R(1000, 9999), postcode: String(R(10000, 63000)), address: pick(["서울 강남구", "부산 해운대구", "대구 수성구", "인천 연수구", "경기 성남시", "광주 북구", "대전 서구", "제주시"]) + " " + R(1, 150) + "번길 " + R(1, 40), memo: pick(MEMO) },
    simulated: true, customerType: t[0], cancelRequested: cancelReq
  });
  if (!failed) for (const x of items) {
    x._p.stock = Math.max(0, Number(x._p.stock) - x.qty); x._p.sold = Number(x._p.sold || 0) + x.qty;
    await updateDoc(doc(db, "shoppingmall_products", String(x.id)), { stock: x._p.stock, sold: x._p.sold });
  }
  if (failed) { S.fail++; log("❌ " + who + " 결제 실패 (" + t[0] + ")"); }
  else { S.order++; S.sales += total; if (cancelReq) S.cancel++; log("💰 " + who + " (" + t[0] + ") " + won(total) + (c ? " 쿠폰" : "") + (cancelReq ? " · 취소요청⚠️" : "")); }
}

async function drawKuji(who, t) {
  const k = S.kuji, prizes = k?.prizes || [], tp = Number(k?.ticketPrice || 0);
  if (!k || !prizes.length || !tp || Number(k.remainingTickets) <= 0) { log("🎟️ " + who + " 쿠지하러 왔다가 매진/미운영으로 나감"); S.left++; return; }
  const count = Math.min(R(t[5][0], t[5][1]), Number(k.remainingTickets));
  const wins = Array.from({ length: count }, () => { const w = [1, 2, 4, 8, 12, 20], i = Math.min(prizes.length - 1, w.findIndex((_, j) => R(1, 100) <= w[j] * 3 + j * 8)); const p = prizes[i < 0 ? prizes.length - 1 : i]; return { id: p.id, tier: p.tier, name: p.name, image: p.image || "" }; });
  await addDoc(collection(db, "shoppingmall_kuji_draws"), { userId: null, customerEmail: "", title: k.title || "쿠지", count, amount: tp * count, wins, lastOne: null, createdAt: Date.now(), paymentMode: "simulation", paymentStatus: "가상 결제 완료", paymentMethod: pick(PAY), paymentReference: "SIM-K" + Date.now(), simulated: true });
  k.remainingTickets = Number(k.remainingTickets) - count;
  await updateDoc(doc(db, "shoppingmall_kuji_config", "current"), { remainingTickets: k.remainingTickets }).catch(() => {});
  S.draws++; S.sales += tp * count;
  log("🎟️ " + who + " 쿠지 " + count + "회! " + (wins.some(w => /^A|1/.test(w.tier || "")) ? "🎉A상 당첨" : "") + " " + won(tp * count));
}

async function review(who, t, q) {
  const p = choose(0, false, false); if (!p) return;
  const good = chance(0.7);
  await addDoc(collection(db, "shoppingmall_reviews"), { title: q ? "문의드려요" : "후기", option: "", images: [], productId: String(p.id), productName: p.name, type: q ? "question" : "review", category: q ? pick(["배송", "상품", "재입고", "기타"]) : "후기", name: who, text: q ? pick(ASK) : pick(good ? GOOD : BAD), rating: q ? 5 : good ? R(4, 5) : R(1, 3), image: "", createdAt: Date.now(), status: "미답변", simulated: true });
  if (q) { S.ask++; log("❓ " + who + ": " + p.name.slice(0, 12) + " 문의"); } else { S.rev++; log("⭐ " + who + " 후기 남김"); }
}

async function customer() {
  if (++S.n % 30 === 0) await load().catch(() => {});
  if (chance(0.008) && S.products.length) { S.hot = pick(S.products); S.viral = S.clock + 3 * 3600000; log("📣 " + S.hot.name.slice(0, 14) + " SNS에서 화제! 유입 증가"); }
  const t = roll(), who = name(), kind = t[8];
  S.visit++;
  if (kind === "review") { await review(who, t, false); return render(); }
  if (kind === "ask") { await review(who, t, true); return render(); }
  if (kind === "kuji") { if (chance(t[3] * 0.4)) await drawKuji(who, t); else { S.left++; } return render(); }
  if (kind === "browse" && chance(0.9)) { S.left++; return render(); }
  if (chance(0.25) && kind !== "gacha") { S.left++; return render(); }
  S.cart++;
  const items = [], n = R(t[4][0], t[4][1]);
  for (let i = 0; i < n; i++) {
    const p = choose(t[2], kind === "gacha", kind !== "gacha" && chance(0.5));
    if (!p || items.some(x => x.id === p.id)) continue;
    items.push({ id: p.id, name: p.name, price: price(p), qty: Math.min(R(t[5][0], t[5][1]), Number(p.stock)), optionText: "기본", variantKey: "", image: p.image || "", kind: "goods", _p: p });
  }
  if (!items.length) { S.left++; log(who + " 살 만한 게 없다며 나감"); return render(); }
  if (kind === "cart" || !chance(t[3] * 0.3)) { S.left++; log("🛒 " + who + " (" + t[0] + ") 담고 이탈 · " + items[0].name.slice(0, 12)); return render(); }
  await saveOrder(who, t, items, kind === "fail" || chance(0.03));
  render();
}

const HW = [.15, .08, .05, .05, .05, .1, .2, .4, .6, .7, .8, .9, 1.3, 1.2, .9, .8, .8, .9, 1.1, 1.5, 2, 2.2, 1.6, .6], HS = HW.reduce((a, b) => a + b, 0);
function delay() {
  const d = new Date(S.clock), k = Math.floor(S.clock / 86400000);
  if (k !== S.day) { S.day = k; S.dayMood = 0.5 + Math.random() * 1.1; if ([0, 5, 6].includes(d.getDay())) S.dayMood *= 1.3; }
  let rate = S.daily * S.dayMood * HW[d.getHours()] / HS / 60;
  if (S.clock < S.viral) rate *= 3;
  const gap = -Math.log(1 - Math.random()) / Math.max(rate, 0.0005) * 60000;
  S.clock += gap;
  return Math.max(200, Math.min(gap / S.speed, 120000));
}
function loop() { if (!S.on) return; customer().catch(e => console.warn(e)); S.t = setTimeout(loop, delay()); }

$("#simSp").onchange = e => { S.speed = Number(e.target.value); };
$("#simGo").onclick = async () => {
  if (S.on) { S.on = false; clearTimeout(S.t); log("영업 종료"); return render(); }
  $("#simGo").textContent = "준비 중...";
  await load();
  if (!S.products.length) { log("재고 있는 상품이 없어요"); return render(); }
  const n0 = new Date(); n0.setHours(9, 0, 0, 0); if (!S.clock) S.clock = n0.getTime(); S.on = true; log("가게 문 열었습니다!"); render(); loop();
};
render();
