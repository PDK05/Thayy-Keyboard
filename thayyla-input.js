// Chế độ gõ ThăyyLă (Latin) và chuyển đổi nhanh chữ Thái <-> ThăyyLă.
(function () {
  "use strict";
  const ta = document.getElementById("tl-input");
  const preview = document.getElementById("preview");
  const previewLabel = document.getElementById("preview-label");

  const HIGH = "\u0304", MID = "\u0308", DOT = "\u0323", BREVE = "\u0306", CIRC = "\u0302", HORN = "\u031B";
  const TONE_CYCLE = ["", "\u0300", "\u0302", "\u0301", "\u0309", "\u0306"]; // ่ ้ ๊ ๋ ็
  const CLASS_CYCLE = ["", HIGH, MID];
  const COMB = /[\u0300-\u036f]/;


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
  const isLetter = (g) => g && /[a-zđ]/i.test(g.b);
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
      else if ("\u0300\u0301\u0309\u0302\u0306".includes(ch)) st.tone = ch;
      else st.other += ch;
    }
    return st;
  }
  // Thứ tự dấu: móc, chấm dưới, mũ, trăng, dấu nhóm, dấu thanh
  const build = (st) => ({ b: st.b, m: (st.horn ? HORN : "") + (st.dot ? DOT : "") + (st.circ ? CIRC : "") + (st.breve ? BREVE : "") + st.cls + st.tone + st.other });

  // Phụ âm mang dấu thanh: phụ âm đứng ngay trước cụm nguyên âm cuối cùng của âm tiết đang gõ
  function onsetIndex(G) {
    let i = G.length - 1;
    let start = i;
    while (start >= 0 && (isLetter(G[start]) || G[start].b === ":")) start--;
    start++;
    if (start > i) return -1;
    let k = i;
    while (k >= start && isCons(G[k])) k--;
    if (k < start) return i; // chưa có nguyên âm: dấu lên phụ âm cuối cùng
    while (k >= start && isVowel(G[k])) k--;
    return k >= start && isCons(G[k]) ? k : -1;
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

  function cycleMark(G, idx, field, cycle) {
    const st = parse(G[idx]);
    const n = (cycle.indexOf(st[field]) + 1) % cycle.length;
    st[field] = cycle[n];
    G[idx] = build(st);
    return G;
  }

  function handleLatinKey(e) {
    const key = e.key;
    const lo = key.toLowerCase();

    if (key === "'") {
      return edit((G) => { const i = onsetIndex(G); return i < 0 ? null : cycleMark(G, i, "tone", TONE_CYCLE); });
    }
    if (lo === "q") {
      return edit((G) => {
        const last = G[G.length - 1];
        if (last && lower(last) === "o") return cycleMark(G, G.length - 1, "cls", ["", MID]); // o → ö (อ)
        const i = isCons(last) ? G.length - 1 : onsetIndex(G);
        return i < 0 ? null : cycleMark(G, i, "cls", CLASS_CYCLE);
      });
    }
    if (lo === "v") {
      return edit((G) => {
        const i = G.length - 1;
        if (!isCons(G[i])) return null;
        const st = parse(G[i]); st.dot = !st.dot; G[i] = build(st); return G;
      });
    }
    if (lo === "w") {
      return edit((G) => {
        const i = G.length - 1, g = G[i];
        if (!g || !"aeiou".includes(lower(g)) || g.m.includes(MID)) return null;
        const st = parse(g);
        if (st.breve) { st.breve = false; G[i] = build(st); G.push({ b: key, m: "" }); }
        else { st.breve = true; G[i] = build(st); }
        return G;
      });
    }
    if (lo === "z") {
      return edit((G) => {
        const i = G.length - 1, g = G[i];
        if (!g || !"uo".includes(lower(g)) || g.m.includes(MID)) return null;
        const st = parse(g);
        if (st.horn) { st.horn = false; G[i] = build(st); G.push({ b: key, m: "" }); }
        else { st.horn = true; G[i] = build(st); }
        return G;
      });
    }
    if (lo === "a" || lo === "e" || lo === "o") {
      return edit((G) => {
        const i = G.length - 1, g = G[i];
        if (!g || lower(g) !== lo) return null;
        if (!g.m) { G[i] = { b: g.b, m: CIRC }; return G; }               // aa → â
        if (g.m === CIRC) { G[i] = { b: g.b, m: "" }; G.push({ b: key, m: "" }); return G; } // âa → aa
        return null;
      });
    }
    if (lo === "d") {
      return edit((G) => {
        const i = G.length - 1, g = G[i];
        if (!g || g.m) return null;
        if (g.b === "d" || g.b === "D") { G[i] = { b: g.b === "d" ? "đ" : "Đ", m: "" }; return G; } // dd → đ
        if (g.b === "đ" || g.b === "Đ") { G[i] = { b: g.b === "đ" ? "d" : "D", m: "" }; G.push({ b: key, m: "" }); return G; }
        return null;
      });
    }
    return false;
  }

  // ---- Chế độ gõ ----
  function setMode(mode, focus = true) {
    ta.dataset.mode = mode;
    document.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
    ta.lang = mode === "thai" ? "th" : "vi";
    if (focus) ta.focus();
  }

  // ---- Chuyển đổi ----
  function convertNow() {
    const s = ta.selectionStart, e = ta.selectionEnd;
    const whole = s === e;
    const src = whole ? ta.value : ta.value.slice(s, e);
    if (!src.trim()) return;
    const toLatin = ThayyLa.hasThai(src);
    const out = ThayyLa.convertAuto(src);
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
    previewLabel.textContent = toLatin ? "ThăyyLă (từ chữ Thái)" : "Chữ Thái (từ ThăyyLă)";
    preview.textContent = ThayyLa.convertAuto(src);
  }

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
  setMode("latin", false);
  updatePreview();
})();
