// Gõ trên điện thoại: bàn phím ảo thường không gửi keydown có e.key (Android báo "Unidentified"),
// nên bắt chữ qua beforeinput; còn khi bàn phím gom cả từ (Gboard gạch chân chữ đang soạn) thì
// lúc từ được chốt (compositionend) gõ lại từng chữ của từ đó qua bộ quy tắc.
(function () {
  "use strict";
  const boxes = document.querySelectorAll("textarea[data-thai-keyboard]");

  // keydown thật (máy tính) đã xử lý phím rồi thì beforeinput sau đó để yên
  let realKeydown = false;
  document.addEventListener("keydown", (e) => {
    realKeydown = e.key !== "Unidentified" && e.key !== "Process" && e.keyCode !== 229;
  }, true);

  function fakeEvent(el, key) {
    let prevented = false;
    return {
      key, code: "", ctrlKey: false, metaKey: false, altKey: false, isComposing: false,
      shiftKey: key.length === 1 && key !== key.toLowerCase(),
      currentTarget: el, target: el,
      getModifierState: () => false,
      preventDefault() { prevented = true; },
      stopPropagation() {}, stopImmediatePropagation() {},
      get defaultPrevented() { return prevented; },
    };
  }

  function insertLiteral(el, ch) {
    const s = el.selectionStart, e = el.selectionEnd;
    el.value = el.value.slice(0, s) + ch + el.value.slice(e);
    el.selectionStart = el.selectionEnd = s + ch.length;
  }

  // Một phím qua đúng bộ quy tắc của ô đang gõ; phím không có quy tắc thì chèn nguyên chữ
  function typeKey(el, key) {
    const ev = fakeEvent(el, key);
    if (el.dataset.mode === "latin") {
      if (!window.ThayyLaLatinKey(ev)) insertLiteral(el, key);
    } else {
      thaiKeyHandler(ev);
      if (!ev.defaultPrevented) insertLiteral(el, key);
    }
  }

  function typeText(el, text) {
    for (const ch of text) typeKey(el, ch);
    el.dispatchEvent(new Event("input"));
  }

  boxes.forEach((el) => {
    el.addEventListener("beforeinput", (e) => {
      if (e.inputType !== "insertText" || e.isComposing || !e.data) return;
      if (realKeydown) { realKeydown = false; return; }
      e.preventDefault();
      typeText(el, e.data);
    });

    el.addEventListener("compositionend", (e) => {
      const data = e.data;
      if (!data) return;
      // gõ lại chữ vừa soạn (nếu nó còn nằm ngay trước con trỏ)
      setTimeout(() => {
        const pos = el.selectionStart;
        if (el.value.slice(pos - data.length, pos) !== data) return;
        el.value = el.value.slice(0, pos - data.length) + el.value.slice(pos);
        el.selectionStart = el.selectionEnd = pos - data.length;
        typeText(el, data);
      }, 0);
    });
  });
})();
