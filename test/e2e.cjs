// Çalıştırma: node test/e2e.cjs <playwright-core yolu> <chrome.exe yolu> [ekran-goruntusu.png]
// Instagram ve CDN isteklerinin hepsi sahte yanıtlanır; ağa ve hesaba dokunmaz.
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = "1";
const { chromium } = require(process.argv[2]);
const fs = require("fs"), os = require("os"), path = require("path"), assert = require("assert");
const EXT = path.resolve(__dirname, "..");
const CDN = "https://cdn.fbsbx.com/v/audioclip-";
// Kısa, geçerli bir WAV: oynatıcı süreyi okuyabilsin.
const wav = (sec) => {
  const rate = 8000, n = rate * sec, b = Buffer.alloc(44 + n, 128);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate, 28);
  b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write("data", 36); b.writeUInt32LE(n, 40);
  return b;
};
const body = { 1: wav(7), 2: wav(12), 3: wav(4), 4: wav(21) };
(async () => {
  const ctx = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "conch-")), {
    executablePath: process.argv[3], headless: true, deviceScaleFactor: 2,
    args: ["--headless=new", `--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`] });
  await ctx.route(/^https?:/, (route) => {
    const u = new URL(route.request().url());
    const clip = /audioclip-(\d)/.exec(u.pathname);
    if (clip) return route.fulfill({ body: body[clip[1]], contentType: "audio/wav", headers: { "Access-Control-Allow-Origin": "*" } });
    if (u.hostname.endsWith("fbcdn.net")) return route.fulfill({ body: "video", contentType: "video/mp4" });
    return route.fulfill({ body: "<!doctype html><title>DM</title>", contentType: "text/html" });
  });
  const worker = ctx.serviceWorkers()[0] || await ctx.waitForEvent("serviceworker");
  const ig = await ctx.newPage();
  await ig.goto("https://www.instagram.com/direct/t/1/");
  await ig.waitForTimeout(500);
  // Dört ses aynı anda, biri ayrıca parçalı adresle yeniden istenir; bir de video.
  await ig.evaluate((cdn) => {
    for (const q of ["1.mp4?a=1", "2.mp4?a=1", "3.mp4?a=1", "4.mp4?a=1", "1.mp4?a=1&bytestart=0&byteend=99"])
      new Audio(cdn + q).load();
    const v = document.createElement("video"); v.src = "https://scontent.fbcdn.net/v/clip.mp4"; document.body.append(v);
  }, CDN);
  await ig.waitForTimeout(1500);
  const { key, clips } = await worker.evaluate(async () => {
    const all = await chrome.storage.session.get(); const key = Object.keys(all)[0]; return { key, clips: all[key] };
  });
  assert.equal(clips.filter((c) => c.isAudio).length, 4, "eşzamanlı dört ses de kayıtlı, yineleme yok");
  assert.equal(clips.length, 5); assert(clips.every((c) => !/bytestart|byteend/.test(c.url)));
  console.log("ok yakalama: eşzamanlı, yinelemesiz, parça parametresi temiz");
  assert.equal(await worker.evaluate((id) => chrome.action.getBadgeText({ tabId: id }), +key.slice(4)), "4"); console.log("ok rozet");

  await worker.evaluate(() => { globalThis.saved = []; chrome.downloads.download = async (o) => saved.push(o); });
  const popup = await ctx.newPage();
  await popup.setViewportSize({ width: 364, height: 420 });
  await popup.addInitScript((id) => { chrome.tabs.query = async () => [{ id }]; }, +key.slice(4));
  await popup.goto(worker.url().replace("background.js", "popup.html"));
  assert.equal(await popup.locator("li audio").count(), 4);
  await popup.locator("#showAll").check(); assert.equal(await popup.locator("li audio").count(), 5);
  await popup.locator("#showAll").uncheck(); console.log("ok liste ve filtre");
  if (process.argv[4]) {
    await popup.evaluate(() => document.querySelectorAll("audio").forEach((a) => { a.preload = "metadata"; a.load(); }));
    await popup.waitForTimeout(800); await popup.locator("body").screenshot({ path: process.argv[4] });
  }
  const wait = async (n) => { for (let i = 0; i < 50; i++) { const s = await worker.evaluate(() => saved); if (s.length >= n) return s; await popup.waitForTimeout(100); } throw Error("indirme gelmedi: " + await popup.locator("body").innerText()); };
  await popup.locator("li button").first().click();
  const [one] = await wait(1);
  assert.match(one.filename, /^Conch\/instagram-ses-.*\.m4a$/);
  const got = Buffer.from(one.url.split(",")[1], "base64");
  assert(Object.values(body).some((b) => b.equals(got))); console.log("ok tek indirme: bayt eşit,", one.filename);
  await popup.locator("#all").click(); assert.equal((await wait(5)).length, 5); console.log("ok tümünü indir");
  await popup.locator("#clear").click(); assert.equal(await popup.locator("li audio").count(), 0);
  assert.equal(await worker.evaluate(async (k) => Object.keys(await chrome.storage.session.get(k)).length, key), 0); console.log("ok temizleme");
  await ctx.close(); console.log("TÜM TESTLER GEÇTİ");
})().catch((e) => { console.error("BAŞARISIZ", e); process.exit(1); });
