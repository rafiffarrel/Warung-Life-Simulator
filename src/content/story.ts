/**
 * Raka's story (brief §6.3): eight short scenes, one after each semester's
 * UKT is paid, and messages in the Pesan app in between. A scene has a sad
 * variant used when that UKT was late or covered by the koperasi (D-23).
 * Text lives in i18n under `story`.
 */
import type { TextKey } from '../i18n';

export const BEAT_IDS = [
  'diterima',
  'merantau',
  'kerja',
  'magang',
  'lomba',
  'skripsi',
  'sidang',
  'wisuda',
] as const;
export type BeatId = (typeof BEAT_IDS)[number];

export type Speaker = 'raka' | 'darmo' | 'narrator';

/** Backdrops drawn with SVG shapes behind a scene. */
export type SceneId =
  | 'kampus'
  | 'kost'
  | 'kafe'
  | 'kantor'
  | 'aula'
  | 'perpustakaan'
  | 'ruangSidang'
  | 'wisuda';

export type Variant = 'normal' | 'sad';

export interface ScriptLine {
  readonly speaker: Speaker;
  readonly key: TextKey;
}

export interface BeatDef {
  readonly id: BeatId;
  /** Plays after this semester's UKT is paid. */
  readonly semester: number;
  readonly scene: SceneId;
  readonly lines: Readonly<Record<Variant, readonly ScriptLine[]>>;
}

const SPEAKERS: Readonly<Record<BeatId, Readonly<Record<Variant, readonly Speaker[]>>>> = {
  diterima: {
    normal: ['narrator', 'raka', 'darmo', 'raka'],
    sad: ['narrator', 'raka', 'darmo', 'raka'],
  },
  merantau: {
    normal: ['narrator', 'raka', 'darmo', 'raka'],
    sad: ['narrator', 'raka', 'darmo', 'raka'],
  },
  kerja: {
    normal: ['narrator', 'raka', 'darmo', 'raka'],
    sad: ['narrator', 'raka', 'darmo', 'raka'],
  },
  magang: {
    normal: ['narrator', 'raka', 'darmo', 'raka'],
    sad: ['narrator', 'raka', 'darmo', 'raka'],
  },
  lomba: {
    normal: ['narrator', 'raka', 'darmo', 'raka'],
    sad: ['narrator', 'raka', 'darmo', 'raka'],
  },
  skripsi: {
    normal: ['narrator', 'raka', 'darmo', 'raka'],
    sad: ['narrator', 'raka', 'darmo', 'raka'],
  },
  sidang: {
    normal: ['narrator', 'raka', 'darmo', 'raka'],
    sad: ['narrator', 'raka', 'darmo', 'raka'],
  },
  wisuda: {
    normal: ['narrator', 'raka', 'darmo', 'raka', 'darmo', 'narrator'],
    sad: ['narrator', 'raka', 'darmo', 'raka', 'darmo', 'narrator'],
  },
};

const SCENES: Readonly<Record<BeatId, SceneId>> = {
  diterima: 'kampus',
  merantau: 'kost',
  kerja: 'kafe',
  magang: 'kantor',
  lomba: 'aula',
  skripsi: 'perpustakaan',
  sidang: 'ruangSidang',
  wisuda: 'wisuda',
};

const script = (id: BeatId, variant: Variant): readonly ScriptLine[] =>
  SPEAKERS[id][variant].map((speaker, i) => ({
    speaker,
    key: `story.beats.${id}.${variant}.l${i}` as TextKey,
  }));

export const BEATS: Readonly<Record<BeatId, BeatDef>> = Object.fromEntries(
  BEAT_IDS.map((id, i) => [
    id,
    {
      id,
      semester: i + 1,
      scene: SCENES[id],
      lines: { normal: script(id, 'normal'), sad: script(id, 'sad') },
    },
  ]),
) as Record<BeatId, BeatDef>;

/** The scene that follows paying `semester`'s UKT. */
export function beatForSemester(semester: number): BeatDef | null {
  return BEAT_IDS.map((id) => BEATS[id]).find((b) => b.semester === semester) ?? null;
}

// ---------------------------------------------------------------------------
// Pesan

/** Little drawn postcards Raka sends with some messages. */
export type PostcardId =
  | 'stasiun'
  | 'kampus'
  | 'kost'
  | 'kafe'
  | 'kantor'
  | 'piala'
  | 'perpustakaan'
  | 'toga';

export const MESSAGE_IDS = [
  'intro',
  's1a',
  's1b',
  's2a',
  's2b',
  's3a',
  's3b',
  's4a',
  's4b',
  's5a',
  's5b',
  's6a',
  's6b',
  's7a',
  's7b',
  's8a',
  's8b',
  'sewaSurat',
] as const;
export type MessageId = (typeof MESSAGE_IDS)[number];

export type Sender = 'raka' | 'hajiRohman';
export type Tone = 'warm' | 'worried';

export interface MessageDef {
  readonly id: MessageId;
  readonly from: Sender;
  readonly postcard: PostcardId | null;
  /** Has a worried variant, used when the last UKT was late or covered by the koperasi. */
  readonly toned: boolean;
}

const msg = (
  id: MessageId,
  from: Sender,
  postcard: PostcardId | null = null,
  toned = false,
): MessageDef => ({ id, from, postcard, toned });

export const MESSAGES: Readonly<Record<MessageId, MessageDef>> = {
  intro: msg('intro', 'raka', 'stasiun'),
  s1a: msg('s1a', 'raka'),
  s1b: msg('s1b', 'raka', 'kampus'),
  s2a: msg('s2a', 'raka', 'kost', true),
  s2b: msg('s2b', 'raka'),
  s3a: msg('s3a', 'raka', null, true),
  s3b: msg('s3b', 'raka', 'kafe'),
  s4a: msg('s4a', 'raka', null, true),
  s4b: msg('s4b', 'raka', 'kantor'),
  s5a: msg('s5a', 'raka', null, true),
  s5b: msg('s5b', 'raka', 'piala'),
  s6a: msg('s6a', 'raka', null, true),
  s6b: msg('s6b', 'raka', 'perpustakaan'),
  s7a: msg('s7a', 'raka', null, true),
  s7b: msg('s7b', 'raka'),
  s8a: msg('s8a', 'raka', null, true),
  s8b: msg('s8b', 'raka', 'toga'),
  sewaSurat: msg('sewaSurat', 'hajiRohman'),
};

/** The two messages Raka sends during a semester, in order. */
export function semesterMessages(semester: number): readonly MessageId[] {
  const ids = MESSAGE_IDS.filter((id) => id === `s${semester}a` || id === `s${semester}b`);
  return ids;
}

export function messageText(id: MessageId, tone: Tone): TextKey {
  const def = MESSAGES[id];
  return (def.toned ? `story.pesan.${id}.${tone}` : `story.pesan.${id}.text`) as TextKey;
}
