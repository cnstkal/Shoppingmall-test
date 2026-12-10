import { db } from "./firebase.js";
import { collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

// 현금 장부: 시작 잔액 + 판매 − 매입 − 이자 + 대출 − 상환 ± 직접 기록
const LED = "shoppingmall_ledger", SETREF = doc(db, LED, "settings"), YEAR = 365 * 86400000;
const won = n => Math.round(Number(n) || 0).toLocaleString("ko-KR") + "원";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const TYPE = { sale: "판매", purchase: "매입", interest: "이자", borrow: "대출", repay: "상환", manual: "직접 기록" };
let cache = null, cacheAt = 0;

async function load(force) {
  if (!force && cache && Date.now() - cacheAt < 20000) return cache;
  const [sSnap, lSnap, oSnap] = await Promise.all([getDoc(SETREF), getDocs(collection(db, LED)), getDocs(collection(db, "shoppingmall_orders"))]);
  const now = Date.now();
  let s = sSnap.exists() ? sSnap.data() : null;
  if (!s) { s = { startCash: -5000000, startAt: now, loan: 0, rate: 0, lastAccrual: now }; await setDoc(SETREF, s); }
  const entries = lSnap.docs.filter(d => d.id !== "settings").map(d => ({ id: d.id, ...d.data() }));
  // 이자: 마지막 계산 이후 경과분을 한 번에 차감 (페이지를 안 열었어도 나중에 정확히 계산됨)
  if (s.loan > 0 && s.rate > 0 && now > s.lastAccrual) {
    const interest = Math.round(s.loan * s.rate / 100 * (now - s.lastAccrual) / YEAR);
    if (interest > 0) { const e = { type: "interest", amount: -interest, at: now, note: "대출 이자 (연 " + s.rate + "%)" }; const ref = await addDoc(collection(db, LED), e); entries.push({ id: ref.id, ...e }); }
  }
  if (now > s.lastAccrual) { await updateDoc(SETREF, { lastAccrual: now }); s.lastAccrual = now; }
  const sales = oSnap.docs.map(d => d.data())
    .filter(o => Number(o.createdAt || 0) >= s.startAt && o.status !== "결제 실패" && o.paymentStatus !== "가상 결제 실패" && !String(o.status || "").includes("취소"))
    .reduce((t, o) => t + Number(o.total || 0), 0);
  const ledger = entries.reduce((t, e) => t + Number(e.amount || 0), 0);
  const sumType = ty => entries.filter(e => e.type === ty).reduce((t, e) => t + Number(e.amount || 0), 0);
  cache = { s, entries, sales, cash: Number(s.startCash) + sales + ledger, by: { purchase: sumType("purchase"), interest: sumType("interest"), borrow: sumType("borrow"), repay: sumType("repay"), manual: sumType("manual") } };
  cacheAt = now;
  return cache;
}

function card(d) {
  const { s, entries, sales, cash, by } = d, net = cash - s.loan, monthly = Math.round(s.loan * s.rate / 100 / 12);
  const rows = entries.slice().sort((a, b) => b.at - a.at).slice(0, 15).map(e =>
    '<div style="display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid #eee;font-size:14px"><span>' + new Date(e.at).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) + " · " + (TYPE[e.type] || e.type) + " " + esc(e.note || "") + '</span><b style="white-space:nowrap;color:' + (e.amount < 0 ? "#c44" : "#16834a") + '">' + (e.amount > 0 ? "+" : "") + won(e.amount) + "</b></div>").join("");
  return '<div class="panel"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap"><h3 style="margin:0">현금 잔액</h3><small class="pm-hint">' + new Date(s.startAt).toLocaleDateString("ko-KR") + " 시작</small></div>"
    + '<div class="stat-grid" style="margin:12px 0"><div class="stat-card"><span>현재 잔액</span><strong style="color:' + (cash < 0 ? "#c44" : "#16834a") + '">' + won(cash) + '</strong></div><div class="stat-card"><span>대출 잔액</span><strong>' + won(s.loan) + '</strong></div><div class="stat-card"><span>순자산 (잔액 − 대출)</span><strong style="color:' + (net < 0 ? "#c44" : "#16834a") + '">' + won(net) + '</strong></div><div class="stat-card"><span>이번 달 예상 이자</span><strong>' + won(monthly) + '</strong><small>연 ' + s.rate + '%</small></div></div>'
    + '<p class="pm-hint">판매 +' + won(sales) + " · 매입 " + won(by.purchase) + " · 이자 " + won(by.interest) + " · 대출 +" + won(by.borrow) + " · 상환 " + won(by.repay) + " · 직접 " + won(by.manual) + "</p>"
    + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:14px 0"><input id="cashAmt" type="number" inputmode="numeric" placeholder="금액 (원)" style="margin:0;min-width:0"><input id="cashNote" placeholder="메모 (월세, 키링 판매 등)" style="margin:0;min-width:0">'
    + '<button type="button" class="small-btn" data-act="borrow">대출 받기</button><button type="button" class="small-btn" data-act="repay">대출 상환</button><button type="button" class="small-btn" data-act="in">수입 기록</button><button type="button" class="small-btn" data-act="out">지출 기록</button>'
    + '<div style="grid-column:1/-1;display:flex;gap:8px;align-items:center"><span class="pm-hint" style="white-space:nowrap">연 이자율(%)</span><input id="cashRate" type="number" step="0.1" min="0" max="100" value="' + s.rate + '" style="margin:0;flex:1;min-width:0"><button type="button" class="small-btn" data-act="rate">저장</button></div></div>'
    + '<h4 style="margin:10px 0 0">최근 내역</h4>' + (rows || '<p class="pm-hint">아직 기록이 없어.</p>') + "</div>";
}

