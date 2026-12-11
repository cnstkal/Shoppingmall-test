// 상품 등록 올인원 붙여넣기: "항목: 값" 줄을 읽어서 입력칸을 채운다 (AI 사용 안 함)
const $p = s => document.querySelector(s);
const TYPE_MAP = {"일반":"normal","일반 상품":"normal","경매":"auction","예약":"preorder","예약 판매":"preorder","한정":"limited","한정수량 판매":"limited","한정수량":"limited","가챠":"gacha","쿠지":"kuji"};
function setTax(selId, newId, val){
  const sel = $p("#" + selId); if (!sel || !val) return;
  const norm = x => String(x || "").replace(/[^\p{L}\p{N}]+/gu, "").toLowerCase();
  const hit = [...sel.options].find(o => o.value !== "__new__" && o.value !== "" && (norm(o.value) === norm(val) || norm(o.text) === norm(val)));
  if (hit) { sel.value = hit.value; }
  else { sel.value = "__new__"; sel.dispatchEvent(new Event("change")); const n = $p("#" + newId); if (n) n.value = val; }
  sel.dispatchEvent(new Event("change"));
}
const num = v => Number(String(v).replace(/[,원\s]/g, "")) || 0;
function parseLines(text){
  const out = {};
  text.split(/\r?\n/).forEach(line => {
    const m = line.match(/^\s*([^:：]+?)\s*[:：]\s*(.*)$/); if (!m) return;
    out[m[1].replace(/\s+/g, "")] = m[2].trim();
  });
  return out;
}
function fillProduct(text){
  // 같은 입력을 잠시 뒤 한 번 더 적용: 종류·장르 목록이 다시 그려지며 값이 초기화되는 경우 대비
  const once = fillProductOnce(text); setTimeout(() => fillProductOnce(text, true), 120); return once;
}
function fillProductOnce(text, again){
  const d = parseLines(text), done = [], missing = [];
  const set = (id, v) => { const el = $p("#" + id); if (el && v !== undefined && v !== "") { el.value = v; el.dispatchEvent(new Event("input")); done.push(id); } };
  if (d["상품명"]) set("pName", d["상품명"]);
  if (d["판매유형"] && !again) { const t = TYPE_MAP[d["판매유형"]] || d["판매유형"]; const sel = $p("#pType"); if (sel && [...sel.options].some(o => o.value === t)) { sel.value = t; sel.dispatchEvent(new Event("change")); } }
  if (d["장르"]) { setTax("pGenre", "pGenreNew", d["장르"]); done.push("장르"); }
  if (d["상품종류"]) { setTax("pCategory", "pCategoryNew", d["상품종류"]); done.push("상품 종류"); }
  if (d["상품설명"]) set("pDesc", d["상품설명"]);
  if (d["정가"]) set("pPrice", num(d["정가"]));
  if (d["할인가"]) set("pSalePrice", num(d["할인가"]));
  if (d["원가"]) set("pCost", num(d["원가"]));
  if (d["판매유형"]) done.push("판매유형");
  if (d["1인구매제한"]) set("pLimit", num(d["1인구매제한"]));
  if (d["옵션"]) {
    const pairs = d["옵션"].split(",").map(s => s.trim()).filter(Boolean).map(s => { const m = s.match(/^(.+?)\s*(\d+)$/); return m ? { name: m[1].trim(), qty: Number(m[2]) } : { name: s, qty: 0 }; });
    if (pairs.length) {
      set("pOptions", "옵션:" + pairs.map(p => p.name).join(","));
      set("pVariantStock", "옵션:" + pairs.filter(p => p.qty > 0).map(p => p.name + "=" + p.qty).join(","));
      window.pmOptLoad?.(); // 옵션 편집 화면을 붙여넣은 내용으로 다시 채움 (숫자 없는 옵션도 포함)
      if (!d["수량"]) set("pStock", pairs.reduce((a, p) => a + p.qty, 0));
    }
  }
  if (d["수량"]) set("pStock", num(d["수량"]));
  return done;
}
document.addEventListener("click", e => {
  if (!e.target.closest("#pPasteBtn")) return;
  const box = $p("#pPaste"), msg = $p("#pPasteMsg");
  const done = fillProduct(box.value);
  if (msg) msg.textContent = done.length ? "채웠어요: " + [...new Set(done)].join(", ") + " · 저장 전에 확인해 주세요." : "채울 항목을 못 찾았어요. '항목: 값' 형식인지 확인해 주세요.";
});

// 관리자 모바일 메뉴: 그룹을 누르면 아래에서 메뉴 시트가 올라온다 (화면을 밀어내지 않음)
const mobile = () => matchMedia("(max-width:820px)").matches;
let sheet = null;
function closeSheet(){ const el = sheet; sheet = null; if (!el) return; el.classList.remove("open"); setTimeout(() => el.remove(), 200); }
function openSheet(group){
  closeSheet();
  const title = group.querySelector("summary")?.textContent.replace(/[+−]/g, "").trim() || "메뉴";
  const originals = [...group.querySelectorAll(".admin-nav-items a")];
  sheet = document.createElement("div");
  sheet.className = "admin-sheet";
  sheet.innerHTML = '<div class="admin-sheet-backdrop"></div><div class="admin-sheet-panel" role="dialog" aria-label="' + title + '"><div class="admin-sheet-handle"></div><h3>' + title + '</h3><div class="admin-sheet-list">' +
    originals.map((a, i) => '<button type="button" data-i="' + i + '" class="' + (a.classList.contains("selected") ? "on" : "") + '"><span>' + a.textContent + (a.querySelector(".admin-dot") ? '<b class="admin-dot" aria-label="알림 있음"></b>' : '') + '</span><i aria-hidden="true">›</i></button>').join("") +
    '</div></div>';
  document.body.appendChild(sheet);
  requestAnimationFrame(() => sheet.classList.add("open"));
  sheet.querySelector(".admin-sheet-backdrop").onclick = closeSheet;
  sheet.querySelector(".admin-sheet-list").onclick = e => {
    const b = e.target.closest("button[data-i]"); if (!b) return;
    const target = originals[Number(b.dataset.i)];
    closeSheet();
    target?.click();
  };
}
document.addEventListener("click", e => {
  const sum = e.target.closest(".admin-sidebar nav .admin-nav-group > summary");
  if (!sum || !mobile()) return;
  e.preventDefault();
  openSheet(sum.parentElement);
});
document.addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); });
