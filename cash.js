// 판매 마진 = 판매가 − 원가 − 카드수수료 − 포장료 − 배달비 (운영비 기준은 app.js OPERATING_COSTS와 동일)
const MARGIN_COSTS = { cardRate: 3.4, packaging: 400, outbound: 2700 };
function orderMargin(o) {
  const revenue = Math.max(0, Number(o.subtotal || 0) - Number(o.discount || 0));
  let cost = 0;
  for (const it of o.items || []) {
    if (it.kind === "gachaPrize") continue;
    const c = it.cost != null && it.cost !== "" ? Number(it.cost) : 0;
    cost += c * Number(it.qty || 1);
  }
  const card = Math.max(0, Number(o.total || 0)) * MARGIN_COSTS.cardRate / 100;
  return Math.round(revenue - cost - card - MARGIN_COSTS.packaging - MARGIN_COSTS.outbound);
}

// 현금 장부: 시작 잔액 + 판매 − 매입 − 이자 + 대출 − 상환 ± 직접 기록
const LEDGER_KEY = "object_cash_ledger_v1", YEAR = 365 * 86400000;
function lsRead(){try{const v=JSON.parse(localStorage.getItem(LEDGER_KEY)||"null");return v&&typeof v==="object"?{settings:v.settings||null,entries:v.entries||{}}:{settings:null,entries:{}}}catch(e){return{settings:null,entries:{}}}}
function lsWrite(v){try{localStorage.setItem(LEDGER_KEY,JSON.stringify(v))}catch(e){console.error("장부 저장 실패",e)}}
function lsSetSettings(x){const v=lsRead();v.settings=x;lsWrite(v)}
function lsUpdSettings(patch){const v=lsRead();v.settings={...(v.settings||{}),...patch};lsWrite(v)}
function lsPutEntry(id,e){const v=lsRead();v.entries[id]=e;lsWrite(v)}
function addEntry(e){const id="e_"+Date.now()+"_"+Math.random().toString(36).slice(2,7);lsPutEntry(id,e);cache=null;try{localStorage.removeItem(CASH_LS)}catch(x){}return id}
const won = n => Math.round(Number(n) || 0).toLocaleString("ko-KR") + "원";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const TYPE = { sale: "판매", purchase: "매입", interest: "이자", borrow: "대출", repay: "상환", manual: "직접 기록", loss: "재고·선입금 손실", expense: "운영 지출" };
let cache = null, cacheAt = 0;
const CASH_LS = "object_cash_cache", CASH_TTL = 2 * 60000;

function monthlyDueAt(start, offset) {
  const d = new Date(start), day = d.getDate();
  const target = new Date(d.getFullYear(), d.getMonth() + offset, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(day, lastDay));
  target.setHours(d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds());
  return target.getTime();
}

