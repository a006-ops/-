import React, { useEffect } from 'react';
import { Bookmark, CheckCircle2, RefreshCw, X, AlertCircle } from 'lucide-react';
import { MatchedCocktail, VolumeUnit } from '../types/cocktail';
import { formatVolume } from '../utils/matchingEngine';
import { CocktailGlassArt } from './CocktailGlassArt';

interface RecipeDetailModalProps {
  match: MatchedCocktail | null;
  onClose: () => void;
  unit: VolumeUnit;
  onChangeUnit: (unit: VolumeUnit) => void;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
}

export const RecipeDetailModal: React.FC<RecipeDetailModalProps> = ({
  match,
  onClose,
  unit,
  onChangeUnit,
  isFavorite,
  onToggleFavorite,
}) => {
  useEffect(() => {
    if (!match) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [match, onClose]);

  if (!match) return null;
  const { recipe } = match;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1C1917]/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-modal-title"
    >
      <div
        className="bg-white border border-[#E8E3DB] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm px-6 py-5 border-b border-[#E8E3DB] flex items-start justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <CocktailGlassArt
              shape={recipe.glassShape}
              colorHex={recipe.colorHex}
              className="w-11 h-13 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#78716C] mb-1">
                <span>{recipe.ibaCategory}</span>
                <span aria-hidden="true">·</span>
                <span>{recipe.method}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">ABV {recipe.abv}%</span>
              </div>
              <h2 id="recipe-modal-title" className="text-xl font-semibold text-[#1C1917] truncate">
                {recipe.nameKo}{' '}
                <span className="font-serif italic font-normal text-[#78716C] text-base ml-1">
                  {recipe.nameEn}
                </span>
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleFavorite(recipe.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isFavorite
                  ? 'border-[#9A4A1F] bg-[#9A4A1F]/10 text-[#9A4A1F]'
                  : 'border-[#E8E3DB] text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`} />
              {isFavorite ? '저장됨' : '저장'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="닫기"
              className="p-2 rounded-lg text-[#78716C] hover:text-[#1C1917] hover:bg-[#FAF8F5] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-7">
          {/* Status Summary */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[#FAF8F5] border border-[#E8E3DB]">
            <div className="flex items-center gap-2.5">
              {match.status === 'ready' && (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#2D5A43] shrink-0" />
                  <span className="text-sm font-medium text-[#2D5A43]">
                    보유하신 재료로 100% 즉시 조주 가능한 레시피입니다.
                  </span>
                </>
              )}
              {match.status === 'substituted' && (
                <>
                  <RefreshCw className="w-4 h-4 text-[#9A4A1F] shrink-0" />
                  <span className="text-sm font-medium text-[#9A4A1F]">
                    부족한 재료를 보유 재료로 대체하여 훌륭히 완성할 수 있습니다.
                  </span>
                </>
              )}
              {(match.status === 'almost' || match.status === 'unavailable') && (
                <>
                  <AlertCircle className="w-4 h-4 text-[#78716C] shrink-0" />
                  <span className="text-sm font-medium text-[#57534E]">
                    추가로 필요한 재료: {match.missingIngredients.map((i) => i.nameKo).join(', ')}
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center p-0.5 bg-[#EFECE6] rounded-lg self-start shrink-0">
              {(['ml', 'oz', 'both'] as VolumeUnit[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => onChangeUnit(u)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    unit === u ? 'bg-white text-[#1C1917] shadow-xs' : 'text-[#57534E]'
                  }`}
                >
                  {u === 'both' ? 'ml/oz' : u}
                </button>
              ))}
            </div>
          </div>

          {/* Specs Table */}
          <div className="grid grid-cols-3 gap-4 pb-5 border-b border-[#F0ECE4] text-xs">
            <div>
              <span className="text-[#78716C] block mb-1">조주 기법</span>
              <span className="font-medium text-[#1C1917]">{recipe.method}</span>
            </div>
            <div>
              <span className="text-[#78716C] block mb-1">글라스웨어</span>
              <span className="font-medium text-[#1C1917]">{recipe.glass}</span>
            </div>
            <div>
              <span className="text-[#78716C] block mb-1">가니시</span>
              <span className="font-medium text-[#1C1917]">{recipe.garnish}</span>
            </div>
          </div>

          {/* Ingredients */}
          <div>
            <h3 className="text-sm font-semibold text-[#1C1917] mb-3">재료 및 정확한 비율</h3>
            <div className="divide-y divide-[#F0ECE4] border border-[#E8E3DB] rounded-xl overflow-hidden">
              {recipe.ingredients.map((ing) => {
                const isOwned = match.ownedIds.includes(ing.ingredientId);
                const sub = match.appliedSubstitutions.find(
                  (s) => s.originalIngredient.ingredientId === ing.ingredientId
                );
                return (
                  <div
                    key={ing.ingredientId}
                    className="flex items-center justify-between px-4 py-3 text-sm bg-white"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded bg-[#FAF8F5] border border-[#E8E3DB] shrink-0 ${
                          isOwned
                            ? 'text-[#2D5A43]'
                            : sub
                            ? 'text-[#9A4A1F]'
                            : ing.optional
                            ? 'text-[#78716C]'
                            : 'text-[#A8A29E]'
                        }`}
                      >
                        {isOwned ? '보유' : sub ? '대체' : ing.optional ? '선택' : '미보유'}
                      </span>
                      <span className="text-[#1C1917] truncate">
                        {ing.nameKo}
                        {sub && (
                          <span className="text-[#9A4A1F] font-medium ml-1.5">
                            → {sub.guide.substituteNameKo}
                          </span>
                        )}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums text-xs sm:text-sm text-[#57534E] shrink-0 ml-4">
                      {sub ? sub.guide.adjustedAmountLabel : formatVolume(ing.amountMl, unit, ing.amountLabel)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3-Step Substitution Engine Details */}
          {match.appliedSubstitutions.length > 0 && (
            <div className="p-5 rounded-xl bg-[#FAF8F5] border border-[#E8E3DB] space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#9A4A1F]">
                <RefreshCw className="w-4 h-4" />
                <span>3단계 지능형 대체 재료 처방 (Brix & Acidity Balancing)</span>
              </div>
              {match.appliedSubstitutions.map((sub) => (
                <div key={sub.guide.missingId} className="space-y-2 text-xs text-[#57534E]">
                  <p className="text-sm font-medium text-[#1C1917] leading-relaxed">
                    “{sub.guide.bartenderNote}”
                  </p>
                  <ul className="space-y-1 pt-1 text-[#57534E]">
                    <li>· {sub.guide.step1Category}</li>
                    <li>· {sub.guide.step2Flavor}</li>
                    <li className="text-[#9A4A1F] font-medium">· {sub.guide.step3Calibration}</li>
                  </ul>
                </div>
              ))}
            </div>
          )}

          {/* Preparation Steps */}
          <div>
            <h3 className="text-sm font-semibold text-[#1C1917] mb-3">조주 순서</h3>
            <ol className="space-y-2.5">
              {recipe.steps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm text-[#44403C] leading-relaxed">
                  <span className="font-mono tabular-nums text-xs font-medium text-[#9A4A1F] mt-1 shrink-0">
                    0{idx + 1}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Tasting Note & Bartender Tip */}
          <div className="pt-5 border-t border-[#E8E3DB] space-y-3">
            <div>
              <h4 className="text-xs font-semibold text-[#78716C] mb-1">마스터 바텐더의 테이스팅 노트</h4>
              <p className="text-sm text-[#1C1917] leading-relaxed">{recipe.tastingNote}</p>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-[#9A4A1F] mb-1">조주 팁</h4>
              <p className="text-sm text-[#57534E] leading-relaxed">{recipe.bartenderTip}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
