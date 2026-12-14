import { useState } from 'react';
import { Button } from '../../src';
import { NowPlaying, type NowPlayingProps, type NowPlayingRepeat } from '../../src/components/now-playing';
import { jsx } from '../lib/jsx';
import type { ComponentDoc } from './types';

// --- NowPlaying -----------------------------------------------------------------------------
// The docs load no external images, so the cover is a role-colored fill. Every title is made up.

const cover = <span aria-hidden="true" className="absolute inset-0 bg-th-accent-soft" />;
const LONG = 'A very long song title that keeps going, with a subtitle in brackets (the extended evening version, remastered)';

/** A pretend player, so the buttons and the position do something. */
function Player(props: Partial<NowPlayingProps>) {
  const [playing, setPlaying] = useState(props.playing ?? true);
  const [read, setRead] = useState({ positionMs: 72_000, n: 0 });
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<NowPlayingRepeat>('off');
  const go = (positionMs: number) => setRead((r) => ({ positionMs, n: r.n + 1 }));
  return (
    <NowPlaying
      title="Morning on the Lake"
      subtitle="The Paper Boats"
      detail="Small Harbors"
      fallback={cover}
      positionMs={read.positionMs}
      durationMs={214_000}
      onSeek={go}
      onPrevious={() => go(0)}
      onNext={() => go(0)}
      shuffle={shuffle}
      onShuffleChange={setShuffle}
      repeat={repeat}
      onRepeatChange={setRepeat}
      device={<Button size="sm" variant="ghost">Desk speakers</Button>}
      {...props}
      playing={playing}
      onTogglePlay={() => setPlaying((p) => !p)}
    />
  );
}

function Frame({ children, narrow }: { children: React.ReactNode; narrow?: boolean }) {
  return <div className={`w-full rounded-xl border border-th-line bg-th-surface p-4 ${narrow ? 'max-w-xs' : 'max-w-md'}`}>{children}</div>;
}

export const nowPlaying: ComponentDoc = {
  id: 'now-playing',
  name: 'NowPlaying',
  exports: ['NowPlaying'],
  summary:
    'What plays now: the cover, the title, a position that moves between reads, and play, skip, shuffle and repeat. It holds no player; the app passes what its player last said and handles the presses.',
  importLine: "import { NowPlaying } from '@nish/ui';",
  controls: [
    { key: 'title', label: 'Title', type: 'text' },
    { key: 'compact', label: 'Compact', type: 'boolean' },
    { key: 'disabled', label: 'Disabled', type: 'boolean' },
    { key: 'seek', label: 'Can seek', type: 'boolean' },
  ],
  initial: { title: 'Morning on the Lake', compact: false, disabled: false, seek: true },
  render: (a) => (
    <Frame>
      <Player title={String(a.title)} compact={!!a.compact} disabled={!!a.disabled} {...(a.seek ? {} : { onSeek: undefined })} />
    </Frame>
  ),
  code: (a) =>
    jsx('NowPlaying', {
      title: a.title,
      subtitle: 'The Paper Boats',
      artUrl: '{track.cover}',
      playing: '{state.playing}',
      positionMs: '{state.positionMs}',
      positionAt: '{state.readAt}',
      durationMs: '{track.durationMs}',
      onTogglePlay: '{toggle}',
      onSeek: a.seek ? '{seek}' : undefined,
      onNext: '{next}',
      compact: a.compact ? true : undefined,
      disabled: a.disabled ? true : undefined,
    }),
  stories: [
    {
      id: 'long',
      name: 'Long title',
      note: 'The title and the artist wrap to two lines and are then cut.',
      render: () => (
        <Frame>
          <Player title={LONG} subtitle="A band with a name that is also quite long, and a guest singer" playing={false} />
        </Frame>
      ),
    },
    {
      id: 'compact',
      name: 'Compact',
      note: 'For a widget: one row with play and next, and a thin bar that cannot be dragged.',
      render: () => (
        <div className="grid w-full gap-3">
          <Frame narrow>
            <Player compact device={undefined} />
          </Frame>
          <Frame narrow>
            <Player compact title={LONG} device={undefined} playing={false} />
          </Frame>
        </div>
      ),
    },
    {
      id: 'disabled',
      name: 'No commands',
      note: 'disabled is for a device that takes no commands. Say why beside it.',
      render: () => (
        <Frame>
          <Player disabled device={<span className="text-sm text-th-hi2">This speaker takes no commands from here</span>} />
        </Frame>
      ),
    },
    {
      id: 'bare',
      name: 'Read only',
      note: 'No handlers: no buttons, and a plain position bar. The default cover is a music note.',
      render: () => (
        <Frame>
          <NowPlaying title="Morning on the Lake" subtitle="The Paper Boats" playing positionMs={72_000} durationMs={214_000} />
        </Frame>
      ),
    },
  ],
  usage: `import { NowPlaying } from '@nish/ui';

<NowPlaying
  title={<a href={track.url}>{track.name}</a>}
  subtitle={track.artists}
  artUrl={track.cover}
  playing={state.playing}
  positionMs={state.positionMs}
  positionAt={state.readAt}
  durationMs={track.durationMs}
  onTogglePlay={toggle}
  onSeek={seek}
  onPrevious={previous}
  onNext={next}
  device={<DeviceButton />}
/>`,
  guidelines: [
    'Pass positionAt, the moment the position was read by this browser\'s clock. Between reads the position moves by itself while playing is true, and never past durationMs.',
    'A button shows only when its handler is passed. onSeek is called once, when a drag ends or a key is pressed; while dragging, a new read does not move the thumb.',
    'Changing playing alone keeps the position where it is, so an app can show the new state before its player answers.',
    'compact is for widgets: title, artist, play, next and a thin bar. Previous, shuffle, repeat and seeking need the full form.',
    'device and actions are slots. Put a device picker button in device, and like or open-in-app buttons in actions.',
    'The repeat button goes off, all, one, off, and its name says the current mode. The words come from NishProvider strings (the player keys).',
    'Covers go through safeUrl like MediaThumb. Some music services ask for a link back and their logo beside their covers: make the title a link and add the logo near the player.',
    'It has no border. Put it in a Card or a Tile.',
  ],
};
