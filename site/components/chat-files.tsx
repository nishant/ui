import { useState } from 'react';
import { ChatFileTile, FileViewer, FileViewerSheet, Markdown, type ChatFileKind } from '../../src/chat';
import type { ComponentDoc } from './types';

// --- Highlighted code, file tiles and the file viewer (nish-ui/chat) ---------------------

const CODE_REPLY = `Here is the fix. The retry now waits longer each time:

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
\`\`\``;

const LANGS = `\`\`\`python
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
\`\`\``;

const LONG_LINE = '```sql\nSELECT id, title, created_at, updated_at, owner_id, state, priority, estimate_minutes FROM tasks WHERE state IN (\'running\', \'queued\') AND owner_id = 42 ORDER BY priority DESC, created_at ASC LIMIT 50;\n```';

const NOTES = `# Release notes

- [x] Highlighted code blocks
- [x] File tiles
- [ ] Voice

| Area | Change |
| --- | --- |
| Code | Scrolls inside the block |
| Files | Open in a sheet |`;

const HTML_FILE = `<!doctype html>
<html lang="en">
  <body>
    <h1 class="title">Hello</h1>
    <script>alert('never runs')</script>
  </body>
</html>`;

interface SampleFile {
  name: string;
  size: string;
  kind?: ChatFileKind;
  text?: string;
}

const FILES: SampleFile[] = [
  { name: 'release-notes.md', size: '312 B', text: NOTES },
  { name: 'src/retry.ts', size: '286 B', text: 'export async function retry<T>(fn: () => Promise<T>, tries = 3): Promise<T> {\n  return fn();\n}' },
  { name: 'builds.list', size: '1 KB', kind: 'data', text: '[{"id":1482,"state":"passed","ms":252000},{"id":1481,"state":"failed","ms":198000}]' },
  { name: 'page.html', size: '146 B', text: HTML_FILE },
  { name: 'build.log', size: '2 KB', text: 'step 1/3 install ... ok\nstep 2/3 test ... ok\nstep 3/3 deploy ... ok' },
  { name: 'report-week-48.pdf', size: '820 KB' },
];

function TileRow({ onOpen }: { onOpen: (f: SampleFile) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {FILES.map((f) => (
        <ChatFileTile key={f.name} name={f.name} size={f.size} kind={f.kind} onOpen={() => onOpen(f)} />
      ))}
    </div>
  );
}

function SheetDemo() {
  const [file, setFile] = useState<SampleFile | null>(null);
  return (
    <>
      <TileRow onOpen={setFile} />
      {file ? (
        <FileViewerSheet
          open
          onOpenChange={(o) => (o ? undefined : setFile(null))}
          name={file.name}
          kind={file.kind}
          size={file.size}
          text={file.text}
          downloadHref={file.text ? undefined : '#download'}
        />
      ) : null}
    </>
  );
}

function ReplyWithTiles() {
  const [file, setFile] = useState<{ name: string; text: string } | null>(null);
  return (
    <>
      <Markdown
        className="w-full max-w-2xl"
        source={CODE_REPLY}
        renderCode={(b) => (b.file ? <ChatFileTile name={b.file} size={`${b.text.length} B`} onOpen={() => setFile({ name: b.file!, text: b.text })} /> : undefined)}
      />
      {file ? <FileViewerSheet open onOpenChange={(o) => (o ? undefined : setFile(null))} name={file.name} text={file.text} /> : null}
    </>
  );
}

