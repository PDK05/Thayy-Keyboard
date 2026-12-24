// Đọc to chữ Thái.
// 1. Máy/trình duyệt có giọng Thái (Chrome có "Google ไทย") -> Web Speech API, chạy offline.
// 2. Không có -> giọng Google Dịch qua mạng (endpoint translate_tts không chính thức, gửi đoạn văn lên Google).
// Ô ThăyyLă được chuyển sang chữ Thái rồi mới đọc.
(function () {
  "use strict";
  const synth = window.speechSynthesis || null;
  const buttons = document.querySelectorAll("[data-speak]");

  let voices = [];
  function loadVoices() {
    voices = synth ? synth.getVoices() : [];
    const v = thaiVoice();
    document.querySelectorAll(".voice-name").forEach((el) => { el.textContent = v ? v.name : "Google Dịch (qua mạng)"; });
  }
  // Ưu tiên giọng Google tiếng Thái, sau đó giọng Thái bất kỳ
  function thaiVoice() {
    const th = voices.filter((v) => v.lang && v.lang.toLowerCase().replace("_", "-").startsWith("th"));
    return th.find((v) => /google/i.test(v.name)) || th[0] || null;
  }
  loadVoices();
  if (synth) synth.addEventListener("voiceschanged", loadVoices);

  // Chrome hay ngắt câu dài với giọng Google, nên chia thành đoạn ngắn theo dấu cách / xuống dòng
  function chunks(text, max = 180) {
    const out = [];
    for (const part of text.split(/(?<=[\s。.!?ฯ])/)) {
      if (!part.trim()) continue;
      const last = out[out.length - 1];
      if (last !== undefined && (last + part).length <= max) out[out.length - 1] = last + part;
      else for (let i = 0; i < part.length; i += max) out.push(part.slice(i, i + max));
    }
    return out;
  }

  let speakingBtn = null;
  let audio = null;      // phát giọng Google Dịch
  let queue = [];
  function resetButton() {
    if (speakingBtn) speakingBtn.textContent = "🔊 đọc";
    speakingBtn = null;
  }
  function stopAll() {
    if (synth) synth.cancel();
    queue = [];
    // gỡ handler trước khi dừng, để việc bỏ nguồn âm thanh không bị coi là lỗi tải
    if (audio) { audio.onended = null; audio.onerror = null; audio.pause(); audio.removeAttribute("src"); audio = null; }
    resetButton();
  }

  // Giọng Google Dịch: phát lần lượt từng đoạn (mỗi yêu cầu tối đa ~200 ký tự)
  function playOnline(parts, rate) {
    queue = parts.slice();
    const next = () => {
      const p = queue.shift();
      if (p === undefined) { audio = null; resetButton(); return; }
      audio = new Audio("https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=th&q=" + encodeURIComponent(p));
      audio.playbackRate = rate;
      audio.onended = next;
      const url = audio.src;
      audio.onerror = () => {
        stopAll();
        showMsg(url);
      };
      const a = audio;
      // bị dừng giữa chừng (AbortError) không phải lỗi tải
      a.play().catch((err) => { if (err && err.name === "AbortError") return; if (a.onerror) a.onerror(); });
    };
    next();
  }

  // Báo lỗi giọng Google bằng một dòng nhỏ (không dùng alert vì nó chặn cả trang)
  function showMsg(url) {
    let box = document.getElementById("speak-msg");
    if (!box) {
      box = document.createElement("div");
      box.id = "speak-msg";
      box.setAttribute("role", "status");
      document.body.append(box);
    }
    box.innerHTML = 'Không tải được giọng Google. Thường là Google tạm chặn vì nghi là máy: <a target="_blank" rel="noopener">mở link này</a>, xác nhận “không phải robot”, rồi bấm nghe lại. Cách khác: dùng Microsoft Edge, hoặc cài giọng Thái cho Windows (Cài đặt → Thời gian và ngôn ngữ → Giọng nói). <button type="button">✕</button>';
    box.querySelector("a").href = url;
    box.querySelector("button").onclick = () => box.remove();
  }

  function speak(btn) {
    if (speakingBtn) { // đang đọc: bấm lần nữa để dừng
      const same = speakingBtn === btn;
      stopAll();
      if (same) return;
    }
    const ta = document.getElementById(btn.dataset.speak);
    const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
    let text = sel.trim() ? sel : ta.value;
    if (!text.trim()) return;
    if (!ThayyLa.hasThai(text)) text = ThayyLa.latinToThai(text, window.ThayyLaDict ? window.ThayyLaDict() : null, window.ThayyLaReadings ? window.ThayyLaReadings() : null);

    speakingBtn = btn;
    btn.textContent = "■ dừng";
    playText(text);
  }

  // Đọc một đoạn chữ Thái (dùng cho nút đọc và các ví dụ trong bảng âm)
  function playText(text) {
    const voice = thaiVoice();
    const sel = document.querySelector(".speak-rate");
    const rate = (sel && parseFloat(sel.value)) || 1;
    // "ขอ, ขวด" (tên chữ + từ ví dụ): đọc từng phần riêng, để tiếng đầu không bị đọc lướt (ขอ thành "khơ")
    const parts = text.includes(", ") ? text.split(", ").flatMap((t) => chunks(t)) : chunks(text);
    if (!voice) { playOnline(parts, rate); return; }
    parts.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p);
      u.voice = voice;
      u.lang = voice.lang || "th-TH";
      u.rate = rate;
      if (i === parts.length - 1) { u.onend = resetButton; u.onerror = resetButton; }
      synth.speak(u);
    });
  }

  buttons.forEach((b) => b.addEventListener("click", () => speak(b)));
  // Các ô tốc độ ở mỗi tab luôn cùng một giá trị
  const rates = document.querySelectorAll(".speak-rate");
  rates.forEach((r) => r.addEventListener("change", () => rates.forEach((o) => { o.value = r.value; })));
  window.ThayyLaSpeak = (text) => { stopAll(); if (text && text.trim()) playText(text); };
  window.addEventListener("hashchange", stopAll);
})();
