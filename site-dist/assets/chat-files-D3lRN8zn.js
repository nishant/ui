import{P as e,ht as t,o as n}from"./index-DMkjp2ve.js";import{B as r,F as i,M as a,N as o,at as s,j as c,k as l,mt as u,pt as d,x as f}from"./docs-BNTKWc4Q.js";import{c as p,d as m}from"./primitives-classes-CVA8f_VE.js";import{a as h}from"./hooks-CHLItAvn.js";import{t as g}from"./drawer-CvgqbNdQ.js";import{i as _}from"./display-BCtUU8FG.js";import{t as v}from"./segmented-DEaVMRgd.js";import{a as y,i as b,n as x,r as S,t as C}from"./markdown-CG08OQHk.js";var w=n(),T={markdown:o,text:o,code:c,data:f,image:i,pdf:a,other:a};function E({kind:e,size:t=18}){let n=T[e];return(0,w.jsx)(n,{size:t})}function D({name:t,mime:n,size:i,kind:a,thumbnail:o,onOpen:c,href:l,busy:f=!1,error:p,onRemove:m,label:h,className:g,ref:_,...v}){let y=d(e),x=a??b(t,n),C=T[x],E=S(t)||y.chatFileKind(x),D=i?`${E} · ${i}`:E,O=(0,w.jsxs)(w.Fragment,{children:[(0,w.jsx)(`span`,{"aria-hidden":`true`,className:u(`grid size-9 shrink-0 place-items-center overflow-hidden rounded-md bg-th-elevated [&>img]:size-full [&>img]:object-cover`,x===`markdown`||x===`code`?`text-th-accent`:`text-th-hi3`),children:f?(0,w.jsx)(r,{size:18,className:`animate-spin motion-reduce:animate-none`}):o??(0,w.jsx)(C,{size:18})}),(0,w.jsxs)(`span`,{className:`min-w-0 flex-1`,children:[(0,w.jsx)(`span`,{className:`block truncate text-sm text-th-hi`,title:t,children:t}),p==null?(0,w.jsx)(`span`,{className:`block truncate text-xs text-th-hi3`,children:D}):(0,w.jsx)(`span`,{role:`alert`,className:`block truncate text-xs text-th-loss`,children:p})]})]}),k=`flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-[inherit] py-1.5 ps-1.5 pe-3 text-start`,A=`transition-colors hover:bg-th-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-th-accent`,j=h??y.chatFileOpen(t);return(0,w.jsxs)(`div`,{ref:_,"data-kind":x,"data-state":p==null?f?`busy`:void 0:`error`,className:u(`inline-flex max-w-[min(18rem,100%)] min-w-0 items-stretch rounded-lg border bg-th-surface align-top`,p==null?`border-th-line`:`border-th-loss`,g),...v,children:[c?(0,w.jsx)(`button`,{type:`button`,onClick:c,"aria-label":j,className:u(k,A,`cursor-pointer`),children:O}):l?(0,w.jsx)(`a`,{href:l,"aria-label":j,className:u(k,A),children:O}):(0,w.jsx)(`div`,{className:k,children:O}),m?(0,w.jsx)(`button`,{type:`button`,"aria-label":y.chatRemoveAttachment(t),title:y.chatRemoveAttachment(t),onClick:m,className:`grid w-9 shrink-0 place-items-center rounded-e-[inherit] border-s border-th-line text-th-hi3 transition-colors hover:bg-th-elevated hover:text-th-hi focus-visible:outline-2 focus-visible:outline-th-accent pointer-coarse:w-11 forced-colors:text-[ButtonText]`,children:(0,w.jsx)(s,{size:14})}):null]})}var O=t(),k=2e5,A=1e6,j=new Set([`markdown`,`code`,`text`,`data`]);function M({name:t,kind:n,lang:i,text:a,src:o,downloadHref:s,size:c,loading:f=!1,error:m,actions:h,className:g,ref:_,...S}){let T=d(e),D=n??b(t),[A,M]=(0,O.useState)({name:t,mode:`rendered`}),P=A.name===t?A.mode:`rendered`,F=e=>M({name:t,mode:e}),I=i||y(t)||(D===`data`&&b(t)!==`data`?`json`:``),L=a??``,R=L.length>k,z=R?L.slice(0,k):L,B=(0,O.useMemo)(()=>(D===`data`||D===`code`)&&/^json/i.test(I)&&!R?N(z):z,[D,I,R,z]),V=D===`markdown`&&!f&&m==null&&a!=null,H;return H=f?(0,w.jsxs)(`p`,{role:`status`,className:`flex items-center gap-2 text-sm text-th-hi3`,children:[(0,w.jsx)(r,{size:16,className:`animate-spin motion-reduce:animate-none`}),T.fileViewerLoading]}):m==null?j.has(D)&&a!=null?B?D===`markdown`?P===`rendered`?(0,w.jsx)(x,{source:B,linkTarget:`_blank`}):(0,w.jsx)(C,{lang:`markdown`,file:t,text:B,tall:!0,header:!1,className:`my-0`}):D===`text`?(0,w.jsx)(`pre`,{className:`m-0 min-w-0 whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-th-hi2 [overflow-wrap:anywhere]`,children:B}):(0,w.jsx)(C,{lang:I,file:t,text:B,tall:!0,header:!1,className:`my-0`}):(0,w.jsx)(`p`,{className:`text-sm text-th-hi3`,children:T.fileViewerEmpty}):D===`image`&&o?(0,w.jsx)(`img`,{src:o,alt:t,className:`mx-auto block h-auto max-w-full rounded-sm`}):(0,w.jsxs)(`div`,{className:`flex flex-col items-center gap-3 py-8 text-center`,children:[(0,w.jsx)(`span`,{"aria-hidden":`true`,className:`grid size-14 place-items-center rounded-lg bg-th-elevated text-th-hi3`,children:(0,w.jsx)(E,{kind:D,size:28})}),(0,w.jsxs)(`div`,{className:`min-w-0 max-w-full`,children:[(0,w.jsx)(`p`,{className:`truncate text-sm font-medium text-th-hi`,title:t,children:t}),c?(0,w.jsx)(`p`,{className:`text-xs text-th-hi3`,children:c}):null]}),(0,w.jsx)(`p`,{className:`text-sm text-th-hi3`,children:T.fileViewerNoPreview}),s?(0,w.jsxs)(`a`,{href:s,download:t,className:p({variant:`primary`,size:`md`}),children:[(0,w.jsx)(l,{size:16}),T.fileViewerDownload]}):null]}):(0,w.jsx)(`p`,{role:`alert`,className:`text-sm text-th-loss`,children:m}),(0,w.jsxs)(`div`,{ref:_,"data-kind":D,className:u(`flex min-w-0 max-w-full flex-col gap-3`,g),...S,children:[V||h?(0,w.jsxs)(`div`,{className:`flex min-w-0 flex-wrap items-center gap-2`,children:[V?(0,w.jsx)(v,{label:T.fileViewerMode,size:`sm`,value:P,onValueChange:F,options:[{value:`rendered`,label:T.fileViewerRendered},{value:`source`,label:T.fileViewerSource}]}):null,h?(0,w.jsx)(`div`,{className:`ms-auto flex items-center gap-1`,children:h}):null]}):null,(0,w.jsx)(`div`,{className:`min-w-0`,children:H}),R&&!f&&m==null?(0,w.jsx)(`p`,{className:`text-xs text-th-hi3`,children:T.fileViewerTruncated(k.toLocaleString(`en-US`))}):null]})}function N(e){if(e.length>A)return e;try{return JSON.stringify(JSON.parse(e),null,2)}catch{return e}}function P({open:t,onOpenChange:n,actions:r,copy:i=!0,...a}){let o=d(e),s=h(`(min-width: 768px)`),c=a.kind??b(a.name),u=i&&j.has(c)&&!!a.text&&!a.loading&&a.error==null;return(0,w.jsx)(g,{open:t,onOpenChange:n,side:s?`right`:`bottom`,size:`lg`,title:(0,w.jsx)(`span`,{className:`block min-w-0 truncate`,title:a.name,children:a.name}),"aria-label":a.name,subtitle:a.size,actions:(0,w.jsxs)(w.Fragment,{children:[r,u?(0,w.jsx)(_,{text:a.text,iconOnly:!0,size:`sm`}):null,a.downloadHref?(0,w.jsx)(`a`,{href:a.downloadHref,download:a.name,"aria-label":o.fileViewerDownload,title:o.fileViewerDownload,className:m({size:`sm`}),children:(0,w.jsx)(l,{size:16})}):null]}),children:(0,w.jsx)(M,{...a})})}var F=`Here is the fix. The retry now waits longer each time:

\`\`\`ts title="src/retry.ts"
export async function retry<T>(fn: () => Promise<T>, tries = 3): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await fn(); // done
    } catch (err) {
      if (i >= tries - 1) throw err;
      await sleep(250 * 2 ** i);
    }
  }
}
\`\`\`

And the settings it reads:

\`\`\`json
{ "retries": 3, "backoffMs": 250, "enabled": true, "notes": null }
\`\`\``,I=`\`\`\`python
@cache
def total(rows: list[dict]) -> float:
    """Sum the amounts."""
    return sum(r["amount"] for r in rows)  # floats
\`\`\`

\`\`\`bash
if [ -n "$CI" ]; then npm ci && npm test; fi # CI only
\`\`\`

\`\`\`diff
--- a/config.yml
+++ b/config.yml
@@ -1,2 +1,2 @@
-retries: 2
+retries: 3
 timeout: 30
\`\`\`

\`\`\`yaml
name: build
on: [push]
jobs:
  test:
    runs-on: ubuntu-latest # cheap
    timeout-minutes: 10
\`\`\``,L="```sql\nSELECT id, title, created_at, updated_at, owner_id, state, priority, estimate_minutes FROM tasks WHERE state IN ('running', 'queued') AND owner_id = 42 ORDER BY priority DESC, created_at ASC LIMIT 50;\n```",R=[{name:`release-notes.md`,size:`312 B`,text:`# Release notes

- [x] Highlighted code blocks
- [x] File tiles
- [ ] Voice

| Area | Change |
| --- | --- |
| Code | Scrolls inside the block |
| Files | Open in a sheet |`},{name:`src/retry.ts`,size:`286 B`,text:`export async function retry<T>(fn: () => Promise<T>, tries = 3): Promise<T> {
  return fn();
}`},{name:`builds.list`,size:`1 KB`,kind:`data`,text:`[{"id":1482,"state":"passed","ms":252000},{"id":1481,"state":"failed","ms":198000}]`},{name:`page.html`,size:`146 B`,text:`<!doctype html>
<html lang="en">
  <body>
    <h1 class="title">Hello</h1>
    <script>alert('never runs')<\/script>
  </body>
</html>`},{name:`build.log`,size:`2 KB`,text:`step 1/3 install ... ok
step 2/3 test ... ok
step 3/3 deploy ... ok`},{name:`report-week-48.pdf`,size:`820 KB`}];function z({onOpen:e}){return(0,w.jsx)(`div`,{className:`flex flex-wrap gap-2`,children:R.map(t=>(0,w.jsx)(D,{name:t.name,size:t.size,kind:t.kind,onOpen:()=>e(t)},t.name))})}function B(){let[e,t]=(0,O.useState)(null);return(0,w.jsxs)(w.Fragment,{children:[(0,w.jsx)(z,{onOpen:t}),e?(0,w.jsx)(P,{open:!0,onOpenChange:e=>e?void 0:t(null),name:e.name,kind:e.kind,size:e.size,text:e.text,downloadHref:e.text?void 0:`#download`}):null]})}function V(){let[e,t]=(0,O.useState)(null);return(0,w.jsxs)(w.Fragment,{children:[(0,w.jsx)(x,{className:`w-full max-w-2xl`,source:F,renderCode:e=>e.file?(0,w.jsx)(D,{name:e.file,size:`${e.text.length} B`,onOpen:()=>t({name:e.file,text:e.text})}):void 0}),e?(0,w.jsx)(P,{open:!0,onOpenChange:e=>e?void 0:t(null),name:e.name,text:e.text}):null]})}var H={id:`chat-files`,name:`Code and files`,exports:[`ChatFileTile`,`FileViewer`,`FileViewerSheet`],summary:`Syntax-highlighted code in Markdown, file tiles for attachments, tool results and file-like code blocks, and a viewer that shows a file in a sheet: Markdown rendered, code and data highlighted, images inline, PDFs as a download.`,importLine:`import { ChatFileTile, FileViewerSheet, highlightCode } from '@nish/ui/chat';`,controls:[{key:`kind`,label:`File`,type:`select`,options:[`markdown`,`code`,`data`,`html`,`text`,`pdf`]}],initial:{kind:`markdown`},render:e=>{let t=R[{markdown:0,code:1,data:2,html:3,text:4,pdf:5}[e.kind]??0];return(0,w.jsxs)(`div`,{className:`flex w-full max-w-2xl flex-col gap-3`,children:[(0,w.jsx)(D,{name:t.name,size:t.size,kind:t.kind}),(0,w.jsx)(M,{name:t.name,kind:t.kind,size:t.size,text:t.text,downloadHref:t.text?void 0:`#download`,className:`rounded-lg border border-th-line p-3`})]})},code:e=>[`<ChatFileTile name="${R[0].name}" size="312 B" onOpen={open} />`,`<FileViewerSheet`,`  open={open}`,`  onOpenChange={setOpen}`,`  name={file.name}${e.kind===`pdf`?`
  downloadHref={file.href}`:`
  text={file.text}`}`,`/>`].join(`
`),stories:[{id:`highlighted`,name:`Highlighted code in a reply`,note:`Fenced code is highlighted by its language word. The header shows the language, or the file name from the info string (title="src/retry.ts"), and Copy. Token colors are role classes, so they follow the theme.`,wide:!0,render:()=>(0,w.jsx)(x,{source:F,className:`w-full max-w-2xl`})},{id:`languages`,name:`Languages`,note:`ts/js/tsx/jsx, json, python, bash/sh/powershell, css, html/xml, yaml, sql, go, rust, diff and markdown. Anything else renders plain.`,wide:!0,render:()=>(0,w.jsx)(x,{source:I,className:`w-full max-w-2xl`})},{id:`scroll`,name:`A long line scrolls inside the block`,note:`The pre scrolls sideways and stops at 28rem tall; the page never widens, even at 360px.`,render:()=>(0,w.jsx)(x,{source:L,className:`w-full`})},{id:`tiles`,name:`File tiles`,note:`A button with onOpen, a link with href, static without either. The icon follows the kind (fileKindOf), the meta line is the extension and the size. Busy, error and remove are shown below.`,wide:!0,render:()=>(0,w.jsxs)(`div`,{className:`flex w-full flex-col gap-3`,children:[(0,w.jsx)(z,{onOpen:()=>void 0}),(0,w.jsxs)(`div`,{className:`flex flex-wrap gap-2`,children:[(0,w.jsx)(D,{name:`photo-of-the-whiteboard.jpg`,size:`1.4 MB`,busy:!0,onRemove:()=>void 0}),(0,w.jsx)(D,{name:`huge-export.csv`,error:`Over the 10 MB limit`,onRemove:()=>void 0}),(0,w.jsx)(D,{name:`a-very-long-file-name-that-has-to-be-truncated-somewhere.md`,size:`4 KB`,href:`#file`})]})]})},{id:`reply-tiles`,name:`Code blocks as tiles (renderCode)`,note:`renderCode turns a block whose info string names a file into a ChatFileTile; a tap opens it in the viewer. Other blocks stay inline.`,wide:!0,render:()=>(0,w.jsx)(V,{})},{id:`sheet`,name:`File viewer sheet`,note:`A tap on a tile opens FileViewerSheet: a bottom sheet under 768px and a right panel from 768px. Markdown has a Rendered / Source toggle, JSON is pretty-printed, an HTML file is highlighted code (never rendered), and a PDF is a download.`,wide:!0,render:()=>(0,w.jsx)(B,{})}],usage:`import { ChatFileTile, FileViewerSheet, Markdown, fileKindOf } from '@nish/ui/chat';

export function Reply({ text }: { text: string }) {
  const [file, setFile] = useState<{ name: string; text: string } | null>(null);
  return (
    <>
      <Markdown
        source={text}
        renderCode={(b) =>
          b.file ? <ChatFileTile name={b.file} size={bytes(b.text.length)} onOpen={() => setFile({ name: b.file!, text: b.text })} /> : undefined
        }
      />
      {file ? <FileViewerSheet open onOpenChange={() => setFile(null)} name={file.name} text={file.text} /> : null}
    </>
  );
}`,guidelines:[`highlightCode(lang, text) is pure and linear: it returns { t, v } tokens whose values join back to the input. Unknown languages and input over HIGHLIGHT_MAX (50,000 characters) come back as one plain token, and a partial (streaming) block never throws. HIGHLIGHT_CLASSES maps each kind to a role class, and highlightLanguage(word) says which language a fence word means (ts is js, yml is yaml), or null.`,`Markdown keeps the whole info string on code blocks. markdownCodeFile(info) reads title="x", title=x, path=x, file=x, or a bare file name such as notes.md; renderCode gets { lang, info, text, file } and may return a node to replace the block.`,`markdownPlainText(source) is the text to read aloud: block text, links as their text, "Code block." for code, at most 20,000 characters.`,`ChatFileTile: at least 44px tall and at most 18rem wide; the full name is in its title. Pass kind when the name does not say it (a tool result that is JSON). fileKindOf(name, mime) picks the kind, fileLangOf(name) the highlighting language and fileExtLabel(name) the short type on the meta line. The thumbnail is an element the app renders; the tile never loads anything.`,`FileViewer never renders file content as HTML and never fetches: pass text for text kinds, src for an image and downloadHref for a PDF or another binary. Text over FILE_VIEWER_MAX (200,000 characters) is cut with a note.`,`FileViewerSheet puts the app's actions, Copy (text kinds; copy={false} to drop it) and Download in the header.`],api:{functions:[`highlightCode`,`markdownCodeFile`,`markdownPlainText`,`fileKindOf`],interfaces:[`MarkdownCodeBlockInfo`,`HighlightToken`]}};export{H as chatFilesDoc};