// লেখার এডিটর (Tiptap): ডান-বাম দিক নিজে ঠিক করা, কিতাবের উৎস, ডিভাইসে রাখা ছবি
import { Editor, Node, Extension, InputRule, mergeAttributes } from '@tiptap/core';
import { answer, isTotal, same, tally, total, OLD } from './calc.js';
import StarterKit from '@tiptap/starter-kit';
import { TaskList, TaskItem } from '@tiptap/extension-list';
import { TableKit } from '@tiptap/extension-table';
import Highlight from '@tiptap/extension-highlight';
import Image from '@tiptap/extension-image';
import { Placeholder } from '@tiptap/extensions';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { DOMSerializer, Node as PMNode } from '@tiptap/pm/model';
import { getSchema } from '@tiptap/core';

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/, STRONG = /\p{L}/u;
// প্রথম অক্ষর দেখে লেখার দিক
export function dirOf(text) { for (const c of text || '') if (STRONG.test(c)) return RTL.test(c) ? 'rtl' : 'ltr'; return null; }

// কুরআনের আয়াত চেনা: উদ্ধৃতির ভেতরে ﴿১﴾ চিহ্ন থাকলে। ঠিক পরের "অর্থ:" অনুচ্ছেদটি তার অনুবাদ।
const AYAH = /﴿\s*[٠-٩]+\s*﴾/, MEAN = /^\s*(অর্থ|Meaning|المعنى)\s*[:：]/, brief = s => s.replace(/[^\u0621-\u064a]/g, '').length < 34;
const HADIS = /^(হাদিস|Hadith|حديث)/; // উদ্ধৃতির ভেতরে হাদিসের উৎস থাকলে সেটি হাদিসের ঘর (hadis.js বসায়)
export function dirDecos(doc) {
  const out = [];
  const walk = (parent, base, inherit) => {
    let prev = inherit, quran = false;
    parent.forEach((n, off) => {
      if (!n.isBlock || n.isLeaf) return;
      const pos = base + off, d = dirOf(n.textBetween(0, Math.min(n.content.size, 400), ' ')) || prev;
      const at = d ? { dir: d } : {}, was = quran; quran = false;
      if (n.type.name === 'blockquote' && AYAH.test(n.textContent)) {
        quran = true; at.class = 'ayq' + (brief(n.textContent) ? ' kam' : '');
        n.descendants((x, p) => { if (x.type.name === 'cite') at['data-ref'] ||= x.attrs.note; if (x.isText) for (const m of x.text.matchAll(/[﴿﴾]/g)) out.push(Decoration.inline(pos + 1 + p + m.index, pos + 2 + p + m.index, { class: 'ab' })); });
        if (!at['data-ref']) delete at['data-ref'];
      } else if (n.type.name === 'blockquote') {
        n.descendants(x => { if (x.type.name === 'cite' && HADIS.test(x.attrs.note)) { at.class = 'hdq'; at['data-ref'] = `${x.attrs.book}, ${x.attrs.note}`; } });
      } else if (was && n.type.name === 'paragraph' && MEAN.test(n.textContent)) at.class = 'aym';
      if (d || at.class) out.push(Decoration.node(pos, pos + n.nodeSize, at));
      if (!n.isTextblock) walk(n, pos + 1, d);
      prev = d;
    });
  };
  walk(doc, 0, null);
  return DecorationSet.create(doc, out);
}
const AutoDir = Extension.create({
  name: 'autoDir',
  addProseMirrorPlugins: () => [new Plugin({
    key: new PluginKey('autoDir'),
    state: { init: (_, s) => dirDecos(s.doc), apply: (tr, old) => tr.docChanged ? dirDecos(tr.doc) : old },
    props: { decorations(s) { return this.getState(s); } },
  })],
});

