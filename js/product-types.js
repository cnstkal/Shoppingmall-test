import { db } from "./firebase.js";
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const CFG = { gacha: ["shoppingmall_gacha_config", "가챠"], kuji: ["shoppingmall_kuji_config", "쿠지"] };
const COLORS = ["#f5b7cf", "#f7c3d1", "#eac5dc", "#d8c8f1", "#f4c3b8", "#f5e4a8", "#c9dfbd"];
const SHAPES = ["rabbit", "strawberry", "bear", "cat", "cherry", "duck", "clover"];

const TIERS = { "S상": "최고급 경품, 대형 피규어 등", "A상": "고급 대형 피규어", "B상": "일반 피규어", "C상": "피규어 / 경품 한정 피규어", "D상": "소형 피규어 / 인형", "E상": "대형 아크릴 스탠드 / 아크릴 보드", "F상": "일반 아크릴 스탠드, 미니 캔버스", "G상": "러버 키링, 아크릴 참, 뱃지", "H상": "캔뱃지, 클리어파일, 스티커" };
const DEF = [["A상","고급 대형 피규어",1],["B상","일반 피규어",1],["C상","피규어 / 경품 한정 피규어",2],["D상","소형 피규어 / 인형",2],["E상","대형 아크릴 스탠드 / 아크릴 보드",10],["F상","일반 아크릴 스탠드 / 미니 캔버스",14],["G상","러버 키링 / 아크릴 참 / 뱃지",23],["H상","캔뱃지 / 클리어파일 / 스티커",27]];
async function upload(file) {
  const f = new FormData(); f.append("file", file); f.append("upload_preset", "Everything");
  const r = await fetch("https://api.cloudinary.com/v1_1/dbljkloal/image/upload", { method: "POST", body: f }), j = await r.json();
  if (!r.ok) throw Error(j.error?.message || "이미지 업로드 실패");
  return j.secure_url;
}

function reviewLineup(t, rowEls, last) {
  return new Promise(resolve => {
    const rows = rowEls.map(r => {
      const v = k => r.querySelector('[data-f="' + k + '"]')?.value ?? "";
      const file = !!r.querySelector('[data-f="file"]')?.files?.[0];
      const img = r.querySelector(".pl-pv img")?.getAttribute("src") || v("image");
      return { name: v("name").trim() || "(이름 없음)", qty: Number(v("quantity")) || 0, weight: Number(v("weight")) || 0, tier: v("tier"), cost: v("cost"), img, file };
    });
    const wsum = rows.reduce((s, x) => s + x.weight, 0);
    const total = rows.reduce((s, x) => s + x.qty, 0);
    const lastRow = last ? {
      name: last.querySelector('[data-f="name"]')?.value?.trim() || "(이름 없음)",
      qty: Number(last.querySelector('[data-f="quantity"]')?.value) || 0,
      img: last.querySelector(".pl-pv img")?.getAttribute("src") || last.querySelector('[data-f="image"]')?.value || "",
      file: !!last.querySelector('[data-f="file"]')?.files?.[0]
    } : null;
    const item = (x, extra) => '<div style="display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid #eee">' +
      (x.img ? '<img src="' + esc(x.img) + '" style="width:48px;height:48px;object-fit:cover;border-radius:8px">' : '<span style="width:48px;height:48px;border-radius:8px;background:#eee;display:inline-block;flex-shrink:0"></span>') +
      '<div style="flex:1;min-width:0"><b>' + esc(x.name) + '</b>' + (x.file ? ' <small style="color:#c44">(사진 업로드 예정)</small>' : "") +
      '<div style="font-size:12px;color:#666">' + extra + '</div></div></div>';
    const d = document.createElement("dialog");
    d.style.cssText = "width:min(94vw,460px);border:0;border-radius:14px;padding:18px;max-height:88vh;overflow:auto";
    d.innerHTML = '<h3 style="margin:0 0 6px">' + CFG[t][1] + ' 최종 확인</h3><p class="pm-hint" style="margin:0 0 10px">아래 내용으로 만들어요. 확인 후 최종 만들기를 누르면 저장돼요.</p>' +
      (lastRow ? '<div class="pm-sub">라스트원상</div>' + item(lastRow, "수량 " + lastRow.qty + "장") : "") +
      rows.map(x => item(x, t === "gacha" ? "수량 " + x.qty + "개 · 확률 " + (wsum ? (x.weight / wsum * 100).toFixed(1) : 0) + "%" : x.tier + " · 수량 " + x.qty + "장" + (x.cost !== "" ? " · 원가 " + (Number(x.cost) || 0).toLocaleString("ko-KR") + "원" : ""))).join("") +
      '<p style="font-weight:800;margin:12px 0">총 ' + total + (t === "kuji" ? "장" : "개") + (lastRow ? " + 라스트원 " + lastRow.qty + "장" : "") + '</p>' +
      '<div style="display:grid;grid-template-columns:1fr 1.4fr;gap:8px"><button type="button" class="light-button" data-back>수정하기</button><button type="button" class="dark-button" data-ok>최종 만들기</button></div>';
    let settled = false;
    const close = result => {
      if (settled) return;
      settled = true;
      if (d.open) d.close();
      d.remove();
      resolve(result);
    };
    d.addEventListener("click", e => {
      if (e.target.closest("[data-ok]")) close(true);
      else if (e.target.closest("[data-back]")) close(false);
    });
    d.addEventListener("cancel", () => close(false));
    d.addEventListener("close", () => close(false));
    document.body.append(d);
    d.showModal();
  });
}

