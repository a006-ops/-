import React, { useMemo, useState } from 'react';
import { Bookmark, CheckCircle2, RefreshCw, Search, AlertCircle } from 'lucide-react';
import { IBACategory, MatchedCocktail, MatchStatus, VolumeUnit } from '../types/cocktail';
import { formatVolume } from '../utils/matchingEngine';
import { CocktailGlassArt } from './CocktailGlassArt';

interface RecipeArchiveProps {
  matchedCocktails: MatchedCocktail[];
  favorites: string[];
  onToggleFavorite: (id: string) => void;
  onSelectCocktail: (match: MatchedCocktail) => void;
  unit: VolumeUnit;
  onChangeUnit: (unit: VolumeUnit) => void;
}

const IBA_CATEGORIES: { id: 'all' | IBACategory; label: string; desc: string }[] = [
  { id: 'all', label: '전체 레시피', desc: 'IBA 공식 & 클래식' },
  { id: 'The Unforgettables', label: 'The Unforgettables', desc: '시대를 초월한 전통 클래식' },
  { id: 'Contemporary Classics', label: 'Contemporary Classics', desc: '현대적 감각의 클래식' },
  { id: 'New Era Drinks', label: 'New Era Drinks', desc: '새로운 시대의 트렌드' },
  { id: '홈 바 클래식', label: '홈 바 클래식', desc: '실기 및 데일리 변형' },
];

const BASE_SPIRITS = ['전체', '진', '위스키', '보드카', '럼', '테킬라', '브랜디/기타', '리큐르/기타'];

