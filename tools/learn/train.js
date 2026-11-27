// Trains the homework → lesson matcher and writes ui/learn-model.js.
// Run from the project folder: node tools/learn/train.js
// No packages needed. Takes a couple of minutes.
// Optional: --max-seconds N stops after N seconds and saves a checkpoint;
// run it again to carry on (useful on machines that limit run time).
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const UI = path.join(__dirname, "..", "..", "ui");
const NN = require(path.join(UI, "learn-nn.js"));
const ctx = {};
vm.runInNewContext(fs.readFileSync(path.join(UI, "lessons.js"), "utf8") + ";this.LESSONS = LESSONS;", ctx);
const LESSONS = ctx.LESSONS;

// Seeded random numbers, so every run gives the same model.
let seed = 1234567;
const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const SUBJECT_NAMES = {
  maths: ["Mathematics", "Maths", "Math"],
  science: ["Science", "Combined Science", "Biology", "Chemistry", "Physics"],
  english: ["English", "English Literature", "English Language"],
  history: ["History"], geography: ["Geography"], french: ["French"], spanish: ["Spanish"], german: ["German"],
  computing: ["Computer Science", "Computing", "ICT"],
  re: ["Religious Education", "RE", "Religious Studies", "Philosophy and Ethics"],
};
const subjectFor = (lesson) => {
  if (rnd() < 0.1) return "";
  const fam = NN.family(lesson[1]);
  return rnd() < 0.6 ? lesson[1] : pick(SUBJECT_NAMES[fam] || [lesson[1]]);
};

const TRAIN_T = ["{k}", "{k} questions", "{k} worksheet", "{k} homework", "revise {k}", "{k} revision", "exam questions on {k}",
  "{k} practice questions", "complete the {k} sheet", "{k} quiz", "{k} task", "notes on {k}", "{k} test prep", "{k} - past paper questions",
  "read about {k}", "{k} mind map", "{k} booklet pages 4-6", "{k} extended writing", "Seneca: {k}", "Educake - {k}", "Teams - {k} worksheet",
  "Fun Friday - {k}", "Extra time - {k}", "{k} recap", "{k} case study", "{k} analysis", "{k} essay plan", "Year 10 {k}",
  "{k} required practical", "{k} practical write up", "{k} gap fill", "{k} fact file", "{k} source questions", "{k} 6 mark question"];
const TEST_T = ["{k} homework task", "finish the {k} questions", "{k} exam practice", "{k}: write up"];

const GENERIC = ["Sparx weekly XP target", "Sparx homework", "Sparx - weekly XP target", "Hegarty Maths tasks", "Pastoral survey", "Pastoral survey - last chance!",
  "survey", "Bring your PE kit", "Reading log", "Read for 20 minutes", "Homework booklet task 7", "Homework booklet", "Finish classwork",
  "Complete the form", "Vocab test", "Vocab test prep", "Spelling test", "Watch the video and make notes", "Revision", "Revise for your test",
  "Revision mind map", "Mock exam revision", "Book review", "Research project", "Show my homework", "Educake quiz", "Seneca assignment",
  "Teams assignment", "Fun Friday", "Extra time", "Catch up work", "Holiday homework", "Presentation", "Make a poster", "Bring ingredients",
  "Permission slip", "Revise everything from this term", "Test on Monday", "Learn your lines", "Practise your instrument",
  "Duolingo 15 minutes", "Read pages 20-30", "Maths written homework", "Science homework questions", "Weekly homework", "Chapter questions",
  "Worksheet", "Questions 1-10", "Complete the questions", "Homework", "Week 5 homework", "Online quiz", "Independent learning",
  "Finish the task from the lesson", "Correct your test", "Green pen corrections", "Bring your book", "Cover lesson work", "Knowledge organiser",
  "Flashcards", "Self quiz", "Required practical write up", "Gap fill", "Fact file", "6 mark question", "Retrieval practice", "Do now task", "Exit ticket", "Project work", "Coursework draft", "Redraft your work"];

