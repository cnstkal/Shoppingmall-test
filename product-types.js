import { db } from "./firebase.js";
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const SHAPES = ["rabbit", "strawberry", "bear", "cat", "cherry", "duck", "clover"];
const SHAPE_KO = { rabbit: "토끼", strawberry: "딸기", bear: "곰", cat: "고양이", cherry: "체리", duck: "오리", clover: "클로버" };
const CFG = { gacha: ["shoppingmall_gacha_config", "가챠"], kuji: ["shoppingmall_kuji_config", "쿠지"] };

const sel = $("#pType"), form = $("#productForm");
if (sel && form) {
  sel.closest(".pm-sec").insertAdjacentHTML("afterend", '<section class="pm-sec" id="pLineup" hidden></section>');
  const box = $("#pLineup");
  let cur = "";

  const gRow = p => '<article class="pl-row" data-rem="' + (p.remaining ?? "") + '" data-q0="' + (p.quantity ?? "") + '"><div class="pm-two"><label>경품명<input data-f="name" value="' + esc(p.name) + '" placeholder="예: 핑크 토끼 캡슐"></label><label>등급<select data-f="rarity">' + ["SSR", "SR", "R", "N"].map(r => '<option' + (p.rarity === r ? " selected" : "") + '>' + r + '</option>').join("") + '</select></label></div><div class="pm-two"><label>수량(개)<input data-f="quantity" type="number" inputmode="numeric" min="0" value="' + (p.quantity ?? 10) + '"></label><label>확률 가중치<input data-f="weight" type="number" inputmode="numeric" min="0" value="' + (p.weight ?? 10) + '"></label></div><div class="pm-two"><label>모양<select data-f="shape">' + SHAPES.map(s => '<option value="' + s + '"' + (p.shape === s ? " selected" : "") + '>' + SHAPE_KO[s] + '</option>').join("") + '</select></label><label>색상<input data-f="color" type="color" value="' + (p.color || "#f5b7cf") + '"></label></div><label>설명<input data-f="desc" value="' + esc(p.desc || p.description) + '"></label><button type="button" class="pl-del">이 경품 삭제</button></article>';
  const kRow = p => '<article class="pl-row" data-rem="' + (p.remaining ?? "") + '" data-q0="' + (p.quantity ?? "") + '"><div class="pm-two"><label>등급<input data-f="tier" value="' + esc(p.tier) + '" placeholder="A상"></label><label>수량(장)<input data-f="quantity" type="number" inputmode="numeric" min="0" value="' + (p.quantity ?? 1) + '"></label></div><label>경품명<input data-f="name" value="' + esc(p.name) + '"></label><label>설명<input data-f="description" value="' + esc(p.description) + '"></label><label>경품 사진 URL<input data-f="image" value="' + esc(p.image) + '" placeholder="https://..."></label><button type="button" class="pl-del">이 경품 삭제</button></article>';

  function frame(t, data) {
    const last = data.lastOne || {};
    box.innerHTML = '<h3>' + CFG[t][1] + ' 라인업 등록</h3><p class="pm-hint">' + (t === "gacha" ? "위쪽 가격은 1회 뽑기 가격이에요. 가중치가 클수록 잘 나와요." : "위쪽 가격은 티켓 1장 가격이에요. 전체 티켓 수는 경품 수량 합계로 자동 계산돼요.") + '</p><div id="plRows"></div><button type="button" id="plAdd" class="pl-add">＋ 경품 추가</button>' + (t === "kuji" ? '<div class="pm-sub">라스트원 상 (선택)</div><label>이름<input id="plLastName" value="' + esc(last.name) + '"></label><label>설명<input id="plLastDesc" value="' + esc(last.description) + '"></label><label>사진 URL<input id="plLastImg" value="' + esc(last.image) + '"></label>' : "") + '<p class="pm-hint" id="plSum"></p>';
    const rows = $("#plRows");
    (data.prizes?.length ? data.prizes : [{}]).forEach(p => rows.insertAdjacentHTML("beforeend", t === "gacha" ? gRow(p) : kRow(p)));
    $("#plAdd").onclick = () => { rows.insertAdjacentHTML("beforeend", t === "gacha" ? gRow({}) : kRow({})); sum(); };
    box.oninput = sum;
    box.onclick = e => { if (e.target.classList.contains("pl-del")) { e.target.closest(".pl-row").remove(); sum(); } };
    sum();
  }
  function sum() {
    const q = [...box.querySelectorAll('[data-f="quantity"]')].reduce((s, i) => s + Number(i.value || 0), 0);
    $("#plSum").textContent = "총 수량 " + q + (cur === "kuji" ? "장" : "개");
    const st = $("#pStock"); if (st) st.value = q;
  }
  async function sync() {
    const t = sel.value, on = t === "gacha" || t === "kuji";
    box.hidden = !on;
    if (t === cur) return;
    cur = t;
    const cat = $("#pCategory");
    if (on) {
      cat.value = CFG[t][1]; cat.readOnly = true;
      let data = {};
      try { const s = await getDoc(doc(db, CFG[t][0], "current")); if (s.exists()) data = s.data(); } catch { }
      if (cur === t) frame(t, data);
    } else { cat.readOnly = false; if (["가챠", "쿠지"].includes(cat.value)) cat.value = ""; box.innerHTML = ""; }
  }
  setInterval(sync, 300);

  form.addEventListener("submit", async () => {
    const t = sel.value; if (t !== "gacha" && t !== "kuji") return;
    const price = Number($("#pSalePrice")?.value) || Number($("#pPrice").value) || 0;
    const rows = [...box.querySelectorAll(".pl-row")].map((r, i) => {
      const v = k => r.querySelector('[data-f="' + k + '"]')?.value ?? "";
      const quantity = Number(v("quantity")) || 0, same = r.dataset.rem !== "" && Number(r.dataset.q0) === quantity;
      const remaining = same ? Number(r.dataset.rem) : quantity;
      return t === "gacha"
        ? { id: "p" + (i + 1), name: v("name").trim(), rarity: v("rarity"), shape: v("shape"), color: v("color"), weight: Number(v("weight")) || 0, quantity, remaining, drawnCount: Math.max(0, quantity - remaining), desc: v("desc").trim() }
        : { id: v("tier").trim() || String(i + 1), tier: v("tier").trim(), name: v("name").trim(), description: v("description").trim(), image: v("image").trim(), quantity, remaining };
    }).filter(p => p.name);
    if (!rows.length) return;
    const total = rows.reduce((s, p) => s + p.quantity, 0), left = rows.reduce((s, p) => s + p.remaining, 0);
    const base = t === "gacha" ? { prizes: rows, price, updatedAt: Date.now() }
      : { title: $("#pName").value.trim(), description: $("#pDesc").value.trim(), ticketPrice: price, totalTickets: total, remainingTickets: left, prizes: rows, lastOne: { name: $("#plLastName")?.value.trim() || "", description: $("#plLastDesc")?.value.trim() || "", image: $("#plLastImg")?.value.trim() || "" }, updatedAt: Date.now() };
    try { await setDoc(doc(db, CFG[t][0], "current"), base, { merge: true }); } catch (e) { alert("라인업 저장 실패: " + e.message); }
  }, true);
}
