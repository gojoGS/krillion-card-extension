(function () {
  "use strict";

  const api = globalThis.browser || globalThis.chrome;
  const platform = Object.assign({ id: "generic", isMobile: false }, globalThis.KrillionPlatform || {});
  const Data = globalThis.KrillionData;
  const Card = globalThis.KrillionCard;

  const state = {
    days: [],
    index: 0,
    day: null,
    assets: null,
    blob: null,
    blobPromise: null,
    renderToken: 0,
    busy: false,
    tabId: null
  };

  const els = {};

  // Runs in the krillion.io page context (serialized by scripting.executeScript).
  function pageExtract() {
    try {
      const owner = localStorage.getItem("krillion:account-owner:v1");
      const preferred = owner
        ? `krillion:account:${encodeURIComponent(owner)}:krillion:stats:v1`
        : "krillion:stats:v1";

      const keys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key) continue;
        if (key === "krillion:stats:v1" || /^krillion:account:.+:krillion:stats:v1$/.test(key)) {
          keys.push(key);
        }
      }
      // Match the game's own precedence: account-scoped stats first, then guest stats.
      keys.sort((a, b) => (a === preferred ? -1 : b === preferred ? 1 : 0));

      const history = {};
      for (const key of keys) {
        let parsed = null;
        try {
          parsed = JSON.parse(localStorage.getItem(key) || "null");
        } catch (_) {
          continue;
        }
        const entries = parsed && parsed.history;
        if (!entries || typeof entries !== "object") continue;
        for (const [date, entry] of Object.entries(entries)) {
          if (!Object.prototype.hasOwnProperty.call(history, date)) {
            history[date] = entry;
          }
        }
      }
      return { ok: true, history, preferred };
    } catch (error) {
      return { ok: false, error: String((error && error.message) || error) };
    }
  }

  // Injected into the krillion.io tab. Used where the downloads API is unavailable
  // (notably Firefox for Android): the tab owns the blob URL and clicks an anchor.
  function pageDownload(filename, dataUrl) {
    try {
      const marker = "data:image/png;base64,";
      const binary = atob(dataUrl.slice(marker.length));
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const blob = new Blob([bytes], { type: "image/png" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.style.display = "none";
      (document.body || document.documentElement).appendChild(link);
      link.click();
      setTimeout(() => {
        link.remove();
        URL.revokeObjectURL(url);
      }, 60000);
      return true;
    } catch (_) {
      return false;
    }
  }

  function siteHint() {
    return platform.isMobile
      ? "Switch to a krillion.io tab, finish a Daily Dive, then open this exporter from the extensions menu."
      : "Switch to a krillion.io tab, finish a Daily Dive, then click the Krill toolbar icon again.";
  }

  function setStatus(text, isError) {
    els.status.textContent = text || "";
    els.status.classList.toggle("error", Boolean(isError));
  }

  function showMessage(title, body, showRetry) {
    els.messageTitle.textContent = title;
    els.messageBody.textContent = body || "";
    els.retryBtn.classList.toggle("hidden", !showRetry);
    els.message.classList.remove("hidden");
    els.content.classList.add("hidden");
  }

  function showContent() {
    els.message.classList.add("hidden");
    els.content.classList.remove("hidden");
  }

  function updateButtons() {
    const disabled = state.busy || !state.day;
    els.saveBtn.disabled = disabled;
    els.copyBtn.disabled = disabled;
  }

  function setBusy(value) {
    state.busy = value;
    updateButtons();
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error || new Error("Could not encode PNG."));
      reader.readAsDataURL(blob);
    });
  }

  async function loadFromTab() {
    state.days = [];
    state.day = null;
    state.tabId = null;
    state.blob = null;
    state.blobPromise = null;
    state.renderToken++;
    setBusy(false);
    showMessage("READING DIVE LOG…", "", false);

    try {
      const tabs = await api.tabs.query({ active: true, currentWindow: true });
      const tab = tabs && tabs[0];
      if (!tab || typeof tab.id !== "number") {
        showMessage("NO ACTIVE TAB", siteHint(), true);
        return;
      }

      const url = tab.url || "";
      if (url && !/^https:\/\/krillion\.io(\/|$)/.test(url)) {
        showMessage("OPEN KRILLION.IO", siteHint(), true);
        return;
      }
      state.tabId = tab.id;

      let result;
      try {
        const injection = await api.scripting.executeScript({
          target: { tabId: tab.id },
          func: pageExtract
        });
        result = injection && injection[0] ? injection[0].result : null;
      } catch (error) {
        showMessage("OPEN KRILLION.IO", `This tab can't be read. ${siteHint()}`, true);
        return;
      }

      if (!result || !result.ok) {
        throw new Error((result && result.error) || "Could not read the page's local stats.");
      }

      const days = Data.normalizeHistory(result.history);
      if (!days.length) {
        showMessage(
          "NO DIVES YET",
          "No completed dives were found in this browser's krillion.io stats. Finish a Daily Dive, then reopen this card exporter.",
          true
        );
        return;
      }

      state.days = days;
      els.daySelect.replaceChildren();
      days.forEach((day, index) => {
        const option = document.createElement("option");
        option.value = String(index);
        const dive = day.dayNumber ? `DIVE #${day.dayNumber}` : "DAILY DIVE";
        option.textContent = `${dive} · ${day.date} · ${day.score} PTS`;
        els.daySelect.appendChild(option);
      });
      els.daySelect.value = "0";
      showContent();
      await selectDay(0);
    } catch (error) {
      showMessage("COULD NOT LOAD DIVES", String((error && error.message) || error), true);
    }
  }

  async function selectDay(index) {
    const day = state.days[index] || null;
    state.index = index;
    state.day = day;
    state.blob = null;
    state.blobPromise = null;
    const token = ++state.renderToken;
    setStatus("");
    if (!day) {
      updateButtons();
      return;
    }

    setBusy(true);
    try {
      if (!state.assets) state.assets = await Card.loadAssets();
      if (token !== state.renderToken) return;

      const canvas = Card.renderCard(day, state.assets, els.preview);
      const blobPromise = new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error("PNG encoding failed."));
        }, "image/png");
      });
      state.blobPromise = blobPromise;
      blobPromise
        .then((blob) => {
          if (state.renderToken === token) state.blob = blob;
        })
        .catch(() => {});
      state.busy = false;
      updateButtons();
    } catch (error) {
      if (token === state.renderToken) {
        setStatus(`Could not draw card: ${(error && error.message) || error}`, true);
        setBusy(false);
      }
    }
  }

  async function getBlob() {
    if (state.blob) return state.blob;
    if (!state.blobPromise) throw new Error("Card is not ready yet.");
    const blob = await state.blobPromise;
    state.blob = blob;
    return blob;
  }

  async function savePng() {
    if (!state.day || state.busy) return;
    setBusy(true);
    setStatus("Preparing PNG…", false);
    try {
      const blob = await getBlob();
      const dataUrl = await blobToDataUrl(blob);
      const filename = `krillion-dive-${state.day.dayNumber || "unknown"}-${state.day.date}.png`;

      let response = null;
      let requestError = null;
      if (api.runtime && typeof api.runtime.sendMessage === "function") {
        try {
          response = await api.runtime.sendMessage({
            type: "saveDiveCard",
            filename,
            dataUrl
          });
        } catch (error) {
          requestError = error;
        }
      }

      if (response && response.ok) {
        setStatus(`Saving ${filename}…`, false);
        return;
      }

      const failure = String(
        (response && response.error) || (requestError && requestError.message) || ""
      );
      if (/cancel/i.test(failure)) {
        setStatus("Save canceled.", false);
        return;
      }

      // Fallback for GeckoView / Firefox for Android where downloads.download is unavailable.
      if (typeof state.tabId === "number") {
        const injection = await api.scripting.executeScript({
          target: { tabId: state.tabId },
          func: pageDownload,
          args: [filename, dataUrl]
        });
        if (injection && injection.length && injection[0].result) {
          setStatus("Download started.", false);
          return;
        }
      }

      throw new Error(failure || "No download method is available.");
    } catch (error) {
      const message = String((error && error.message) || error);
      if (/cancel/i.test(message)) setStatus("Save canceled.", false);
      else setStatus(`Could not save PNG: ${message}`, true);
    } finally {
      setBusy(false);
    }
  }

  async function copyPng() {
    if (!state.day || state.busy) return;
    setBusy(true);
    try {
      if (
        typeof globalThis.ClipboardItem === "undefined" ||
        !navigator.clipboard ||
        typeof navigator.clipboard.write !== "function"
      ) {
        throw new Error("This browser cannot copy images; use Save instead.");
      }
      const blob = await getBlob();
      await navigator.clipboard.write([new globalThis.ClipboardItem({ "image/png": blob })]);
      setStatus("Copied card to clipboard.", false);
    } catch (error) {
      const name = error && error.name ? ` (${error.name})` : "";
      setStatus(`Could not copy image${name}: ${(error && error.message) || error}`, true);
    } finally {
      setBusy(false);
    }
  }

  function init() {
    els.message = document.getElementById("message");
    els.messageTitle = document.getElementById("messageTitle");
    els.messageBody = document.getElementById("messageBody");
    els.retryBtn = document.getElementById("retryBtn");
    els.content = document.getElementById("content");
    els.daySelect = document.getElementById("daySelect");
    els.preview = document.getElementById("preview");
    els.saveBtn = document.getElementById("saveBtn");
    els.copyBtn = document.getElementById("copyBtn");
    els.status = document.getElementById("status");

    if (platform.isMobile) {
      document.documentElement.classList.add("platform-mobile");
      els.saveBtn.textContent = "SAVE PNG";
    }

    els.retryBtn.addEventListener("click", loadFromTab);
    els.daySelect.addEventListener("change", () => {
      selectDay(Number(els.daySelect.value));
    });
    els.saveBtn.addEventListener("click", savePng);
    els.copyBtn.addEventListener("click", copyPng);

    updateButtons();
    loadFromTab();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
