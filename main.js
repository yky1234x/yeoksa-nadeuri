// 화면 동작만 담당합니다. 설정은 config.js, 글은 content.js 에 있습니다.
const $ = (id) => document.getElementById(id);
const isOpen = Object.values(CONFIG.booking).some(Boolean);

// ---------- 버전 표시와 자동 새로고침 (VER는 release.sh 가 바꿉니다) ----------
const VER = "202701012226";
$("ver").textContent = `버전 ${+VER.slice(4, 6)}월 ${+VER.slice(6, 8)}일 ${VER.slice(8, 10)}:${VER.slice(10, 12)}`;
async function refreshIfOld() {
  if (document.hidden || layer) return;
  try {
    const r = await fetch("ver.txt?" + Date.now(), { cache: "no-store" });
    const v = r.ok && (await r.text()).trim();
    if (!/^\d{12}$/.test(v) || v <= VER || sessionStorage.getItem("ver") === v) return;
    await fetch(location.pathname + location.search, { cache: "reload" });
    if (layer) return;
    sessionStorage.setItem("ver", v);
    location.reload();
  } catch {}
}

// ---------- 공지 ----------
if (CONFIG.notice.short) {
  $("noticeBar").hidden = false;
  $("noticeBar").innerHTML = `<b>안내</b> ${CONFIG.notice.short} <u>자세히</u>`;
}
if (CONFIG.notice.title) {
  $("notice").hidden = false;
  $("notice").innerHTML = `<h3>${CONFIG.notice.title}</h3>${CONFIG.notice.body.map((t) => `<p>${t}</p>`).join("")}<p class="sign">${CONFIG.notice.sign}</p>`;
}

// ---------- 예약 상태에 따른 버튼 문구 ----------
document.querySelectorAll("[data-cta]").forEach((el) => {
  if (isOpen) el.textContent = el.dataset.cta === "long" ? "사전 예약하기" : "예약하기";
});

// ---------- 일정·참가비·예약 ----------
(function renderApply() {
  const label = { open: isOpen ? "가능" : "예정", full: "마감", cancel: "취소" };
  $("weeks").innerHTML = CONFIG.weeks.map((week) => week.map((date, d) => {
    const [month, day] = date.split(" ");
    const slots = CONFIG.times.map((time, t) => {
      const state = CONFIG.sessionState[`${date} ${t + 1}회차`] || "open";
      return `<li class="${state}"><span>${time.split("~")[0]}</span><i>${label[state]}</i></li>`;
    }).join("");
    return `<div class="day"><p><b>${day.replace("일", "")}</b>${month} ${d ? "일요일" : "토요일"}</p><ul>${slots}</ul></div>`;
  }).join("")).join("");
  $("legend").textContent = CONFIG.times.map((t, i) => `${i + 1}회차 ${t}`).join("  ·  ") + "  ·  회차당 10~20명";

  const later = isOpen ? "예약 확정 안내 때 알려드립니다." : "예약을 열 때 함께 안내합니다.";
  const rows = [
    ["집결", "서울대학교병원 정문 앞"],
    ["강좌 장소", CONFIG.lecturePlace || later],
    ["결제", CONFIG.payment || later],
    ["환불", CONFIG.refund || later]
  ];
  if (CONFIG.contact) rows.push(["문의", CONFIG.contact]);
  $("info").innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");

  const names = { both: "강좌 + 투어 예약", tour: "투어만 예약", lecture: "강좌만 예약" };
  if (isOpen) {
    $("bookBtns").innerHTML = Object.keys(names).filter((k) => CONFIG.booking[k]).map((k, i) =>
      `<a class="btn ${i ? "" : "red"}" href="${CONFIG.booking[k]}" target="_blank" rel="noopener">${names[k]}</a>`).join("");
  } else {
    $("bookBtns").hidden = true;
    $("bookNote").hidden = false;
    $("bookNote").innerHTML = "<b>예약 준비 중입니다.</b> 신청서가 열리면 이곳에 예약 버튼이 생깁니다.";
  }
  $("footOperator").textContent = CONFIG.operator;
})();

// ---------- 서명·모금·문의: 주소가 있을 때만 버튼 표시 ----------
(function renderSlots() {
  const slot = (name) => document.querySelector(`[data-slot="${name}"]`);
  const link = (url, text) => `<a class="btn red" href="${url}" target="_blank" rel="noopener">${text}</a>`;
  const wait = (text) => `<p class="wait">${text}</p>`;
  slot("fundKim").innerHTML = CONFIG.fundKim ? `<p class="way">${CONFIG.fundKim}</p>` : wait("모금 방법은 정해지는 대로 공개합니다.");
  slot("inquiry").innerHTML = CONFIG.inquiryUrl ? link(CONFIG.inquiryUrl, "단체·기업 문의하기") : wait("문의 신청서를 준비하고 있습니다.");
})();

$("lectures").innerHTML = LECTURES.map((g) =>
  `<div><h4>${g.cat}</h4><ul>${g.items.map((x) => `<li><b>${x.t}</b>${x.d}</li>`).join("")}</ul></div>`).join("");

