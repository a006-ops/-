import { COCKTAILS } from '../data/cocktails';
import { INGREDIENTS } from '../data/ingredients';
import {
  AppliedSubstitution,
  CocktailRecipe,
  MatchedCocktail,
  MatchStatus,
  NextBottleRecommendation,
  RecipeIngredient,
} from '../types/cocktail';

export function evaluateCocktail(
  recipe: CocktailRecipe,
  ownedSet: Set<string>
): MatchedCocktail {
  const requiredIngredients = recipe.ingredients.filter((ing) => !ing.optional);
  const ownedIds: string[] = [];
  const missingRaw: RecipeIngredient[] = [];

  for (const ing of requiredIngredients) {
    if (ownedSet.has(ing.ingredientId)) {
      ownedIds.push(ing.ingredientId);
    } else {
      missingRaw.push(ing);
    }
  }

  // 100% Ready
  if (missingRaw.length === 0) {
    return {
      recipe,
      status: 'ready',
      matchPercentage: 100,
      ownedIds,
      missingIngredients: [],
      appliedSubstitutions: [],
    };
  }

  // Check 3-Step Substitution Engine for missing ingredients
  const appliedSubstitutions: AppliedSubstitution[] = [];
  const stillMissing: RecipeIngredient[] = [];

  for (const missing of missingRaw) {
    const validGuide = recipe.substitutions.find(
      (sub) => sub.missingId === missing.ingredientId && ownedSet.has(sub.substituteId)
    );
    if (validGuide) {
      appliedSubstitutions.push({
        originalIngredient: missing,
        guide: validGuide,
      });
    } else {
      stillMissing.push(missing);
    }
  }

  const totalCount = requiredIngredients.length;
  const coveredCount = ownedIds.length + appliedSubstitutions.length;

  let status: MatchStatus;
  let matchPercentage: number;

  if (stillMissing.length === 0 && appliedSubstitutions.length > 0) {
    status = 'substituted';
    matchPercentage = Math.round(((ownedIds.length + appliedSubstitutions.length * 0.85) / totalCount) * 100);
  } else if (stillMissing.length <= 2 && coveredCount > 0) {
    status = 'almost';
    matchPercentage = Math.max(50, Math.round((coveredCount / totalCount) * 100));
  } else {
    status = 'unavailable';
    matchPercentage = Math.round((coveredCount / totalCount) * 100);
  }

  return {
    recipe,
    status,
    matchPercentage,
    ownedIds,
    missingIngredients: stillMissing,
    appliedSubstitutions,
  };
}

export function matchAllCocktails(ownedIds: string[]): MatchedCocktail[] {
  const ownedSet = new Set(ownedIds);
  const statusOrder: Record<MatchStatus, number> = {
    ready: 0,
    substituted: 1,
    almost: 2,
    unavailable: 3,
  };

  return COCKTAILS.map((recipe) => evaluateCocktail(recipe, ownedSet)).sort((a, b) => {
    const diff = statusOrder[a.status] - statusOrder[b.status];
    if (diff !== 0) return diff;
    return b.matchPercentage - a.matchPercentage;
  });
}

export function getNextBottleRecommendations(
  ownedIds: string[],
  limit = 3
): NextBottleRecommendation[] {
  const ownedSet = new Set(ownedIds);
  const currentMatches = matchAllCocktails(ownedIds);
  const currentlyReadyIds = new Set(
    currentMatches.filter((m) => m.status === 'ready').map((m) => m.recipe.id)
  );
  const currentlySubstitutedIds = new Set(
    currentMatches.filter((m) => m.status === 'substituted').map((m) => m.recipe.id)
  );

  const candidates: NextBottleRecommendation[] = [];

  for (const ing of INGREDIENTS) {
    if (ownedSet.has(ing.id)) continue;

    const simulatedSet = new Set(ownedSet);
    simulatedSet.add(ing.id);

    const unlockedReady: CocktailRecipe[] = [];
    let newlySubstitutedCount = 0;

    for (const recipe of COCKTAILS) {
      const evaluated = evaluateCocktail(recipe, simulatedSet);
      if (evaluated.status === 'ready' && !currentlyReadyIds.has(recipe.id)) {
        unlockedReady.push(recipe);
      } else if (
        evaluated.status === 'substituted' &&
        !currentlyReadyIds.has(recipe.id) &&
        !currentlySubstitutedIds.has(recipe.id)
      ) {
        newlySubstitutedCount += 1;
      }
    }

    if (unlockedReady.length > 0 || newlySubstitutedCount > 0) {
      candidates.push({
        ingredient: ing,
        newlyReadyCount: unlockedReady.length,
        newlySubstitutedCount,
        unlockedCocktails: unlockedReady,
      });
    }
  }

  return candidates
    .sort((a, b) => {
      if (b.newlyReadyCount !== a.newlyReadyCount) {
        return b.newlyReadyCount - a.newlyReadyCount;
      }
      return b.newlySubstitutedCount - a.newlySubstitutedCount;
    })
    .slice(0, limit);
}

export function formatVolume(
  amountMl: number,
  unit: 'ml' | 'oz' | 'both',
  customLabel?: string
): string {
  if (customLabel && amountMl <= 6) {
    return customLabel;
  }
  const oz = Math.round((amountMl / 30) * 100) / 100;
  const ozStr = oz === 0.25 ? '0.25 oz' : oz === 0.5 ? '0.5 oz' : oz === 0.75 ? '0.75 oz' : `${oz} oz`;
  if (unit === 'ml') return `${amountMl} ml`;
  if (unit === 'oz') return ozStr;
  return `${amountMl} ml (${ozStr})`;
}