// অক্ষরের ঠিক আগে হসন্ত লিখলে Chrome কার্সরকে পরের অক্ষরের ওপারে সরিয়ে দেয় ("বন্ধ" হয়ে যায় "বন্আধ")।
// তাই হসন্তের পর সাময়িক একটি অদৃশ্য চিহ্ন (ZWNJ) রাখা হয়, আর পরের অক্ষর এলেই সেটি সরে যায়।
export const HAS = '\u09cd', GAP = '\u200c', BN = /[\u0980-\u09ff]/;
// আয়াতের ঠিক নিচে তিলাওয়াতের সারি (tilawat.js): নোটের লেখার অংশ নয়, শুধু দেখায়; সেভ, শেয়ার বা কপিতে যায় না
export const underKey = new PluginKey('under');
const Under = Extension.create({ name: 'under', addProseMirrorPlugins: () => [new Plugin({ key: underKey, props: { decorations: s => underKey.getState(s) }, state: { init: () => DecorationSet.empty, apply: (tr, set) => { const m = tr.getMeta(underKey); return m === undefined ? set.map(tr.mapping, tr.doc) : m ? DecorationSet.create(tr.doc, [Decoration.widget(m.pos, m.dom, { side: -1, key: m.key, ignoreSelection: true, stopEvent: () => true, destroy: m.gone })]) : DecorationSet.empty; } } })] });
const gapKey = new PluginKey('conjunct');
const Conjunct = Extension.create({
  name: 'conjunct', priority: 1000,
  addProseMirrorPlugins: () => [new Plugin({
    key: gapKey,
    state: { init: () => null, apply: (tr, at) => tr.getMeta(gapKey) ?? (tr.docChanged || tr.selectionSet && tr.selection.from !== at ? null : at) },
    props: {
      handleTextInput(v, from, to, text) {
        if (v.composing) return false;
        const at = gapKey.getState(v.state), start = at === from ? from - 1 : from, tr = v.state.tr;
        const next = v.state.doc.textBetween(to, Math.min(to + 1, v.state.doc.resolve(to).end()));
        const gap = text.endsWith(HAS) && BN.test(next);
        if (at !== from && !gap) return false;
        tr.insertText(text + (gap ? GAP : ''), start, to);
        if (gap) tr.setMeta(gapKey, start + text.length + 1);
        v.dispatch(tr.scrollIntoView()); return true;
      },
      handleKeyDown(v, e) {
        const at = gapKey.getState(v.state);
        if (e.key !== 'Backspace' || at == null || v.state.selection.from !== at) return false;
        v.dispatch(v.state.tr.delete(at - 2, at)); return true;
      },
    },
  })],
});

