const RULE_ID_BASE = 100000;
const activeDownloads = new Map();

function validHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function makeRuleId() {
  return RULE_ID_BASE + Math.floor(Math.random() * 800000000);
}

async function removeRule(ruleId) {
  try {
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: [ruleId]
    });
  } catch (error) {
    console.warn("Could not remove temporary request rule:", error);
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "START_REFERER_DOWNLOAD") return;

  (async () => {
    const { url, referer, filename } = message;
    if (!validHttpUrl(url) || !validHttpUrl(referer)) {
      throw new Error("Enter valid HTTP or HTTPS video and page URLs.");
    }

    const target = new URL(url);
    const ruleId = makeRuleId();

    // Match this video URL and attach the original page URL as Referer.
    await chrome.declarativeNetRequest.updateDynamicRules({
      addRules: [{
        id: ruleId,
        priority: 1,
        action: {
          type: "modifyHeaders",
          requestHeaders: [
            { header: "Referer", operation: "set", value: referer },
            { header: "Cache-Control", operation: "set", value: "no-cache" }
          ]
        },
        condition: {
          urlFilter: url,
          resourceTypes: ["main_frame", "sub_frame", "stylesheet", "script", "image", "font", "object", "xmlhttprequest", "ping", "csp_report", "media", "websocket", "other"]
        }
      }]
    });

    try {
      const options = { url, conflictAction: "uniquify", saveAs: true };
      if (filename?.trim()) options.filename = filename.trim();
      const downloadId = await chrome.downloads.download(options);
      activeDownloads.set(downloadId, ruleId);
      sendResponse({ ok: true, downloadId });
    } catch (error) {
      await removeRule(ruleId);
      throw error;
    }
  })().catch(error => {
    sendResponse({ ok: false, error: error?.message || "Download could not be started." });
  });

  return true;
});

chrome.downloads.onChanged.addListener(async delta => {
  if (!delta.id || !delta.state) return;
  if (delta.state.current !== "complete" && delta.state.current !== "interrupted") return;
  const ruleId = activeDownloads.get(delta.id);
  if (ruleId) {
    activeDownloads.delete(delta.id);
    await removeRule(ruleId);
  }
});