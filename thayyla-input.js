// Chế độ gõ ThăyyLă (Latin) và chuyển đổi nhanh chữ Thái <-> ThăyyLă.
(function () {
  "use strict";
  const ta = document.getElementById("tl-input");
  const preview = document.getElementById("preview");
  const previewLabel = document.getElementById("preview-label");

  const HIGH = "\u0304", MID = "\u0308", DOT = "\u0323", BREVE = "\u0306", CIRC = "\u0302", HORN = "\u031B";
  const COMB = /[\u0300-\u036f]/;

  // Quy tắc gõ ThăyyLă (theo bảng gõ tắt Gboard của tác giả), kiểu Telex:
  //   sau phụ âm: c = phụ âm cao ◌̄, n = phụ âm trung ◌̈,
  //               f ◌̀ (่)  t ◌̂ (้)  s ◌́ (๊)  r ◌̋ (๋, sắc kép)  w ◌̆ (็)  j chấm dưới (chữ câm ◌์)
  //               s, r chỉ dùng sau phụ âm trung
  //   nguyên âm: aa â, ee ê, oo ô, aw ă, ow ơ, uw ư, u7 ư, o7 ơ, 8 = nguyên âm ngắn (i8 ĭ, u78 ư̆…), dd đ
  //   gõ lại phím đó lần nữa để bỏ dấu và ra chữ thường (khcc → khc)
  const TONE_KEYS = { f: "\u0300", t: "\u0302", s: "\u0301", r: "\u030B", w: BREVE };
  const MID_ONLY = "sr";
  const HIGHABLE = ["kh", "ch", "th", "ph", "f", "s", "h"];
  const MIDABLE = ["j", "k", "t", "đ", "b", "p"];
  const LOWCONS = ["kh", "ch", "th", "ph", "f", "s", "h", "l", "m", "ng", "n", "r", "w", "y", "yn"];
  const DIGRAPHS = ["kh", "ch", "th", "ph", "ng", "yn"];

  // ---- Chữ cơ sở kèm dấu (làm trên chuỗi NFD) ----
  function graphemes(s) {
    const out = [];
    for (const ch of s) {
      if (COMB.test(ch) && out.length) out[out.length - 1].m += ch;
      else out.push({ b: ch, m: "" });
    }
    return out;
  }
  const lower = (g) => g.b.toLowerCase();
  const isVowel = (g) => !!g && (("aeiou".includes(lower(g)) && !(lower(g) === "o" && g.m.includes(MID))) || lower(g) === "x" || g.b === ":");
  const isLetter = (g) => !!g && /[a-zđ]/i.test(g.b);
  const isCons = (g) => isLetter(g) && !isVowel(g);

  function parse(g) {
    const v = isVowel(g);
    const st = { b: g.b, horn: false, dot: false, circ: false, breve: false, cls: "", tone: "", other: "" };
    for (const ch of g.m) {
      if (ch === HORN) st.horn = true;
      else if (ch === DOT) st.dot = true;
      else if (ch === HIGH || ch === MID) st.cls = ch;
      else if (v && ch === CIRC) st.circ = true;
      else if (v && ch === BREVE) st.breve = true;
      else if ("\u0300\u0301\u030B\u0309\u0302\u0306".includes(ch)) st.tone = ch;
      else st.other += ch;
    }
    return st;
  }
  // Thứ tự dấu: móc, chấm dưới, mũ, trăng, dấu nhóm, dấu thanh
  const build = (st) => ({ b: st.b, m: (st.horn ? HORN : "") + (st.dot ? DOT : "") + (st.circ ? CIRC : "") + (st.breve ? BREVE : "") + st.cls + st.tone + st.other });

  // Phụ âm vừa gõ (một chữ hoặc chữ đôi kh ch th ph ng yn): { start, base } hoặc null
  function lastCons(G) {
    const n = G.length, g = G[n - 1], p = G[n - 2];
    if (!isCons(g)) return null;
    if (p && isLetter(p) && !p.m.replace(/\u0323/g, "") && DIGRAPHS.includes(lower(p) + lower(g))) return { start: n - 2, base: lower(p) + lower(g) };
    return { start: n - 1, base: lower(g) };
  }

  function edit(fn) {
    const pos = ta.selectionStart, end = ta.selectionEnd;
    const before = ta.value.slice(0, pos).normalize("NFD");
    const G = graphemes(before);
    const res = fn(G);
    if (!res) return false;
    const nb = res.map((g) => g.b + g.m).join("").normalize("NFC");
    ta.value = nb + ta.value.slice(end);
    ta.selectionStart = ta.selectionEnd = nb.length;
    ta.dispatchEvent(new Event("input"));
    return true;
  }

  // Bật dấu trên chữ cuối; nếu đã có đúng dấu đó thì bỏ dấu và thêm chữ thường (gõ lặp để hoàn tác)
  function toggle(G, field, value, key) {
    const i = G.length - 1;
    const st = parse(G[i]);
    if (st[field] === value) { st[field] = field === "dot" ? false : ""; G[i] = build(st); G.push({ b: key, m: "" }); }
    else { st[field] = value; G[i] = build(st); }
    return G;
  }

  function vowelMark(G, flag, key) {
    const i = G.length - 1, st = parse(G[i]);
    if (st[flag]) { st[flag] = false; G[i] = build(st); G.push({ b: key, m: "" }); }
    else { st[flag] = true; G[i] = build(st); }
    return G;
  }

  function handleLatinKey(e) {
    const key = e.key;
    const lo = key.toLowerCase();

    return edit((G) => {
      const last = G[G.length - 1];

      // ---- Nguyên âm ----
      if (isVowel(last) && lower(last) !== "x" && last.b !== ":") {
        const lv = lower(last);
        if (lo === lv && "aeo".includes(lo) && !last.m.replace(CIRC, "")) {
          if (!last.m) { G[G.length - 1] = { b: last.b, m: CIRC }; return G; }       // aa → â
          G[G.length - 1] = { b: last.b, m: "" }; G.push({ b: key, m: "" }); return G; // âa → aa
        }
        if (lo === "w" && "aou".includes(lv)) return vowelMark(G, lv === "a" ? "breve" : "horn", key); // aw ă, ow ơ, uw ư
        if (key === "7" && "ou".includes(lv)) return vowelMark(G, "horn", key);                       // u7 ư, o7 ơ
        if (key === "8") return vowelMark(G, "breve", key);                                             // i8 ĭ, u78 ư̆…
        if (lo === "n" && lv === "o" && !last.m) { G[G.length - 1] = { b: last.b, m: MID }; return G; } // on → ö
        return null;
      }

      // ---- dd → đ ----
      if (lo === "d" && last && !last.m && lower(last) === "d") { G[G.length - 1] = { b: last.b === "d" ? "đ" : "Đ", m: "" }; return G; }
      if (lo === "d" && last && !last.m && lower(last) === "đ") { G[G.length - 1] = { b: last.b === "đ" ? "d" : "D", m: "" }; G.push({ b: key, m: "" }); return G; }

      // ---- Dấu trên phụ âm ----
      const L = lastCons(G);
      if (!L) return null;
      const st = parse(last);
      const isMid = st.cls === MID;

      if (lo === "c" && HIGHABLE.includes(L.base) && st.cls !== MID) return toggle(G, "cls", HIGH, key);
      if (lo === "n" && (MIDABLE.includes(L.base) || (L.base === "o" && isMid)) && st.cls !== HIGH) return toggle(G, "cls", MID, key);
      if (TONE_KEYS[lo] && (isMid || (!MID_ONLY.includes(lo) && LOWCONS.includes(L.base)))) return toggle(G, "tone", TONE_KEYS[lo], key);
      if (lo === "j" && (isMid || LOWCONS.includes(L.base))) {
        const on = !st.dot;
        for (let k = L.start; k < G.length; k++) { const s2 = parse(G[k]); s2.dot = on; G[k] = build(s2); }
        if (!on) G.push({ b: key, m: "" });
        return G;
      }
      return null;
    });
  }

  // ---- Chế độ gõ ----
  function setMode(mode, focus = true) {
    ta.dataset.mode = mode;
    document.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
    ta.lang = mode === "thai" ? "th" : "vi";
    if (focus) ta.focus();
  }

  // ---- Cách viết đã chọn (ภาษา thay cho พาสา…), lưu trong trình duyệt ----
  const DICT_KEY = "thayyla-spellings";
  let dict = {};
  try { dict = JSON.parse(localStorage.getItem(DICT_KEY)) || {}; } catch (_) { dict = {}; }
  window.ThayyLaDict = () => dict;

  // ---- Cách đọc người dùng sửa (ภาพยนตร์ → pha:phx-yxnṭ̈ṛ…), lưu trong trình duyệt ----
  const READ_KEY = "thayyla-readings";
  let readings = {};
  try { readings = JSON.parse(localStorage.getItem(READ_KEY)) || {}; } catch (_) { readings = {}; }
  window.ThayyLaReadings = () => readings;
  function setReading(thai, latin, defaultLatin) {
    latin = latin.trim().normalize("NFC");
    if (!latin || latin === defaultLatin) delete readings[thai]; else readings[thai] = latin;
    try { localStorage.setItem(READ_KEY, JSON.stringify(readings)); } catch (_) { /* chỉ dùng trong phiên này */ }
    updatePreview();
  }
  function choose(key, word) {
    if (word === key) delete dict[key]; else dict[key] = word;
    try { localStorage.setItem(DICT_KEY, JSON.stringify(dict)); } catch (_) { /* không lưu được thì chỉ dùng trong phiên này */ }
    updatePreview();
  }

  // ---- Chuyển đổi ----
  function convertNow() {
    const s = ta.selectionStart, e = ta.selectionEnd;
    const whole = s === e;
    const src = whole ? ta.value : ta.value.slice(s, e);
    if (!src.trim()) return;
    const toLatin = ThayyLa.hasThai(src);
    const out = ThayyLa.convertAuto(src, dict, readings);
    if (whole) {
      ta.value = out;
      ta.selectionStart = ta.selectionEnd = out.length;
    } else {
      ta.value = ta.value.slice(0, s) + out + ta.value.slice(e);
      ta.selectionStart = s; ta.selectionEnd = s + out.length;
    }
    setMode(toLatin ? "latin" : "thai");
    updatePreview();
  }

  function updatePreview() {
    const src = ta.value;
    document.getElementById("disp-count").textContent = [...src.normalize("NFC")].length;
    document.getElementById("disp-target").textContent = !src.trim() ? "-" : ThayyLa.hasThai(src) ? "ThăyyLă" : "Chữ Thái";
    if (!src.trim()) { preview.textContent = ""; previewLabel.textContent = "Xem trước bản chuyển"; return; }
    const toLatin = ThayyLa.hasThai(src);
    previewLabel.textContent = toLatin ? "ThăyyLă (từ chữ Thái) · bấm vào từ để sửa cách đọc" : "Chữ Thái (từ ThăyyLă) · bấm vào từ để chọn cách viết";
    closeMenu();
    if (toLatin) {
      preview.textContent = "";
      for (const part of ThayyLa.thaiToLatinParts(src, readings)) {
        if (!part.key) { preview.append(part.t); continue; }
        const span = document.createElement("span");
        span.className = "word";
        span.textContent = part.t;
        if (readings[part.key]) span.classList.add("chosen");
        span.addEventListener("click", (ev) => { ev.stopPropagation(); openReadingEditor(span, part.key, part.t); });
        preview.append(span);
      }
      return;
    }
    // Mỗi từ là một ô bấm được; từ mà từ điển không nhận thì gạch chân chấm
    preview.textContent = "";
    for (const part of ThayyLa.latinToThaiParts(src, dict, readings)) {
      if (!part.key) { preview.append(part.t); continue; }
      const span = document.createElement("span");
      span.className = "word";
      span.textContent = part.t;
      if (dict[part.key]) span.classList.add("chosen");
      else if (ThayyLa.wordScore(part.t) < 8) span.classList.add("doubtful");
      span.addEventListener("click", (ev) => { ev.stopPropagation(); openMenu(span, part.key, part.t); });
      preview.append(span);
    }
  }

  // Đặt bảng ngay dưới từ, không tràn ra mép phải màn hình (điện thoại)
  function placeMenu(r) {
    const left = Math.max(4, Math.min(r.left, document.documentElement.clientWidth - menu.offsetWidth - 4));
    menu.style.left = (window.scrollX + left) + "px";
    menu.style.top = (window.scrollY + r.bottom + 4) + "px";
  }

  // Danh sách cách viết hiện dưới từ được bấm
  let menu = null;
  function closeMenu() { if (menu) { menu.remove(); menu = null; } }
  function openMenu(span, key, current) {
    closeMenu();
    menu = document.createElement("div");
    menu.className = "spell-menu";
    for (const c of ThayyLa.spellingCandidates(key)) {
      const b = document.createElement("button");
      b.textContent = c.w;
      b.title = c.score >= 8 ? "có trong từ điển" : "từ điển không nhận";
      if (c.score >= 8) b.classList.add("known");
      if (c.w === current) b.classList.add("current");
      b.addEventListener("click", (ev) => { ev.stopPropagation(); choose(key, c.w); ta.focus(); });
      menu.append(b);
    }
    document.body.append(menu);
    const r = span.getBoundingClientRect();
    placeMenu(r);
  }
  // Ô sửa cách đọc một từ Thái: Enter lưu, Esc bỏ, nút "mặc định" trả về cách đọc theo quy tắc
  function openReadingEditor(span, thai, current) {
    closeMenu();
    const def = ThayyLa.thaiToLatin(thai, {});
    menu = document.createElement("div");
    menu.className = "spell-menu reading-editor";
    menu.addEventListener("click", (ev) => ev.stopPropagation());
    const label = document.createElement("span");
    label.textContent = thai;
    const input = document.createElement("input");
    input.value = current;
    input.spellcheck = false;
    const save = document.createElement("button");
    save.textContent = "lưu";
    save.addEventListener("click", () => setReading(thai, input.value, def));
    const reset = document.createElement("button");
    reset.textContent = "mặc định";
    reset.title = def;
    reset.addEventListener("click", () => setReading(thai, "", def));
    input.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") { ev.preventDefault(); setReading(thai, input.value, def); }
      if (ev.key === "Escape") closeMenu();
    });
    menu.append(label, input, save, reset);
    document.body.append(menu);
    const r = span.getBoundingClientRect();
    placeMenu(r);
    input.focus();
    input.select();
  }
  document.addEventListener("click", closeMenu);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });

  function copyPreview() {
    navigator.clipboard.writeText(preview.textContent).catch(() => {});
  }

  // Đăng ký trước script.js ở pha capture để chặn bàn phím chữ Thái khi đang gõ ThăyyLă
  ta.addEventListener("keydown", (e) => {
    if (e.ctrlKey && (e.key === "." || e.code === "Period")) {
      e.preventDefault(); e.stopImmediatePropagation();
      setMode(ta.dataset.mode === "thai" ? "latin" : "thai");
      return;
    }
    if (e.ctrlKey && e.key === "Enter") {
      e.preventDefault(); e.stopImmediatePropagation();
      convertNow();
      return;
    }
    if (ta.dataset.mode !== "latin") return;
    e.stopImmediatePropagation(); // không cho bàn phím chữ Thái xử lý
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    if (handleLatinKey(e)) e.preventDefault();
  }, true);

  ta.addEventListener("input", updatePreview);
  ta.addEventListener("keyup", updatePreview); // bàn phím chữ Thái sửa ta.value trực tiếp, không phát sự kiện input
  document.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
  document.getElementById("convert").addEventListener("click", convertNow);
  document.getElementById("copy-preview").addEventListener("click", copyPreview);
  window.ThayyLaLatinKey = handleLatinKey; // cho mobile-input.js
  setMode("latin", false);
  updatePreview();
})();