function samples(templates, withCombos) {
  const out = [];
  LESSONS.forEach((l, li) => {
    const keys = [...l[3], l[2]];
    for (const k of keys) for (const t of templates) out.push([t.replace("{k}", k), subjectFor(l), li + 1]);
    if (withCombos) for (let n = 0; n < 12; n++) out.push([pick(keys) + " and " + pick(keys), subjectFor(l), li + 1]);
  });
  return out;
}
const fams = Object.keys(SUBJECT_NAMES);
function negatives(n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const s = rnd() < 0.15 ? "" : pick(SUBJECT_NAMES[pick(fams)]);
    out.push([rnd() < 0.3 ? pick(GENERIC) + " " + pick(GENERIC).toLowerCase() : pick(GENERIC), s, 0]);
  }
  return out;
}

const train = [...samples(TRAIN_T, true), ...negatives(4000)];
const test = [...samples(TEST_T, false), ...negatives(300)];
const labels = ["none", ...LESSONS.map((l) => l[0])];
const D = NN.DIM, H = 64, K = labels.length;
console.log(`${LESSONS.length} lessons, ${train.length} training examples, ${test.length} test examples`);

// ----------------------------------------------------------------- model
const randn = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
const W1 = Float32Array.from({ length: D * H }, () => randn() * Math.sqrt(2 / 40));
const b1 = new Float32Array(H);
const W2 = Float32Array.from({ length: H * K }, () => randn() * Math.sqrt(2 / H));
const b2 = new Float32Array(K);
const adam = (n) => ({ m: new Float32Array(n), v: new Float32Array(n) });
const A = { W1: adam(D * H), b1: adam(H), W2: adam(H * K), b2: adam(K) };
let t = 0;
const LR = 0.004, B1 = 0.9, B2 = 0.999, EPS = 1e-8, L2 = 1e-5;
function step(p, g, a, idx) {
  const c1 = 1 - Math.pow(B1, t), c2 = 1 - Math.pow(B2, t);
  const upd = (i) => {
    const gi = g[i] + L2 * p[i];
    a.m[i] = B1 * a.m[i] + (1 - B1) * gi; a.v[i] = B2 * a.v[i] + (1 - B2) * gi * gi;
    p[i] -= (LR * (a.m[i] / c1)) / (Math.sqrt(a.v[i] / c2) + EPS);
  };
  if (idx) for (const i of idx) upd(i); else for (let i = 0; i < p.length; i++) upd(i);
}
const model = { hidden: H, labels, W1, b1, W2, b2 };

