// লেখার এডিটর (Tiptap): ডান-বাম দিক নিজে ঠিক করা, কিতাবের উৎস, ডিভাইসে রাখা ছবি
import { Editor, Node, Extension, InputRule, mergeAttributes } from '@tiptap/core';
import { answer, isTotal, total, OLD } from './calc.js';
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

export function dirDecos(doc) {
  const out = [];
  const walk = (parent, base, inherit) => {
    let prev = inherit;
    parent.forEach((n, off) => {
      if (!n.isBlock || n.isLeaf) return;
      const pos = base + off, d = dirOf(n.textBetween(0, Math.min(n.content.size, 400), ' ')) || prev;
      if (d) out.push(Decoration.node(pos, pos + n.nodeSize, { dir: d }));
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
const words = n => n.textBetween(0, n.content.size, '\n', x => x.type.name === 'hardBreak' ? '\n' : ' ').split('\n');
// "মোট="-এর উপরের লাইনগুলো: ছকের ভেতরে হলে একই কলামের উপরের ঘর, নইলে নোটের আগের সব লাইন (ছক বাদে)
function above($p) {
  for (let d = $p.depth; d > 0; d--) if ($p.node(d).type.name === 'table') { const col = $p.index(d + 1), out = []; for (let r = 0; r < $p.index(d); r++) { const c = $p.node(d).child(r).maybeChild(col); if (c) out.push(words(c).join(' ')); } return out; }
  const out = [], me = $p.before(); $p.doc.descendants((n, pos) => { if (pos >= me || n.type.name === 'table') return false; if (n.type.name === 'heading') out.push(null); else if (n.isTextblock) out.push(...words(n)); return !n.isTextblock; });
  return [...out, ...$p.parent.textBetween(0, $p.parentOffset, '\n', x => x.type.name === 'hardBreak' ? '\n' : ' ').split('\n').slice(0, -1)];
}
const Calc = Extension.create({
  name: 'calc',
  addInputRules: () => [new InputRule({
    find: text => { if (!text.endsWith('=')) return null; const a = answer(text), line = text.slice(text.lastIndexOf('\n') + 1); return a || isTotal(line) ? { index: text.length - 1, text: '=', data: { a, line } } : null; },
    handler: ({ state, match }) => {
      const res = match.data.a || total(match.data.line, above(state.selection.$from)); if (!res) return null;
      const at = state.selection.from, $p = state.selection.$from, has = $p.parent.textBetween(Math.max(0, $p.parentOffset - 1), $p.parentOffset) === '='; // কিছু কীবোর্ডে "=" আগেই বসে যায়
      const old = OLD.exec($p.parent.textBetween($p.parentOffset, $p.parent.content.size, '\n', '\ufffc'))?.[0].length || 0;
      state.tr.insertText((has ? '' : '=') + res, at, at + old);
    },
  })],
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

export function makeEditor({ el, doc, editable, placeholder, onChange, onSelect, onFiles, onCite, onSlash }) {
  return new Editor({
    element: el, editable, content: doc || emptyDoc(),
    extensions: [...base, Conjunct, Calc, AutoDir, Placeholder.configure({ placeholder })],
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
  await Promise.all([...box.querySelectorAll('img')].map(async i => { const s = i.getAttribute('src'); i.removeAttribute('src'); const u = await assetUrl(s); if (u) { i.src = u; await i.decode().catch(() => {}); } }));
  return box;
}
// প্রতিটি ছবির ঠিকানা বদলে নতুন ডকুমেন্ট
export async function mapImages(doc, f) {
  const c = structuredClone(doc);
  const go = async n => { if (n.type === 'image') n.attrs.src = await f(n.attrs.src); for (const x of n.content || []) await go(x); };
  await go(c); return c;
}
