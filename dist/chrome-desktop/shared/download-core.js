(function (global) {
  "use strict";

  function decodePngDataUrl(dataUrl) {
    const prefix = "data:image/png;base64,";
    if (typeof dataUrl !== "string" || !dataUrl.startsWith(prefix)) {
      throw new Error("Invalid PNG data.");
    }
    const binary = atob(dataUrl.slice(prefix.length));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: "image/png" });
  }

  function safeFilename(filename) {
    if (typeof filename === "string" && /^krillion-dive-[A-Za-z0-9._-]+\.png$/.test(filename)) {
      return filename;
    }
    return "krillion-dive-card.png";
  }

  function registerMessageHandler(api, saveFn) {
    api.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (!message || message.type !== "saveDiveCard") return undefined;
      const reply = (payload) => {
        try {
          sendResponse(payload);
        } catch (_) {}
      };
      Promise.resolve()
        .then(() => saveFn(message.filename, message.dataUrl))
        .then((result) => reply(result || { ok: false, error: "No result." }))
        .catch((error) => reply({ ok: false, error: String((error && error.message) || error) }));
      return true;
    });
  }

  // Firefox background event page: blob: URLs stay alive with the page and let
  // downloads.download({ saveAs: true }) open a real Save As dialog.
  function createBlobUrlSaver(api) {
    async function save(filename, dataUrl) {
      if (!api.downloads || typeof api.downloads.download !== "function") {
        return { ok: false, error: "downloads-unavailable" };
      }
      let url = null;
      try {
        const blob = decodePngDataUrl(dataUrl);
        url = URL.createObjectURL(blob);
        const name = safeFilename(filename);
        const downloadId = await api.downloads.download({
          url,
          filename: name,
          saveAs: true
        });

        let done = false;
        const cleanup = () => {
          if (done) return;
          done = true;
          try {
            api.downloads.onChanged.removeListener(onChanged);
          } catch (_) {}
          URL.revokeObjectURL(url);
        };
        const onChanged = (delta) => {
          if (!delta || delta.id !== downloadId) return;
          if ((delta.state && delta.state.current === "complete") || delta.error) cleanup();
        };
        api.downloads.onChanged.addListener(onChanged);
        setTimeout(cleanup, 10 * 60 * 1000);

        return { ok: true, downloadId, filename: name };
      } catch (error) {
        if (url) URL.revokeObjectURL(url);
        return { ok: false, error: String((error && error.message) || error) };
      }
    }
    return { save };
  }

  global.KrillionDownloads = {
    decodePngDataUrl,
    safeFilename,
    registerMessageHandler,
    createBlobUrlSaver
  };
})(typeof globalThis !== "undefined" ? globalThis : self);
