const videoList = document.getElementById("videoList");
const videoUrl = document.getElementById("videoUrl");
const refererUrl = document.getElementById("refererUrl");
const filename = document.getElementById("filename");
const downloadBtn = document.getElementById("downloadBtn");
const status = document.getElementById("status");

function showStatus(message, isError = false) {
  status.textContent = message;
  status.className = isError ? "error" : "success";
}

async function scanTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !tab.url || !/^https?:/i.test(tab.url)) {
      throw new Error("Open a normal website tab before scanning.");
    }
    refererUrl.value = tab.url;
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content.js"]
    });
    const data = results?.[0]?.result;
    const detected = data?.videos || [];
    videoList.replaceChildren(new Option(
      detected.length ? "Choose a detected video…" : "No video found — paste a URL below",
      ""
    ));
    for (const item of detected) {
      videoList.add(new Option(item.label + " — " + item.url, item.url));
    }
    if (detected.length === 1) {
      videoList.selectedIndex = 1;
      videoUrl.value = detected[0].url;
    }
    showStatus(detected.length
      ? `Found ${detected.length} possible video URL(s).`
      : "No standard video URL detected. Paste one manually if you have it.");
  } catch (error) {
    showStatus(error.message || "Could not scan this tab.", true);
  }
}

videoList.addEventListener("change", () => {
  if (videoList.value) videoUrl.value = videoList.value;
});

downloadBtn.addEventListener("click", async () => {
  const url = videoUrl.value.trim();
  const referer = refererUrl.value.trim();
  if (!url || !referer) {
    showStatus("Enter both the video URL and the page Referer.", true);
    return;
  }
  downloadBtn.disabled = true;
  showStatus("Preparing download…");
  try {
    const result = await chrome.runtime.sendMessage({
      type: "START_REFERER_DOWNLOAD",
      url,
      referer,
      filename: filename.value
    });
    if (!result?.ok) throw new Error(result?.error || "Download could not be started.");
    showStatus("Download started. Check Chrome's downloads.");
  } catch (error) {
    showStatus(error.message || "Download failed.", true);
  } finally {
    downloadBtn.disabled = false;
  }
});

scanTab();