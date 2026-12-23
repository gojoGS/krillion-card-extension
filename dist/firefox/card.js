(function (global) {
  "use strict";

  const Data = global.KrillionData;
  const WIDTH = 1080;
  const PAD_X = 64;
  const ROWS_TOP = 388;
  const FOOTER_H = 88;

  const COLORS = {
    foam: "#e8f1ff",
    drift: "#7d93b8",
    cyan: "#4de3ff",
    pink: "#ff5d8f",
    line: "#1b2c47",
    miss: "#a3b6d6",
    hairline: "rgba(125, 147, 184, 0.26)"
  };

  const FONT_STACK =
    'VT323, "VT323 Fallback", ui-monospace, monospace, "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

  const Q_SIZE = 26;
  const Q_LH = 30;
  const A_SIZE = 38;
  const A_LH = 42;
  const NOTE_SIZE = 22;
  const NOTE_LH = 26;

  const ROW_PAD = 22;
  const ICON_SIZE = 72;
  const ICON_X = PAD_X;
  const TEXT_X = PAD_X + ICON_SIZE + 22;
  const RIGHT_EDGE = WIDTH - PAD_X;
  const TIER_COL_W = 232;
  const TEXT_W = RIGHT_EDGE - TIER_COL_W - 24 - TEXT_X;

  function font(size) {
    return `400 ${size}px ${FONT_STACK}`;
  }

  function trackedWidth(ctx, text, spacing) {
    const chars = Array.from(String(text));
    let width = 0;
    for (const ch of chars) width += ctx.measureText(ch).width;
    return width + spacing * Math.max(0, chars.length - 1);
  }

  function drawTracked(ctx, text, x, y, spacing, align = "left") {
    const chars = Array.from(String(text));
    if (spacing === 0) {
      ctx.textAlign = align;
      ctx.fillText(text, x, y);
      return;
    }
    const widths = chars.map((ch) => ctx.measureText(ch).width);
    const total = widths.reduce((sum, w) => sum + w, 0) + spacing * Math.max(0, chars.length - 1);
    let cursor = align === "right" ? x - total : align === "center" ? x - total / 2 : x;
    const previousAlign = ctx.textAlign;
    ctx.textAlign = "left";
    for (let i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], cursor, y);
      cursor += widths[i] + spacing;
    }
    ctx.textAlign = previousAlign;
  }

  function breakToken(ctx, token, maxWidth) {
    const parts = [];
    let current = "";
    for (const ch of Array.from(token)) {
      if (current && ctx.measureText(current + ch).width > maxWidth) {
        parts.push(current);
        current = ch;
      } else {
        current += ch;
      }
    }
    if (current) parts.push(current);
    return parts;
  }

  function wrapText(ctx, text, maxWidth) {
    const clean = String(text == null ? "" : text).replace(/\s+/g, " ").trim();
    if (!clean) return ["—"];

    const lines = [];
    let line = "";

    for (const token of clean.split(" ")) {
      if (ctx.measureText(token).width > maxWidth) {
        if (line) {
          lines.push(line);
          line = "";
        }
        const parts = breakToken(ctx, token, maxWidth);
        for (let i = 0; i < parts.length - 1; i++) lines.push(parts[i]);
        line = parts[parts.length - 1] || "";
      } else if (!line) {
        line = token;
      } else if (ctx.measureText(`${line} ${token}`).width <= maxWidth) {
        line += ` ${token}`;
      } else {
        lines.push(line);
        line = token;
      }
    }
    if (line) lines.push(line);
    return lines.length ? lines : ["—"];
  }

  function fitSize(ctx, text, maxWidth, maxSize, minSize, spacingRatio) {
    let size = maxSize;
    while (size > minSize) {
      ctx.font = font(size);
      if (trackedWidth(ctx, text, size * spacingRatio) <= maxWidth) break;
      size -= 1;
    }
    ctx.font = font(size);
    return size;
  }

  function withAlpha(hex, alpha) {
    const value = hex.replace("#", "");
    const r = parseInt(value.slice(0, 2), 16);
    const g = parseInt(value.slice(2, 4), 16);
    const b = parseInt(value.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function loadImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  async function loadAssets() {
    if (document.fonts && document.fonts.load) {
      try {
        await Promise.all([
          document.fonts.load('400 40px "VT323"', "KRILLION 0123456789"),
          document.fonts.ready
        ]);
      } catch (_) {
        // Fall back to system monospace if the bundled font cannot load.
      }
    }

    const images = {};
    await Promise.all(
      Object.keys(Data.TIERS)
        .filter((tier) => tier !== "miss")
        .map(async (tier) => {
          const url = new URL(`assets/tiers/${tier}.png`, document.baseURI).href;
          images[tier] = await loadImage(url);
        })
    );
    return { images };
  }

  function measureLayout(ctx, day, assets) {
    void assets;
    const rows = [];
    let cursor = ROWS_TOP;

    for (const result of day.results) {
      ctx.font = font(Q_SIZE);
      const questionLines = wrapText(ctx, result.promptText, TEXT_W);

      ctx.font = font(A_SIZE);
      const answerText = Data.shownAnswer(result);
      const answerLines = wrapText(ctx, answerText, TEXT_W);

      const note = Data.typedNote(result);
      let noteLines = [];
      if (note) {
        ctx.font = font(NOTE_SIZE);
        noteLines = wrapText(ctx, `YOU TYPED: “${note}”`, TEXT_W);
      }

      const contentHeight =
        questionLines.length * Q_LH +
        4 +
        answerLines.length * A_LH +
        (noteLines.length ? 6 + noteLines.length * NOTE_LH : 0);
      const rowHeight = ROW_PAD * 2 + contentHeight;

      rows.push({
        result,
        top: cursor,
        height: rowHeight,
        questionLines,
        answerLines,
        noteLines
      });
      cursor += rowHeight;
    }

    const footerTop = cursor + 24;
    return { height: footerTop + FOOTER_H, footerTop, rows };
  }

  function seedRandom(seed) {
    let state = (seed >>> 0) || 1;
    return function next() {
      state += 0x6d2b79f5;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function drawBackground(ctx, width, height, day) {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, "#0d1e38");
    gradient.addColorStop(0.2, "#0a1729");
    gradient.addColorStop(0.42, "#071223");
    gradient.addColorStop(0.68, "#050c18");
    gradient.addColorStop(1, "#020409");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    const cyanGlow = ctx.createRadialGradient(width * 0.86, 40, 0, width * 0.86, 40, 460);
    cyanGlow.addColorStop(0, "rgba(77, 227, 255, 0.09)");
    cyanGlow.addColorStop(1, "rgba(77, 227, 255, 0)");
    ctx.fillStyle = cyanGlow;
    ctx.fillRect(0, 0, width, height);

    const pinkGlow = ctx.createRadialGradient(width * 0.08, height * 0.34, 0, width * 0.08, height * 0.34, 420);
    pinkGlow.addColorStop(0, "rgba(255, 93, 143, 0.06)");
    pinkGlow.addColorStop(1, "rgba(255, 93, 143, 0)");
    ctx.fillStyle = pinkGlow;
    ctx.fillRect(0, 0, width, height);

    // Depth strata lines.
    ctx.save();
    ctx.lineWidth = 1;
    for (let y = 116; y < height; y += 92) {
      ctx.strokeStyle = "rgba(125, 147, 184, 0.06)";
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
      ctx.stroke();
    }

    // Sparse marine snow.
    const random = seedRandom((day.dayNumber || 1) * 7919 + Math.round(day.score) + 17);
    for (let i = 0; i < 70; i++) {
      const x = random() * width;
      const y = random() * height;
      const radius = 0.8 + random() * 1.6;
      ctx.fillStyle = `rgba(232, 241, 255, ${0.05 + random() * 0.1})`;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Vignette.
    const vignette = ctx.createRadialGradient(
      width / 2,
      height * 0.38,
      0,
      width / 2,
      height * 0.38,
      Math.max(width, height) * 0.78
    );
    vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
    vignette.addColorStop(1, "rgba(2, 4, 10, 0.52)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);

    // CRT scanlines.
    ctx.fillStyle = "rgba(0, 0, 0, 0.045)";
    for (let y = 0; y < height; y += 4) ctx.fillRect(0, y, width, 1);
    ctx.restore();
  }

  function drawWordmark(ctx, text, x, y, size) {
    ctx.save();
    ctx.font = font(size);
    ctx.textBaseline = "alphabetic";
    const spacing = size * 0.06;
    ctx.fillStyle = COLORS.pink;
    drawTracked(ctx, text, x - 3, y + 3, spacing, "left");
    ctx.fillStyle = "rgba(77, 227, 255, 0.85)";
    drawTracked(ctx, text, x + 3, y - 3, spacing, "left");
    ctx.shadowColor = "rgba(77, 227, 255, 0.35)";
    ctx.shadowBlur = 16;
    ctx.fillStyle = COLORS.foam;
    drawTracked(ctx, text, x, y, spacing, "left");
    ctx.restore();
  }

  function drawHeader(ctx, day) {
    ctx.save();
    ctx.textBaseline = "alphabetic";

    drawWordmark(ctx, "KRILLION", PAD_X, 98, 68);

    ctx.font = font(28);
    ctx.fillStyle = "#cfe0f7";
    drawTracked(ctx, day.dayNumber ? `DIVE #${day.dayNumber}` : "DAILY DIVE", RIGHT_EDGE, 82, 1.8, "right");

    ctx.font = font(24);
    ctx.fillStyle = COLORS.drift;
    drawTracked(ctx, day.date, RIGHT_EDGE, 114, 2, "right");

    // Final score block.
    ctx.font = font(22);
    ctx.fillStyle = COLORS.drift;
    drawTracked(ctx, "FINAL SCORE", PAD_X, 178, 2.4, "left");

    const scoreText = String(day.score);
    ctx.font = font(136);
    ctx.fillStyle = COLORS.foam;
    ctx.fillText(scoreText, PAD_X, 304);
    const scoreWidth = ctx.measureText(scoreText).width;

    ctx.save();
    ctx.font = font(38);
    ctx.fillStyle = COLORS.cyan;
    ctx.shadowColor = "rgba(77, 227, 255, 0.35)";
    ctx.shadowBlur = 10;
    const depth = `-${(day.score * 10).toLocaleString("en-US")}m`;
    ctx.fillText(depth, PAD_X + scoreWidth + 18, 302);
    ctx.restore();

    // Score band on the right.
    const band = Data.bandFor(day.score);
    const tier = Data.TIERS[band.tier] || Data.TIERS.plankton;
    const bandW = 470;

    ctx.save();
    ctx.font = font(28);
    ctx.fillStyle = tier.color;
    ctx.shadowColor = withAlpha(tier.color, 0.4);
    ctx.shadowBlur = 10;
    drawTracked(ctx, tier.name, RIGHT_EDGE, 250, 1.6, "right");
    ctx.restore();

    ctx.save();
    ctx.font = font(20);
    ctx.fillStyle = COLORS.drift;
    const verdictLines = wrapText(ctx, band.verdict.toUpperCase(), bandW);
    const shownVerdict = verdictLines.slice(0, 2);
    for (let i = 0; i < shownVerdict.length; i++) {
      drawTracked(ctx, shownVerdict[i], RIGHT_EDGE, 282 + i * 24, 0.8, "right");
    }
    ctx.restore();

    // Divider ("fathom" label + dashed rule).
    ctx.save();
    ctx.font = font(22);
    ctx.fillStyle = COLORS.drift;
    const label = "DIVE LOG";
    const labelSpacing = 2.2;
    drawTracked(ctx, label, PAD_X, 374, labelSpacing, "left");
    const labelW = trackedWidth(ctx, label, labelSpacing);
    ctx.strokeStyle = "rgba(125, 147, 184, 0.34)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(PAD_X + labelW + 16, 366.5);
    ctx.lineTo(RIGHT_EDGE, 366.5);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  function drawTierIcon(ctx, tierId, x, y, size, assets) {
    const tier = Data.TIERS[tierId] || Data.TIERS.miss;
    const image = tierId !== "miss" && assets && assets.images ? assets.images[tierId] : null;
    if (image) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(image, x, y, size, size);
      ctx.restore();
      return;
    }

    // Matches the site's TierIcon fallback for misses: a dashed circle.
    const scale = size / 24;
    ctx.save();
    ctx.strokeStyle = withAlpha(tier.color, 0.85);
    ctx.lineWidth = 1.8 * scale;
    ctx.lineCap = "round";
    ctx.setLineDash([2.8 * scale, 4 * scale]);
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, 7.5 * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawRow(ctx, row, assets) {
    const { result, top, height } = row;
    const tierId = result.tier || "miss";
    const tier = Data.TIERS[tierId] || Data.TIERS.miss;
    const isMiss = result.tier === null;

    // Tier icon, vertically centered.
    drawTierIcon(ctx, tierId, ICON_X, top + (height - ICON_SIZE) / 2, ICON_SIZE, assets);

    // Text column.
    const contentHeight =
      row.questionLines.length * Q_LH +
      4 +
      row.answerLines.length * A_LH +
      (row.noteLines.length ? 6 + row.noteLines.length * NOTE_LH : 0);
    const textTop = top + Math.max(ROW_PAD, (height - contentHeight) / 2);

    ctx.save();
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";

    ctx.font = font(Q_SIZE);
    ctx.fillStyle = COLORS.drift;
    let baseline = textTop + 24;
    for (const line of row.questionLines) {
      ctx.fillText(line, TEXT_X, baseline);
      baseline += Q_LH;
    }

    const answerTop = textTop + row.questionLines.length * Q_LH + 4;
    ctx.font = font(A_SIZE);
    ctx.fillStyle = isMiss ? "#a9bcd9" : COLORS.foam;
    baseline = answerTop + 34;
    for (const line of row.answerLines) {
      ctx.fillText(line, TEXT_X, baseline);
      baseline += A_LH;
    }

    if (row.noteLines.length) {
      const noteTop = answerTop + row.answerLines.length * A_LH + 6;
      ctx.font = font(NOTE_SIZE);
      ctx.fillStyle = COLORS.drift;
      baseline = noteTop + 20;
      for (const line of row.noteLines) {
        ctx.fillText(line, TEXT_X, baseline);
        baseline += NOTE_LH;
      }
    }
    ctx.restore();

    // Tier column, right-aligned and vertically centered.
    const tierBlockH = 30 + 10 + 32;
    const tierTop = top + (height - tierBlockH) / 2;

    ctx.save();
    ctx.textBaseline = "alphabetic";
    const nameSize = fitSize(ctx, tier.name, TIER_COL_W, 25, 16, 0.07);
    ctx.font = font(nameSize);
    ctx.fillStyle = tier.color;
    if (!isMiss) {
      ctx.shadowColor = withAlpha(tier.color, 0.4);
      ctx.shadowBlur = 9;
    }
    drawTracked(ctx, tier.name, RIGHT_EDGE, tierTop + 24, nameSize * 0.07, "right");
    ctx.restore();

    ctx.save();
    ctx.textBaseline = "alphabetic";
    ctx.font = font(30);
    ctx.fillStyle = tier.color;
    ctx.globalAlpha = isMiss ? 0.78 : 1;
    drawTracked(ctx, `+${result.score} PTS`, RIGHT_EDGE, tierTop + 66, 1.5, "right");
    ctx.restore();
  }

  function drawFooter(ctx, layout) {
    const { height, footerTop } = layout;
    const baseline = footerTop + 46;
    ctx.save();
    ctx.textBaseline = "alphabetic";

    ctx.strokeStyle = "rgba(125, 147, 184, 0.3)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(PAD_X, footerTop + 0.5);
    ctx.lineTo(RIGHT_EDGE, footerTop + 0.5);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = font(22);
    ctx.fillStyle = COLORS.drift;
    drawTracked(ctx, "krillion.io", PAD_X, baseline, 1.8, "left");
    drawTracked(ctx, "one in a krillion.", RIGHT_EDGE, baseline, 1.8, "right");
    ctx.restore();

    void height;
  }

  function renderCard(day, assets, canvas) {
    const target = canvas || document.createElement("canvas");
    const ctx = target.getContext("2d");

    // Pass 1: measure with final fonts loaded.
    target.width = WIDTH;
    target.height = 1;
    ctx.font = font(Q_SIZE);
    const layout = measureLayout(ctx, day, assets);

    // Pass 2: draw.
    target.width = WIDTH;
    target.height = layout.height;
    ctx.imageSmoothingEnabled = false;

    drawBackground(ctx, WIDTH, layout.height, day);
    drawHeader(ctx, day);

    for (let i = 0; i < layout.rows.length; i++) {
      const row = layout.rows[i];
      drawRow(ctx, row, assets);
      if (i < layout.rows.length - 1) {
        ctx.save();
        ctx.strokeStyle = "rgba(125, 147, 184, 0.2)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(PAD_X, row.top + row.height + 0.5);
        ctx.lineTo(RIGHT_EDGE, row.top + row.height + 0.5);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawFooter(ctx, layout);
    return target;
  }

  global.KrillionCard = {
    WIDTH,
    loadAssets,
    renderCard
  };
})(typeof window !== "undefined" ? window : globalThis);
