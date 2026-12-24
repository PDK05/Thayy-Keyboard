// Tab So sánh: phiên chữ Lào và chữ Thái Việt theo kiểu ThăyyLă, và đọc to.
// Máy thường không có giọng Lào / Thái Đen (Google Dịch cũng không có giọng Lào), nên khi không có
// giọng đúng tiếng, chữ được đổi sang cách viết Thái tương ứng rồi đọc bằng giọng Thái (gần đúng).
(function (root) {
  "use strict";

  // ---------------- Lào -> cách viết Thái tương ứng ----------------
  const LAO_CONS = {
    "ກ": "ก", "ຂ": "ข", "ຄ": "ค", "ງ": "ง", "ຈ": "จ", "ສ": "ส", "ຊ": "ซ", "ຍ": "ญ", "ດ": "ด", "ຕ": "ต",
    "ຖ": "ถ", "ທ": "ท", "ນ": "น", "ບ": "บ", "ປ": "ป", "ຜ": "ผ", "ຝ": "ฝ", "ພ": "พ", "ຟ": "ฟ", "ມ": "ม",
    "ຢ": "อย", "ຣ": "ร", "ລ": "ล", "ວ": "ว", "ຫ": "ห", "ອ": "อ", "ຮ": "ฮ", "ໜ": "หน", "ໝ": "หม",
  };
  const LAO_SIMPLE = {
    "ະ": "ะ", "ັ": "ั", "າ": "า", "ິ": "ิ", "ີ": "ี", "ຶ": "ึ", "ື": "ื", "ຸ": "ุ", "ູ": "ู", "ເ": "เ", "ແ": "แ",
    "ໂ": "โ", "ໄ": "ไ", "ໃ": "ใ", "ຳ": "ำ", "່": "่", "້": "้", "໊": "๊", "໋": "๋", "໌": "์", "ໆ": "ๆ", "ຽ": "ย",
  };
  const isLaoCons = (c) => c !== undefined && (Object.prototype.hasOwnProperty.call(LAO_CONS, c));
  const LAO_TONES = "່້໊໋";

  // Một âm tiết Lào: [tiền nguyên âm] phụ âm đầu [ຼ / ຫ+phụ âm] [dấu trên/dưới, dấu thanh] [phần sau]
  function laoToThai(word) {
    const s = Array.from(word.normalize("NFC").replace(/ໍາ/g, "ຳ").replace(/ຫຼ/g, "ຫລ"));
    let out = "", i = 0;
    while (i < s.length) {
      const start = i;
      let pre = "";
      if ("ເແໂໄໃ".includes(s[i]) && isLaoCons(s[i + 1])) pre = s[i++];
      if (!isLaoCons(s[i])) { out += LAO_SIMPLE[s[i]] || s[i]; i++; continue; }
      // phụ âm cuối (không dấu, không nguyên âm theo sau): ຍ cuối = ย /j/
      if (!pre && start > 0 && !isLaoVowelAfter(s, i + 1) && !LAO_TONES.includes(s[i + 1] || "x") && s[i + 1] !== "ຽ" && !isLaoCons(s[i + 1]) || (!pre && start > 0 && isLaoCons(s[i + 1]) && /[\u0E80-\u0EFF]/.test(s[i - 1]) && !isLaoCons(s[i - 1]) && !"ເແໂໄໃ".includes(s[i - 1]))) {
        if (!"ເແໂໄໃ".includes(s[i - 1])) { out += s[i] === "ຍ" ? "ย" : LAO_CONS[s[i]]; i++; continue; }
      }
      let onset = LAO_CONS[s[i++]];
      if (onset === "ห" && isLaoCons(s[i]) && "ງຍນມລວຣ".includes(s[i])) onset += LAO_CONS[s[i++]];
      else if (s[i] === "ຼ") { onset += "ล"; i++; }
      let marks = "", tone = "";
      while (i < s.length && "ັິີຶືຸູົໍ່້໊໋".includes(s[i])) {
        if (LAO_TONES.includes(s[i])) tone = LAO_SIMPLE[s[i]]; else marks += s[i];
        i++;
      }
      const next = s[i], next2 = s[i + 1];
      const consAfter = isLaoCons(next) && next !== "ອ";
      let v;
      if (pre === "ເ" && marks === "ົ" && next === "າ") { v = "เ" + onset + tone + "า"; i++; }           // ເ◌ົາ = เ◌า
      else if (pre === "ເ" && marks.includes("ີ") && next === "ຍ") { v = "เ" + onset + tone + "ย"; i++; }   // ເ◌ີຍ = เ◌ย
      else if (pre === "ເ" && marks.includes("ີ") ) v = consAfter ? "เ" + onset + "ิ" + tone : "เ" + onset + tone + "อ"; // ເ◌ີ = เ◌อ / เ◌ิ◌
      else if (pre === "ເ" && marks.includes("ິ")) v = "เ" + onset + tone + "อะ";
      else if (pre === "ເ" && marks.includes("ື") && next === "ອ") { v = "เ" + onset + "ื" + tone + "อ"; i++; }
      else if (pre === "ເ" && marks.includes("ຶ") && next === "ອ") { v = "เ" + onset + "ื" + tone + "อะ"; i++; }
      else if (pre === "ເ" && marks.includes("ັ") && next === "ຍ") { v = "เ" + onset + "ี" + tone + "ยะ"; i++; }
      else if (pre === "ເ" && !marks && next === "ຍ" && !isLaoVowelAfter(s, i + 1)) { v = "เ" + onset + "ี" + tone + "ย"; i++; } // ເ◌ຍ = เ◌ีย
      else if (pre === "ເ" && marks === "ັ") v = "เ" + onset + "็" + tone;
      else if (pre === "ແ" && marks === "ັ") v = "แ" + onset + "็" + tone;
      else if (pre) v = (pre === "ໄ" ? "ไ" : pre === "ໃ" ? "ใ" : LAO_SIMPLE[pre]) + onset + tone;
      else if (next === "ຽ") { v = "เ" + onset + "ี" + tone + "ย"; i++; }                               // ◌ຽ◌ = เ◌ีย◌
      else if (marks === "ົ" && next === "ວ") { v = onset + "ั" + tone + "ว"; i++; }                     // ◌ົວ = ◌ัว
      else if (marks === "ົ") v = onset + tone;                                                         // ◌ົ◌ = âm ẩn o
      else if (marks === "ໍ") v = onset + tone + "อ";                                                   // ◌ໍ = ◌อ
      else if (marks === "ັ" && next === "ອ") { v = onset + "็" + tone + "อ"; i++; }                     // ◌ັອ◌
      else if (marks === "ື" && !consAfter) v = onset + "ื" + tone + "อ";                              // ມື = มือ
      else v = onset + Array.from(marks).map((c) => LAO_SIMPLE[c] || "").join("") + tone;
      out += v;
      if (i === start) i++;
    }
    return out;
  }
  function isLaoVowelAfter(s, k) { return s[k] !== undefined && "ະາັິີຶືຸູົໍ".includes(s[k]); }

  // ---------------- Thái Việt ----------------
  // [phiên, Thái Lan cho chữ thấp, Thái Lan cho chữ cao]; chữ thấp ứng với phụ âm cao/trung của Thái Lan,
  // chữ cao ứng với phụ âm thấp (xem ghi chú trong trang)
  const TV_CONS = [
    ["k", "k̈", "kh"], ["kh", "kh̄", "kh"], ["χ", "kh̄", "kh"], ["g", "k̈", "kh"], ["ng", "h̄ng", "ng"], ["j", "j̈", "ch"],
    ["ch", "ch̄", "ch"], ["s", "s̄", "s"], ["yn", "h̄yn", "yn"], ["đ", "đ̈", "đ̈"], ["t", "ẗ", "th"], ["th", "th̄", "th"],
    ["n", "h̄n", "n"], ["b", "b̈", "b̈"], ["p", "p̈", "ph"], ["ph", "ph̄", "ph"], ["f", "f̄", "f"], ["m", "h̄m", "m"],
    ["y", "h̄y", "y"], ["r", "h̄r", "r"], ["l", "h̄l", "l"], ["v", "h̄w", "w"], ["h", "h̄", "h"], ["ö", "ö", "ö"],
  ];
  const tvIndex = (c) => { const n = c.codePointAt(0) - 0xAA80; return n >= 0 && n < 48 ? n : -1; };
  const isTvCons = (c) => c !== undefined && tvIndex(c) >= 0;
  const inSet = (c, set) => c !== undefined && set.includes(c);
  const TV_PRE = "\uAAB5\uAAB6\uAAB9\uAABB\uAABC"; // ꪵ ꪶ ꪹ ꪻ ꪼ
  const TV_SIGN = "\uAAB0\uAAB1\uAAB2\uAAB3\uAAB4\uAAB7\uAAB8\uAABA\uAABD\uAABE";
  const TV_TONE1 = "\uAABF\uAAC0", TV_TONE2 = "\uAAC1\uAAC2"; // ꪿ ꫀ · ꫁ ꫂ
  const FINAL = { k: "k", b: "b", "đ": "đ", ng: "ng", n: "n", m: "m", y: "y", v: "u", "ö": "", kh: "k", g: "k", t: "đ", p: "b", j: "đ", s: "đ" };

  // Phân tích chữ Thái Việt thành âm tiết: { c: chỉ số phụ âm, hi, v: khoá nguyên âm, tone: 0/1/2, fin }
  function tvSyllables(word, variant) {
    const s = Array.from(word);
    const out = [];
    let i = 0;
    while (i < s.length) {
      let pre = "";
      if (inSet(s[i], TV_PRE) && isTvCons(s[i + 1])) pre = s[i++];
      if (!isTvCons(s[i])) { i++; continue; }
      const ci = tvIndex(s[i++]);
      let signs = "", tone = 0;
      while (i < s.length && (TV_SIGN.includes(s[i]) || TV_TONE1.includes(s[i]) || TV_TONE2.includes(s[i]))) {
        if (TV_TONE1.includes(s[i])) tone = 1; else if (TV_TONE2.includes(s[i])) tone = 2; else signs += s[i];
        i++;
      }
      // ◌ꪮ◌: ꪮ làm nguyên âm ɔ (có phụ âm cuối; Thái Trắng cả khi mở)
      let oVowel = false;
      if (!signs && (s[i] === "\uAAAE" || s[i] === "\uAAAF") && (isTvCons(s[i + 1]) && !inSet(s[i + 2], TV_PRE) && !inSet(s[i + 2], TV_SIGN) || variant === "don")) {
        oVowel = true; i++;
        while (TV_TONE1.includes(s[i]) || TV_TONE2.includes(s[i])) { tone = TV_TONE1.includes(s[i]) ? 1 : 2; i++; }
      }
      let v = tvVowel(pre, signs, oVowel, variant);
      // phụ âm cuối: phụ âm không mở đầu âm tiết sau
      let fin = "";
      if (isTvCons(s[i]) && !inSet(s[i + 1], TV_SIGN) && !inSet(s[i + 1], TV_TONE1) && !inSet(s[i + 1], TV_TONE2) && !inSet(s[i + 1], TV_PRE) &&
          !(s[i + 1] === "\uAAAE" && isTvCons(s[i + 2]))) {
        const f = TV_CONS[tvIndex(s[i]) >> 1][0];
        fin = FINAL[f] !== undefined ? FINAL[f] : f;
        i++;
        if (v === "ăm" && fin === "b" && variant === "don") { v = "ăm"; fin = ""; } // ◌ꪝꪾ Thái Trắng = am
      }
      if (v === "ăm" && fin === "b" && variant !== "don") { v = "ă"; fin = "b"; }   // ◌ꪚꪾ = ap
      out.push({ c: ci >> 1, hi: ci % 2 === 1, v, tone, fin });
    }
    return out;
  }
  function tvVowel(pre, signs, oVowel, variant) {
    const has = (c) => signs.includes(c);
    const don = variant === "don";
    if (pre === "\uAAB9") { // ꪹ
      if (has("\uAAB8")) return "ê";
      if (has("\uAAB7")) return "ơ";
      if (has("\uAAB1")) return "ău";
      return "ưâ";
    }
    if (pre === "\uAAB5") return "e";
    if (pre === "\uAAB6") return don ? "u" : "ô"; // Thái Trắng ꪶ◌ꪉ = uŋ
    if (pre === "\uAABB") return "âu";
    if (pre === "\uAABC") return "ăy";
    if (oVowel) return "o";
    if (has("\uAABE")) return "ăm";
    if (has("\uAABD")) return "ăn";
    if (has("\uAAB0")) return "ă";
    if (has("\uAAB1")) return "a:";
    if (has("\uAAB2")) return "i";
    if (has("\uAAB3")) return "ư";
    if (has("\uAAB4")) return "u";
    if (has("\uAAB7")) return don ? "ơ" : "o";
    if (has("\uAAB8")) return don ? "ê" : "iâ";
    if (has("\uAABA")) return don ? "ô" : "uâ";
    return "";
  }
  const TONE_LA = ["", "\u0300", "\u0302"];
  // Phiên ThăyyLă cho chữ Thái Việt: chữ cao thêm ◌̄, dấu 1 = ◌̀, dấu 2 = ◌̂ (đặt trên phụ âm đầu như ThăyyLă)
  function tvLatin(word, variant) {
    return word.split(/\s+/).map((w) => tvSyllables(w, variant).map((x) => {
      const base = TV_CONS[x.c][0];
      return (base + (x.hi ? "\u0304" : "") + TONE_LA[x.tone]).normalize("NFC") + x.v + x.fin;
    }).join("-")).join(" ");
  }
  // Cách viết Thái tương ứng (để đọc bằng giọng Thái)
  const LONG = { "ă": "ă", "i": "i:", "ư": "ư:", "u": "u:", "e": "e:", "ô": "ô:", "o": "o:", "ê": "ê:", "ơ": "ơ:", "iâ": "i:â", "ưâ": "ư:â", "uâ": "u:â" };
  function tvToThai(word, variant) {
    if (!root.ThayyLa) return "";
    return word.split(/\s+/).map((w) => tvSyllables(w, variant).map((x) => {
      const on = TV_CONS[x.c][x.hi ? 2 : 1];
      let v = x.v || "a:";
      if (v === "âu") v = "ăy";   // ꪻ◌ ứng với ใ◌ (ใบ)
      if (LONG[v] && !(x.fin && "ăiưu".includes(v))) v = LONG[v];
      const fin = x.fin === "đ" ? "đ̈" : x.fin === "b" ? "b̈" : x.fin === "k" ? "k̈" : x.fin;
      const la = (on + TONE_LA[x.tone]).normalize("NFC") + v + fin;
      return root.ThayyLa.latinToThai(la);
    }).join("")).join(" ");
  }

  // Cách viết Lào tương ứng, để đọc chữ Thái Việt bằng giọng Lào (gần đúng).
  // Chữ thấp ứng với phụ âm cao/trung của Lào, chữ cao ứng với phụ âm thấp; dấu 1 → ◌່, dấu 2 → ◌້.
  const TV_LO = [
    ["ກ", "ຄ"], ["ຂ", "ຄ"], ["ຂ", "ຄ"], ["ກ", "ຄ"], ["ຫງ", "ງ"], ["ຈ", "ຊ"], ["ສ", "ຊ"], ["ສ", "ຊ"], ["ຫຍ", "ຍ"],
    ["ດ", "ດ"], ["ຕ", "ທ"], ["ຖ", "ທ"], ["ໜ", "ນ"], ["ບ", "ບ"], ["ປ", "ພ"], ["ຜ", "ພ"], ["ຝ", "ຟ"], ["ໝ", "ມ"],
    ["ຢ", "ຍ"], ["ຫຼ", "ຣ"], ["ຫຼ", "ລ"], ["ຫວ", "ວ"], ["ຫ", "ຮ"], ["ອ", "ອ"],
  ];
  const LO_FIN = { k: "ກ", b: "ບ", "đ": "ດ", ng: "ງ", n: "ນ", m: "ມ", y: "ຍ", u: "ວ" };
  function tvToLao(word, variant) {
    return word.split(/\s+/).map((w) => tvSyllables(w, variant).map((x) => {
      const C = TV_LO[x.c][x.hi ? 1 : 0], T = ["", "\u0EC8", "\u0EC9"][x.tone], F = LO_FIN[x.fin] || "";
      const closed = !!F;
      switch (x.v) {
        case "ă": return closed ? C + "\u0EB1" + T + F : C + T + "ະ";
        case "a:": case "": return C + T + "າ" + F;
        case "i": return C + (closed ? "\u0EB4" : "\u0EB5") + T + F;
        case "ư": return C + (closed ? "\u0EB6" : "\u0EB7") + T + F;
        case "u": return C + (closed ? "\u0EB8" : "\u0EB9") + T + F;
        case "e": return "ແ" + C + T + F;
        case "ê": return "ເ" + C + T + F;
        case "ô": return closed ? C + "\u0EBB" + T + F : "ໂ" + C + T;
        case "o": return closed ? C + T + "ອ" + F : C + "\u0ECD" + T;
        case "ơ": return "ເ" + C + "\u0EB5" + T + F;
        case "iâ": return closed ? C + T + "ຽ" + F : "ເ" + C + T + "ຍ";
        case "ưâ": return "ເ" + C + "\u0EB7" + T + "ອ" + F;
        case "uâ": return closed ? C + T + "ວ" + F : C + "\u0EBB" + T + "ວ";
        case "ăy": return "ໄ" + C + T + F;
        case "âu": return "ໃ" + C + T + F;
        case "ău": return "ເ" + C + "\u0EBB" + T + "າ";
        case "ăn": return C + "\u0EB1" + T + "ນ";
        case "ăm": return C + T + "ຳ";
        default: return C + T + "າ" + F;
      }
    }).join("")).join(" ");
  }

  const api = { laoToThai, tvLatin, tvToThai, tvToLao, tvSyllables };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }
  root.Compare = api;

  // ---------------- Trang ----------------
  const voices = () => (root.speechSynthesis ? root.speechSynthesis.getVoices() : []);
  function speakLang(text, lang, fallbackThai) {
    const v = voices().find((x) => x.lang && x.lang.toLowerCase().startsWith(lang));
    if (v) {
      root.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.voice = v; u.lang = v.lang;
      const sel = document.querySelector(".speak-rate");
      u.rate = (sel && parseFloat(sel.value)) || 1;
      root.speechSynthesis.speak(u);
    } else if (root.ThayyLaSpeak) root.ThayyLaSpeak(fallbackThai);
  }
  function decorate() {
    document.querySelectorAll(".say-lo").forEach((el) => {
      const lo = el.textContent.trim();
      const th = laoToThai(lo);
      const la = root.ThayyLa ? root.ThayyLa.syllablesToLatin(th) : "";
      el.title = "bấm để nghe (" + th + ")";
      el.insertAdjacentHTML("afterend", ' <i class="tl">' + la + "</i>");
      el.addEventListener("click", () => speakLang(lo, "lo", th));
    });
    document.querySelectorAll(".say-tv").forEach((el) => {
      const variant = el.closest("[data-target]") ? el.closest("[data-target]").dataset.target : "dam";
      const tv = el.textContent.trim();
      const th = tvToThai(tv, variant);
      const loText = tvToLao(tv, variant);
      el.title = "bấm để nghe, đọc gần đúng bằng giọng Lào (" + loText + ") hoặc giọng Thái (" + th + ")";
      el.insertAdjacentHTML("afterend", ' <i class="tl">' + tvLatin(tv, variant) + "</i>");
      // không có giọng Thái Đen: mượn giọng Lào (Edge có sẵn), không có nữa thì giọng Thái
      el.addEventListener("click", () => speakLang(loText, "lo", th));
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", decorate); else decorate();
})(typeof window !== "undefined" ? window : globalThis);
