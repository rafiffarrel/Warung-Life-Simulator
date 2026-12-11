import { useEffect } from 'react';
import { dialogueNode } from '../../content/dialogue';
import { simEvents } from '../../store/gameStore';
import { useUiStore } from '../../store/uiStore';

/** Opens the chat sheet when a chat starts, and adds each reply the resident gives. */
export function useTalk(): void {
  useEffect(() => {
    const offOpen = simEvents.on('dialogue', (event) => {
      const node = dialogueNode(event.nodeId);
      if (node) useUiStore.getState().openTalk(event.npcId, node.id, node.line);
    });
    const offSaid = simEvents.on('npc/said', (event) => {
      const { talk, addTalkLine } = useUiStore.getState();
      if (talk?.npcId === event.npcId) addTalkLine({ from: 'npc', key: event.key });
    });
    return () => {
      offOpen();
      offSaid();
    };
  }, []);
}
