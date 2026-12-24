// ThăyyLă: chuyển đổi giữa chữ Thái và cách ghi Latin ThăyyLă (theo tài liệu ThăyyLă4).
// Chỉ có hàm thuần, không đụng DOM, để chạy được cả trong trình duyệt lẫn Node.
(function (root) {
  "use strict";

  // ---- Dấu kết hợp dùng trong ThăyyLă ----
  const HIGH = "\u0304";   // ◌̄ phụ âm cao
  const MID = "\u0308";    // ◌̈ phụ âm trung
  const DOT = "\u0323";    // ◌̣ chữ câm (ไม้ทัณฑฆาต ◌์)
  const BREVE = "\u0306";  // ◌̆ trên phụ âm = ไม้ไต่คู้ ◌็ (vd. ก็ k̈̆)
  const HORN = "\u031B";
  const CIRC = "\u0302";

  // Dấu thanh: chữ Thái -> dấu Latin đặt trên phụ âm đầu
  const TONE_TH2LA = { "่": "\u0300", "้": "\u0302", "๊": "\u0301", "๋": "\u0309" }; // ๋ = ◌̉ hỏi
  // Dấu Latin trên phụ âm -> chữ Thái
  const TONE_LA2TH = { "\u0300": "่", "\u0302": "้", "\u0301": "๊", "\u030B": "๋", "\u0309": "๋", "\u0306": "็" }; // ◌̋ (sắc kép) cũng đọc là ๋
  // Dấu thanh gõ lên nguyên âm (kiểu tiếng Việt) cũng được chấp nhận, trừ ̂ và ̆ vì đó là dấu nguyên âm
  const TONE_ON_VOWEL = { "\u0300": "่", "\u0301": "๊", "\u030B": "๋", "\u0309": "๋" };

  // ---- Phụ âm: chữ Thái -> [ghi Latin, nhóm h/m/l] ----
  const CONS = {
    "ก": ["k", "m"], "ข": ["kh", "h"], "ฃ": ["kh", "h"], "ค": ["kh", "l"], "ฅ": ["kh", "l"], "ฆ": ["kh", "l"],
    "ง": ["ng", "l"], "จ": ["j", "m"], "ฉ": ["ch", "h"], "ช": ["ch", "l"], "ซ": ["s", "l"], "ฌ": ["ch", "l"],
    "ญ": ["yn", "l"], "ฎ": ["đ", "m"], "ฏ": ["t", "m"], "ฐ": ["th", "h"], "ฑ": ["th", "l"], "ฒ": ["th", "l"],
    "ณ": ["n", "l"], "ด": ["đ", "m"], "ต": ["t", "m"], "ถ": ["th", "h"], "ท": ["th", "l"], "ธ": ["th", "l"],
    "น": ["n", "l"], "บ": ["b", "m"], "ป": ["p", "m"], "ผ": ["ph", "h"], "ฝ": ["f", "h"], "พ": ["ph", "l"],
    "ฟ": ["f", "l"], "ภ": ["ph", "l"], "ม": ["m", "l"], "ย": ["y", "l"], "ร": ["r", "l"], "ล": ["l", "l"],
    "ว": ["w", "l"], "ศ": ["s", "h"], "ษ": ["s", "h"], "ส": ["s", "h"], "ห": ["h", "h"], "ฬ": ["l", "l"],
    "อ": ["o", "m"], "ฮ": ["h", "l"],
  };

  // ---- Phụ âm: ghi Latin -> chữ Thái (chữ mặc định; các chữ cùng âm khác nằm trong ALT) ----
  const LA_CONS = {
    kh: { H: "ข", L: "ค" }, ch: { H: "ฉ", L: "ช" }, th: { H: "ถ", L: "ท" }, ph: { H: "ผ", L: "พ" },
    f: { H: "ฝ", L: "ฟ" }, s: { H: "ส", L: "ซ" }, h: { H: "ห", L: "ฮ" },
    k: { M: "ก" }, j: { M: "จ" }, "đ": { M: "ด" }, d: { M: "ด" }, t: { M: "ต" }, b: { M: "บ" }, p: { M: "ป" },
    o: { M: "อ" },
    ng: { L: "ง" }, yn: { L: "ญ" }, y: { L: "ย" }, n: { L: "น" }, m: { L: "ม" }, r: { L: "ร" }, l: { L: "ล" },
    w: { L: "ว" },
  };
  const DIGRAPHS = ["kh", "ch", "th", "ph", "ng", "yn"];

  // Các chữ Thái cùng âm, để người dùng đổi nhanh bằng = / - sau khi chuyển
  const ALT = [
    ["ข", "ฃ"], ["ค", "ฆ", "ฅ"], ["ฉ"], ["ช", "ฌ"], ["ถ", "ฐ"], ["ท", "ธ", "ฑ", "ฒ"],
    ["ผ"], ["พ", "ภ"], ["ส", "ศ", "ษ"], ["ด", "ฎ"], ["ต", "ฏ"], ["น", "ณ"], ["ล", "ฬ"], ["ไ", "ใ"],
  ];

  // Phụ âm ghép thật/giả trong tài liệu, cộng ห/อ dẫn
  const CLUSTERS = new Set(["กร", "กล", "กว", "คร", "ขร", "คล", "ขล", "คว", "ขว", "ตร", "ทร", "ปร", "ปล",
    "พร", "พล", "ผล", "จร", "ซร", "ศร", "สร"]);
  const H_LED = "งญนมยรลว";

  const PRE = "เแโไใ";
  const MIDV = "ัิีึืุู็";
  const TONES = "่้๊๋";
  const isThaiCons = (c) => c !== undefined && Object.prototype.hasOwnProperty.call(CONS, c);
  const isThai = (c) => c !== undefined && c >= "\u0E00" && c <= "\u0E7F";

  function isClusterPair(a, b) {
    return CLUSTERS.has(a + b) || (a === "ห" && H_LED.includes(b)) || (a === "อ" && b === "ย");
  }

  // Ghi Latin một phụ âm Thái: chữ + dấu chữ câm + dấu nhóm + dấu thanh, chuẩn hoá NFC
  function romanCons(c, tone, silent) {
    const [base, cls] = CONS[c];
    const mark = cls === "h" ? HIGH : cls === "m" ? MID : "";
    // chữ câm: chấm dưới trên mọi chữ của chữ đôi (ข์ = ḳḥ̄, ง์ = ṇg̣), theo bảng gõ
    const b = silent ? Array.from(base).map((x) => x + DOT).join("") : base;
    return (b + mark + (tone || "")).normalize("NFC");
  }
  function romanFinal(c) {
    if (c === "ว") return "u";
    return romanCons(c, "", false);
  }

  // Phụ âm ở vị trí k có phải là phụ âm đầu của âm tiết sau không (đi kèm dấu nguyên âm / thanh)
  function isOnsetLike(s, k) {
    const n = s[k + 1];
    if (n === undefined) return false;
    if (MIDV.includes(n) || TONES.includes(n) || "ะาำ".includes(n)) return true;
    if (n === "ร" && s[k + 2] === "ร") return true; // C + รร: ธรรม
    // phụ âm ghép đứng đầu âm tiết sau: ขระ, ขวา…
    return isThaiCons(n) && isClusterPair(s[k], n) && isOnsetLike(s, k + 1);
  }

  // Phân tích một âm tiết Thái bắt đầu tại i. Trả về { t: chuỗi Latin, n: vị trí kế } hoặc null.
  function parseThaiSyllable(s, i) {
    const c0 = s[i];
    if (c0 === "ฤ" || c0 === "ฦ") {
      const b = c0 === "ฤ" ? "r" : "l";
      if (s[i + 1] === "ๅ") return { t: b + "ư:", n: i + 2 };
      return { t: b + "ư\u0306", n: i + 1 };
    }
    let pre = "";
    let j = i;
    if (PRE.includes(s[j]) && isThaiCons(s[j + 1])) { pre = s[j]; j++; }
    if (!isThaiCons(s[j])) return null;

    // Phụ âm đầu (có thể là phụ âm ghép hoặc ห/อ dẫn)
    let onset = [s[j]];
    j++;
    if (isThaiCons(s[j]) && s[j + 1] !== "์" && isClusterPair(onset[0], s[j]) &&
        !(s[j + 1] === "ร" && s[j] === "ร")) {
      onset.push(s[j]);
      j++;
    }

    // Dấu nguyên âm trên/dưới và dấu thanh (thứ tự nào cũng được)
    let mid = "", tone = "";
    while (j < s.length && (MIDV.includes(s[j]) || TONES.includes(s[j]))) {
      if (TONES.includes(s[j])) tone = s[j]; else mid = s[j];
      j++;
    }

    let v = null;          // chuỗi nguyên âm Latin, "x" = âm ẩn
    let closedOk = true;   // nguyên âm có thể nhận phụ âm cuối không
    let breveCons = false; // ก็
    const at = (k) => s[j + k];

    if (pre === "เ") {
      if (mid === "ี" && at(0) === "ย") {
        j++;
        if (at(0) === "ะ") { j++; v = "ĭâ"; closedOk = false; } else v = "i:â";
      } else if (mid === "ื" && at(0) === "อ") {
        j++;
        if (at(0) === "ะ") { j++; v = "ư\u0306â"; closedOk = false; } else v = "ư:â";
      } else if (mid === "็") v = "ê\u0306";
      else if (mid === "ิ") v = "ơ:";
      else if (!mid && at(0) === "า" && at(1) === "ะ") { j += 2; v = "ŏ"; closedOk = false; }
      else if (!mid && at(0) === "า") { j++; v = "ău"; closedOk = false; }
      else if (!mid && at(0) === "อ" && at(1) === "ะ") { j += 2; v = "â"; closedOk = false; }
      else if (!mid && at(0) === "อ") { j++; v = "ơ:"; closedOk = false; }
      else if (!mid && at(0) === "ะ") { j++; v = "ê\u0306"; closedOk = false; }
      else if (!mid && at(0) === "ย" && !isOnsetLike(s, j)) { j++; v = "ơ:y"; closedOk = false; }
      else v = "ê:";
    } else if (pre === "แ") {
      if (mid === "็") v = "ĕ";
      else if (at(0) === "ะ") { j++; v = "ĕ"; closedOk = false; }
      else v = "e:";
    } else if (pre === "โ") {
      if (at(0) === "ะ") { j++; v = "ô\u0306"; closedOk = false; } else v = "ô:";
    } else if (pre === "ไ" || pre === "ใ") {
      v = "ăy";
    } else if (mid === "ั") {
      if (at(0) === "ว" && at(1) === "ะ") { j += 2; v = "ŭâ"; closedOk = false; }
      else if (at(0) === "ว") { j++; v = "u:â"; }
      else v = "ă";
    } else if (mid === "ิ") v = "ĭ";
    else if (mid === "ี") v = "i:";
    else if (mid === "ึ") v = "ư\u0306";
    else if (mid === "ื") { if (at(0) === "อ") { j++; closedOk = false; } v = "ư:"; }
    else if (mid === "ุ") v = "ŭ";
    else if (mid === "ู") v = "u:";
    else if (mid === "็") {
      if (at(0) === "อ") { j++; v = "ŏ"; } else { v = ""; breveCons = true; closedOk = false; }
    } else if (at(0) === "ะ") { j++; v = "ă"; closedOk = false; }
    else if (at(0) === "า") { j++; v = "a:"; }
    else if (at(0) === "ำ") { j++; v = "ăm"; closedOk = false; }
    else if (at(0) === "อ" && !isOnsetLike(s, j)) { j++; v = "o:"; }
    else if (at(0) === "ร" && at(1) === "ร") { j += 2; v = "rr"; }
    // ◌ว◌ (อัว có phụ âm cuối): tài liệu ghi w + âm ẩn x, vd. สวย s̄wxy
    else if (at(0) === "ว" && isThaiCons(at(1)) && at(2) !== "์" && !isOnsetLike(s, j + 1)) { j++; v = "wx"; }
    else v = "x";

    // Phụ âm cuối
    let fin = "";
    if (closedOk && isThaiCons(s[j]) && s[j + 1] !== "์" && !isOnsetLike(s, j)) {
      fin = romanFinal(s[j]);
      j++;
    }
    // รร đọc như âm ẩn x: ธรรม thxm; không có phụ âm cuối thì ร cuối làm phụ âm cuối: บรร b̈xr
    if (v === "rr") {
      v = "x";
      if (!fin) fin = "r";
    }
    // Phụ âm ghép mà không có nguyên âm lẫn phụ âm cuối: thực ra là C + âm ẩn + phụ âm cuối (กร, พร, ผล…)
    if (v === "x" && onset.length === 2 && !fin) {
      fin = romanFinal(onset[1]);
      onset = [onset[0]];
    }
    // Chữ câm có ไม้ทัณฑฆาต: C์, CC์, Cิ์, Cุ์
    let silent = "";
    for (;;) {
      if (isThaiCons(s[j]) && s[j + 1] === "์") { silent += romanCons(s[j], "", true); j += 2; }
      else if (isThaiCons(s[j]) && isThaiCons(s[j + 1]) && s[j + 2] === "์") {
        silent += romanCons(s[j], "", true) + romanCons(s[j + 1], "", true); j += 3;
      } else if (isThaiCons(s[j]) && "ิุ".includes(s[j + 1] || "") && s[j + 2] === "์") {
        silent += romanCons(s[j], "", true); j += 3;
      } else break;
    }

    // Chữ câm giữa vần rồi mới tới phụ âm cuối: การ์ด k̈a:ṛđ̈, ฟิล์ม fĭḷm
    if (silent && !fin && closedOk && v !== "" && isThaiCons(s[j]) && s[j + 1] !== "์" && !isOnsetLike(s, j)) {
      silent += romanFinal(s[j]);
      j++;
    }

    const last = onset.length - 1;
    const toneLa = breveCons ? BREVE : (TONE_TH2LA[tone] || "");
    const on = onset.map((c, k) => romanCons(c, k === last ? toneLa : "", false)).join("");
    return { t: (on + v + fin + silent).normalize("NFC"), n: j };
  }

  // Tách từ tiếng Thái bằng từ điển ICU của trình duyệt (Intl.Segmenter); không có thì để nguyên cả chuỗi
  const segmenter = typeof Intl !== "undefined" && Intl.Segmenter
    ? new Intl.Segmenter("th", { granularity: "word" }) : null;
  function splitWords(s) {
    return segmenter ? Array.from(segmenter.segment(s), (x) => x.segment) : [s];
  }

  // Cách đọc có sẵn cho những từ mà quy tắc không đoán được (âm ẩn ◌ะ giữa các yếu tố Pali–Sanskrit…),
  // lấy từ tài liệu ThăyyLă4. Người dùng thêm/sửa được ngay trên trang.
  const READINGS = {
    "ภาพยนตร์": "pha:phx-yxnṭ̈ṛ",
    "คุณภาพ": "khŭnx-pha:ph",
    "ผลไม้": "ph̄xlx-m̂ăy",
    "มหาวิทยาลัย": "mx-h̄a:-wĭ-thx-ya:-lăy",
    "วีรชน": "wi:-rx-chxn",
    "คณบดี": "khx-nx-b̈x-đ̈i:",
    "ตั๊กแตน": "ẗ́ăk̈x-ẗe:n",
    "จรวด": "j̈x-rwxđ̈",
    "วัฒนธรรม": "wăthx-nx-thxm",
    "ธรรม": "thxm",
    "กรรม": "k̈xm",
  };

  // Chữ Thái -> ThăyyLă theo từng từ: { t: chữ Latin, key: từ Thái nếu là một từ }.
  // Âm tiết trong một từ nối bằng "-", các từ cách nhau bằng dấu cách, ký tự khác giữ nguyên.
  // readings: { từ Thái: cách đọc } của người dùng, ưu tiên hơn bảng có sẵn.
  function thaiToLatinParts(text, readings) {
    const look = (w) => (readings && readings[w]) || READINGS[w];
    const words = splitWords(text.normalize("NFC"));
    const parts = [];
    let prevThaiWord = false;
    for (let i = 0; i < words.length; i++) {
      let w = words[i];
      const isThaiWord = /[\u0E01-\u0E4E]/.test(w);
      if (w === " " && prevThaiWord) { parts.push({ t: "  " }); prevThaiWord = false; continue; }
      if (!isThaiWord) { parts.push({ t: w }); prevThaiWord = false; continue; }
      if (prevThaiWord) parts.push({ t: " " });
      // bộ tách từ có thể cắt một từ trong bảng thành vài khúc (ผล|ไม้): thử ghép tối đa 3 khúc
      let reading = null;
      for (let n = Math.min(3, words.length - i); n >= 1 && !reading; n--) {
        const joined = words.slice(i, i + n).join("");
        if (look(joined)) { reading = look(joined); w = joined; i += n - 1; }
      }
      parts.push({ t: reading || syllablesToLatin(w), key: w });
      prevThaiWord = true;
    }
    return parts;
  }

  function thaiToLatin(text, readings) {
    return thaiToLatinParts(text, readings).map((p) => p.t).join("");
  }

  function syllablesToLatin(s) {
    let out = "";
    let i = 0;
    let prevSyl = false;
    while (i < s.length) {
      const r = isThai(s[i]) ? parseThaiSyllable(s, i) : null;
      if (r) {
        out += (prevSyl ? "-" : "") + r.t;
        prevSyl = true;
        i = r.n;
      } else {
        out += s[i];
        prevSyl = false;
        i++;
      }
    }
    return out;
  }

  // ---------------------------------------------------------------------------
  // ThăyyLă -> chữ Thái
  // ---------------------------------------------------------------------------

  // Nguyên âm Latin -> dạng Thái mở (o) và đóng (c): [trước, trên/dưới, sau]
  const VOWELS = {};
  function addV(keys, o, c) { for (const k of keys) VOWELS[k.normalize("NFC")] = { o, c: c || o }; }
  addV(["ă", "a"], ["", "", "ะ"], ["", "ั", ""]);
  addV(["a:"], ["", "", "า"]);
  addV(["ĭ", "i"], ["", "ิ", ""]);
  addV(["i:"], ["", "ี", ""]);
  addV(["ư\u0306", "ư"], ["", "ึ", ""]);
  addV(["ư:"], ["", "ื", "อ"], ["", "ื", ""]);
  addV(["ŭ", "u"], ["", "ุ", ""]);
  addV(["u:"], ["", "ู", ""]);
  addV(["ê\u0306", "ê"], ["เ", "", "ะ"], ["เ", "็", ""]);
  addV(["ê:"], ["เ", "", ""]);
  addV(["ĕ", "e"], ["แ", "", "ะ"], ["แ", "็", ""]);
  addV(["e:"], ["แ", "", ""]);
  addV(["ô\u0306", "ô"], ["โ", "", "ะ"], ["", "", ""]);
  addV(["ô:"], ["โ", "", ""]);
  addV(["ŏ", "o"], ["เ", "", "าะ"], ["", "็", "อ"]);
  addV(["o:"], ["", "", "อ"]);
  addV(["â"], ["เ", "", "อะ"]);
  addV(["ơ:", "ơ"], ["เ", "", "อ"], ["เ", "ิ", ""]);
  addV(["ĭâ", "iâ"], ["เ", "ี", "ยะ"]);
  addV(["i:â"], ["เ", "ี", "ย"]);
  addV(["ư\u0306â", "ưâ"], ["เ", "ื", "อะ"]);
  addV(["ư:â"], ["เ", "ื", "อ"]);
  addV(["ŭâ", "uâ"], ["", "ั", "วะ"]);
  addV(["u:â"], ["", "ั", "ว"], ["", "", "ว"]);
  addV(["ăm", "am"], ["", "", "ำ"]);
  addV(["ăy", "ay"], ["ไ", "", ""]);
  addV(["ău", "au"], ["เ", "", "า"]);
  addV(["x"], ["", "", ""]);
  const VOWEL_KEYS = Object.keys(VOWELS).sort((a, b) => b.length - a.length);

  const COMBINING = /[\u0300-\u036f]/;
  const VOWEL_BASES = "aeiouxym"; // y, m chỉ để so được "ăy"/"ăm"; tự chúng là phụ âm

  // Tách chuỗi NFD thành các chữ cơ sở kèm dấu
  function graphemes(s) {
    const out = [];
    for (const ch of s.normalize("NFD")) {
      if (COMBINING.test(ch) && out.length) out[out.length - 1].m += ch;
      else out.push({ b: ch, m: "" });
    }
    return out;
  }
  const isLatinLetter = (b) => /[a-zđ]/i.test(b);

  // Dấu nguyên âm của một chữ (giữ breve/mũ/móc), dạng NFC để so với bảng
  function vowelSym(g) {
    let m = "";
    if (g.m.includes(HORN)) m += HORN;
    if (g.m.includes(CIRC)) m += CIRC;
    if (g.m.includes(BREVE)) m += BREVE;
    return (g.b.toLowerCase() + m).normalize("NFC");
  }
  function vowelTone(g) {
    for (const k in TONE_ON_VOWEL) if (g.m.includes(k)) return TONE_ON_VOWEL[k];
    return "";
  }

  // Đổi chuỗi chữ cơ sở thành token: C (phụ âm), V (nguyên âm), SEP (ký tự khác)
  function tokenizeLatin(text) {
    const g = graphemes(text);
    const toks = [];
    let k = 0;
    while (k < g.length) {
      const cur = g[k];
      const lo = cur.b.toLowerCase();
      if (!isLatinLetter(cur.b) && cur.b !== ":" && cur.b !== "ː") {
        toks.push({ type: "SEP", text: (cur.b + cur.m).normalize("NFC") });
        k++;
        continue;
      }
      // ö = phụ âm อ; o không dấu hai chấm chấm = nguyên âm
      const isO = lo === "o" && cur.m.includes(MID);
      const isVowelAt = (q) => g[q] && "aeiouăâêôơư".includes(g[q].b.toLowerCase()) && !(g[q].b.toLowerCase() === "o" && g[q].m.includes(MID));
      // Phụ âm
      if (!VOWEL_BASES.includes(lo) || isO || lo === "y" || lo === "m") {
        let base = lo, marks = cur.m, len = 1;
        const nx = g[k + 1];
        // chữ đôi: chữ đầu không dấu, hoặc chỉ có chấm dưới (c̣ḥ̄, ṭḥ̄ theo bảng gõ)
        if (nx && !cur.m.replace(DOT, "") && DIGRAPHS.includes(lo + nx.b.toLowerCase())) {
          base = lo + nx.b.toLowerCase(); marks = nx.m + (cur.m.includes(DOT) ? DOT : ""); len = 2;
        }
        const entry = LA_CONS[base];
        if (!entry) { toks.push({ type: "SEP", text: g.slice(k, k + len).map((x) => x.b + x.m).join("").normalize("NFC") }); k += len; continue; }
        let th;
        if (marks.includes(HIGH) && entry.H) th = entry.H;
        else if (marks.includes(MID) && entry.M) th = entry.M;
        else th = entry.L || entry.M || entry.H;
        let tone = "";
        for (const t in TONE_LA2TH) if (marks.includes(t)) tone = TONE_LA2TH[t];
        toks.push({ type: "C", th, tone, silent: marks.includes(DOT) });
        k += len;
        continue;
      }
      // Nguyên âm: so khớp dài nhất trong bảng
      let best = null, bestLen = 0, str = "", tone = "";
      for (let n = 0; n < 5 && k + n < g.length; n++) {
        const gn = g[k + n];
        const b = gn.b.toLowerCase();
        if (b === ":" || b === "ː") str += ":";
        else if (VOWEL_BASES.includes(b) && !(b === "o" && gn.m.includes(MID))) str += vowelSym(gn);
        else break;
        if (VOWELS[str]) { best = str; bestLen = n + 1; }
      }
      if (!best) { toks.push({ type: "SEP", text: (cur.b + cur.m).normalize("NFC") }); k++; continue; }
      // "ăy" + n + (không phải nguyên âm) = ◌ัญ, không phải ไ◌น
      // "ăy"/"ăm"/"ău" mà ngay sau là nguyên âm thì y/m/u là phụ âm đầu âm tiết sau
      if (/[ymu]$/.test(best) && best.length > 1 && isVowelAt(k + bestLen)) {
        best = best.slice(0, -1); bestLen -= 1;
      }
      // "ăy" + n + (không phải nguyên âm) = ◌ัญ, không phải ไ◌น
      if ((best === "ăy" || best === "ay") && g[k + bestLen] && g[k + bestLen].b === "n" && !isVowelAt(k + bestLen + 1)) {
        best = best === "ăy" ? "ă" : "a"; bestLen = 1;
      }
      for (let n = 0; n < bestLen; n++) tone = tone || vowelTone(g[k + n]);
      // u đứng sau một nguyên âm = phụ âm cuối ว (a:u, ê:u, i:âu…)
      const prev = toks[toks.length - 1];
      if (best === "u" && prev && prev.type === "V" && prev.key !== "x") {
        toks.push({ type: "C", th: "ว", tone: "", silent: false });
      } else {
        toks.push({ type: "V", key: best, tone });
      }
      k += bestLen;
    }
    return toks;
  }

  function renderSyllable(onset, v, coda) {
    const realCoda = coda.filter((c) => !c.silent);
    const closed = realCoda.length > 0;
    let form = closed ? VOWELS[v.key].c : VOWELS[v.key].o;
    if ((v.key === "ơ:" || v.key === "ơ") && realCoda[0] && realCoda[0].th === "ย") form = ["เ", "", ""];
    if (!onset.length) onset = [{ th: "อ", tone: "", silent: false }];
    let tone = v.tone || "";
    for (const c of onset) if (c.tone) tone = c.tone;
    const cons = (c) => c.th + (c.silent ? "์" : "");
    // ◌ว◌ (w + âm ẩn + phụ âm cuối, vd. ช่วย ch̀wxy): ว là nguyên âm, dấu thanh đặt trước ว
    if (v.key === "x" && closed && onset.length > 1 && onset[onset.length - 1].th === "ว") {
      const head = onset.slice(0, -1).map(cons).join("");
      return head + tone + "ว" + coda.map((c, k) => c.th + (c.silent && !(coda[k + 1] && coda[k + 1].silent) ? "์" : "")).join("");
    }
    const codaStr = coda.map((c, k) => c.th + (c.silent && !(coda[k + 1] && coda[k + 1].silent) ? "์" : "") + (c.tone === "็" ? "็" : "")).join("");
    return form[0] + onset.map(cons).join("") + form[1] + tone + form[2] + codaStr;
  }

  // Một đoạn liền (không có dấu tách): chia âm tiết theo vị trí nguyên âm
  function renderRun(toks) {
    const vIdx = [];
    toks.forEach((t, i) => { if (t.type === "V") vIdx.push(i); });
    if (!vIdx.length) return toks.map((c) => c.th + (c.silent ? "์" : "") + (c.tone || "")).join("");
    let out = "";
    let start = 0;
    for (let n = 0; n < vIdx.length; n++) {
      const vi = vIdx[n];
      const next = n + 1 < vIdx.length ? vIdx[n + 1] : toks.length;
      // phụ âm giữa nguyên âm này và nguyên âm sau
      const between = toks.slice(vi + 1, next).filter((t) => t.type === "C");
      let codaLen;
      if (n + 1 === vIdx.length) codaLen = between.length;      // hết đoạn: tất cả là phụ âm cuối
      else if (between.length <= 1) codaLen = 0;               // 1 phụ âm: thuộc âm tiết sau
      else codaLen = 1;                                        // ≥2: phụ âm đầu tiên là phụ âm cuối
      // phụ âm câm luôn đi theo âm tiết trước
      while (codaLen < between.length && between[codaLen].silent) codaLen++;
      const onset = toks.slice(start, vi).filter((t) => t.type === "C");
      out += renderSyllable(onset, toks[vi], between.slice(0, codaLen));
      start = vi + 1 + codaLen;
    }
    return out;
  }

  // ThăyyLă -> chữ Thái, trả về từng mảnh: { t: chữ Thái, key: cách viết mặc định nếu là một từ }.
  // "-" nối âm tiết bị bỏ đi. Chữ Thái viết liền: một dấu cách giữa hai từ ThăyyLă bị bỏ,
  // hai dấu cách trở lên thành một dấu cách thật. dict: { cách viết mặc định: cách viết đã chọn }.
  // Bảng từ vựng dùng ngược: cách viết mặc định của cách đọc -> từ Thái (pha:phx-yxnṭ̈ṛ -> ภาพยนตร์)
  const revCache = new Map();
  function reverseReadings(readings) {
    const all = Object.assign({}, READINGS, readings || {});
    const sig = JSON.stringify(all);
    if (revCache.has(sig)) return revCache.get(sig);
    const rev = {};
    for (const [th, la] of Object.entries(all)) {
      const parts = latinToThaiParts(la, null, false).filter((x) => x.key);
      if (parts.length === 1) rev[parts[0].key] = th;
    }
    revCache.clear();
    revCache.set(sig, rev);
    return rev;
  }

  function latinToThaiParts(text, dict, readings) {
    const rev = readings === false ? {} : reverseReadings(readings);
    const toks = tokenizeLatin(text);
    const parts = [];
    let run = [], word = "", spaces = "", afterWord = false;
    const flushRun = () => { if (run.length) word += renderRun(run); run = []; };
    const flushWord = () => {
      flushRun();
      if (word) {
        parts.push({ t: (dict && dict[word]) || rev[word] || word, key: word });
        afterWord = true;
      }
      word = "";
    };
    const flushSpaces = (nextIsWord) => {
      if (!spaces) return;
      if (afterWord && nextIsWord && spaces === " ") { /* ranh giới từ: viết liền */ }
      else if (/^ +$/.test(spaces)) parts.push({ t: " " });
      else parts.push({ t: spaces });
      spaces = "";
    };
    for (const t of toks) {
      if (t.type === "SEP" && (t.text === "-" || t.text === "‐")) { flushRun(); continue; }
      if (t.type === "SEP" && t.text === " ") { flushWord(); spaces += " "; continue; }
      if (t.type === "SEP") {
        flushWord();
        flushSpaces(false);
        afterWord = false;
        parts.push({ t: t.text });
      } else {
        flushSpaces(true);
        run.push(t);
      }
    }
    flushWord();
    flushSpaces(false);
    return parts;
  }

  function latinToThai(text, dict, readings) {
    return latinToThaiParts(text, dict, readings).map((p) => p.t).join("");
  }

  const hasThai = (text) => /[\u0E01-\u0E5B]/.test(text);

  // Tự chọn chiều: có chữ Thái thì sang ThăyyLă, không thì sang chữ Thái
  function convertAuto(text, dict, readings) {
    return hasThai(text) ? thaiToLatin(text, readings) : latinToThai(text, dict, readings);
  }

  // ---------------------------------------------------------------------------
  // Gợi ý cách viết: thay các chữ cùng âm (ส/ศ/ษ, พ/ภ, ท/ธ/ฑ/ฒ, ไ/ใ…) và chấm theo từ điển
  // tiếng Thái của trình duyệt. Từ điển này không phân biệt được hết, nên chỉ dùng để sắp xếp
  // gợi ý, người dùng tự chọn.
  // ---------------------------------------------------------------------------
  const ALT_OF = {};
  for (const g of ALT) for (const c of g) ALT_OF[c] = g;
  const CONTEXTS = [["แมว", "กิน"], ["คน", "ดี"], ["ใน", "ของ"], ["ที่", "และ"], ["เป็น", "ไม่"],
    ["กับ", "ได้"], ["จาก", "มาก"], ["เขา", "จะ"], ["", "ครับ"], ["ว่า", ""]];
  const scoreCache = new Map();

  // Số ngữ cảnh (0–10) mà bộ tách từ giữ nguyên w thành một từ riêng: cao = giống từ có trong từ điển
  function wordScore(w) {
    if (!segmenter) return 0;
    if (scoreCache.has(w)) return scoreCache.get(w);
    let n = 0;
    for (const [a, b] of CONTEXTS) {
      const got = Array.from(segmenter.segment(a + w + b), (x) => x.segment);
      const exp = [a, w, b].filter(Boolean);
      if (got.length === exp.length && got.every((x, i) => x === exp[i])) n++;
    }
    scoreCache.set(w, n);
    return n;
  }

  // Các cách viết của một từ, cách tốt nhất trước; luôn có cách viết mặc định
  // ăy viết được là ไ◌ / ใ◌ hoặc ◌ัย: ไม้ ↔ มั้ย. Trả về mọi dạng của từ.
  function ayForms(word) {
    let forms = [word];
    const re = /[ไใ]([\u0E01-\u0E2E])([่้๊๋]?)/g;
    const hits = [...word.matchAll(re)];
    for (const m of hits.slice(0, 4)) {
      const alt = [];
      for (const f of forms) {
        const i = f.indexOf(m[0]);
        if (i >= 0) alt.push(f.slice(0, i) + m[1] + "ั" + m[2] + "ย" + f.slice(i + m[0].length));
      }
      forms = forms.concat(alt);
    }
    // âm ẩn x có thể là รร (thxm = ธรรม): chèn รร giữa hai phụ âm liền nhau
    const isC = (c) => c >= "\u0E01" && c <= "\u0E2E";
    const extra = [];
    for (const f of forms) {
      const a = Array.from(f);
      let n = 0;
      for (let i = 0; i + 1 < a.length && n < 3; i++) {
        if (isC(a[i]) && isC(a[i + 1]) && a[i + 1] !== "ร" && a[i] !== "ร" && !(i > 0 && "เแโไใ".includes(a[i - 1]))) {
          extra.push(a.slice(0, i + 1).join("") + "รร" + a.slice(i + 1).join(""));
          n++;
        }
      }
      if (a.length && isC(a[a.length - 1]) && a[a.length - 1] === "ร" && isC(a[a.length - 2] || "")) {
        extra.push(f + "ร"); // b̈xr → บรร
      }
    }
    return forms.concat(extra);
  }

  function spellingCandidates(word, max = 10) {
    const chars = Array.from(word);
    let combos = [];
    for (const form of ayForms(word)) {
      let cs = [""];
      for (const c of Array.from(form)) {
        const opts = ALT_OF[c] || [c];
        const next = [];
        for (const pre of cs) for (const o of opts) next.push(pre + o);
        cs = next.length > 400 ? next.slice(0, 400) : next;
      }
      combos = combos.concat(cs);
    }
    // Phạt chữ hiếm và cách viết lạ, để khi điểm từ điển bằng nhau thì cách viết thường gặp đứng trước
    const RARE = { "ฅ": 5, "ฃ": 5, "ฌ": 3, "ฏ": 3, "ฑ": 3, "ฒ": 3, "ฬ": 3, "ฎ": 2, "ฐ": 2, "ษ": 2,
      "ศ": 1, "ณ": 1, "ธ": 1, "ภ": 1, "ฆ": 1, "ใ": 1 };
    const count = (str, sub) => str.split(sub).length - 1;
    const penalty = (w) => {
      let p = 0;
      for (const c of w) p += RARE[c] || 0;
      p += Math.max(0, count(w, "รร") - count(word, "รร")) + Math.max(0, count(w, "ัย") - count(word, "ัย"));
      return p;
    };
    return combos
      .map((w) => ({ w, score: wordScore(w), penalty: penalty(w) }))
      .sort((x, y) => y.score - x.score || x.penalty - y.penalty)
      .filter((c, i) => i < max || c.w === word);
  }

  const api = { thaiToLatin, thaiToLatinParts, syllablesToLatin, latinToThai, latinToThaiParts, convertAuto, hasThai, ALT, wordScore, spellingCandidates };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.ThayyLa = api;
})(typeof window !== "undefined" ? window : globalThis);
