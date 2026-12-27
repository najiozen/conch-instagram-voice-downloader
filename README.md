<p align="center">
  <img src="docs/logo.png" width="128" alt="Conch logo">
</p>

<h1 align="center">Conch: Instagram Voice Message Downloader</h1>

<p align="center">
  A free, open-source Chrome extension to download voice messages from Instagram DMs.<br>
  No sign-up, no server in between.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue.svg" alt="License: Apache-2.0"></a>
  <img src="https://img.shields.io/badge/manifest-v3-2b1a3d.svg" alt="Manifest V3">
  <img src="https://img.shields.io/badge/dependencies-0-brightgreen.svg" alt="Zero dependencies">
</p>

<p align="center"><b>English</b> · <a href="README.tr.md">Türkçe</a></p>

<p align="center">
  <img src="docs/banner.png" width="100%" alt="Illustration: a seashell with sound waves flowing out of it">
</p>

Hold a conch to your ear and you hear the sea. Open Conch and you get your voice messages: play one on Instagram Web,
and it shows up in the extension, ready to replay or save as an audio file.

<p align="center">
  <img src="docs/screenshot.png" width="364" alt="Conch popup listing four captured voice messages, each with a player and a download button">
</p>

<p align="center"><sub>The real extension popup with made-up recordings.</sub></p>

## Features

- **Captures as you listen.** Play a voice message once and it is added to the list. The icon shows the count.
- **Replay and save.** Listen again in the popup, then download one message or all of them.
- **Full files.** Removes the byte-range parameters from the address, so you get the whole recording and not a fragment.
- **No duplicates.** The same recording is listed once, even if Instagram requests it in several parts.
- **Other media on demand.** A checkbox also shows the other media the page has loaded, such as videos.

The interface is currently in Turkish.

## Install

Conch is not in the Chrome Web Store. It needs Chrome, or another Chromium-based browser, version 102 or later.

1. Download this repository (**Code → Download ZIP**) and unzip it, or clone it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the folder that contains `manifest.json`.
4. Open or reload [instagram.com](https://www.instagram.com/direct/inbox/).

## Use

1. Open a conversation on Instagram Web and play the voice message once.
2. Click the Conch icon.
3. Press **İndir** (download) next to a message, or **Tümünü indir** (download all).

Files are saved to the `Conch` folder inside your downloads folder, usually as `.m4a`.

## Privacy

- Conch has no server, analytics, ads or account. Recordings go from Instagram's servers to your computer.
- The list is kept per tab in session storage. It is removed when you close the tab or the browser.

| Permission | Why |
|---|---|
| `webRequest` | Notices the audio files that Instagram loads. It only observes and does not change requests |
| `downloads` | Saves the files |
| `storage` | Keeps the list for the open tab |
| Instagram and its media servers (`instagram.com`, `cdninstagram.com`, `fbcdn.net`, `fbsbx.com`) | The only sites Conch can access |

## Limitations

- It works only with Instagram on the web, not with the mobile app.
- A message has to be loaded by the page first, so play it once.
- Media addresses expire after a while. If a download fails, reload the conversation and play the message again.
- An Instagram update can break it until it is adapted.

## Development

There is no build step. Edit the files and reload the extension.

| File | Role |
|---|---|
| `background.js` | Captures audio requests, keeps the list, downloads files |
| `content.js` | Finds audio elements on the page |
| `popup.html`, `popup.js` | List, player and download buttons |
| `test/e2e.cjs` | End-to-end test on a simulated page |

The test needs Node.js, `playwright-core` and a Chromium build. It answers every request with fake data, so it never
touches Instagram or an account:

```bash
npm install --no-save playwright-core
npx playwright-core install chromium
node test/e2e.cjs playwright-core "/path/to/chromium"
```

## Responsible use

A voice message is someone's private speech. Save only conversations you are part of, and do not share a recording
without the other person's consent. Laws on this differ between countries.

Conch is an independent project. It is not affiliated with, endorsed by or sponsored by Instagram or Meta. Instagram is a
trademark of its respective owner.

## License

[Apache-2.0](LICENSE)