const BATCH = 32, EPOCHS = 14;
const CKPT = path.join(__dirname, "checkpoint.bin");
const maxArg = process.argv.indexOf("--max-seconds");
const deadline = maxArg > 0 ? Date.now() + Number(process.argv[maxArg + 1]) * 1000 : Infinity;
let startEpoch = 1;
if (fs.existsSync(CKPT) && fs.statSync(CKPT).size > 4) {
  // Carry on from where the last run stopped.
  const buf = fs.readFileSync(CKPT);
  const head = JSON.parse(buf.subarray(4, 4 + buf.readUInt32LE(0)).toString());
  if (head.lessons === LESSONS.length && head.K === K) {
    let off = 4 + buf.readUInt32LE(0);
    for (const a of [W1, b1, W2, b2, A.W1.m, A.W1.v, A.b1.m, A.b1.v, A.W2.m, A.W2.v, A.b2.m, A.b2.v]) {
      a.set(new Float32Array(buf.buffer.slice(buf.byteOffset + off, buf.byteOffset + off + a.length * 4))); off += a.length * 4;
    }
    seed = head.seed; t = head.t; startEpoch = head.epoch + 1;
    console.log(`resuming from epoch ${startEpoch}`);
  }
}
function saveCheckpoint(epoch) {
  const head = Buffer.from(JSON.stringify({ lessons: LESSONS.length, K, seed, t, epoch }));
  const len = Buffer.alloc(4); len.writeUInt32LE(head.length);
  const parts = [len, head, ...[W1, b1, W2, b2, A.W1.m, A.W1.v, A.b1.m, A.b1.v, A.W2.m, A.W2.v, A.b2.m, A.b2.v].map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength))];
  fs.writeFileSync(CKPT, Buffer.concat(parts));
}
const gW2 = new Float32Array(H * K), gb2 = new Float32Array(K), gb1 = new Float32Array(H);
for (let e = startEpoch; e <= EPOCHS; e++) {
  shuffle(train);
  let loss = 0;
  for (let s = 0; s < train.length; s += BATCH) {
    const batch = train.slice(s, s + BATCH);
    gW2.fill(0); gb2.fill(0); gb1.fill(0);
    const gW1 = new Map();
    for (const [text, subj, y] of batch) {
      const x = NN.featurize(text, subj, 0.12);
      const h = Float32Array.from(b1);
      for (const [i, v] of x) { const r = i * H; for (let j = 0; j < H; j++) h[j] += W1[r + j] * v; }
      for (let j = 0; j < H; j++) if (h[j] < 0) h[j] = 0;
      const z = Float32Array.from(b2);
      for (let j = 0; j < H; j++) if (h[j]) { const r = j * K; for (let k = 0; k < K; k++) z[k] += W2[r + k] * h[j]; }
      let mx = -Infinity; for (const v of z) mx = Math.max(mx, v);
      let sum = 0; for (let k = 0; k < K; k++) { z[k] = Math.exp(z[k] - mx); sum += z[k]; }
      for (let k = 0; k < K; k++) z[k] /= sum;
      loss += -Math.log(z[y] + 1e-9);
      z[y] -= 1;
      const dh = new Float32Array(H);
      for (let j = 0; j < H; j++) {
        if (!h[j]) continue;
        const r = j * K;
        for (let k = 0; k < K; k++) { gW2[r + k] += h[j] * z[k] / batch.length; dh[j] += W2[r + k] * z[k]; }
      }
      for (let k = 0; k < K; k++) gb2[k] += z[k] / batch.length;
      for (let j = 0; j < H; j++) { if (!h[j]) dh[j] = 0; gb1[j] += dh[j] / batch.length; }
      for (const [i, v] of x) {
        let g = gW1.get(i); if (!g) gW1.set(i, (g = new Float32Array(H)));
        for (let j = 0; j < H; j++) g[j] += dh[j] * v / batch.length;
      }
    }
    t++;
    step(W2, gW2, A.W2); step(b2, gb2, A.b2); step(b1, gb1, A.b1);
    // Only the rows of W1 for features in this batch get updated.
    const idx = [], g1 = {};
    for (const [i, g] of gW1) for (let j = 0; j < H; j++) { const k = i * H + j; idx.push(k); g1[k] = g[j]; }
    step(W1, g1, A.W1, idx);
  }
  console.log(`epoch ${e}: loss ${(loss / train.length).toFixed(4)}`);
  if (e < EPOCHS && Date.now() + 12000 > deadline) {
    saveCheckpoint(e);
    console.log("stopped to save time; run again to carry on");
    process.exit(0);
  }
}
// Training finished: remove the checkpoint (or empty it if deleting isn't allowed).
if (fs.existsSync(CKPT)) { try { fs.unlinkSync(CKPT); } catch { fs.writeFileSync(CKPT, ""); } }

// --------------------------------------------------------------- evaluate
function evaluate(m, rows) {
  let ok = 0;
  for (const [text, subj, y] of rows) {
    const p = NN.predict(m, NN.featurize(text, subj));
    let best = 0; for (let k = 1; k < p.length; k++) if (p[k] > p[best]) best = k;
    if (best === y) ok++;
  }
  return ok / rows.length;
}
console.log(`held-out accuracy: ${(evaluate(model, test) * 100).toFixed(1)}%`);

// ----------------------------------------------------------------- export
function quant(a) {
  let mx = 0; for (const v of a) mx = Math.max(mx, Math.abs(v));
  const s = mx / 127 || 1;
  const q = Int8Array.from(a, (v) => Math.max(-127, Math.min(127, Math.round(v / s))));
  return [Buffer.from(q.buffer).toString("base64"), s];
}
const [qW1, s1] = quant(W1), [qW2, s2] = quant(W2);
const round = (a) => Array.from(a, (v) => +v.toFixed(5));
const out = { version: 1, dim: D, hidden: H, labels, s1, s2, b1: round(b1), b2: round(b2), W1: qW1, W2: qW2 };
const q = NN.loadModel(out);
console.log(`held-out accuracy after 8-bit export: ${(evaluate(q, test) * 100).toFixed(1)}%`);
fs.writeFileSync(path.join(UI, "learn-model.js"),
  `// Generated by tools/learn/train.js on ${new Date().toISOString().slice(0, 10)}. Don't edit by hand.\n"use strict";\nconst LEARN_MODEL = ${JSON.stringify(out)};\n`);
console.log("wrote ui/learn-model.js");
