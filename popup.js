const list = document.getElementById("list");
const showAll = document.getElementById("showAll");
let clips = [];

// Sesli mesajlar yalnızca ses içeren MP4 dosyalarıdır; bu dosyaların
// standart uzantısı .m4a olduğu için o şekilde kaydedilir.
function extOf(c) {
  const m = new URL(c.url).pathname.match(/\.(\w{2,4})$/);
  const ext = m ? m[1].toLowerCase() : "m4a";
  return c.isAudio && ext === "mp4" ? "m4a" : ext;
}

async function download(c, btn) {
  if (btn) { btn.disabled = true; btn.textContent = "…"; }
  const res = await chrome.runtime.sendMessage({
    type: "download", url: c.url, rawUrl: c.rawUrl, time: c.time, ext: extOf(c)
  });
  if (btn) {
    btn.disabled = false;
    btn.textContent = res?.ok ? "✓" : "Hata";
    btn.title = res?.error || "";
  }
  if (!res?.ok) showError(res?.error || "Bilinmeyen hata");
}

function showError(text) {
  let el = document.getElementById("err");
  if (!el) {
    el = document.createElement("div");
    el.id = "err";
    el.style.cssText = "color:#c00;font-size:12px;margin-top:8px;word-break:break-all";
    document.body.append(el);
  }
  el.textContent = "İndirme hatası: " + text;
}

function visible() {
  return showAll.checked ? clips : clips.filter((c) => c.isAudio);
}

function render() {
  list.innerHTML = "";
  const items = visible();
  if (!items.length) {
    list.innerHTML = '<li class="empty">Henüz ses kaydı yakalanmadı.</li>';
    return;
  }
  for (const c of items) {
    const li = document.createElement("li");
    const audio = document.createElement("audio");
    audio.controls = true;
    audio.preload = "none";
    audio.src = c.url;
    const btn = document.createElement("button");
    btn.textContent = "İndir";
    btn.onclick = () => download(c, btn);
    li.append(audio, btn);
    list.append(li);
  }
}

document.getElementById("all").onclick = () => visible().forEach((c) => download(c));
showAll.onchange = render;

(async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const key = `tab_${tab.id}`;
  clips = (await chrome.storage.session.get(key))[key] || [];
  render();

  document.getElementById("clear").onclick = async () => {
    clips = [];
    await chrome.storage.session.remove(key);
    chrome.action.setBadgeText({ tabId: tab.id, text: "" });
    document.getElementById("err")?.remove();
    render();
  };
})();
