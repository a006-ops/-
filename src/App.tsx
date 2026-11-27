import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDownRight } from 'lucide-react';
import { SAMPLE_SHELF_IDS } from './data/ingredients';
import { BarState, MatchedCocktail, SavedConsultation, UserProfile, VolumeUnit } from './types/cocktail';
import { getNextBottleRecommendations, matchAllCocktails } from './utils/matchingEngine';
import { HomeBarShelf } from './components/HomeBarShelf';
import { RecipeArchive } from './components/RecipeArchive';
import { RecipeDetailModal } from './components/RecipeDetailModal';
import { MasterBartenderSection } from './components/MasterBartenderSection';
import { AuthModal } from './components/AuthModal';

const GUEST_STORAGE_KEY = 'masilbar_guest_bar_v1';

function loadGuestBarState(): BarState {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<BarState>;
      return {
        ingredients: Array.isArray(parsed.ingredients) ? parsed.ingredients : SAMPLE_SHELF_IDS,
        favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
        consultations: Array.isArray(parsed.consultations) ? parsed.consultations : [],
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    ingredients: SAMPLE_SHELF_IDS,
    favorites: ['old-fashioned', 'fitzgerald'],
    consultations: [],
  };
}

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [barState, setBarState] = useState<BarState>(() => loadGuestBarState());
  const [authLoaded, setAuthLoaded] = useState(false);

  const [unit, setUnit] = useState<VolumeUnit>('both');
  const [selectedCocktail, setSelectedCocktail] = useState<MatchedCocktail | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Hydrate authenticated session on mount
  useEffect(() => {
    let active = true;
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((data: { user?: UserProfile | null; barState?: BarState | null }) => {
        if (!active) return;
        if (data.user && data.barState) {
          setUser(data.user);
          setBarState(data.barState);
        }
      })
      .catch(() => {
        // stay in guest mode
      })
      .finally(() => {
        if (active) setAuthLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Persist barState (server for logged-in user, localStorage for guest)
  const persistBarState = useCallback(
    (next: BarState) => {
      if (user) {
        fetch('/api/bar/state', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(next),
        }).catch(() => {
          // ignore transient network errors
        });
      } else {
        try {
          localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore quota errors
        }
      }
    },
    [user]
  );

  const updateBarState = useCallback(
    (updater: (prev: BarState) => BarState) => {
      setBarState((prev) => {
        const next = updater(prev);
        persistBarState(next);
        return next;
      });
    },
    [persistBarState]
  );

  const handleToggleIngredient = useCallback(
    (id: string) => {
      updateBarState((prev) => {
        const exists = prev.ingredients.includes(id);
        const ingredients = exists
          ? prev.ingredients.filter((item) => item !== id)
          : [...prev.ingredients, id];
        return { ...prev, ingredients };
      });
    },
    [updateBarState]
  );

  const handleSetIngredients = useCallback(
    (ids: string[]) => {
      updateBarState((prev) => ({ ...prev, ingredients: ids }));
    },
    [updateBarState]
  );

  const handleToggleFavorite = useCallback(
    (cocktailId: string) => {
      updateBarState((prev) => {
        const exists = prev.favorites.includes(cocktailId);
        const favorites = exists
          ? prev.favorites.filter((f) => f !== cocktailId)
          : [...prev.favorites, cocktailId];
        return { ...prev, favorites };
      });
    },
    [updateBarState]
  );

  const handleSaveConsultation = useCallback(
    (consultation: SavedConsultation) => {
      updateBarState((prev) => ({
        ...prev,
        consultations: [consultation, ...prev.consultations].slice(0, 20),
      }));
    },
    [updateBarState]
  );

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
    setBarState(loadGuestBarState());
  };

  const matchedCocktails = useMemo(
    () => matchAllCocktails(barState.ingredients),
    [barState.ingredients]
  );

  const nextBottles = useMemo(
    () => getNextBottleRecommendations(barState.ingredients, 3),
    [barState.ingredients]
  );

  const readyCount = useMemo(
    () => matchedCocktails.filter((m) => m.status === 'ready').length,
    [matchedCocktails]
  );

  const substitutedCount = useMemo(
    () => matchedCocktails.filter((m) => m.status === 'substituted').length,
    [matchedCocktails]
  );

  const handleSelectCocktailById = (id: string) => {
    const found = matchedCocktails.find((m) => m.recipe.id === id);
    if (found) setSelectedCocktail(found);
  };

  // Keep modal cocktail matched state fresh if user toggles ingredients
  const activeModalMatch = useMemo(() => {
    if (!selectedCocktail) return null;
    return matchedCocktails.find((m) => m.recipe.id === selectedCocktail.recipe.id) || selectedCocktail;
  }, [selectedCocktail, matchedCocktails]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#1C1917]">
      {/* Top Bar Contract: 1-row, 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur-sm border-b border-[#E8E3DB]">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-serif text-xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0"
          >
            오늘 뭐 마심?
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]">
            <a
              href="#my-bar"
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              내 홈 바
            </a>
            <a
              href="#recipes"
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              레시피 아카이브
            </a>
            <a
              href="#substitution-principle"
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              대체 조주 원리
            </a>
            <a
              href="#bartender"
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              마스터 바텐더
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-[#1C1917] text-white hover:bg-[#9A4A1F] transition-colors whitespace-nowrap shrink-0"
            >
              {!authLoaded ? '불러오는 중' : user ? `${user.nickname} · 마이 바` : '로그인'}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split Section */}
        <section className="border-b border-[#E8E3DB]">
          <div className="max-w-6xl mx-auto px-6 py-12 lg:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center py-2">
                <p className="text-xs font-medium tracking-wider text-[#9A4A1F] mb-4">
                  HOME BAR ARCHIVE · IBA OFFICIAL STANDARDS
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-tight text-[#1C1917] leading-[1.2] text-balance">
                  집 안의 작은 선반에서 시작되는 가장 사적인 칵테일 한 잔
                </h1>
                <p className="mt-5 text-base text-[#57534E] leading-relaxed max-w-xl">
                  지금 가지고 계신 술과 재료만 체크해 보세요. 50년 경력의 마스터 바텐더가 IBA 공식 레시피를 기준으로 즉시 만들 수 있는 메뉴부터 당도·산도를 보정한 대체 조주법까지 정성껏 안내해 드립니다.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <a
                    href="#my-bar"
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium rounded-lg bg-[#9A4A1F] text-white hover:bg-[#7F3C18] transition-colors whitespace-nowrap shrink-0"
                  >
                    내 보유 재료 체크하기
                    <ArrowDownRight className="w-4 h-4" />
                  </a>
                  <a
                    href="#bartender"
                    className="px-5 py-3 text-sm font-medium rounded-lg border border-[#D6CFC5] bg-white text-[#1C1917] hover:border-[#9A4A1F] transition-colors whitespace-nowrap shrink-0"
                  >
                    마스터 바텐더 상담받기
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-72 sm:h-96 lg:h-full min-h-[340px] rounded-2xl overflow-hidden bg-[#EFECE6] border border-[#E8E3DB]">
                  <img
                    src="/src/assets/images/hero_home_bar_1795763686640.jpg"
                    alt="호두나무 바 카운터 위의 믹싱 글라스와 올드 패션드 칵테일"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Full-Width 4-Column Summary Strip Below Hero Split */}
            <div className="mt-12 pt-8 border-t border-[#E8E3DB] grid grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <p className="text-xs text-[#78716C] mb-1">내 선반 보유 재료</p>
                <p className="text-2xl font-semibold text-[#1C1917] tabular-nums">
                  {barState.ingredients.length}종
                </p>
              </div>
              <div>
                <p className="text-xs text-[#78716C] mb-1">즉시 조주 가능 (100%)</p>
                <p className="text-2xl font-semibold text-[#2D5A43] tabular-nums">
                  {readyCount}종
                </p>
              </div>
              <div>
                <p className="text-xs text-[#78716C] mb-1">지능형 대체 조주</p>
                <p className="text-2xl font-semibold text-[#9A4A1F] tabular-nums">
                  +{substitutedCount}종
                </p>
              </div>
              <div>
                <p className="text-xs text-[#78716C] mb-1">다음 추천 1병</p>
                <p className="text-lg sm:text-xl font-semibold text-[#1C1917] truncate">
                  {nextBottles[0] ? nextBottles[0].ingredient.nameKo : '선반 완성 단계'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: My Home Bar Shelf */}
        <HomeBarShelf
          ownedIds={barState.ingredients}
          onToggleIngredient={handleToggleIngredient}
          onSetIngredients={handleSetIngredients}
          nextBottles={nextBottles}
          onSelectCocktailId={handleSelectCocktailById}
        />

        {/* Section 2: IBA Official Archive & Matching */}
        <RecipeArchive
          matchedCocktails={matchedCocktails}
          favorites={barState.favorites}
          onToggleFavorite={handleToggleFavorite}
          onSelectCocktail={setSelectedCocktail}
          unit={unit}
          onChangeUnit={setUnit}
        />

        {/* Compact 3-Step Substitution Principle Strip */}
        <section id="substitution-principle" className="py-12 border-b border-[#E8E3DB] bg-[#FAF8F5]">
          <div className="max-w-6xl mx-auto px-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div>
                <p className="text-xs font-mono text-[#9A4A1F] mb-2">01 · 계통 분류 대체</p>
                <h3 className="text-base font-semibold text-[#1C1917] mb-1.5">
                  동종 기주·리큐르 매핑
                </h3>
                <p className="text-xs text-[#57534E] leading-relaxed">
                  라이 위스키와 버번, 코냑과 숙성 증류주, 쿠앵트로와 트리플 섹처럼 같은 계통 내 최적의 대체재를 우선 연결합니다.
                </p>
              </div>
              <div>
                <p className="text-xs font-mono text-[#9A4A1F] mb-2">02 · 풍미 유사도 분석</p>
                <h3 className="text-base font-semibold text-[#1C1917] mb-1.5">
                  단맛·산맛·향 프로필 조율
                </h3>
                <p className="text-xs text-[#57534E] leading-relaxed">
                  라임이 없을 때 레몬을, 탄산수가 없을 때 토닉워터를 사용하듯 음용학적 향미 결을 비교하여 어색함 없는 조합을 찾습니다.
                </p>
              </div>
              <div>
                <p className="text-xs font-mono text-[#9A4A1F] mb-2">03 · 당도·산도 용량 보정</p>
                <h3 className="text-base font-semibold text-[#1C1917] mb-1.5">
                  Brix & Acidity 정밀 밸런싱
                </h3>
                <p className="text-xs text-[#57534E] leading-relaxed">
                  단순 1:1 치환에 그치지 않고 토닉워터의 당분이나 레몬의 부드러운 산도에 맞춰 시럽과 주스 용량을 ml 단위로 보정합니다.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: 50-Year Veteran Master Bartender Consultation */}
        <MasterBartenderSection
          ownedIds={barState.ingredients}
          matchedCocktails={matchedCocktails}
          nextBottles={nextBottles}
          isLoggedIn={Boolean(user)}
          savedConsultations={barState.consultations}
          onSaveConsultation={handleSaveConsultation}
          onOpenAuth={() => setAuthModalOpen(true)}
        />
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="bg-[#FAF8F5] border-t border-[#E8E3DB] py-10">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#78716C]">
          <div>
            <span className="font-serif font-semibold text-[#1C1917] mr-2">오늘 뭐 마심?</span>
            <span>IBA 공식 레시피 규격 기반 홈 바 조주 아카이브 · 적정 음주 문화를 지향합니다.</span>
          </div>
          <div className="flex items-center gap-5">
            <a href="#my-bar" className="hover:text-[#1C1917]">내 홈 바</a>
            <a href="#recipes" className="hover:text-[#1C1917]">레시피 아카이브</a>
            <a href="#bartender" className="hover:text-[#1C1917]">마스터 바텐더</a>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <RecipeDetailModal
        match={activeModalMatch}
        onClose={() => setSelectedCocktail(null)}
        unit={unit}
        onChangeUnit={setUnit}
        isFavorite={activeModalMatch ? barState.favorites.includes(activeModalMatch.recipe.id) : false}
        onToggleFavorite={handleToggleFavorite}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        user={user}
        currentIngredients={barState.ingredients}
        onAuthSuccess={(authedUser, serverBarState) => {
          setUser(authedUser);
          setBarState(serverBarState);
        }}
        onLogout={handleLogout}
      />
    </div>
  );
}
