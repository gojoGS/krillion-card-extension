(function (global) {
  "use strict";

  const TIERS = {
    plankton: { id: "plankton", name: "PLANKTON", score: 10, color: "#d7e1f2" },
    tooclever: { id: "tooclever", name: "TOO CLEVER", score: 15, color: "#ffb35c" },
    schooler: { id: "schooler", name: "SCHOOLER", score: 30, color: "#7deaff" },
    rare: { id: "rare", name: "RARE", score: 60, color: "#ff7bac" },
    deepcut: { id: "deepcut", name: "DEEP CUT", score: 85, color: "#bfa7ff" },
    krillion: { id: "krillion", name: "ONE IN A KRILLION", score: 100, color: "#ffe08a" },
    miss: { id: "miss", name: "NOTHING LANDED", score: 0, color: "#a3b6d6" }
  };

  const SCORE_BANDS = [
    { min: 0, tier: "plankton", range: "0–150", verdict: "Plankton. Plenty of ocean left down there." },
    { min: 151, tier: "schooler", range: "151–250", verdict: "Schooler. Swimming with the school." },
    { min: 251, tier: "rare", range: "251–350", verdict: "Rare. Below the thermocline. Nice." },
    { min: 351, tier: "deepcut", range: "351–449", verdict: "Deep cut. Seriously deep dive." },
    { min: 450, tier: "krillion", range: "450+", verdict: "One in a krillion. Trench dweller. Absurd." }
  ];

  function bandFor(score) {
    return [...SCORE_BANDS].reverse().find((band) => score >= band.min) || SCORE_BANDS[0];
  }

  function cleanTier(tier) {
    if (tier === "miss" || tier === null || tier === undefined) return null;
    return Object.prototype.hasOwnProperty.call(TIERS, tier) && tier !== "miss" ? tier : null;
  }

  function asText(value) {
    return typeof value === "string" ? value : null;
  }

  function makeResult(raw, index, fallbackPrompt) {
    const source = raw && typeof raw === "object" ? raw : {};
    const tier = cleanTier(source.tier);
    return {
      promptId: typeof source.promptId === "string" ? source.promptId : `p${index + 1}`,
      promptText:
        typeof source.promptText === "string" && source.promptText.trim()
          ? source.promptText
          : typeof fallbackPrompt === "string" && fallbackPrompt.trim()
            ? fallbackPrompt
            : "Question unavailable",
      rawAnswer: asText(source.rawAnswer),
      answer: asText(source.answer),
      displayAnswer: asText(source.displayAnswer),
      tier,
      score: tier ? TIERS[tier].score : 0
    };
  }

  function promptNumber(promptId) {
    const match = /(\d+)\s*$/.exec(String(promptId || ""));
    return match ? Number(match[1]) : Number.MAX_SAFE_INTEGER;
  }

  // Turns the raw krillion:stats:v1 history map into an array of card-ready days.
  function normalizeHistory(rawHistory) {
    if (!rawHistory || typeof rawHistory !== "object") return [];

    const days = [];
    for (const [date, entry] of Object.entries(rawHistory)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
      if (!entry || typeof entry !== "object") continue;

      const tiers = Array.isArray(entry.tiers) ? entry.tiers : [];
      const prompts = Array.isArray(entry.prompts) ? entry.prompts : [];

      let results;
      if (Array.isArray(entry.results) && entry.results.length > 0) {
        results = entry.results.map((result, index) => makeResult(result, index, prompts[index]));
      } else {
        // Older/archive entries may only have prompts + tiers.
        const count = Math.max(tiers.length, prompts.length);
        results = Array.from({ length: count }, (_, index) =>
          makeResult({ tier: tiers[index], promptText: prompts[index] }, index, prompts[index])
        );
      }
      results.sort((a, b) => promptNumber(a.promptId) - promptNumber(b.promptId));

      const computedScore = results.reduce((sum, result) => sum + result.score, 0);
      const storedScore = Number(entry.score);
      const dayNumber = Number(entry.dayNumber);

      days.push({
        date,
        dayNumber: Number.isInteger(dayNumber) && dayNumber > 0 ? dayNumber : null,
        score: Number.isFinite(storedScore) ? storedScore : computedScore,
        computedScore,
        imported: Boolean(entry.imported),
        results
      });
    }

    days.sort((a, b) => b.date.localeCompare(a.date));
    return days;
  }

  function shownAnswer(result) {
    if (!result) return "—";
    if (result.tier === null) {
      return result.rawAnswer && result.rawAnswer.trim() ? result.rawAnswer : "—";
    }
    const candidate = result.displayAnswer || result.answer || result.rawAnswer;
    return candidate && candidate.trim() ? candidate : "—";
  }

  // The normalized answer is shown; if the player typed something different, surface it.
  function typedNote(result) {
    if (!result || result.tier === null) return null;
    const shown = shownAnswer(result);
    const raw = result.rawAnswer;
    if (!raw || !raw.trim() || shown === "—") return null;
    return raw.trim().toLowerCase() === shown.trim().toLowerCase() ? null : raw;
  }

  global.KrillionData = {
    TIERS,
    SCORE_BANDS,
    bandFor,
    normalizeHistory,
    shownAnswer,
    typedNote
  };
})(typeof window !== "undefined" ? window : globalThis);