async function load(force) {
  if (!force && cache && Date.now() - cacheAt < 20000) return cache;
  if (!force) {
    try {
      const saved = JSON.parse(localStorage.getItem(CASH_LS) || "null");
      if (saved && Date.now() - saved.at < CASH_TTL) { cache = saved.data; cacheAt = saved.at; return cache; }
    } catch (e) {}
  }
  const store = lsRead();
  const sSnap = { exists: () => !!store.settings, data: () => store.settings };
  const lSnap = { docs: Object.entries(store.entries).map(([id, e]) => ({ id, data: () => e })) };
  const oSnap = { docs: (window.shoppingmallOrders || []).map(o => ({ data: () => o })) };
  const now = Date.now();
  let s = sSnap.exists() ? sSnap.data() : null;
  const entries = lSnap.docs.filter(d => d.id !== "settings").map(d => ({ id: d.id, ...d.data() }));
  if (!s) {
    s = { startCash: 5000000, startAt: now, loan: 0, rate: 12, monthlyDue: 100000, loanStartedAt: now, loanConfigured: true, lastAccrual: now };
    lsSetSettings(s);
    const initial = { type: "borrow", amount: 3000000, at: now, note: "초기 대출 설정" };
    if (s.loan > 0) { lsPutEntry("initial_loan", initial); entries.push({ id: "initial_loan", ...initial }); }
  } else if (!s.loanConfigured) {
    const oldLoan = Number(s.loan) || 0;
    const initialLoan = oldLoan > 0 ? oldLoan : 3000000;
    const patch = {
      loan: initialLoan,
      rate: Number(s.rate) > 0 ? Number(s.rate) : 12,
      monthlyDue: Number(s.monthlyDue) > 0 ? Number(s.monthlyDue) : 100000,
      loanStartedAt: Number(s.loanStartedAt) || now,
      loanConfigured: true,
      lastAccrual: Number(s.rate) > 0 ? (Number(s.lastAccrual) || now) : now
    };
    lsUpdSettings(patch);
    s = { ...s, ...patch };
    if (oldLoan <= 0) {
      const initial = { type: "borrow", amount: initialLoan, at: now, note: "초기 대출 설정" };
      lsPutEntry("initial_loan", initial);
    entries.push({ id: "initial_loan", ...initial });
    }
  } else {
    const patch = {};
    if (!(Number(s.monthlyDue) > 0)) patch.monthlyDue = 100000;
    if (!(Number(s.rate) > 0)) patch.rate = 12;
    if (!Number(s.loanStartedAt)) patch.loanStartedAt = now;
    if (Object.keys(patch).length) { lsUpdSettings(patch); s = { ...s, ...patch }; }
  }

  // 이자는 한국 시간 기준 한 달에 한 번(월 1회) 부과한다.
  // 날짜별 고정 문서 ID + 트랜잭션으로 새로고침/중복 접속에도 중복 청구를 방지한다.
  const localNow = new Date(now);
  const interestDate = localNow.getFullYear() + "-" + String(localNow.getMonth() + 1).padStart(2, "0");
  if (s.loan > 0 && s.rate > 0) {
    const key = "auto_interest_" + interestDate;
    const cur = lsRead().settings || s;
    if (!lsRead().entries[key]) {
      const balance = Math.max(0, Number(cur.loan) || 0), rate = Math.max(0, Number(cur.rate) || 0);
      const amount = Math.round(balance * rate / 100 / 12);
      if (amount) {
        const entry = { type: "interest", amount: -amount, at: now, note: "월 대출 이자 (" + interestDate + ", 연 " + rate + "%)" };
        lsPutEntry(key, entry); lsUpdSettings({ lastInterestDate: interestDate });
        entries.push({ id: key, ...entry });
      }
    }
  }

  // 대출 실행일 기준 매달 같은 날짜에 최소 원금 상환을 자동 처리
  const loanStart = Number(s.loanStartedAt || now);
  const startDate = new Date(loanStart), nowDate = new Date(now);
  const elapsedMonths = Math.max(0, (nowDate.getFullYear() - startDate.getFullYear()) * 12 + nowDate.getMonth() - startDate.getMonth());
  for (let offset = 1; offset <= elapsedMonths; offset++) {
    const dueAt = monthlyDueAt(loanStart, offset);
    if (dueAt > now) continue;
    const dueDate = new Date(dueAt);
    const monthKey = dueDate.getFullYear() + "-" + String(dueDate.getMonth() + 1).padStart(2, "0");
    const key = "auto_repay_" + monthKey;
    const st = lsRead();
    if (!st.entries[key] && st.settings) {
      const cur = st.settings, balance = Math.max(0, Number(cur.loan) || 0);
      const due = Math.min(Math.max(0, Number(cur.monthlyDue) || 100000), balance);
      if (due) {
        const entry = { type: "repay", amount: -due, at: dueAt, note: "월 최소 자동 상환 (" + monthKey + ")" };
        lsPutEntry(key, entry); lsUpdSettings({ loan: balance - due, lastDueMonth: monthKey });
        entries.push({ id: key, ...entry });
      }
    }
  }
  s = lsRead().settings || s;
  const sales = oSnap.docs.map(d => d.data())
    .filter(o => Number(o.createdAt || 0) >= s.startAt && o.status !== "결제 실패" && o.paymentStatus !== "가상 결제 실패" && !String(o.status || "").includes("취소"))
    .reduce((t, o) => t + orderMargin(o), 0);
  const ledger = entries.reduce((t, e) => t + Number(e.amount || 0), 0);
  const sumType = ty => entries.filter(e => e.type === ty).reduce((t, e) => t + Number(e.amount || 0), 0);
  cache = { s, entries, sales, cash: Number(s.startCash) + sales + ledger, by: { purchase: sumType("purchase"), interest: sumType("interest"), borrow: sumType("borrow"), repay: sumType("repay"), manual: sumType("manual"), loss: sumType("loss"), expense: sumType("expense") } };
  cacheAt = now;
  try { localStorage.setItem(CASH_LS, JSON.stringify({ at: now, data: cache })); } catch (e) {}
  return cache;
}