async function render() {
  const m = document.querySelector("#cashMount"); if (!m) return;
  m.dataset.ok = "1"; m.textContent = "현금 잔액 불러오는 중...";
  try { m.innerHTML = card(await load()); }
  catch (e) { m.innerHTML = '<div class="panel"><b>현금 잔액을 불러오지 못했어</b><p class="form-note">' + esc(e.message) + "</p></div>"; }
}

async function act(kind) {
  const d = await load(true), s = d.s, col = collection(db, LED);
  const amt = Math.round(Number(document.querySelector("#cashAmt")?.value)), note = (document.querySelector("#cashNote")?.value || "").trim();
  try {
    if (kind === "rate") {
      const r = Number(document.querySelector("#cashRate").value);
      if (!(r >= 0 && r <= 100)) return alert("이자율은 0~100 사이 숫자로 입력해 줘.");
      await updateDoc(SETREF, { rate: r }); // 이전 이자는 위에서 이미 계산됨
    } else {
      if (!(amt > 0)) return alert("금액을 입력해 줘.");
      if (kind === "borrow") { await addDoc(col, { type: "borrow", amount: amt, at: Date.now(), note: note || "대출" }); await updateDoc(SETREF, { loan: s.loan + amt }); }
      else if (kind === "repay") { const x = Math.min(amt, s.loan); if (x <= 0) return alert("갚을 대출이 없어."); await addDoc(col, { type: "repay", amount: -x, at: Date.now(), note: note || "대출 상환" }); await updateDoc(SETREF, { loan: s.loan - x }); }
      else if (kind === "in") await addDoc(col, { type: "manual", amount: amt, at: Date.now(), note: note || "수입" });
      else if (kind === "out") await addDoc(col, { type: "manual", amount: -amt, at: Date.now(), note: note || "지출" });
    }
    cache = null; render();
  } catch (e) { alert("저장 실패: " + e.message); }
}

// 매입 등 다른 화면에서 호출: window.cashRecord({type, amount, note})
window.cashRecord = async e => { await addDoc(collection(db, LED), { ...e, at: Date.now() }); cache = null; };

document.addEventListener("click", e => {
  const b = e.target.closest("#cashMount [data-act]"); if (b) act(b.dataset.act);
});
new MutationObserver(() => { const m = document.querySelector("#cashMount"); if (m && !m.dataset.ok) render(); }).observe(document.body, { childList: true, subtree: true });