export const RecipeArchive: React.FC<RecipeArchiveProps> = ({
  matchedCocktails,
  favorites,
  onToggleFavorite,
  onSelectCocktail,
  unit,
  onChangeUnit,
}) => {
  const [readinessFilter, setReadinessFilter] = useState<'all' | 'ready' | 'makeable' | 'almost' | 'favorites'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | IBACategory>('all');
  const [spiritFilter, setSpiritFilter] = useState<string>('전체');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const favSet = useMemo(() => new Set(favorites), [favorites]);

  const counts = useMemo(() => {
    const ready = matchedCocktails.filter((m) => m.status === 'ready').length;
    const sub = matchedCocktails.filter((m) => m.status === 'substituted').length;
    const almost = matchedCocktails.filter((m) => m.status === 'almost').length;
    return { ready, sub, makeable: ready + sub, almost };
  }, [matchedCocktails]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return matchedCocktails.filter((item) => {
      if (readinessFilter === 'ready' && item.status !== 'ready') return false;
      if (readinessFilter === 'makeable' && item.status !== 'ready' && item.status !== 'substituted') {
        return false;
      }
      if (readinessFilter === 'almost' && item.status !== 'almost') return false;
      if (readinessFilter === 'favorites' && !favSet.has(item.recipe.id)) return false;
      if (categoryFilter !== 'all' && item.recipe.ibaCategory !== categoryFilter) return false;
      if (spiritFilter !== '전체' && item.recipe.baseSpirit !== spiritFilter) return false;
      if (q) {
        const hay = `${item.recipe.nameKo} ${item.recipe.nameEn} ${item.recipe.flavorProfile} ${item.recipe.ingredients
          .map((i) => i.nameKo)
          .join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [matchedCocktails, readinessFilter, categoryFilter, spiritFilter, searchQuery, favSet]);

  const renderStatusMeta = (match: MatchedCocktail) => {
    const statusMap: Record<MatchStatus, { icon: React.ReactNode; label: string; colorClass: string }> = {
      ready: {
        icon: <CheckCircle2 className="w-3.5 h-3.5 text-[#2D5A43] shrink-0" />,
        label: '즉시 조주 가능 · 100%',
        colorClass: 'text-[#2D5A43]',
      },
      substituted: {
        icon: <RefreshCw className="w-3.5 h-3.5 text-[#9A4A1F] shrink-0" />,
        label: `대체 조주 가능 · ${match.appliedSubstitutions
          .map((s) => `${s.originalIngredient.nameKo.split(' ')[0]} → ${s.guide.substituteNameKo.split(' ')[0]}`)
          .join(', ')}`,
        colorClass: 'text-[#9A4A1F]',
      },
      almost: {
        icon: <AlertCircle className="w-3.5 h-3.5 text-[#78716C] shrink-0" />,
        label: `${match.missingIngredients.length}개 재료 부족 · ${match.matchPercentage}%`,
        colorClass: 'text-[#78716C]',
      },
      unavailable: {
        icon: <AlertCircle className="w-3.5 h-3.5 text-[#A8A29E] shrink-0" />,
        label: `재료 ${match.missingIngredients.length}개 필요`,
        colorClass: 'text-[#A8A29E]',
      },
    };
    const info = statusMap[match.status];
    return (
      <div className={`flex items-center gap-1.5 text-xs font-medium ${info.colorClass}`}>
        {info.icon}
        <span className="truncate">{info.label}</span>
      </div>
    );
  };

  return (
    <section id="recipes" className="py-16 border-b border-[#E8E3DB]">
      <div className="max-w-6xl mx-auto px-6">
        {/* Section Header + IBA Editorial Triptych */}
        <div className="mb-12">
          <p className="text-xs font-medium tracking-wider text-[#9A4A1F] mb-2">
            02. IBA OFFICIAL ARCHIVE & SUBSTITUTION
          </p>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#1C1917] text-balance">
              국제바텐더협회(IBA) 카테고리별 레시피 큐레이션
            </h2>

            {/* Unit Switcher placed cleanly in workspace toolbar */}
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs text-[#78716C]">계량 단위</span>
              <div className="flex items-center p-0.5 bg-[#EFECE6] rounded-lg">
                {(['ml', 'oz', 'both'] as VolumeUnit[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => onChangeUnit(u)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      unit === u ? 'bg-white text-[#1C1917] shadow-xs' : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {u === 'ml' ? 'ml' : u === 'oz' ? 'oz' : 'ml / oz'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 3 Editorial Category Showcase Cards (Click to filter by IBA Category) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            <button
              type="button"
              onClick={() =>
                setCategoryFilter(
                  categoryFilter === 'The Unforgettables' ? 'all' : 'The Unforgettables'
                )
              }
              className={`group text-left bg-white border rounded-xl overflow-hidden transition-all duration-150 hover:-translate-y-0.5 ${
                categoryFilter === 'The Unforgettables'
                  ? 'border-[#9A4A1F] ring-1 ring-[#9A4A1F]'
                  : 'border-[#E8E3DB] hover:border-[#D6CFC5]'
              }`}
            >
              <div className="aspect-[4/3] w-full bg-[#EFECE6] overflow-hidden">
                <img
                  src="/src/assets/images/category_unforgettables_1795763687487.jpg"
                  alt="The Unforgettables 클래식 올드 패션드 칵테일"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                />
              </div>
              <div className="p-5">
                <div className="text-xs text-[#78716C] mb-1">IBA Category 01 · 전통 클래식</div>
                <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                  The Unforgettables
                </h3>
                <p className="mt-1 text-xs text-[#57534E] leading-relaxed">
                  올드 패션드, 네그로니, 화이트 레이디 등 바 문화의 기틀을 세운 불멸의 고전
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                setCategoryFilter(
                  categoryFilter === 'Contemporary Classics' ? 'all' : 'Contemporary Classics'
                )
              }
              className={`group text-left bg-white border rounded-xl overflow-hidden transition-all duration-150 hover:-translate-y-0.5 ${
                categoryFilter === 'Contemporary Classics'
                  ? 'border-[#9A4A1F] ring-1 ring-[#9A4A1F]'
                  : 'border-[#E8E3DB] hover:border-[#D6CFC5]'
              }`}
            >
              <div className="aspect-[4/3] w-full bg-[#EFECE6] overflow-hidden">
                <img
                  src="/src/assets/images/category_contemporary_1795763687847.jpg"
                  alt="Contemporary Classics 에스프레소 마티니 칵테일"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                />
              </div>
              <div className="p-5">
                <div className="text-xs text-[#78716C] mb-1">IBA Category 02 · 현대적 클래식</div>
                <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                  Contemporary Classics
                </h3>
                <p className="mt-1 text-xs text-[#57534E] leading-relaxed">
                  블랙 러시안, 에스프레소 마티니, 코스모폴리탄 등 전 세계 바에서 사랑받는 현대 명작
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                setCategoryFilter(
                  categoryFilter === 'New Era Drinks' ? 'all' : 'New Era Drinks'
                )
              }
              className={`group text-left bg-white border rounded-xl overflow-hidden transition-all duration-150 hover:-translate-y-0.5 ${
                categoryFilter === 'New Era Drinks'
                  ? 'border-[#9A4A1F] ring-1 ring-[#9A4A1F]'
                  : 'border-[#E8E3DB] hover:border-[#D6CFC5]'
              }`}
            >
              <div className="aspect-[4/3] w-full bg-[#EFECE6] overflow-hidden">
                <img
                  src="/src/assets/images/category_new_era_1795763687562.jpg"
                  alt="New Era Drinks 페이퍼 플레인 칵테일"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                />
              </div>
              <div className="p-5">
                <div className="text-xs text-[#78716C] mb-1">IBA Category 03 · 최신 트렌드</div>
                <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                  New Era Drinks
                </h3>
                <p className="mt-1 text-xs text-[#57534E] leading-relaxed">
                  페이퍼 플레인, 팔로마, 아페롤 스프리츠 등 동시대 바텐더들의 창의적 시그니처
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Workspace Filter Toolbar */}
        <div className="space-y-4 mb-8 pb-6 border-b border-[#E8E3DB]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Readiness Filter */}
            <div className="flex items-center gap-1.5 p-1 bg-[#EFECE6] rounded-lg overflow-x-auto">
              <button
                type="button"
                onClick={() => setReadinessFilter('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  readinessFilter === 'all' ? 'bg-white text-[#1C1917] shadow-xs' : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                전체 ({matchedCocktails.length})
              </button>
              <button
                type="button"
                onClick={() => setReadinessFilter('ready')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  readinessFilter === 'ready' ? 'bg-white text-[#2D5A43] shadow-xs' : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                즉시 조주 ({counts.ready})
              </button>
              <button
                type="button"
                onClick={() => setReadinessFilter('makeable')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  readinessFilter === 'makeable' ? 'bg-white text-[#9A4A1F] shadow-xs' : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                대체 조주 포함 ({counts.makeable})
              </button>
              <button
                type="button"
                onClick={() => setReadinessFilter('almost')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  readinessFilter === 'almost' ? 'bg-white text-[#1C1917] shadow-xs' : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                1~2개 부족 ({counts.almost})
              </button>
              <button
                type="button"
                onClick={() => setReadinessFilter('favorites')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  readinessFilter === 'favorites' ? 'bg-white text-[#1C1917] shadow-xs' : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                즐겨찾기 ({favorites.length})
              </button>
            </div>

            {/* Search */}
            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="칵테일 이름, 재료, 풍미 검색"
                className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-[#E8E3DB] rounded-lg text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#9A4A1F]"
              />
            </div>
          </div>

          {/* IBA Category + Base Spirit Row */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              <span className="text-[#78716C] whitespace-nowrap shrink-0">카테고리:</span>
              {IBA_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors ${
                    categoryFilter === cat.id
                      ? 'text-[#9A4A1F] font-semibold border-b border-[#9A4A1F]'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
              <span className="text-[#78716C] whitespace-nowrap shrink-0">기주:</span>
              {BASE_SPIRITS.map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setSpiritFilter(sp)}
                  className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors ${
                    spiritFilter === sp
                      ? 'text-[#1C1917] font-semibold border-b border-[#1C1917]'
                      : 'text-[#78716C] hover:text-[#1C1917]'
                  }`}
                >
                  {sp}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Cocktail Grid */}
        {filtered.length === 0 ? (
          <div className="py-16 text-center bg-white border border-[#E8E3DB] rounded-xl">
            <p className="text-sm text-[#57534E]">
              선택하신 조건에 맞는 칵테일이 없습니다. 필터를 조정하거나 홈 바 재료를 추가해 보세요.
            </p>
            <button
              type="button"
              onClick={() => {
                setReadinessFilter('all');
                setCategoryFilter('all');
                setSpiritFilter('전체');
                setSearchQuery('');
              }}
              className="mt-4 px-4 py-2 text-xs font-medium rounded-lg border border-[#D6CFC5] text-[#1C1917] hover:border-[#9A4A1F]"
            >
              필터 전체 초기화
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((match) => {
              const { recipe } = match;
              const isFav = favSet.has(recipe.id);

              return (
                <article
                  key={recipe.id}
                  className="group bg-white border border-[#E8E3DB] rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-150 hover:border-[#D6CFC5] hover:-translate-y-0.5 hover:shadow-sm"
                >
                  <div>
                    {/* Visual Glass Specimen Header */}
                    <div
                      onClick={() => onSelectCocktail(match)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectCocktail(match);
                        }
                      }}
                      className="cursor-pointer bg-[#FAF8F5] px-6 py-5 border-b border-[#F0ECE4] flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs text-[#78716C] mb-1.5 truncate">
                          <span>{recipe.ibaCategory}</span>
                          <span aria-hidden="true">·</span>
                          <span>{recipe.method}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums font-mono">{recipe.abv}%</span>
                        </div>
                        <h3 className="text-lg font-semibold text-[#1C1917] group-hover:text-[#9A4A1F] transition-colors truncate">
                          {recipe.nameKo}
                        </h3>
                        <p className="font-serif italic text-xs text-[#78716C] truncate">
                          {recipe.nameEn}
                        </p>
                      </div>
                      <CocktailGlassArt
                        shape={recipe.glassShape}
                        colorHex={recipe.colorHex}
                        className="w-12 h-14 shrink-0"
                      />
                    </div>

                    {/* Body */}
                    <div
                      onClick={() => onSelectCocktail(match)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectCocktail(match);
                        }
                      }}
                      className="cursor-pointer p-5 space-y-3"
                    >
                      {renderStatusMeta(match)}

                      <p className="text-xs text-[#57534E] leading-relaxed line-clamp-2">
                        {recipe.flavorProfile}
                      </p>

                      {/* Clean Ingredient Breakdown */}
                      <div className="pt-2 border-t border-[#F5F2EC] space-y-1">
                        {recipe.ingredients.slice(0, 4).map((ing) => {
                          const subApplied = match.appliedSubstitutions.find(
                            (s) => s.originalIngredient.ingredientId === ing.ingredientId
                          );
                          const isOwned = match.ownedIds.includes(ing.ingredientId);
                          return (
                            <div
                              key={ing.ingredientId}
                              className="flex items-center justify-between text-xs gap-2"
                            >
                              <span
                                className={`truncate ${
                                  isOwned
                                    ? 'text-[#1C1917]'
                                    : subApplied
                                    ? 'text-[#9A4A1F]'
                                    : ing.optional
                                    ? 'text-[#A8A29E]'
                                    : 'text-[#A8A29E] line-through'
                                }`}
                              >
                                {subApplied
                                  ? `${subApplied.guide.substituteNameKo} (대체)`
                                  : ing.nameKo}
                              </span>
                              <span className="font-mono tabular-nums text-[#78716C] shrink-0">
                                {formatVolume(ing.amountMl, unit, ing.amountLabel)}
                              </span>
                            </div>
                          );
                        })}
                        {recipe.ingredients.length > 4 && (
                          <p className="text-[11px] text-[#A8A29E] tabular-nums">
                            + 외 {recipe.ingredients.length - 4}개 재료
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="px-5 py-3 bg-[#FAF8F5]/60 border-t border-[#F0ECE4] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectCocktail(match)}
                      className="text-xs font-medium text-[#1C1917] hover:text-[#9A4A1F] transition-colors whitespace-nowrap shrink-0"
                    >
                      레시피 및 대체 가이드 보기
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(recipe.id)}
                      aria-label={isFav ? '즐겨찾기 해제' : '즐겨찾기 추가'}
                      className={`p-1.5 rounded-md transition-colors ${
                        isFav
                          ? 'text-[#9A4A1F] bg-[#9A4A1F]/10'
                          : 'text-[#A8A29E] hover:text-[#1C1917]'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
