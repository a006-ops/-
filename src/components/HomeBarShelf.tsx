import React, { useMemo, useState } from 'react';
import { Check, RotateCcw, Search, Sparkles, ArrowRight } from 'lucide-react';
import {
  INGREDIENT_CATEGORIES,
  INGREDIENTS,
  MINIMAL_STARTER_IDS,
  SAMPLE_SHELF_IDS,
} from '../data/ingredients';
import { IngredientCategory, NextBottleRecommendation } from '../types/cocktail';

interface HomeBarShelfProps {
  ownedIds: string[];
  onToggleIngredient: (id: string) => void;
  onSetIngredients: (ids: string[]) => void;
  nextBottles: NextBottleRecommendation[];
  onSelectCocktailId: (id: string) => void;
}

export const HomeBarShelf: React.FC<HomeBarShelfProps> = ({
  ownedIds,
  onToggleIngredient,
  onSetIngredients,
  nextBottles,
  onSelectCocktailId,
}) => {
  const [activeCategory, setActiveCategory] = useState<'all' | IngredientCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const ownedSet = useMemo(() => new Set(ownedIds), [ownedIds]);

  const filteredIngredients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return INGREDIENTS.filter((item) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) return false;
      if (!q) return true;
      return (
        item.nameKo.toLowerCase().includes(q) ||
        item.nameEn.toLowerCase().includes(q) ||
        (item.examples && item.examples.toLowerCase().includes(q))
      );
    });
  }, [activeCategory, searchQuery]);

  const topRecommendation = nextBottles[0];

  return (
    <section id="my-bar" className="py-16 border-b border-[#E8E3DB]">
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-medium tracking-wider text-[#9A4A1F] mb-2">
              01. MY HOME BAR SHELF
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#1C1917] text-balance">
              지금 내 홈 바 선반에 놓여 있는 재료를 체크해 주세요
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#57534E] max-w-2xl leading-relaxed">
              체크하신 재료를 바탕으로 즉시 조주 가능한 IBA 칵테일과, 없는 재료를 대신할 수 있는 3단계 대체 레시피를 실시간으로 찾아드립니다.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onSetIngredients(SAMPLE_SHELF_IDS)}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[#D6CFC5] bg-white text-[#1C1917] hover:border-[#9A4A1F] hover:text-[#9A4A1F] transition-colors whitespace-nowrap shrink-0"
            >
              추천 홈 바 예시 불러오기
            </button>
            <button
              type="button"
              onClick={() => onSetIngredients(MINIMAL_STARTER_IDS)}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[#D6CFC5] bg-white text-[#57534E] hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
            >
              입문 6종 선택
            </button>
            <button
              type="button"
              onClick={() => onSetIngredients([])}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg text-[#78716C] hover:text-[#1C1917] hover:bg-[#EFECE6] transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              모두 해제
            </button>
          </div>
        </div>

        {/* Category Filter Tabs & Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-1.5 p-1 bg-[#EFECE6] rounded-lg overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeCategory === 'all'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              전체 ({INGREDIENTS.length})
            </button>
            {INGREDIENT_CATEGORIES.map((cat) => {
              const countInCat = INGREDIENTS.filter(
                (i) => i.category === cat.id && ownedSet.has(i.id)
              ).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    activeCategory === cat.id
                      ? 'bg-white text-[#1C1917] shadow-xs'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {cat.label}
                  {countInCat > 0 ? ` · ${countInCat}` : ''}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="재료나 브랜드 검색 (예: 비피터, 레몬)"
              className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-[#E8E3DB] rounded-lg text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#9A4A1F]"
            />
          </div>
        </div>

        {/* Ingredient Checklist Grid */}
        {filteredIngredients.length === 0 ? (
          <div className="py-12 text-center bg-white border border-[#E8E3DB] rounded-xl text-sm text-[#78716C]">
            검색어와 일치하는 재료가 없습니다. 다른 이름으로 검색해 보세요.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {filteredIngredients.map((item) => {
              const checked = ownedSet.has(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onToggleIngredient(item.id)}
                  aria-pressed={checked}
                  className={`group flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all duration-150 ${
                    checked
                      ? 'bg-white border-[#9A4A1F] shadow-xs'
                      : 'bg-[#FAF8F5] border-[#E8E3DB] hover:bg-white hover:border-[#D6CFC5]'
                  }`}
                >
                  <span
                    className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                      checked
                        ? 'bg-[#9A4A1F] text-white'
                        : 'bg-white border border-[#D6CFC5] text-transparent group-hover:border-[#A8A29E]'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-medium text-[#1C1917] truncate">
                        {item.nameKo}
                      </span>
                    </div>
                    <p className="text-xs text-[#78716C] truncate mt-0.5">
                      {item.examples || item.nameEn}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Next Bottle to Buy (N-1 Marginal Utility Optimizer) */}
        {topRecommendation && (
          <div className="mt-10 p-6 bg-white border border-[#E8E3DB] rounded-xl">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-[#9A4A1F]/10 text-[#9A4A1F] flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C] mb-1">
                    <span className="font-medium text-[#9A4A1F]">홈 바 성장 N-1 분석</span>
                    <span aria-hidden="true">·</span>
                    <span>다음 한 병 추천</span>
                  </div>
                  <h3 className="text-lg font-semibold text-[#1C1917]">
                    다음에 <span className="text-[#9A4A1F]">{topRecommendation.ingredient.nameKo}</span> 한 병만 더하시면{' '}
                    <span className="tabular-nums">
                      {topRecommendation.newlyReadyCount > 0
                        ? `즉시 조주 가능한 칵테일 ${topRecommendation.newlyReadyCount}종`
                        : `대체 가능 칵테일 ${topRecommendation.newlySubstitutedCount}종`}
                    </span>
                    이 새롭게 열립니다
                  </h3>
                  {topRecommendation.unlockedCocktails.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#57534E]">
                      <span className="text-[#78716C]">해금 레시피:</span>
                      {topRecommendation.unlockedCocktails.slice(0, 5).map((cocktail) => (
                        <button
                          key={cocktail.id}
                          type="button"
                          onClick={() => onSelectCocktailId(cocktail.id)}
                          className="inline-flex items-center gap-1 font-medium text-[#1C1917] underline underline-offset-4 decoration-[#D6CFC5] hover:decoration-[#9A4A1F] hover:text-[#9A4A1F] transition-colors"
                        >
                          {cocktail.nameKo}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleIngredient(topRecommendation.ingredient.id)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg bg-[#1C1917] text-white hover:bg-[#9A4A1F] transition-colors whitespace-nowrap shrink-0"
                >
                  선반에 미리 추가해 보기
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {nextBottles.length > 1 && (
              <div className="mt-5 pt-4 border-t border-[#F0ECE4] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#78716C]">
                <span>차순위 추천 재료:</span>
                {nextBottles.slice(1).map((rec) => (
                  <button
                    key={rec.ingredient.id}
                    type="button"
                    onClick={() => onToggleIngredient(rec.ingredient.id)}
                    className="hover:text-[#9A4A1F] transition-colors tabular-nums"
                  >
                    + {rec.ingredient.nameKo} (신규 {rec.newlyReadyCount}종 해금)
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