// ---------- 카드뉴스 띠 ----------
function renderStrip(set) {
  $("strip").innerHTML = CARDSETS[set].items.map(([file, cap], i) =>
    `<button type="button" data-set="${set}" data-i="${i}"><img src="./assets/cards/${file}" alt="${cap}" loading="lazy" /></button>`).join("");
  $("strip").scrollLeft = 0;
  document.querySelectorAll("#cnTabs button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.set === set));
}

// ---------- 자료 카드 ----------
function renderCards(filter) {
  $("filters").innerHTML = FILTERS.map(([k, name]) => `<button type="button" data-filter="${k}" aria-pressed="${k === filter}">${name}</button>`).join("");
  $("cards").innerHTML = ITEMS.filter((x) => filter === "all" || x.cat === filter).map((x) => `
    <button class="card" type="button" data-item="${x.id}">
      <img src="./assets/thumbs/${x.thumb}" alt="" loading="lazy" />
      <span class="card-text"><span class="kicker">${x.kicker}</span><b>${x.title}</b><span>${x.summary}</span></span>
    </button>`).join("");
}

// ---------- 창 열고 닫기 (상세 창 · 카드뉴스 공용) ----------
let layer = null, lastFocus = null;
function openLayer(el, focusEl) {
  if (layer) layer.hidden = true;
  else lastFocus = document.activeElement;
  layer = el; el.hidden = false;
  document.body.classList.add("locked");
  focusEl.focus();
}
function closeLayer() {
  if (!layer) return;
  layer.hidden = true; layer = null;
  document.body.classList.remove("locked");
  if (/^#(card-|thumbs)/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search);
  if (lastFocus) lastFocus.focus({ preventScroll: true });
}
function openItem(id) {
  const x = ITEMS.find((i) => i.id === id);
  $("modalKicker").textContent = x.kicker;
  $("modalTitle").textContent = x.title;
  $("modalBody").innerHTML = x.body;
  openLayer($("modal"), $("modalClose"));
  document.querySelector(".modal-box").scrollTop = 0;
}

// ---------- 카드뉴스 크게 보기. 주소 #card-a-3 처럼 바로 열 수 있습니다 ----------
const HASH = { A: "card-a", B: "card-b", T: "thumbs" };
let vSet = "A", vIdx = 0;
function showCard(set, i) {
  const items = CARDSETS[set].items;
  vSet = set; vIdx = Math.max(0, Math.min(items.length - 1, i));
  const [file, cap] = items[vIdx];
  $("vImg").src = `./assets/cards/${file}`; $("vImg").alt = cap;
  $("vTitle").textContent = CARDSETS[set].title;
  $("vCount").textContent = `${vIdx + 1} / ${items.length}`;
  $("vPrev").disabled = vIdx === 0; $("vNext").disabled = vIdx === items.length - 1;
  history.replaceState(null, "", `#${HASH[set]}-${vIdx + 1}`);
  if (layer !== $("viewer")) openLayer($("viewer"), $("vClose"));
}
function openFromHash() {
  const m = location.hash.match(/^#(card-a|card-b|thumbs)(?:-(\d+))?$/);
  if (m) showCard(Object.keys(HASH).find((k) => HASH[k] === m[1]), (+m[2] || 1) - 1);
}

// ---------- 메뉴 ----------
function toggleMenu(open) {
  $("nav").classList.toggle("open", open);
  $("menuBtn").setAttribute("aria-expanded", open);
  $("menuBtn").textContent = open ? "닫기" : "메뉴";
}
$("menuBtn").onclick = () => toggleMenu(!$("nav").classList.contains("open"));

// ---------- 클릭·키보드·손가락 넘기기 ----------
document.addEventListener("click", (e) => {
  const hit = (sel) => e.target.closest(sel);
  let el;
  if (hit("#nav a")) toggleMenu(false);
  else if ((el = hit("[data-viewer]"))) showCard(el.dataset.viewer, 0);
  else if ((el = hit("#strip button"))) showCard(el.dataset.set, +el.dataset.i);
  else if ((el = hit("#cnTabs button"))) renderStrip(el.dataset.set);
  else if ((el = hit("[data-filter]"))) renderCards(el.dataset.filter);
  else if ((el = hit("[data-item]"))) openItem(el.dataset.item);
  else if (e.target === $("modal") || e.target.classList.contains("viewer-stage")) closeLayer();
});
$("modalClose").onclick = $("vClose").onclick = closeLayer;
$("vPrev").onclick = () => showCard(vSet, vIdx - 1);
$("vNext").onclick = () => showCard(vSet, vIdx + 1);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { closeLayer(); toggleMenu(false); }
  if (layer === $("viewer") && e.key === "ArrowRight") showCard(vSet, vIdx + 1);
  if (layer === $("viewer") && e.key === "ArrowLeft") showCard(vSet, vIdx - 1);
  if (layer && e.key === "Tab") {
    const f = [...layer.querySelectorAll("button:not(:disabled), a[href]")];
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }
});
let startX = null;
$("viewer").addEventListener("touchstart", (e) => { startX = e.touches[0].clientX; }, { passive: true });
$("viewer").addEventListener("touchend", (e) => {
  const dx = e.changedTouches[0].clientX - startX;
  if (Math.abs(dx) > 40) showCard(vSet, vIdx + (dx < 0 ? 1 : -1));
});

// ---------- 휴대폰 하단 막대: 첫 화면과 예약란에서는 숨김 ----------
const seen = new Set();
new IntersectionObserver((list) => {
  list.forEach((x) => (x.isIntersecting ? seen.add(x.target.id) : seen.delete(x.target.id)));
  $("bottomBar").classList.toggle("show", seen.size === 0);
}).observe($("top"));
const applyWatch = new IntersectionObserver((list) => {
  list.forEach((x) => (x.isIntersecting ? seen.add("apply") : seen.delete("apply")));
  $("bottomBar").classList.toggle("show", seen.size === 0);
});
applyWatch.observe($("apply"));

renderStrip("A");
renderCards("all");
openFromHash();
window.addEventListener("hashchange", openFromHash);

refreshIfOld();
setInterval(refreshIfOld, 60000);
document.addEventListener("visibilitychange", refreshIfOld);
