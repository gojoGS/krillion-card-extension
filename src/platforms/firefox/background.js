"use strict";

// Firefox background event page. shared/download-core.js is loaded first.
const saver = KrillionDownloads.createBlobUrlSaver(browser);
KrillionDownloads.registerMessageHandler(browser, saver.save);
