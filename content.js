// Sayfadaki <audio> elemanlarını tarar; bulunan ses kaynaklarını arka plana bildirir.
const seen = new Set();

function report(el) {
  const srcs = [el.currentSrc, el.src, ...[...el.querySelectorAll("source")].map((s) => s.src)];
  for (const src of srcs) {
    if (src && src.startsWith("http") && !seen.has(src)) {
      seen.add(src);
      chrome.runtime.sendMessage({ type: "audio-found", url: src });
    }
  }
}

function scan(root = document) {
  root.querySelectorAll?.("audio").forEach((el) => {
    report(el);
    if (!el.dataset.igsiHooked) {
      el.dataset.igsiHooked = "1";
      el.addEventListener("loadstart", () => report(el));
      el.addEventListener("play", () => report(el));
    }
  });
}

scan();
new MutationObserver((muts) => {
  for (const m of muts) {
    m.addedNodes.forEach((n) => n.nodeType === 1 && scan(n.tagName === "AUDIO" ? n.parentNode : n));
  }
}).observe(document.documentElement, { childList: true, subtree: true });

// Sesli mesaj oynatıldığında yakalamak için (bazı oynatıcılar elemanı DOM'a eklemez)
document.addEventListener("play", (e) => e.target instanceof HTMLAudioElement && report(e.target), true);