const sel = $("#pType"), form = $("#productForm");
if (sel && form) {
  sel.closest(".pm-sec").insertAdjacentHTML("afterend", '<section class="pm-sec" id="pLineup" hidden></section>');
  const box = $("#pLineup");
  let cur = "", ok = false;

  const photo = img => '<label>사진 (필수)<input data-f="file" type="file" accept="image/*"><input data-f="image" type="hidden" value="' + esc(img) + '"><span class="pl-pv">' + (img ? '<img src="' + esc(img) + '" alt="">' : "") + '</span></label>';
  const gRow = p => '<article class="pl-row" data-rem="' + (p.remaining ?? "") + '" data-q0="' + (p.quantity ?? "") + '"><label>종류 이름<input data-f="name" value="' + esc(p.name) + '" placeholder="예: 핑크 토끼 캡슐"></label>' + photo(p.image) + '<div class="pm-two"><label>수량(개)<input data-f="quantity" type="number" inputmode="numeric" min="0" value="' + (p.quantity ?? 10) + '"></label></div><div class="pm-two"><label>확률 가중치<input data-f="weight" type="number" inputmode="numeric" min="0" value="' + (p.weight ?? 10) + '"></label><label>설명<input data-f="desc" value="' + esc(p.desc || p.description) + '"></label></div><button type="button" class="pl-del">이 종류 삭제</button></article>';
  const kRow = p => '<article class="pl-row" data-rem="' + (p.remaining ?? "") + '" data-q0="' + (p.quantity ?? "") + '"><div class="pm-two"><label>등급<select data-f="tier">' + Object.keys(TIERS).map(k => '<option value="' + k + '"' + (p.tier === k ? " selected" : "") + '>' + k + " · " + TIERS[k] + '</option>').join("") + '</select></label><label>수량(장)<input data-f="quantity" type="number" inputmode="numeric" min="0" value="' + (p.quantity ?? 1) + '"></label></div><label>경품명<input data-f="name" value="' + esc(p.name) + '"></label>' + photo(p.image) + '<div class="pm-two"><label>품목당 원가 (원)<input data-f="cost" type="number" inputmode="numeric" min="0" value="' + (p.cost ?? "") + '" placeholder="매입가 입력"></label><label>설명<input data-f="description" value="' + esc(p.description) + '"></label></div><button type="button" class="pl-del">이 경품 삭제</button></article>';

  function frame(t, data) {
    const last = data.lastOne || {};
    box.innerHTML = '<h3>' + CFG[t][1] + ' 라인업 등록</h3><p class="pm-hint">' + (t === "gacha" ? "위쪽 가격은 1회 뽑기 가격이에요. 종류마다 이름과 사진, 수량을 꼭 넣어주세요. 가중치가 클수록 잘 나와요." : "위쪽 가격은 티켓 1장 가격이에요. A~H상 등급별 경품과 라스트원상(마지막 한 장을 뽑은 사람에게 주는 특별 경품)까지 수량과 사진을 모두 넣어주세요.") + '</p>' +
      (t === "kuji" ? '<div class="pm-sub">라스트원상</div><article class="pl-row" id="plLast" data-rem="' + (last.remaining ?? "") + '" data-q0="' + (last.quantity ?? "") + '"><label>경품명<input data-f="name" value="' + esc(last.name) + '"></label><label>수량(개)<input data-f="quantity" type="number" inputmode="numeric" min="1" value="' + (last.quantity ?? 1) + '"></label>' + photo(last.image) + '<div class="pm-two"><label>품목당 원가 (원)<input data-f="cost" type="number" inputmode="numeric" min="0" value="' + (last.cost ?? "") + '" placeholder="매입가 입력"></label><label>설명<input data-f="description" value="' + esc(last.description) + '"></label></div></article><div class="pm-sub">등급별 경품</div>' : "") +
      '<div id="plRows"></div><button type="button" id="plAdd" class="pl-add">＋ ' + (t === "gacha" ? "종류" : "경품") + ' 추가</button><p class="pm-hint" id="plSum"></p>';
    const rows = $("#plRows");
    (data.prizes?.length ? data.prizes : t === "kuji" ? DEF.map(([k, n, q]) => ({ tier: k, name: n, quantity: q })) : [{}]).forEach(p => rows.insertAdjacentHTML("beforeend", t === "gacha" ? gRow(p) : kRow(p)));
    $("#plAdd").onclick = () => { rows.insertAdjacentHTML("beforeend", t === "gacha" ? gRow({}) : kRow({})); sum(); };
    box.oninput = e => { if (e.target.dataset.f === "file") { const f = e.target.files[0], pv = e.target.closest("label").querySelector(".pl-pv"); pv.innerHTML = f ? '<img src="' + URL.createObjectURL(f) + '" alt="">' : ""; } sum(); };
    box.onclick = e => { if (e.target.classList.contains("pl-del")) { e.target.closest(".pl-row").remove(); sum(); } };
    sum();
  }
  function sum() {
    const q = [...box.querySelectorAll("#plRows [data-f=quantity]")].reduce((s, i) => s + Number(i.value || 0), 0);
    const el = $("#plSum"); if (el) el.textContent = (cur === "kuji" ? "전체 티켓 " : "전체 ") + q + (cur === "kuji" ? "장" : "개");
    const st = $("#pStock"); if (st) st.value = q;
  }
  async function sync() {
    const t = sel.value, on = t === "gacha" || t === "kuji";
    box.hidden = !on;
    if (t === cur) return;
    cur = t;
    const cat = $("#pCategory");
    if (on) {
      if (t === "kuji") {
        cat.value = ""; cat.required = false;
      } else {
        const category = CFG[t][1];
        if (![...cat.options].some(option => option.value === category)) {
          const option = document.createElement("option");
          option.value = category; option.textContent = category;
          cat.insertBefore(option, cat.querySelector('option[value="__new__"]'));
        }
        cat.value = category; cat.required = true;
      }
      let data = {};
      try { const productId = $("#editId").value; if (productId) { const s = await getDoc(doc(db, CFG[t][0], String(productId))); if (s.exists()) data = s.data(); } } catch { }
      if (cur === t) frame(t, data);
    } else { cat.required = true; if (["가챠", "쿠지"].includes(cat.value)) cat.value = ""; box.innerHTML = ""; }
  }
  setInterval(sync, 300);

  async function read(r, t, i, onUpload) {
    const v = k => r.querySelector('[data-f="' + k + '"]')?.value ?? "";
    const file = r.querySelector('[data-f="file"]')?.files?.[0];
    const image = file ? await upload(file).then(url => { onUpload?.(); return url; }) : v("image");
    const quantity = Number(v("quantity")) || 0, same = r.dataset.rem !== "" && Number(r.dataset.q0) === quantity;
    const remaining = same ? Number(r.dataset.rem) : quantity;
    if (t === "gacha") return { id: "p" + (i + 1), name: v("name").trim(), rarity: "N", shape: SHAPES[i % SHAPES.length], color: COLORS[i % COLORS.length], image, weight: Number(v("weight")) || 0, quantity, remaining, drawnCount: Math.max(0, quantity - remaining), desc: v("desc").trim() };
    return { id: v("tier").trim() || String(i + 1), tier: v("tier").trim(), name: v("name").trim(), description: v("description").trim(), image, cost: v("cost") === "" ? null : Math.max(0, Number(v("cost")) || 0), quantity, remaining };
  }
  const missingFields = r => {
    const name = r.querySelector('[data-f="name"]')?.value?.trim() || "";
    const file = r.querySelector('[data-f="file"]')?.files?.[0];
    const savedImage = r.querySelector('[data-f="image"]')?.value?.trim() || "";
    const previewImage = r.querySelector(".pl-pv img")?.getAttribute("src") || "";
    const quantity = Number(r.querySelector('[data-f="quantity"]')?.value);
    return { name: !name, image: !(file || savedImage || previewImage), quantity: !(quantity >= 1) };
  };
  const missing = r => Object.values(missingFields(r)).some(Boolean);

  form.addEventListener("submit", async e => {
    const t = sel.value; if (t !== "gacha" && t !== "kuji") return;
    if ((t === "kuji" || t === "gacha") && !$("#editId").value) $("#editId").value = String(window.realNow?realNow():Date.now());
    if (ok) { ok = false; return; }
    e.preventDefault(); e.stopImmediatePropagation();
    const rowEls = [...box.querySelectorAll("#plRows .pl-row")], last = $("#plLast");
    const btn = e.submitter, label = btn?.textContent;
    if (!(await reviewLineup(t, rowEls, last))) return;
    const imageCount = rowEls.filter(row => row.querySelector('[data-f="file"]')?.files?.[0]).length + (t === "kuji" && last?.querySelector('[data-f="file"]')?.files?.[0] ? 1 : 0);
    let uploaded = 0;
    if (btn) { btn.disabled = true; btn.textContent = imageCount ? "경품 사진 업로드 준비 중 (0/" + imageCount + ")" : "저장 중..."; }
    const progress = () => { uploaded++; if (btn) btn.textContent = "경품 사진 업로드 중 (" + uploaded + "/" + imageCount + ")"; };
    try {
      const price = Number($("#pSalePrice")?.value) || Number($("#pPrice").value) || 0;
      const prizes = await Promise.all(rowEls.map((row, i) => read(row, t, i, progress)));
      const total = prizes.reduce((s, p) => s + p.quantity, 0), left = prizes.reduce((s, p) => s + p.remaining, 0);
      let data;
      if (t === "gacha") data = { prizes, price, updatedAt: Date.now() };
      else { const l = await read(last, t, 0, progress); data = { title: $("#pName").value.trim(), description: $("#pDesc").value.trim(), ticketPrice: price, totalTickets: total, remainingTickets: left, prizes, lastOne: { name: l.name, description: l.description, image: l.image, cost: l.cost, quantity: l.quantity, remaining: l.remaining }, updatedAt: Date.now() }; }
      if (t !== "gacha") { const lc = Number(data.lastOne.cost) * (data.lastOne.quantity || 0) || 0, tc = prizes.reduce((s, x) => s + (Number(x.cost) || 0) * x.quantity, 0) + lc; if (tc > 0 && total > 0) { $("#pCost").value = Math.round(tc / total); $("#pStock").value = left; } }
      await Promise.race([setDoc(doc(db, CFG[t][0], String($("#editId").value)), data, { merge: true }),new Promise((_,j)=>setTimeout(()=>j(Object.assign(new Error("서버 응답이 없어요. 파이어베이스 한도 초과(429)일 수 있어요. 잠시 뒤 다시 등록해 주세요."),{code:"timeout"})),12000))]);
      ok = true; form.requestSubmit(btn || undefined);
    } catch (err) { alert("저장 실패 (" + (err.code || "E") + ")\n" + err.message); }
    finally { if (btn) { btn.disabled = false; btn.textContent = label; } }
  }, true);
}
