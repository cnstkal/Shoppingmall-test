// 상품 등록·수정 중인 내용을 이 기기에 임시저장 (튕김·새로고침 대비)
const $ = s => document.querySelector(s), form = $("#productForm"), modal = $("#productModal");
if (form && modal) {
  const OPEN = "admin_draft_open";
  let key = null, busy = false;
  const dbp = new Promise((ok, no) => { const r = indexedDB.open("admin_draft", 1); r.onupgradeneeded = () => r.result.createObjectStore("d"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const idb = async (mode, fn) => { const db = await dbp; return new Promise((ok, no) => { const t = db.transaction("d", mode), r = fn(t.objectStore("d")); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
  const fields = () => [...form.querySelectorAll("input[id],textarea[id],select[id]")].filter(x => x.type !== "file" && x.id !== "editId");
  const row = r => ({ rem: r.dataset.rem, q0: r.dataset.q0, v: Object.fromEntries([...r.querySelectorAll("[data-f]")].filter(x => x.type !== "file").map(x => [x.dataset.f, x.value])), file: r.querySelector('[data-f="file"]')?.files[0] || null });

  function save() {
    if (!key || busy || !modal.classList.contains("show")) return;
    const img = window.pmImg.get(), last = $("#plLast");
    const d = { fields: Object.fromEntries(fields().map(x => [x.id, x.value])), main: $("#pImageFile").files[0] || null, urls: [...img.urls], files: [...img.files],
      rows: $("#plRows") ? [...document.querySelectorAll("#plRows .pl-row")].map(row) : null, last: last ? row(last) : null };
    idb("readwrite", s => s.put(d, key)).catch(e => console.warn("임시저장 실패", e));
  }

  const setFile = (input, file) => { if (!input || !file) return; const t = new DataTransfer(); t.items.add(file); input.files = t.files; };
  const fire = (el, type) => el.dispatchEvent(new Event(type, { bubbles: true }));
  const until = async fn => { for (let i = 0; i < 100; i++) { if (fn()) return true; await new Promise(r => setTimeout(r, 100)); } return false; };
  function fillRow(el, r) {
    el.dataset.rem = r.rem; el.dataset.q0 = r.q0;
    Object.entries(r.v).forEach(([k, v]) => { const x = el.querySelector('[data-f="' + k + '"]'); if (x) x.value = v; });
    if (r.file) { const x = el.querySelector('[data-f="file"]'); setFile(x, r.file); fire(x, "input"); }
    else if (r.v.image) el.querySelector(".pl-pv").innerHTML = '<img src="' + r.v.image.replace(/"/g, "&quot;") + '" alt="">';
  }

  async function restore(d) {
    const set = () => Object.entries(d.fields).forEach(([id, v]) => { const x = document.getElementById(id); if (x) x.value = v; });
    set(); fire($("#pType"), "change");
    if (d.rows && !await until(() => $("#plRows"))) throw Error("라인업을 불러오지 못했어요");
    ["pGenre", "pCategory"].forEach(id => { const x = document.getElementById(id); if (x) fire(x, "change"); });
    set(); window.pmOptLoad?.();
    if (d.rows) {
      const rows = () => document.querySelectorAll("#plRows .pl-row");
      while (rows().length < d.rows.length) $("#plAdd").click();
      while (rows().length > d.rows.length) rows()[rows().length - 1].remove();
      d.rows.forEach((r, i) => fillRow(rows()[i], r));
      if (d.last && $("#plLast")) fillRow($("#plLast"), d.last);
      const first = $("#plRows [data-f=quantity]"); if (first) fire(first, "input");
    }
    setFile($("#pImageFile"), d.main); window.pmImg.set(d.urls, d.files);
    fire($("#pPrice"), "input");
  }

  async function opened() {
    key = null; busy = true;
    const k = $("#editId").value || "new";
    localStorage.setItem(OPEN, k);
    try {
      const d = await idb("readonly", s => s.get(k));
      if (d) { await restore(d); window.pmToast("입력하던 내용을 불러왔어요."); }
      key = k;
    } catch (e) { console.warn(e); window.pmToast("임시저장을 불러오지 못했어요. 닫았다가 다시 열어주세요."); }
    busy = false;
  }

  let shown = false;
  new MutationObserver(() => {
    const on = modal.classList.contains("show"); if (on === shown) return; shown = on;
    if (on) opened(); else { key = null; localStorage.removeItem(OPEN); }
  }).observe(modal, { attributes: true, attributeFilter: ["class"] });

  // 입력·선택·삭제할 때마다 저장 (복원 중에는 busy로 막음)
  ["input", "change", "click"].forEach(type => modal.addEventListener(type, e => { if (!e.target.closest("#cancelModal,#modalClose")) setTimeout(save); }));

  window.pmDraftClear = k => { key = null; return idb("readwrite", s => s.delete(k)).catch(() => {}); };
  // 취소 버튼은 임시저장까지 버림 (← 뒤로가기는 남김)
  $("#cancelModal").addEventListener("click", () => window.pmDraftClear($("#editId").value || "new"), true);

  // 입력 중에 새로고침됐으면 그 화면을 다시 열기
  const last = localStorage.getItem(OPEN);
  if (last) until(() => window.pmReady?.(last)).then(ok => {
    if (!ok || modal.classList.contains("show")) return;
    if (location.hash === "#product") history.replaceState(null, "", "#products");
    window.pmOpenProduct(last === "new" ? undefined : last);
  });
}
