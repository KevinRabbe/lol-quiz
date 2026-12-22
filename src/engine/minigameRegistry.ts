import { GAMEPLAY_CONFIG } from '../config/gameplay';
import type { MinigameDefinition, QuizCategoryId } from '../types/quiz';

const BUILTIN_MINIGAMES: MinigameDefinition[] = [
  {
    id: 'classic',
    name: 'Classic',
    shortDescription: 'Wordle-style champion guessing with attribute comparisons.',
    availability: 'foundation',
    availabilityNote: 'Engine & autocomplete ready; full attribute comparison table scheduled for M02.',
    supportsOpenAnswer: true,
    supportsMultipleChoice: false,
    dailyQuestionCount: GAMEPLAY_CONFIG.daily.classicQuestionCount,
  },
  {
    id: 'abilities',
    name: 'Abilities',
    shortDescription: 'Identify champions or abilities from icons and descriptions.',
    availability: 'foundation',
    availabilityNote: '865 normalized abilities ready from Data Dragon; gameplay module scheduled for M02.',
    supportsOpenAnswer: true,
    supportsMultipleChoice: true,
    dailyQuestionCount: GAMEPLAY_CONFIG.daily.additionalCategoryQuestionCount,
  },
  {
    id: 'splash',
    name: 'Splash Art',
    shortDescription: 'Identify champions and skins from official splash artwork.',
    availability: 'foundation',
    availabilityNote: '9,328 skin splash URLs validated; crop/zoom gameplay scheduled for M02.',
    supportsOpenAnswer: true,
    supportsMultipleChoice: true,
    dailyQuestionCount: GAMEPLAY_CONFIG.daily.additionalCategoryQuestionCount,
  },
  {
    id: 'voice',
    name: 'Voice Lines',
    shortDescription: 'Identify champions from in-game voice recordings.',
    availability: 'blocked-dependency',
    availabilityNote:
      'Unresolved dependency: Data Dragon does not include voice audio. Scheduled for M03.',
    supportsOpenAnswer: true,
    supportsMultipleChoice: true,
    dailyQuestionCount: GAMEPLAY_CONFIG.daily.additionalCategoryQuestionCount,
  },
  {
    id: 'statistics',
    name: 'Statistics',
    shortDescription: 'Compare and identify champions by base stats and scaling.',
    availability: 'foundation',
    availabilityNote: 'Normalized champion stats ready; question generators scheduled for M02.',
    supportsOpenAnswer: true,
    supportsMultipleChoice: true,
    dailyQuestionCount: GAMEPLAY_CONFIG.daily.additionalCategoryQuestionCount,
  },
  {
    id: 'items',
    name: 'Items',
    shortDescription: 'Identify items from icons, descriptions, gold costs, and recipes.',
    availability: 'foundation',
    availabilityNote: '859 normalized items ready from Data Dragon; gameplay module scheduled for M02.',
    supportsOpenAnswer: true,
    supportsMultipleChoice: true,
    dailyQuestionCount: GAMEPLAY_CONFIG.daily.additionalCategoryQuestionCount,
  },
  {
    id: 'lore',
    name: 'Lore',
    shortDescription: 'Questions about champions and the League of Legends universe.',
    availability: 'foundation',
    availabilityNote:
      'Champion bios available in Data Dragon; extended universe lore is an unresolved M03 dependency.',
    supportsOpenAnswer: true,
    supportsMultipleChoice: true,
    dailyQuestionCount: GAMEPLAY_CONFIG.daily.additionalCategoryQuestionCount,
  },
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
