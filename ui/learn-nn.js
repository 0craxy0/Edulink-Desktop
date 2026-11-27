// Homework → lesson matcher: a small neural network (hashed word + letter
// features → 64 hidden units → one output per lesson, plus "no match").
// Trained offline by tools/learn/train.js; weights live in learn-model.js.
// The same featurize() is used for training and in the app.
"use strict";

const LearnNN = (() => {
  const DIM = 2048;
  const STOP = new Set("a an the of and or on in to for with by at from your you my our this that these those is are be do does it its as into about using use p pg page pages".split(" "));
  const FAMILIES = [
    ["maths", /\b(math|maths|mathematics|numeracy|statistics)\b/],
    // computing first: "Computer Science" would otherwise match "science"
    ["computing", /\b(computer science|computing|ict|digital)\b/],
    ["science", /\b(science|sciences|biology|chemistry|physics|combined science|triple science)\b/],
    ["english", /\b(english|literature|language arts)\b/],
    ["history", /\bhistory\b/],
    ["geography", /\bgeography\b/],
    ["french", /\bfrench\b/],
    ["spanish", /\bspanish\b/],
    ["german", /\bgerman\b/],
    ["re", /\b(re|r\.e\.|religious|religion|rs|philosophy|ethics|rpe)\b/],
  ];
  const fold = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  function family(subject) {
    const s = fold(subject);
    for (const [f, re] of FAMILIES) if (re.test(s)) return f;
    return "";
  }
  const stem = (w) => (w.length > 4 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);
  function words(text) {
    return (fold(text).match(/[a-z0-9]+/g) || []).filter((w) => !STOP.has(w)).map(stem);
  }
  function hash(s) {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return (h >>> 0) % DIM;
  }
  /** Sparse features: Map index → value, L2-normalised. */
  function featurize(text, subject, drop = 0) {
    let ws = words(text);
    if (drop) { const kept = ws.filter(() => Math.random() > drop); if (kept.length) ws = kept; }
    const f = new Map();
    const add = (k, v) => { const i = hash(k); f.set(i, (f.get(i) || 0) + v); };
    ws.forEach((w, i) => {
      add("w:" + w, 1);
      if (i) add("b:" + ws[i - 1] + "_" + w, 0.7);
      const p = ` ${w} `;
      for (let j = 0; j + 3 <= p.length; j++) add("c:" + p.slice(j, j + 3), 0.25);
    });
    const fam = family(subject);
    if (fam) add("f:" + fam, 0.8);
    let n = 0;
    for (const v of f.values()) n += v * v;
    n = Math.sqrt(n) || 1;
    for (const [k, v] of f) f.set(k, v / n);
    return f;
  }

  const b64 = (s) => (typeof atob === "function" ? Uint8Array.from(atob(s), (c) => c.charCodeAt(0)) : new Uint8Array(Buffer.from(s, "base64")));
  /** Turns the stored model (int8 + scales) into float arrays. */
  function loadModel(m) {
    const q = (s, scale) => Float32Array.from(new Int8Array(b64(s).buffer), (v) => v * scale);
    return { dim: m.dim, hidden: m.hidden, labels: m.labels, W1: q(m.W1, m.s1), b1: Float32Array.from(m.b1), W2: q(m.W2, m.s2), b2: Float32Array.from(m.b2) };
  }
  /** Probabilities for each label. W1 is dim×hidden, W2 is hidden×labels. */
  function predict(model, feats) {
    const H = model.hidden, K = model.labels.length;
    const h = Float32Array.from(model.b1);
    for (const [i, v] of feats) { const row = i * H; for (let j = 0; j < H; j++) h[j] += model.W1[row + j] * v; }
    for (let j = 0; j < H; j++) if (h[j] < 0) h[j] = 0;
    const z = Float32Array.from(model.b2);
    for (let j = 0; j < H; j++) { if (!h[j]) continue; const row = j * K; for (let k = 0; k < K; k++) z[k] += model.W2[row + k] * h[j]; }
    let mx = -Infinity; for (const v of z) mx = Math.max(mx, v);
    let s = 0; for (let k = 0; k < K; k++) { z[k] = Math.exp(z[k] - mx); s += z[k]; }
    for (let k = 0; k < K; k++) z[k] /= s;
    return z;
  }
  return { DIM, featurize, family, predict, loadModel, words };
})();
if (typeof module !== "undefined") module.exports = LearnNN;
