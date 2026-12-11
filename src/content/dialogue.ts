/**
 * What residents say when Pak Darmo stops for a chat (brief §7.4). Each node
 * lists the conditions it needs; the sim picks among the nodes that fit.
 */
import type { TextKey } from '../i18n';
import type { Weather } from '../sim/state';
import { NPC_IDS, type ActivityId, type NpcId } from './npcs';

export type TimeOfDay = 'pagi' | 'siang' | 'sore' | 'malam';

export type DialogueCondition =
  | { readonly kind: 'affinity'; readonly min?: number; readonly max?: number }
  | { readonly kind: 'weather'; readonly is: readonly Weather[] }
  | { readonly kind: 'time'; readonly is: TimeOfDay }
  | { readonly kind: 'activity'; readonly is: readonly ActivityId[] }
  /** Never talked to Pak Darmo before. */
  | { readonly kind: 'firstTalk' }
  /** Has something on the slate. */
  | { readonly kind: 'owes' };

export interface DialogueChoice {
  readonly text: TextKey;
  readonly reply: TextKey;
  /** Affinity change when this answer is picked. */
  readonly affinity: number;
}

export interface DialogueNode {
  readonly id: string;
  /** The resident who says it, or `any` for lines everyone may use. */
  readonly npc: NpcId | 'any';
  readonly when: readonly DialogueCondition[];
  /**
   * Nodes at or above `MUST_SAY` win outright (first meeting, a debt); below
   * it, the priority is the weight of a random pick among the nodes that fit.
   */
  readonly priority: number;
  readonly line: TextKey;
  readonly choices?: readonly DialogueChoice[];
}

export const MUST_SAY = 50;

const RAIN: readonly Weather[] = ['hujan', 'hujanDeras'];

/** The lines every resident has: meeting, owing, rain, and by how close they are. */
function common(npc: NpcId): DialogueNode[] {
  return [
    {
      id: `${npc}.first`,
      npc,
      when: [{ kind: 'firstTalk' }],
      priority: 100,
      line: `dialogue.${npc}.first`,
    },
    { id: `${npc}.owe`, npc, when: [{ kind: 'owes' }], priority: 60, line: `dialogue.${npc}.owe` },
    {
      id: `${npc}.rain`,
      npc,
      when: [{ kind: 'weather', is: RAIN }],
      priority: 30,
      line: `dialogue.${npc}.rain`,
    },
    {
      id: `${npc}.low`,
      npc,
      when: [{ kind: 'affinity', max: 39 }],
      priority: 10,
      line: `dialogue.${npc}.low`,
    },
    {
      id: `${npc}.mid`,
      npc,
      when: [{ kind: 'affinity', min: 40, max: 69 }],
      priority: 10,
      line: `dialogue.${npc}.mid`,
    },
    {
      id: `${npc}.high`,
      npc,
      when: [{ kind: 'affinity', min: 70 }],
      priority: 15,
      line: `dialogue.${npc}.high`,
    },
  ];
}

const at = (
  npc: NpcId,
  activity: ActivityId,
  line: TextKey,
  also: ActivityId[] = [],
): DialogueNode => ({
  id: `${npc}.${activity}`,
  npc,
  when: [{ kind: 'activity', is: [activity, ...also] }],
  priority: 20,
  line,
});

const asks = (
  npc: 'buEuis' | 'ustazHilman' | 'buLilis' | 'dede' | 'bahKarta',
  a: number,
  b: number,
): DialogueNode => ({
  id: `${npc}.ask`,
  npc,
  when: [{ kind: 'affinity', min: 40 }],
  priority: 12,
  line: `dialogue.${npc}.ask`,
  choices: [
    { text: `dialogue.${npc}.askA`, reply: `dialogue.${npc}.askAReply`, affinity: a },
    { text: `dialogue.${npc}.askB`, reply: `dialogue.${npc}.askBReply`, affinity: b },
  ],
});

export const DIALOGUE: readonly DialogueNode[] = [
  ...NPC_IDS.flatMap(common),
  at('buEuis', 'ngobrol', 'dialogue.buEuis.ngobrol'),
  at('buEuis', 'nyapu', 'dialogue.buEuis.nyapu'),
  asks('buEuis', 2, 0),
  at('mangUjang', 'nyawah', 'dialogue.mangUjang.nyawah'),
  at('mangUjang', 'nongkrong', 'dialogue.mangUjang.nongkrong', ['ngopi']),
  at('ustazHilman', 'nyapu', 'dialogue.ustazHilman.nyapu'),
  at('ustazHilman', 'sholat', 'dialogue.ustazHilman.sholat', ['jumatan']),
  asks('ustazHilman', 3, 0),
  at('buLilis', 'ngobrol', 'dialogue.buLilis.ngobrol'),
  at('buLilis', 'jalan', 'dialogue.buLilis.jalan'),
  asks('buLilis', 2, 1),
  at('kangAsep', 'ngojek', 'dialogue.kangAsep.ngojek'),
  at('kangAsep', 'makan', 'dialogue.kangAsep.makan'),
  at('fikri', 'mainBola', 'dialogue.fikri.mainBola'),
  at('fikri', 'nongkrong', 'dialogue.fikri.nongkrong'),
  at('pakRt', 'ngobrol', 'dialogue.pakRt.ngobrol'),
  at('pakRt', 'nongkrong', 'dialogue.pakRt.nongkrong'),
  at('dede', 'main', 'dialogue.dede.main', ['mainBola']),
  at('dede', 'mancing', 'dialogue.dede.mancing'),
  asks('dede', 2, 1),
  at('hajiRohman', 'ngopi', 'dialogue.hajiRohman.ngopi'),
  at('tehImas', 'jualan', 'dialogue.tehImas.jualan'),
  at('bahKarta', 'mancing', 'dialogue.bahKarta.mancing'),
  at('bahKarta', 'ngopi', 'dialogue.bahKarta.ngopi', ['nongkrong']),
  asks('bahKarta', 3, 0),
  at('ceuNining', 'nyuci', 'dialogue.ceuNining.nyuci'),
  {
    id: 'any.pagi',
    npc: 'any',
    when: [{ kind: 'time', is: 'pagi' }],
    priority: 5,
    line: 'dialogue.any.pagi',
  },
  {
    id: 'any.siang',
    npc: 'any',
    when: [{ kind: 'time', is: 'siang' }],
    priority: 5,
    line: 'dialogue.any.siang',
  },
  {
    id: 'any.sore',
    npc: 'any',
    when: [{ kind: 'time', is: 'sore' }],
    priority: 5,
    line: 'dialogue.any.sore',
  },
  {
    id: 'any.malam',
    npc: 'any',
    when: [{ kind: 'time', is: 'malam' }],
    priority: 8,
    line: 'dialogue.any.malam',
  },
];

export function dialogueNode(id: string): DialogueNode | null {
  return DIALOGUE.find((n) => n.id === id) ?? null;
}
