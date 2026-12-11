# Referer Video Downloader

A Chrome Manifest V3 extension that detects ordinary HTML5 video URLs and downloads a selected URL while setting the HTTP `Referer` request header to the page URL.

It is useful when a media server expects the request to originate from the webpage embedding the video. The extension also sends `Cache-Control: no-cache` to reduce issues caused by stale cached responses.

## Features

- Scans the active tab for HTML5 `<video>` and `<source>` URLs.
- Detects direct links ending in common video extensions.
- Lets you paste a media URL and specify the Referer manually.
- Adds a temporary Declarative Net Request rule to set `Referer` and `Cache-Control`.
- Starts downloads through Chrome's Downloads API.
- Removes the temporary rule when a download completes or is interrupted.

## Install in Chrome

1. Download or clone this repository.
2. Open `chrome://extensions`.
3. Enable **Developer mode**.
4. Click **Load unpacked**.
5. Select the folder containing `manifest.json`.
6. Optionally pin the extension from Chrome's Extensions menu.

After updating files, return to `chrome://extensions` and click **Reload** on the extension.

## How to use

1. Open the webpage containing the video.
2. Click the extension icon. It scans the active tab.
3. Choose a detected video URL, or paste one into **Video URL**.
4. Check **Referer (page URL)**. It should be the webpage where the video is embedded.
5. Optionally enter a filename.
6. Click **Download video** and follow Chrome's save prompt.

## Limitations

- Supports ordinary HTTP(S) media URLs that Chrome can download.
- It may not detect URLs created dynamically by custom players or hidden inside frames. In that case, copy the media request URL from Chrome DevTools Network and paste it manually.
- It does not combine HLS/DASH segments into a file, decrypt DRM, or bypass authentication, paywalls, signed URL expiry, or other access controls.
- Some servers also require cookies, authorization headers, or other request details. This extension only sets Referer and Cache-Control.
- Broad `<all_urls>` host access is requested because the media host may differ from the webpage host. Review this permission before installing.
- Start one download at a time for predictable temporary-rule handling.
- A download starting does not guarantee the server will deliver the complete file.

## Permissions

| Permission | Purpose |
| --- | --- |
| `activeTab` | Access the current tab after the user opens the extension. |
| `scripting` | Scan the active page for video elements and direct video links. |
| `downloads` | Start and monitor downloads. |
| `declarativeNetRequest` | Temporarily modify request headers. |
| `<all_urls>` host access | Apply the header rule to media on different domains. |

## Troubleshooting

**No video detected:** Copy the media URL from Chrome DevTools Network and paste it into **Video URL**.

**404 or forbidden response:** Confirm that the Referer is the exact page URL. The server may require additional cookies or headers that this extension does not copy.

**Download fails:** Check Chrome's Downloads page. Media URLs may expire; reload the webpage and copy a fresh URL.

**Extension error:** Open `chrome://extensions`, inspect the extension's **Errors** section, then reload it.

## Privacy

The extension does not send URLs to a third-party service. Page scanning and download initiation use Chrome APIs locally. The media request goes directly from Chrome to the media server.

## Responsible use

Download only content you own or are authorized to download, and follow the website's terms and applicable law. This project is not designed to bypass DRM or access restrictions.

## Development

- Manifest: Version 3
- No external libraries or build step required
- Main files: `manifest.json`, `popup.html`, `popup.js`, `popup.css`, `content.js`, `background.js`
