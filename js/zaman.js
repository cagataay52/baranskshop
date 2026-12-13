/* SANDIK — zaman akışı.
   Takvim gün gün ilerler: durdur, 1×, 2×, 3×, 5×. Ay bitince ay sonu kendiliğinden işler (onEndTurn).
   Pencere açıkken, ay geçişinde, seçim ekranında ve sekme arka plandayken zaman durur.
   S.day: ayın günü. Hız kayda yazılmaz; oyun her açılışta durmuş başlar. */

const TIME_SPEEDS = [1, 2, 3, 5];
const TIME_DAY_MS = 1500; // 1×'te bir günün süresi (ms): ay ≈ 45 / 22 / 15 / 9 sn
const timeDayMs = (v) => TIME_DAY_MS / v;
const TM = { spd: 0, last: 1, t: 0, pend: 0, warned: -1, bound: false };
try { const v = +localStorage.getItem("sandik_spd"); if (TIME_SPEEDS.includes(v)) TM.last = v; } catch (e) {}

const monthDays = (y, m) => new Date(y, m + 1, 0).getDate();
const timeDay = () => (S && S.day ? S.day : 1);
const fmtDay = () => `${timeDay()} ${fmtDate(S.date.y, S.date.m)}`;
const pauseAtMonth = () => { try { return localStorage.getItem("sandik_mpause") === "1"; } catch (e) { return false; } };
const setPauseAtMonth = (on) => { try { localStorage.setItem("sandik_mpause", on ? "1" : "0"); } catch (e) {} };

function gameShown() { const g = document.getElementById("scr-game"); return !!(g && !g.classList.contains("hidden") && typeof S !== "undefined" && S && S.parties); }

/* zamanı durduran durumlar */
function timeBlocked() {
  if (document.hidden || !gameShown() || (typeof turnBusy !== "undefined" && turnBusy) || document.querySelector(".modal-back:not(.closing), .mflip")) { TM.pend = 0; return true; }
  // açılmayı bekleyen olay ya da kurultay: kısa süre bekle, açılmadıysa olayı göster
  if (S.pendingEvent || S.kurNow || S.successionNow) {
    const now = performance.now();
    if (!TM.pend) TM.pend = now;
    if (now - TM.pend < 2500) return true;
    TM.pend = 0;
    if (S.pendingEvent && typeof showEvent === "function") { showEvent(); return true; }
    return false;
  }
  TM.pend = 0;
  return false;
}

function setSpeed(v, quiet) {
  v = TIME_SPEEDS.includes(v | 0) ? v | 0 : 0;
  const was = TM.spd;
  TM.spd = v;
  if (v) { TM.last = v; try { localStorage.setItem("sandik_spd", String(v)); } catch (e) {} }
  clearTimeout(TM.t); TM.t = 0;
  if (v) TM.t = setTimeout(timeStep, timeDayMs(v));
  else if (was && gameShown()) saveGame();
  if (!quiet && was !== v) { if (typeof SFX !== "undefined") SFX.click(); if (v && !was && typeof tutEvent === "function") tutEvent("play"); }
  timeSync();
}
const timeToggle = () => setSpeed(TM.spd ? 0 : TM.last);
/* kitap çubuğundaki tek düğme hızları sırayla gezer: 1× → 2× → 3× → 5× → 1× */
const timeNext = (v) => TIME_SPEEDS[(TIME_SPEEDS.indexOf(v) + 1) % TIME_SPEEDS.length];

function timeStep() {
  TM.t = 0;
  if (!TM.spd) return;
  if (timeBlocked()) { TM.t = setTimeout(timeStep, 300); timeSync(); return; }
  const dim = monthDays(S.date.y, S.date.m), d = timeDay() + 1;
  // Devlet katmanı her gün işler: birlikler yürür, muharebeler ve işgaller ilerler
  if (typeof dvDay === "function") dvDay();
  if (d > dim) {
    timeMonthEnd();
  } else {
    S.day = d;
    // ayın bitmesine 5 gün kala kullanılmamış eylem puanı uyarısı (ayda bir)
    if (dim - d === 4 && S.ap > 0 && TM.warned !== S.turn) { TM.warned = S.turn; toast(`Ayın bitmesine 5 gün: ${S.ap} eylem puanın duruyor`, ""); }
    timeSync();
  }
  if (TM.spd) TM.t = setTimeout(timeStep, timeDayMs(TM.spd));
}

function timeMonthEnd() {
  onEndTurn();
  if (pauseAtMonth() && TM.spd) setSpeed(0, true);
}