export const chatFilesDoc: ComponentDoc = {
  id: 'chat-files',
  name: 'Code and files',
  exports: ['ChatFileTile', 'FileViewer', 'FileViewerSheet'],
  summary:
    'Syntax-highlighted code in Markdown, file tiles for attachments, tool results and file-like code blocks, and a viewer that shows a file in a sheet: Markdown rendered, code and data highlighted, images inline, PDFs as a download.',
  importLine: "import { ChatFileTile, FileViewerSheet, highlightCode } from '@nish/ui/chat';",
  controls: [{ key: 'kind', label: 'File', type: 'select', options: ['markdown', 'code', 'data', 'html', 'text', 'pdf'] }],
  initial: { kind: 'markdown' },
  render: (a) => {
    const f = FILES[{ markdown: 0, code: 1, data: 2, html: 3, text: 4, pdf: 5 }[a.kind as 'markdown'] ?? 0]!;
    return (
      <div className="flex w-full max-w-2xl flex-col gap-3">
        <ChatFileTile name={f.name} size={f.size} kind={f.kind} />
        <FileViewer name={f.name} kind={f.kind} size={f.size} text={f.text} downloadHref={f.text ? undefined : '#download'} className="rounded-lg border border-th-line p-3" />
      </div>
    );
  },
  code: (a) =>
    [
      `<ChatFileTile name="${FILES[0]!.name}" size="312 B" onOpen={open} />`,
      '<FileViewerSheet',
      '  open={open}',
      '  onOpenChange={setOpen}',
      `  name={file.name}${a.kind === 'pdf' ? '\n  downloadHref={file.href}' : '\n  text={file.text}'}`,
      '/>',
    ].join('\n'),
  stories: [
    {
      id: 'highlighted',
      name: 'Highlighted code in a reply',
      note: 'Fenced code is highlighted by its language word. The header shows the language, or the file name from the info string (title="src/retry.ts"), and Copy. Token colors are role classes, so they follow the theme.',
      wide: true,
      render: () => <Markdown source={CODE_REPLY} className="w-full max-w-2xl" />,
    },
    {
      id: 'languages',
      name: 'Languages',
      note: 'ts/js/tsx/jsx, json, python, bash/sh/powershell, css, html/xml, yaml, sql, go, rust, diff and markdown. Anything else renders plain.',
      wide: true,
      render: () => <Markdown source={LANGS} className="w-full max-w-2xl" />,
    },
    {
      id: 'scroll',
      name: 'A long line scrolls inside the block',
      note: 'The pre scrolls sideways and stops at 28rem tall; the page never widens, even at 360px.',
      render: () => <Markdown source={LONG_LINE} className="w-full" />,
    },
    {
      id: 'tiles',
      name: 'File tiles',
      note: 'A button with onOpen, a link with href, static without either. The icon follows the kind (fileKindOf), the meta line is the extension and the size. Busy, error and remove are shown below.',
      wide: true,
      render: () => (
        <div className="flex w-full flex-col gap-3">
          <TileRow onOpen={() => undefined} />
          <div className="flex flex-wrap gap-2">
            <ChatFileTile name="photo-of-the-whiteboard.jpg" size="1.4 MB" busy onRemove={() => undefined} />
            <ChatFileTile name="huge-export.csv" error="Over the 10 MB limit" onRemove={() => undefined} />
            <ChatFileTile name="a-very-long-file-name-that-has-to-be-truncated-somewhere.md" size="4 KB" href="#file" />
          </div>
        </div>
      ),
    },
    {
      id: 'reply-tiles',
      name: 'Code blocks as tiles (renderCode)',
      note: 'renderCode turns a block whose info string names a file into a ChatFileTile; a tap opens it in the viewer. Other blocks stay inline.',
      wide: true,
      render: () => <ReplyWithTiles />,
    },
    {
      id: 'sheet',
      name: 'File viewer sheet',
      note: 'A tap on a tile opens FileViewerSheet: a bottom sheet under 768px and a right panel from 768px. Markdown has a Rendered / Source toggle, JSON is pretty-printed, an HTML file is highlighted code (never rendered), and a PDF is a download.',
      wide: true,
      render: () => <SheetDemo />,
    },
  ],
  usage: `import { ChatFileTile, FileViewerSheet, Markdown, fileKindOf } from '@nish/ui/chat';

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
}`,
  guidelines: [
    'highlightCode(lang, text) is pure and linear: it returns { t, v } tokens whose values join back to the input. Unknown languages and input over HIGHLIGHT_MAX (50,000 characters) come back as one plain token, and a partial (streaming) block never throws. HIGHLIGHT_CLASSES maps each kind to a role class, and highlightLanguage(word) says which language a fence word means (ts is js, yml is yaml), or null.',
    'Markdown keeps the whole info string on code blocks. markdownCodeFile(info) reads title="x", title=x, path=x, file=x, or a bare file name such as notes.md; renderCode gets { lang, info, text, file } and may return a node to replace the block.',
    'markdownPlainText(source) is the text to read aloud: block text, links as their text, "Code block." for code, at most 20,000 characters.',
    'ChatFileTile: at least 44px tall and at most 18rem wide; the full name is in its title. Pass kind when the name does not say it (a tool result that is JSON). fileKindOf(name, mime) picks the kind, fileLangOf(name) the highlighting language and fileExtLabel(name) the short type on the meta line. The thumbnail is an element the app renders; the tile never loads anything.',
    'FileViewer never renders file content as HTML and never fetches: pass text for text kinds, src for an image and downloadHref for a PDF or another binary. Text over FILE_VIEWER_MAX (200,000 characters) is cut with a note.',
    'FileViewerSheet puts the app\'s actions, Copy (text kinds; copy={false} to drop it) and Download in the header.',
  ],
  api: {
    functions: ['highlightCode', 'markdownCodeFile', 'markdownPlainText', 'fileKindOf'],
    interfaces: ['MarkdownCodeBlockInfo', 'HighlightToken'],
  },
};

