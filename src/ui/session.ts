/**
 * Moving between the title screen and a game: starting, loading, saving to a
 * slot and quitting. The UI calls these; the save layer does the storage.
 */
import { makeSaveFile, type SaveFile } from '../save/schema';
import { writeSlot, type SlotId } from '../save/storage';
import { createInitialState, type GameState } from '../sim/state';
import { randomSeed, useGameStore } from '../store/gameStore';
import { useUiStore } from '../store/uiStore';

/** The game being played, as a save file stamped now. */
export function currentSave(now: Date = new Date()): SaveFile {
  const { sim, createdAt } = useGameStore.getState();
  return makeSaveFile(sim, createdAt, now);
}

/** Writes the current game into a slot; false when the browser refused to store it. */
export const saveTo = (slot: SlotId): boolean => writeSlot(slot, currentSave());

function enter(sim: GameState, createdAt: string): void {
  useUiStore.getState().resetUi();
  useGameStore.getState().startGame(sim, createdAt);
  useUiStore.getState().setScreen('game');
}

/** A fresh game with the first-day guide; it takes the autosave slot at once. */
export function startNewGame(seed: number = randomSeed()): void {
  enter(createInitialState(seed), new Date().toISOString());
  saveTo('auto');
}

export function loadGame(file: SaveFile): void {
  enter(file.state, file.createdAt);
}

/** A game from a Kode Warung becomes the one being played, and the autosave. */
export function importGame(file: SaveFile): void {
  loadGame(file);
  saveTo('auto');
}

/** Back to the title screen without saving (after the saves were deleted). */
export function exitToTitle(): void {
  useUiStore.getState().resetUi();
  useUiStore.getState().setScreen('title');
}

/** Saves to the autosave slot and goes back to the title screen. */
export function quitToTitle(): void {
  saveTo('auto');
  exitToTitle();
}