// "=" চাপলেই হিসাবের উত্তর। সঙ্গে সঙ্গে Backspace দিলে উত্তরটি সরে যায় (Tiptap-এর undoInputRule)
// নোটকে হিসাবের পাতায় ভাগ করা: মূল লেখা একটি, আর টেবিলের প্রতিটি কলাম একটি করে। প্রতি লাইনের সঙ্গে নোটে তার জায়গা থাকে।
function sheets(doc) {
  const body = [], out = [body];
  const add = (n, pos, to) => { let o = pos + 1; for (const text of n.textBetween(0, n.content.size, '', x => x.type.name === 'hardBreak' ? '\n' : '\ufffc').split('\n')) { to.push({ text, pos: o, end: pos + n.nodeSize }); o += text.length + 1; } };
  doc.descendants((n, pos) => {
    if (n.type.name === 'table') { const cols = []; n.forEach((row, ro) => row.forEach((cell, co, c) => { const at = pos + 1 + ro + 1 + co; (cols[c] ||= []); cell.descendants((x, xo) => { if (!x.isTextblock) return true; add(x, at + 1 + xo, cols[c]); return false; }); })); out.push(...cols.filter(Boolean)); return false; }
    if (n.type.name === 'heading') { body.push({ text: null }); return false; }
    if (n.isTextblock) { if (!n.type.spec.code) add(n, pos, body); return false; }
  });
  return out;
}
// নোটের সব "=": লেখা আছে কী (have), হওয়া উচিত কী (want)
function look(doc) {
  const eqs = [], sums = []; if (!doc.textContent.includes('=')) return { eqs, sums };
  for (const lines of sheets(doc)) { const texts = lines.map(l => l.text); lines.forEach((l, i) => {
    if (l.text === null) return;
    for (let k = l.text.indexOf('='); k >= 0; k = l.text.indexOf('=', k + 1)) {
      const before = l.text.slice(0, k + 1), sum = isTotal(before) && tally(before, texts.slice(0, i)), want = (sum ? sum.text : answer(before)).trim(), m = OLD.exec(l.text.slice(k + 1))?.[0] || '', have = m.trim();
      const e = { pos: l.pos + k, from: l.pos + k + 1 + m.length - have.length, to: l.pos + k + 1 + m.length, have, want, sum: !!sum, line: l.pos, lineEnd: l.pos + l.text.length, end: l.end };
      eqs.push(e); if (sum && (have || sum.skipped.length && (sum.k === 'hand' || sum.k === 'due'))) sums.push({ ...e, used: sum.used.map(([x, n]) => ({ ...n, pos: lines[x].pos, len: lines[x].text.length })), skipped: sum.skipped.map(([x, n]) => ({ ...n, pos: lines[x].pos, len: lines[x].text.length })) });
    }
  }); }
  return { eqs, sums };
}
const calcKey = new PluginKey('calcLive');
// live: যে উত্তরগুলো একবার ঠিক ছিল। সংখ্যা বদলালে শুধু এগুলোই নিজে বদলায়; মানুষের নিজের লেখা উত্তরে হাত পড়ে না, গরমিল হলে শুধু জানানো হয়।
function live(old, tr, eqs) {
  const was = new Map(), out = new Map(); if (old && tr.getMeta('preventUpdate') === undefined) for (const [p, e] of old) was.set(tr.mapping.map(p, 1), e);
  for (const e of eqs) { if (!e.have) continue; const w = was.get(e.pos); if (w && w.have === e.have) out.set(e.pos, w); else if (e.want && same(e.have, e.want)) out.set(e.pos, { have: e.have, want: e.want }); }
  return out;
}
const stale = (st, e) => { const w = st.live.get(e.pos); return w ? e.want ? !same(w.want, e.want) : e.sum : e.want && !e.have && st.wait.get(e.pos) === 'go'; };
// wait: খালি "মোট=" যেগুলোর উপরে এখনো ধরার কিছু নেই। উপরে টাকা লেখা হলেই উত্তর নিজে বসে। Backspace দিয়ে মোছা উত্তর এখানে পড়ে না, তাই জোর করে ফেরে না।
function waits(old, tr, eqs) {
  const was = new Map(), out = new Map(); if (old && tr.getMeta('preventUpdate') === undefined) for (const [p, x] of old) was.set(tr.mapping.map(p, 1), x);
  for (const e of eqs) if (e.sum && !e.have) { if (!e.want) out.set(e.pos, 'wait'); else if (was.has(e.pos)) out.set(e.pos, 'go'); }
  return out;
}
const wrong = (st, e) => e.have && e.want && !st.live.has(e.pos) && !same(e.have, e.want);
const Calc = Extension.create({
  name: 'calc',
  addOptions: () => ({ say: (k, a) => k + ' ' + a }),
  addInputRules: () => [new InputRule({ // "=" চাপলেই উত্তর। সঙ্গে সঙ্গে Backspace দিলে উত্তরটি সরে যায় (Tiptap-এর undoInputRule)
    find: text => { if (!text.endsWith('=')) return null; const a = answer(text), line = text.slice(text.lastIndexOf('\n') + 1); return a || isTotal(line) ? { index: text.length - 1, text: '=', data: { a } } : null; },
    handler: ({ state, match }) => {
      const at = state.selection.from, $p = state.selection.$from, has = $p.parent.textBetween(Math.max(0, $p.parentOffset - 1), $p.parentOffset) === '='; // কিছু কীবোর্ডে "=" আগেই বসে যায়
      let res = match.data.a; if (!res) for (const ls of sheets(state.doc)) { const i = ls.findIndex(l => l.text !== null && l.pos <= at && at <= l.pos + l.text.length); if (i >= 0) res = total(ls[i].text.slice(0, at - ls[i].pos) + (has ? '' : '='), ls.slice(0, i).map(l => l.text)); }
      if (!res) return null;
      const old = OLD.exec($p.parent.textBetween($p.parentOffset, $p.parent.content.size, '\n', '\ufffc'))?.[0].length || 0;
      state.tr.insertText((has ? '' : '=') + res, at, at + old);
    },
  })],
  addProseMirrorPlugins() {
    const { say } = this.options;
    const fix = (v, list) => { const tr = v.state.tr; for (const e of [...list].sort((a, b) => b.from - a.from)) tr.insertText(e.want, e.from, e.to); v.dispatch(tr); };
    const note = (cls, text, act) => () => { const d = document.createElement('div'); d.className = 'calcn ' + cls; d.contentEditable = 'false'; d.append(...text); if (act) { d.addEventListener('mousedown', e => e.preventDefault()); d.addEventListener('click', act); } return d; };
    const decos = (st, sel) => { // যে লাইনে কার্সর সেখানে দাগ নয়, লেখার সময় ফোনের কীবোর্ড যেন না আটকায়
      const out = [], here = l => st.focus && sel.from >= l.pos && sel.from <= l.pos + l.len;
      for (const s of st.sums) {
        for (const n of s.used) if (!here(n)) out.push(Decoration.inline(n.pos + n.from, n.pos + n.to, { class: 'calcy' }));
        for (const n of s.skipped) if (!here(n)) out.push(Decoration.inline(n.pos + n.from, n.pos + n.to, { class: 'calcs' }));
        const u = s.used.map(n => (n.v < 0 ? '-' : '') + n.raw.replace(/\d/g, d => n.set[d])), text = u.length > 1 && u.length < 7 ? u.join(' + ').replace(/\+ -/g, '- ') : say('used', u.length), k = s.have ? [text] : []; if (s.skipped.length) { const b = document.createElement('b'); b.textContent = say('skipped', s.skipped.length); k.push(b); }
        out.push(Decoration.widget(s.end, note('', k), { side: -1, key: `s${text}|${s.skipped.length}`, ignoreSelection: true }));
      }
      for (const e of st.eqs) if (wrong(st, e) && !(st.focus && sel.from >= e.line && sel.from <= e.lineEnd)) {
        out.push(Decoration.inline(e.from, e.to, { class: 'calcw' }));
        out.push(Decoration.widget(e.end, v => note('bad', [say('fix', e.want)], v.editable ? () => { const x = calcKey.getState(v.state).eqs.find(q => q.want === e.want && q.have === e.have && wrong(calcKey.getState(v.state), q)); if (x) fix(v, [x]); } : null)(), { side: -1, key: `w${e.pos}|${e.want}`, ignoreSelection: true }));
      }
      return DecorationSet.create(st.doc, out);
    };
    return [new Plugin({
      key: calcKey,
      state: {
        init: (_, s) => { const x = look(s.doc), st = { ...x, doc: s.doc, focus: false, live: live(null, null, x.eqs), wait: waits(null, null, x.eqs) }; return { ...st, set: decos(st, s.selection) }; },
        apply(tr, old, _, s) {
          const focus = tr.getMeta(calcKey) ?? old.focus; if (!tr.docChanged && focus === old.focus && !tr.selectionSet) return old;
          const x = tr.docChanged ? look(tr.doc) : old, st = { eqs: x.eqs, sums: x.sums, doc: tr.doc, focus, live: tr.docChanged ? live(old.live, tr, x.eqs) : old.live, wait: tr.docChanged ? waits(old.wait, tr, x.eqs) : old.wait };
          return { ...st, set: x.eqs.length ? decos(st, s.selection) : DecorationSet.empty };
        },
      },
      props: {
        decorations(s) { return this.getState(s).set; },
        handleDOMEvents: {
          focus: v => { v.dispatch(v.state.tr.setMeta(calcKey, true)); return false; }, blur: v => { setTimeout(() => { if (!v.isDestroyed && !v.hasFocus()) v.dispatch(v.state.tr.setMeta(calcKey, false)); }); return false; },
          compositionend: v => { setTimeout(() => { if (!v.isDestroyed) refresh(v); }, 60); return false; },
        },
      },
      view: () => { let due = false; return { update: v => { if (due) return; due = true; queueMicrotask(() => { due = false; if (!v.isDestroyed) refresh(v); }); } }; }, // একটু পরে, যাতে "="-এর নিয়মটি আগে শেষ হয়
    })];
    // উপরের সংখ্যা বদলেছে: উত্তর নতুন করা। Undo-তে আলাদা ধাপ হয় না; সংখ্যা ফিরলে উত্তরও নিজে ফেরে।
    function refresh(v) {
      if (!v.editable || v.composing) return; const st = calcKey.getState(v.state), list = st.eqs.filter(e => stale(st, e)); if (!list.length) return;
      const tr = v.state.tr.setMeta('addToHistory', false); for (const e of list.sort((a, b) => b.from - a.from)) tr.insertText(e.want, e.from, e.to); v.dispatch(tr);
    }
  },
});

