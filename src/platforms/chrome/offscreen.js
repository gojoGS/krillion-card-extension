"use strict";

// Hidden Chrome offscreen document. Its only job is minting blob: URLs with
// URL.createObjectURL and revoking them after the service worker finishes.
const blobUrls = new Set();

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.target !== "offscreen") return undefined;

  if (message.type === "createBlobUrl") {
    try {
      const blob = KrillionDownloads.decodePngDataUrl(message.dataUrl);
      const url = URL.createObjectURL(blob);
      blobUrls.add(url);
      sendResponse({ ok: true, url });
    } catch (error) {
      sendResponse({ ok: false, error: String((error && error.message) || error) });
    }
    return true;
  }

  if (message.type === "revokeBlobUrl") {
    if (typeof message.url === "string" && blobUrls.has(message.url)) {
      URL.revokeObjectURL(message.url);
      blobUrls.delete(message.url);
    }
    sendResponse({ ok: true });
    return true;
  }

  return undefined;
});
