(() => {
  const videos = [];
  const seen = new Set();

  function add(rawUrl, label) {
    if (!rawUrl) return;
    try {
      const url = new URL(rawUrl, location.href).href;
      if (!/^https?:/i.test(url) || seen.has(url)) return;
      seen.add(url);
      videos.push({ url, label });
    } catch {}
  }

  document.querySelectorAll("video").forEach((video, index) => {
    add(video.currentSrc || video.src, `Video ${index + 1}`);
    video.querySelectorAll("source").forEach((source, sourceIndex) => {
      add(source.src, `Video ${index + 1}, source ${sourceIndex + 1}`);
    });
  });

  document.querySelectorAll("a[href]").forEach(anchor => {
    if (/\.(mp4|m4v|webm|mov|ogv)(?:$|[?#])/i.test(anchor.href)) {
      add(anchor.href, anchor.textContent.trim() || "Video link");
    }
  });

  return { pageUrl: location.href, title: document.title, videos };
})();