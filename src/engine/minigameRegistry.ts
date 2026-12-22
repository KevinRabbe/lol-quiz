import { GAMEPLAY_CONFIG } from '../config/gameplay';
import { abilitiesMinigame } from '../minigames/abilities';
import { classicMinigame } from '../minigames/classic';
import { itemsMinigame } from '../minigames/items';
import { loreMinigame } from '../minigames/lore';
import { splashMinigame } from '../minigames/splash';
import { statisticsMinigame } from '../minigames/statistics';
import { voiceMinigame } from '../minigames/voice';
import type { MinigameDefinition, QuizCategoryId } from '../types/quiz';

const BUILTIN_MINIGAMES: MinigameDefinition[] = [
  classicMinigame,
  abilitiesMinigame,
  splashMinigame,
  voiceMinigame,
  statisticsMinigame,
  itemsMinigame,
  loreMinigame,
];

export class MinigameRegistry {
  private readonly definitions = new Map<QuizCategoryId, MinigameDefinition>();

  constructor(initialDefinitions: readonly MinigameDefinition[] = BUILTIN_MINIGAMES) {
    for (const def of initialDefinitions) {
      this.register(def);
    }
  }

  register(definition: MinigameDefinition): void {
    this.definitions.set(definition.id, definition);
  }

  get(id: QuizCategoryId): MinigameDefinition | undefined {
    return this.definitions.get(id);
  }

  listAll(): MinigameDefinition[] {
    return GAMEPLAY_CONFIG.categoriesOrder
      .map((id) => this.definitions.get(id))
      .filter((def): def is MinigameDefinition => Boolean(def));
  }

  listPlayable(): MinigameDefinition[] {
    return this.listAll().filter((def) => def.availability === 'ready');
  }

  listBlocked(): MinigameDefinition[] {
    return this.listAll().filter((def) => def.availability === 'blocked-dependency');
  }
}

export const defaultMinigameRegistry = new MinigameRegistry();