export const CITE = ['book', 'author', 'vol', 'page', 'pub', 'note'];
const Cite = Node.create({
  name: 'cite', group: 'inline', inline: true, atom: true, selectable: true,
  addAttributes: () => Object.fromEntries(CITE.map(k => [k, { default: '', parseHTML: e => e.getAttribute('data-' + k) || '', renderHTML: a => a[k] ? { ['data-' + k]: a[k] } : {} }])),
  parseHTML: () => [{ tag: 'sup[data-cite]' }],
  renderHTML: ({ HTMLAttributes, node }) => ['sup', mergeAttributes(HTMLAttributes, { 'data-cite': '', class: 'cite', title: node.attrs.book })],
  renderText: ({ node }) => ` [${CITE.slice(0, 4).map(k => node.attrs[k]).filter(Boolean).join(', ')}]`,
});

// ছবি নোটের ভেতরে নয়, আলাদা ভাণ্ডারে থাকে; নোটে থাকে শুধু asset:<id>
const urls = new Map();
let loadAsset = async () => null;
export const setAssetLoader = f => { loadAsset = f; };
export async function assetUrl(src) {
  if (!src?.startsWith('asset:')) return /^data:image\/(png|jpeg|webp|gif);/.test(src || '') ? src : '';
  if (!urls.has(src)) { const a = await loadAsset(src.slice(6)).catch(() => null); if (!a) return ''; urls.set(src, URL.createObjectURL(a.blob)); }
  return urls.get(src);
}
// ছবির নিজের ফাইল (পাঠে ছবি ভেতরেই পাঠাতে লাগে)
export const assetBlob = async src => src?.startsWith('asset:') ? (await loadAsset(src.slice(6)).catch(() => null))?.blob || null : null;
const Img = Image.extend({
  addNodeView: () => ({ node }) => {
    const dom = document.createElement('img'); dom.alt = node.attrs.alt || '';
    assetUrl(node.attrs.src).then(u => { if (u) dom.src = u; });
    return { dom };
  },
});

