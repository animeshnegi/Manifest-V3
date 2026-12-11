const RULE_ID_BASE = 100000;
const DOWNLOAD_RULES_KEY = "activeDownloadRules";

function validHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function makeRuleId() {
  return RULE_ID_BASE + Math.floor(Math.random() * 800000000);
}

async function removeRule(ruleId) {
  try {
    await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: [ruleId] });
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

    const ruleId = makeRuleId();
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
          resourceTypes: [
            "main_frame", "sub_frame", "stylesheet", "script", "image",
            "font", "object", "xmlhttprequest", "ping", "csp_report",
            "media", "websocket", "other"
          ]
        }
      }]
    });

    try {
      const options = { url, conflictAction: "uniquify", saveAs: true };
      if (filename?.trim()) options.filename = filename.trim();
      const downloadId = await chrome.downloads.download(options);
      const stored = await chrome.storage.session.get(DOWNLOAD_RULES_KEY);
      const mappings = stored[DOWNLOAD_RULES_KEY] || {};
      mappings[String(downloadId)] = ruleId;
      await chrome.storage.session.set({ [DOWNLOAD_RULES_KEY]: mappings });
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

  const stored = await chrome.storage.session.get(DOWNLOAD_RULES_KEY);
  const mappings = stored[DOWNLOAD_RULES_KEY] || {};
  const key = String(delta.id);
  const ruleId = mappings[key];
  if (!ruleId) return;

  delete mappings[key];
  await chrome.storage.session.set({ [DOWNLOAD_RULES_KEY]: mappings });
  await removeRule(ruleId);
});