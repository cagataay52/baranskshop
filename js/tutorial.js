/* SANDIK — ilk aylar için öğretici (S.tut = { s: adım }) */

const TUT_STEPS = [
  { t: "Bir il seç", x: () => PL().real ? "Haritada bir ile dokun. Partinin güçlü olduğu illeri korumak kadar kıl payı kaybettiğin illere gitmek de önemli; il arama kutusunu da kullanabilirsin." : `Haritada bir ile dokun. Genel merkezin ${PROVS[PL().hq].name} iyi bir başlangıç; il arama kutusunu da kullanabilirsin.`, hl: () => "#map", on: "select" },
  { t: "Miting yap", x: () => "Miting o ilde ve komşu illerde desteğini hızla artırır. Her eylem 1 eylem puanı harcar; ayda " + S.apMax + " puanın var.", hl: () => (UI.sel ? (UI.dtab === "kampanya" ? '[data-a="rally"]' : '[data-k="kampanya"]') : "#map"), on: "rally" },
  { t: "Teşkilatını büyüt", x: () => PL().real ? "Partinin 81 ilde teşkilatı var; zayıf olduğu illerde büyütmek oyları kalıcı biçimde artırır. Bir il seç ve teşkilatı büyüt." : "Teşkilat oyları kalıcı biçimde artırır. Genel seçime girmek için 41 ilde teşkilat gerekir. Bir il seç ve teşkilat aç ya da büyüt.", hl: () => (UI.sel ? (UI.dtab === "kampanya" ? '[data-a="office"]' : '[data-k="kampanya"]') : "#map"), on: "office" },
  { t: "Haritayı oku", x: () => "Harita modları farklı bilgiler gösterir. Desteğim modunda partinin nerede güçlü olduğunu görürsün.", hl: () => '[data-mode="destek"]', on: "mode:destek" },
  { t: "Ülke geneli", x: () => "Ülke sekmesinde TV münazarası, reklam filmi ve bağış gecesi gibi ulusal eylemler var.", hl: () => '[data-tab="ulke"]', on: "tab:ulke" },
  { t: "Zamanı başlat", x: () => "Oyun durmuş başlar. Oynat düğmesiyle takvim gün gün ilerler; 1×, 2×, 3× ve 5× hızı seçer. Ay bitince rakipler kampanya yapar, ekonomi değişir, gündem olayları çıkar. Boşluk tuşu zamanı durdurur.", hl: () => tutClock(), on: "play" },
  { t: "Yatırım yap", x: () => "Parti projeleri kalıcı itibar kazandırır. Bir il seç, Yatırım sekmesine geç ve bir parti projesi başlat. Halkın önceliklerine uyan projeler daha etkilidir.", hl: () => (UI.sel && UI.tab === "il" ? UI.dtab !== "yatirim" ? '[data-k="yatirim"]' : '.tier-parti:not(.off)' : UI.tab === "il" ? "#map" : '[data-tab="il"]'), on: "proj" },
  { t: "Anketleri izle", x: () => "Anket sekmesinde ulusal oy oranlarını, seçmen gruplarını ve rakiplerin hamlelerini izlersin. Tutumlarını da buradan belirlersin.", hl: () => '[data-tab="anket"]', on: "tab:anket" },
  { t: "Bir ay daha", x: () => "Gelirin her ay üye aidatı ve bağışlardan, her ocak da Hazine yardımından gelir. Parti sekmesinde hesabın ayrıntısı var. Zaman akarken ayın bitmesini bekle.", hl: () => tutClock(), on: "end" },
  { t: "Artık hazırsın", x: () => "İl sekmesindeki seçim takviminden adaylık şartlarını izle. Genel seçim Mayıs 2028'de; Meclis erken seçim kararı alırsa öne çekilir. Bol şans, Genel Başkan!", done: true },
];

/* yatay telefonda kitap açıkken zaman düğmesi kitabın üst çubuğundadır */
function tutClock() { return typeof bookMode === "function" && bookMode() && UI.book ? "#bookBar .bb-tc" : "#tclock"; }
function tutActive() { return S && S.tut && S.tut.s < TUT_STEPS.length; }

function tutEvent(key) {
  if (!tutActive()) return;
  const st = TUT_STEPS[S.tut.s];
  if (st.on && st.on === key) { S.tut.s++; S.tut.scrolled = false; renderTut(); }
}

function tutSkip() { S.tut = null; renderTut(); saveGame(); }

function renderTut() {
  const box = document.getElementById("tut");
  document.querySelectorAll(".tut-hl").forEach((el) => el.classList.remove("tut-hl"));
  if (!box) return;
  if (!tutActive()) { box.classList.add("hidden"); box.innerHTML = ""; return; }
  const i = S.tut.s, st = TUT_STEPS[i];
  box.classList.remove("hidden");
  box.innerHTML = `<div class="tut-top"><span class="tut-n">${i + 1}/${TUT_STEPS.length}</span><button class="tut-skip" data-tut="skip">Öğreticiyi kapat</button></div>
    <b>${st.t}</b><p>${st.x()}</p>
    <div class="tut-bar"><i style="width:${((i / (TUT_STEPS.length - 1)) * 100).toFixed(0)}%"></i></div>
    ${st.done ? `<button class="btn primary" data-tut="done">Oyuna başla</button>` : ""}`;
  if (st.hl) {
    const sel = st.hl();
    let el = sel && document.querySelector(sel);
    // telefonda: kapalı harita modu menüsü ya da kapalı alt sayfa
    if (el && el.closest("#mapmodes") && !document.getElementById("mapmodes").classList.contains("open") && getComputedStyle(el.parentNode).display === "none") el = document.querySelector("#mapmodes .mm-cur");
    if (el && el.closest("#panel") && typeof openSheet === "function") openSheet();
    // yatay telefonda yeni adım haritayı gösteriyorsa açık kitap kapanır
    if (el && el.closest(".stage") && typeof bookMode === "function" && bookMode() && UI.book && S.tut.bk !== i) setBook(false);
    S.tut.bk = i;
    if (el) {
      el.classList.add("tut-hl");
      if (!S.tut.scrolled && el.closest("#panel")) { S.tut.scrolled = true; setTimeout(() => el.isConnected && el.scrollIntoView({ block: "center", behavior: "smooth" }), 80); }
    }
  }
}

function bindTut() {
  const box = document.getElementById("tut");
  box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tut]"); if (!b) return;
    if (b.dataset.tut === "skip") { tutSkip(); toast("Öğretici kapatıldı. Menüden Nasıl oynanır? ekranına ulaşabilirsin.", "ok"); }
    if (b.dataset.tut === "done") { S.tut = null; renderTut(); saveGame(); SFX.good(); }
  });
}