/* tarih, ay çubuğu ve düğmeler: gün değişiminde yalnız bu küçük parçalar güncellenir */
function timeSync() {
  if (typeof S === "undefined" || !S || !S.date) return;
  const dim = monthDays(S.date.y, S.date.m), d = timeDay(), run = TM.spd > 0, blocked = run && timeBlocked();
  const sd = document.querySelector("#hud-stats .s-date .v"); if (sd) sd.textContent = fmtDay();
  const tb = document.getElementById("tbDate"); if (tb) tb.textContent = fmtDay();
  const pr = document.getElementById("tbProg"); if (pr) pr.style.transform = `scaleX(${(d / dim).toFixed(4)})`;
  document.querySelectorAll(".tclock, .bb-tc").forEach((tc) => {
    tc.classList.toggle("run", run); tc.classList.toggle("hold", blocked);
    const pp = tc.querySelector(".tc-pp");
    if (pp) { pp.innerHTML = icon(run ? "pause" : "play", 18, 2.2); pp.setAttribute("aria-label", run ? "Zamanı durdur" : "Zamanı başlat"); pp.title = run ? "Durdur (Boşluk)" : "Başlat (Boşluk)"; }
    tc.querySelectorAll("[data-spd]").forEach((b) => { const on = TM.spd === +b.dataset.spd; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
    const cy = tc.querySelector(".tc-cy"); if (cy) cy.textContent = (TM.spd || TM.last) + "×";
  });
  const st = document.getElementById("tbState");
  if (st) { st.textContent = !run ? "Durdu" : blocked ? "Bekliyor" : TM.spd + "× hız"; st.className = "tb-st" + (run ? (blocked ? " hold" : " run") : ""); }
}

function timeClockHTML() {
  return `<button class="tc-pp" type="button" data-tc="pp" aria-label="Zamanı başlat">${icon("play", 18, 2.2)}</button>
    <span class="tc-seg" role="group" aria-label="Zaman hızı">${TIME_SPEEDS.map((v) => `<button type="button" data-spd="${v}" aria-pressed="false" title="${v}× hız (${v})">${v}×</button>`).join("")}</span>
    <button class="tc-cy" type="button" data-tc="cy" aria-label="Hızı değiştir">1×</button>`;
}

function bindTime() {
  if (TM.bound) return; TM.bound = true;
  const tc = document.getElementById("tclock");
  if (tc) tc.innerHTML = timeClockHTML();
  /* kitap çubuğunda (yatay telefon) küçük kopya: oynat ve hız */
  const bb = document.querySelector("#bookBar [data-bk=prev]");
  if (bb) bb.insertAdjacentHTML("beforebegin", `<span class="bb-tc" role="group" aria-label="Zaman akışı"><button class="iconbtn tc-pp" type="button" data-tc="pp" aria-label="Zamanı başlat">${icon("play", 18, 2.2)}</button><button class="tc-cy" type="button" data-tc="cy" aria-label="Hızı değiştir">1×</button></span>`);
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".tclock button, .bb-tc button"); if (!b) return;
    if (b.dataset.tc === "pp") timeToggle();
    else if (b.dataset.tc === "cy") setSpeed(timeNext(TM.spd || TM.last));
    else if (b.dataset.spd) setSpeed(TM.spd === +b.dataset.spd ? 0 : +b.dataset.spd);
    buzz(8);
  });
  /* klavye: Boşluk durdurur/başlatır, 1-2-3 ve 5 hızı seçer (4 de 5×) */
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !gameShown() || document.querySelector(".modal-back")) return;
    const t = e.target;
    if (t && t.closest && t.closest("input, textarea, select, [contenteditable]")) return;
    if (e.key === " " || e.code === "Space") {
      if (t && t.closest && t.closest("button, a, [role=button], [tabindex]") && t !== document.body) return;
      e.preventDefault(); timeToggle();
    } else if (e.key === "1" || e.key === "2" || e.key === "3") setSpeed(+e.key);
    else if (e.key === "4" || e.key === "5") setSpeed(5);
  });
  /* sekme arka plana geçince kayıt; geri gelince göstergeler tazelenir */
  document.addEventListener("visibilitychange", () => { if (document.hidden) { if (gameShown() && TM.spd) saveGame(); } else timeSync(); });
}

/* yeni oyun ya da kayıt açılınca zaman durmuş başlar */
function timeReset() { if (S && !S.day) S.day = 1; TM.pend = 0; TM.warned = -1; setSpeed(0, true); }
