"use strict";

// Chrome MV3 service worker. importScripts is available in classic service workers.
// Chrome's service worker has no URL.createObjectURL, and data: URL downloads lose
// the filename, so mint the blob URL in an offscreen document and keep that
// document alive until the download settles.
importScripts("shared/download-core.js");

const OFFSCREEN_PATH = "offscreen.html";
let offscreenCreating = null;

async function ensureOffscreenDocument() {
  const offscreenUrl = chrome.runtime.getURL(OFFSCREEN_PATH);
  if (typeof chrome.runtime.getContexts === "function") {
    const existing = await chrome.runtime.getContexts({
      contextTypes: ["OFFSCREEN_DOCUMENT"],
      documentUrls: [offscreenUrl]
    });
    if (existing.length > 0) return;
  }
  if (!offscreenCreating) {
    offscreenCreating = chrome.offscreen
      .createDocument({
        url: OFFSCREEN_PATH,
        reasons: ["BLOBS"],
        justification: "Create a PNG blob URL for the user-requested dive card download."
      })
      .catch((error) => {
        // A concurrent caller may have already created the single allowed document.
        if (!/single offscreen/i.test(String((error && error.message) || error))) throw error;
      })
      .finally(() => {
        offscreenCreating = null;
      });
  }
  await offscreenCreating;
}

async function saveDiveCard(filename, dataUrl) {
  if (!chrome.downloads || typeof chrome.downloads.download !== "function") {
    return { ok: false, error: "downloads-unavailable" };
  }
  if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/png;base64,")) {
    return { ok: false, error: "Invalid PNG data." };
  }
  try {
    await ensureOffscreenDocument();
    const created = await chrome.runtime.sendMessage({
      target: "offscreen",
      type: "createBlobUrl",
      dataUrl
    });
    if (!created || !created.ok || !created.url) {
      throw new Error((created && created.error) || "Could not prepare PNG.");
    }

    const name = KrillionDownloads.safeFilename(filename);
    const downloadId = await chrome.downloads.download({
      url: created.url,
      filename: name,
      saveAs: true
    });
    return { ok: true, downloadId, filename: name };
  } catch (error) {
    return { ok: false, error: String((error && error.message) || error) };
  }
}

// Revoke the offscreen blob URL once the download finishes or is interrupted.
chrome.downloads.onChanged.addListener((delta) => {
  if (!delta || typeof delta.id !== "number" || !delta.state) return;
  if (delta.state.current !== "complete" && delta.state.current !== "interrupted") return;
  chrome.downloads
    .search({ id: delta.id })
    .then(([item]) => {
      if (!item || !item.url || !item.url.startsWith("blob:")) return;
      return chrome.runtime.sendMessage({
        target: "offscreen",
        type: "revokeBlobUrl",
        url: item.url
      });
    })
    .catch(() => {});
});

KrillionDownloads.registerMessageHandler(chrome, saveDiveCard);
