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