function card(d) {
  const { s, entries, sales, cash, by } = d, net = cash - s.loan, monthly = Math.round(s.loan * s.rate / 100 / 12);
  const rows = entries.slice().sort((a, b) => b.at - a.at).slice(0, 5).map(e =>
    '<div style="display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid #eee;font-size:14px"><span>' + new Date(e.at).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) + " · " + (TYPE[e.type] || e.type) + " " + esc(e.note || "") + '</span><b style="white-space:nowrap;color:' + (e.amount < 0 ? "#c44" : "#16834a") + '">' + (e.amount > 0 ? "+" : "") + won(e.amount) + "</b></div>").join("");
  return '<div class="panel"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap"><h3 style="margin:0">현금 잔액</h3><small class="pm-hint">' + new Date(s.startAt).toLocaleDateString("ko-KR") + " 시작</small></div>"
    + '<div class="stat-grid" style="margin:12px 0"><div class="stat-card"><span>현재 잔액</span><strong style="color:' + (cash < 0 ? "#c44" : "#16834a") + '">' + won(cash) + '</strong></div><div class="stat-card"><span>대출 잔액</span><strong>' + won(s.loan) + '</strong></div><div class="stat-card"><span>순자산 (잔액 − 대출)</span><strong style="color:' + (net < 0 ? "#c44" : "#16834a") + '">' + won(net) + '</strong></div><div class="stat-card"><span>이번 달 예상 이자</span><strong>' + won(monthly) + '</strong><small>연 ' + s.rate + '%</small></div></div>'
    + '<p class="pm-hint">판매 +' + won(sales) + " · 매입 " + won(by.purchase) + " · 이자 " + won(by.interest) + " · 대출 +" + won(by.borrow) + " · 상환 " + won(by.repay) + " · 직접 " + won(by.manual) + " · 손실 " + won(by.loss) + " · 기타 지출 " + won(by.expense) + "</p>"
    + '<p class="pm-hint">월 최소 자동 상환액 ' + won(s.monthlyDue || 100000) + ' · 대출 실행일 기준 매월 같은 날짜에 상환돼.</p>'
    + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:14px 0"><input id="cashAmt" type="number" inputmode="numeric" placeholder="금액 (원)" style="margin:0;min-width:0"><input id="cashNote" placeholder="메모 (월세, 키링 판매 등)" style="margin:0;min-width:0">'
    + '<button type="button" class="small-btn" data-act="borrow">대출 받기</button><button type="button" class="small-btn" data-act="repay">대출 상환</button><button type="button" class="small-btn" data-act="in">수입 기록</button><button type="button" class="small-btn" data-act="out">지출 기록</button>'
    + '<div style="grid-column:1/-1;display:flex;gap:8px;align-items:center"><span class="pm-hint" style="white-space:nowrap">연 이자율(%)</span><input id="cashRate" type="number" step="0.1" min="0" max="100" value="' + s.rate + '" style="margin:0;flex:1;min-width:0"><button type="button" class="small-btn" data-act="rate">저장</button></div></div>'
    + '<h4 style="margin:10px 0 0">최근 내역</h4>' + (rows || '<p class="pm-hint">아직 기록이 없어.</p>') + "</div>";
}

async function render() {
  const m = document.querySelector("#cashMount"); if (!m) return;
  m.dataset.ok = "1"; m.textContent = "현금 잔액 불러오는 중...";
  try { m.innerHTML = card(await load()); }
  catch (e) { console.error("자산 패널 로드 실패",e); m.innerHTML = '<div class="panel"><b>내 자산을 불러오지 못했어</b><p class="form-note">' + esc(e.message) + '</p><button type="button" class="small-btn" id="cashRetry">다시 불러오기</button></div>'; }
}

async function act(kind) {
  const d = await load(true), s = d.s;
  const amt = Math.round(Number(document.querySelector("#cashAmt")?.value)), note = (document.querySelector("#cashNote")?.value || "").trim();
  try {
    if (kind === "rate") {
      const r = Number(document.querySelector("#cashRate").value);
      if (!(r >= 0 && r <= 100)) return alert("이자율은 0~100 사이 숫자로 입력해 줘.");
      lsUpdSettings({ rate: r }); // 이전 이자는 위에서 이미 계산됨
    } else {
      if (!(amt > 0)) return alert("금액을 입력해 줘.");
      if (kind === "borrow") { addEntry({ type: "borrow", amount: amt, at: Date.now(), note: note || "대출" }); lsUpdSettings({ loan: s.loan + amt }); }
      else if (kind === "repay") { const x = Math.min(amt, s.loan); if (x <= 0) return alert("갚을 대출이 없어."); addEntry({ type: "repay", amount: -x, at: Date.now(), note: note || "대출 상환" }); lsUpdSettings({ loan: s.loan - x }); }
      else if (kind === "in") addEntry({ type: "manual", amount: amt, at: Date.now(), note: note || "수입" });
      else if (kind === "out") addEntry({ type: "manual", amount: -amt, at: Date.now(), note: note || "지출" });
    }
    cache = null; try { localStorage.removeItem(CASH_LS); } catch (e) {} render();
  } catch (e) { alert("저장 실패: " + e.message); }
}

// 매입 등 다른 화면에서 호출: window.cashRecord({type, amount, note})
window.cashRecord = async e => { addEntry({ ...e, at: Date.now() }); cache = null; try { localStorage.removeItem(CASH_LS); } catch (e) {} };

document.addEventListener("click", e => {
  const b = e.target.closest("#cashMount [data-act]"); if (b) act(b.dataset.act);
});
new MutationObserver(() => { const m = document.querySelector("#cashMount"); if (m && !m.dataset.ok) render(); }).observe(document.body, { childList: true, subtree: true });
// 관리자 대시보드가 모듈보다 먼저 렌더링된 경우에도 자산 패널을 즉시 표시한다.
render();
