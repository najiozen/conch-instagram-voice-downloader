// Instagram sekmelerinden yapılan medya isteklerini yakalar ve sekme bazında saklar.
const AUDIO_HINT = /audioclip|\.m4a|\.aac|\.ogg|\.opus|\.wav|\.mp3/i;

function cleanUrl(raw) {
  try {
    const u = new URL(raw);
    // Parçalı (range) istek parametrelerini kaldır, tam dosyayı indir.
    u.searchParams.delete("bytestart");
    u.searchParams.delete("byteend");
    return u.toString();
  } catch {
    return raw;
  }
}

function fileKey(url) {
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
}

// Aynı anda gelen istekler birbirinin kaydını ezmesin diye yazımlar sıraya girer.
let writes = Promise.resolve();
function addClip(tabId, url, source) {
  writes = writes.then(() => storeClip(tabId, url, source)).catch((e) => console.warn("[Conch]", e));
}

async function storeClip(tabId, url, source) {
  if (tabId < 0) return;
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  if (!tab || !tab.url || !tab.url.startsWith("https://www.instagram.com/")) return;

  const key = `tab_${tabId}`;
  const data = (await chrome.storage.session.get(key))[key] || [];
  const clean = cleanUrl(url);
  const id = fileKey(clean);
  if (data.some((c) => c.id === id)) return;

  data.unshift({
    id,
    url: clean,
    rawUrl: url,
    isAudio: AUDIO_HINT.test(clean),
    source,
    time: Date.now()
  });
  await chrome.storage.session.set({ [key]: data.slice(0, 200) });
  updateBadge(tabId, data);
}

function updateBadge(tabId, data) {
  const n = data.filter((c) => c.isAudio).length;
  chrome.action.setBadgeText({ tabId, text: n ? String(n) : "" });
  chrome.action.setBadgeBackgroundColor({ tabId, color: "#ff6b4a" });
}

chrome.webRequest.onBeforeRequest.addListener(
  (details) => {
    const isMedia = details.type === "media";
    if (isMedia || AUDIO_HINT.test(details.url)) {
      addClip(details.tabId, details.url, "network");
    }
  },
  {
    urls: [
      "https://*.cdninstagram.com/*",
      "https://*.fbcdn.net/*",
      "https://*.fbsbx.com/*"
    ]
  }
);

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "audio-found" && sender.tab) {
    addClip(sender.tab.id, msg.url, "page");
  } else if (msg.type === "download") {
    downloadClip(msg).then(
      () => sendResponse({ ok: true }),
      (e) => sendResponse({ ok: false, error: String(e.message || e) })
    );
    return true;
  }
});

// Dosyayı önce arka planda indirip (CDN doğrudan indirmeyi reddedebiliyor)
// sonra data URL olarak kaydeder.
async function fetchAudio(urls) {
  let lastErr;
  for (const url of urls) {
    try {
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      if (!blob.size) throw new Error("Boş dosya");
      return blob;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

async function downloadClip(msg) {
  const urls = [...new Set([msg.url, msg.rawUrl].filter(Boolean))];
  const blob = await fetchAudio(urls);
  const dataUrl = await blobToDataUrl(blob);
  const name = `instagram-ses-${new Date(msg.time || Date.now())
    .toISOString()
    .replace(/[:.]/g, "-")}.${msg.ext || "m4a"}`;
  const id = await chrome.downloads.download({
    url: dataUrl,
    filename: `Conch/${name}`,
    conflictAction: "uniquify",
    saveAs: false
  });
  if (!id) throw new Error(chrome.runtime.lastError?.message || "İndirme başlatılamadı");
}

chrome.tabs.onRemoved.addListener((tabId) => {
  chrome.storage.session.remove(`tab_${tabId}`);
});
