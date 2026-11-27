export type IngredientCategory = 'spirit' | 'liqueur' | 'mixer' | 'bitters';

export interface Ingredient {
  id: string;
  nameKo: string;
  nameEn: string;
  category: IngredientCategory;
  examples?: string;
  brixNote?: string;
  acidityNote?: string;
}

export type IBACategory =
  | 'The Unforgettables'
  | 'Contemporary Classics'
  | 'New Era Drinks'
  | '홈 바 클래식';

export type PreparationMethod = 'Build' | 'Stir' | 'Shake' | 'Blend' | 'Float';

export type ABVLevel = 'low' | 'medium' | 'high';

export type VolumeUnit = 'ml' | 'oz' | 'both';

export interface RecipeIngredient {
  ingredientId: string;
  nameKo: string;
  amountMl: number;
  amountLabel?: string; // e.g., "2~3 dashes", "Top up", "1 tsp"
  optional?: boolean;
}

export interface SubstitutionGuide {
  missingId: string;
  substituteId: string;
  substituteNameKo: string;
  step1Category: string;
  step2Flavor: string;
  step3Calibration: string;
  adjustedAmountLabel: string;
  bartenderNote: string;
}

export interface CocktailRecipe {
  id: string;
  nameKo: string;
  nameEn: string;
  ibaCategory: IBACategory;
  baseSpirit: string;
  method: PreparationMethod;
  glass: string;
  garnish: string;
  abv: number;
  abvLevel: ABVLevel;
  flavorProfile: string;
  moodTags: string[];
  colorHex: string;
  glassShape: 'rocks' | 'coupe' | 'highball' | 'martini' | 'flute' | 'copper';
  ingredients: RecipeIngredient[];
  steps: string[];
  tastingNote: string;
  bartenderTip: string;
  substitutions: SubstitutionGuide[];
}

export type MatchStatus = 'ready' | 'substituted' | 'almost' | 'unavailable';

export interface AppliedSubstitution {
  originalIngredient: RecipeIngredient;
  guide: SubstitutionGuide;
}

export interface MatchedCocktail {
  recipe: CocktailRecipe;
  status: MatchStatus;
  matchPercentage: number;
  ownedIds: string[];
  missingIngredients: RecipeIngredient[];
  appliedSubstitutions: AppliedSubstitution[];
}

export interface NextBottleRecommendation {
  ingredient: Ingredient;
  newlyReadyCount: number;
  newlySubstitutedCount: number;
  unlockedCocktails: CocktailRecipe[];
}

export interface UserProfile {
  id: string;
  email: string;
  nickname: string;
}

export interface SavedConsultation {
  id: string;
  createdAt: string;
  mood: string;
  abvPreference: string;
  notes: string;
  inventorySnapshot: string[];
  response: string;
}

export interface BarState {
  ingredients: string[];
  favorites: string[];
  consultations: SavedConsultation[];
}