const base = [
  StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: { openOnClick: false, defaultProtocol: 'https' }, codeBlock: false }),
  TaskList, TaskItem.configure({ nested: true }), TableKit.configure({ table: { resizable: false } }),
  Highlight.configure({ multicolor: false }), Img.configure({ allowBase64: true }), Cite,
];
export const schema = getSchema(base);
export const emptyDoc = () => ({ type: 'doc', content: [{ type: 'paragraph' }] });

export function makeEditor({ el, doc, editable, placeholder, onChange, onSelect, onFiles, onCite, onSlash, say }) {
  return new Editor({
    element: el, editable, content: doc || emptyDoc(),
    extensions: [...base, Conjunct, Under, Calc.configure(say ? { say } : {}), AutoDir, Placeholder.configure({ placeholder })],
    editorProps: {
      attributes: { class: 'prose', spellcheck: 'false', 'aria-label': placeholder },
      handleTextInput: (v, from, to, text) => { const p = v.state.selection.$from; if (text !== '/' || !onSlash || p.parent.type.name !== 'paragraph' || p.parent.content.size || v.composing) return false; onSlash(v.coordsAtPos(from)); return true; },
      handlePaste: (_, e) => onFiles([...e.clipboardData?.files || []]),
      handleDrop: (_, e) => onFiles([...e.dataTransfer?.files || []]),
      handleClickOn: (_, pos, node, npos) => { if (node.type.name === 'cite') { onCite(node.attrs, npos); return true; } },
      handleClick: (_, pos, e) => { const a = e.target.closest?.('a[href]'); if (a && (e.ctrlKey || e.metaKey || !editable)) window.open(a.href, '_blank', 'noopener'); },
    },
    onUpdate: onChange, onSelectionUpdate: onSelect, onTransaction: onSelect,
  });
}
// অন্য ডিভাইস থেকে আসা লেখা বসানো, কার্সর যেখানে ছিল সেখানেই রেখে
export function swapDoc(ed, doc) {
  const { from, to } = ed.state.selection; ed.commands.setContent(doc, { emitUpdate: false });
  const m = ed.state.doc.content.size; try { ed.commands.setTextSelection({ from: Math.min(from, m), to: Math.min(to, m) }); } catch {}
}
// ডকুমেন্ট থেকে সাধারণ লেখা, উৎস ও ছবির তালিকা
export function digest(doc) {
  const node = PMNode.fromJSON(schema, doc || emptyDoc()), cites = [], assets = [];
  node.descendants(n => { if (n.type.name === 'cite') cites.push({ ...n.attrs }); if (n.type.name === 'image' && n.attrs.src?.startsWith('asset:')) assets.push(n.attrs.src.slice(6)); });
  return { text: node.textBetween(0, node.content.size, '\n', n => n.type.name === 'hardBreak' ? '\n' : ''), cites, assets };
}
export function plain(doc) {
  const node = PMNode.fromJSON(schema, doc || emptyDoc());
  return node.textBetween(0, node.content.size, '\n', n => n.type.name === 'cite' ? ` [${CITE.slice(0, 4).map(k => n.attrs[k]).filter(Boolean).join(', ')}]` : n.type.name === 'hardBreak' ? '\n' : '');
}
// দেখানোর জন্য HTML (প্রিন্ট ও ভার্সন): স্কিমার বাইরের কিছু ঢুকতে পারে না
export async function render(doc) {
  const node = PMNode.fromJSON(schema, doc || emptyDoc()), box = document.createElement('div'); box.className = 'prose';
  box.append(DOMSerializer.fromSchema(schema).serializeFragment(node.content));
  for (const e of box.querySelectorAll('p,h1,h2,h3,ul,ol,li,blockquote,table,td,th')) { const d = dirOf(e.textContent); if (d) e.dir = d; }
  for (const q of box.querySelectorAll('blockquote')) if (AYAH.test(q.textContent)) {
    q.classList.add('ayq'); const r = q.querySelector('.cite')?.dataset.note, m = q.nextElementSibling; if (r) q.dataset.ref = r; if (brief(q.textContent)) q.classList.add('kam'); if (m?.tagName === 'P' && MEAN.test(m.textContent)) m.classList.add('aym');
    const w = document.createTreeWalker(q, NodeFilter.SHOW_TEXT), ts = []; while (w.nextNode()) ts.push(w.currentNode);
    for (const x of ts) if (/[﴿﴾]/.test(x.data)) x.replaceWith(...x.data.split(/([﴿﴾])/).filter(Boolean).map(s => { if (!/[﴿﴾]/.test(s)) return s; const e = document.createElement('span'); e.className = 'ab'; e.textContent = s; return e; }));
  }
  for (const q of box.querySelectorAll('blockquote:not(.ayq)')) { const c = [...q.querySelectorAll('.cite')].find(c => HADIS.test(c.dataset.note || '')); if (c) { q.classList.add('hdq'); q.dataset.ref = `${c.dataset.book}, ${c.dataset.note}`; } }
  await Promise.all([...box.querySelectorAll('img')].map(async i => { const s = i.getAttribute('src'); i.removeAttribute('src'); const u = await assetUrl(s); if (u) { i.src = u; await i.decode().catch(() => {}); } }));
  return box;
}
// প্রতিটি ছবির ঠিকানা বদলে নতুন ডকুমেন্ট
export async function mapImages(doc, f) {
  const c = structuredClone(doc);
  const go = async n => { if (n.type === 'image') n.attrs.src = await f(n.attrs.src); for (const x of n.content || []) await go(x); };
  await go(c); return c;
}
