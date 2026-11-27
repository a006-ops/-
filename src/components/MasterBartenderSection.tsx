import React, { useState } from 'react';
import { Send, Loader2, History, BookmarkCheck } from 'lucide-react';
import { INGREDIENT_MAP } from '../data/ingredients';
import {
  MatchedCocktail,
  NextBottleRecommendation,
  SavedConsultation,
} from '../types/cocktail';

interface MasterBartenderSectionProps {
  ownedIds: string[];
  matchedCocktails: MatchedCocktail[];
  nextBottles: NextBottleRecommendation[];
  isLoggedIn: boolean;
  savedConsultations: SavedConsultation[];
  onSaveConsultation: (consultation: SavedConsultation) => void;
  onOpenAuth: () => void;
}

interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

const ABV_OPTIONS = [
  '가벼운 도수 (5~12%)',
  '중간 도수 (12~20%)',
  '중간 ~ 약간 높은 도수 (18~28%)',
  '묵직한 높은 도수 (28%+)',
];

const MOOD_PRESETS = [
  '오늘 하루 일과를 마치고 차분하게 마실 수 있는 칵테일',
  '저녁 식사 전 입맛을 돋워주는 산뜻한 아페리티프',
  '달콤하고 부드러운 식후 디저트 같은 한 잔',
  '기분 전환이 되는 청량하고 시트러스한 롱 드링크',
];

function renderFormattedLines(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return <div key={i} className="h-2.5" />;
    }
    if (trimmed.startsWith('### ') || trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
      const clean = trimmed.replace(/^#{1,3}\s+/, '').replace(/\*\*/g, '');
      return (
        <h4 key={i} className="text-base font-semibold text-[#1C1917] mt-5 mb-2">
          {clean}
        </h4>
      );
    }
    if (/^[1-4]\.\s+\*\*/.test(trimmed) || trimmed.startsWith('**1.') || trimmed.startsWith('**2.') || trimmed.startsWith('**3.') || trimmed.startsWith('**4.')) {
      const clean = trimmed.replace(/\*\*/g, '');
      return (
        <h4 key={i} className="text-base font-semibold text-[#9A4A1F] mt-5 mb-2">
          {clean}
        </h4>
      );
    }
    const isBullet = trimmed.startsWith('- ') || trimmed.startsWith('* ');
    const contentLine = isBullet ? trimmed.slice(2) : line;

    // Inline bold rendering safely without raw HTML
    const parts = contentLine.split(/(\*\*[^*]+\*\*)/g);
    const renderedParts = parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={idx} className="font-semibold text-[#1C1917]">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });

    if (isBullet) {
      return (
        <p key={i} className="text-sm text-[#44403C] leading-relaxed pl-3">
          · {renderedParts}
        </p>
      );
    }

    return (
      <p key={i} className="text-sm text-[#44403C] leading-relaxed">
        {renderedParts}
      </p>
    );
  });
}

export const MasterBartenderSection: React.FC<MasterBartenderSectionProps> = ({
  ownedIds,
  matchedCocktails,
  nextBottles,
  isLoggedIn,
  savedConsultations,
  onSaveConsultation,
  onOpenAuth,
}) => {
  const [mood, setMood] = useState('오늘 하루 일과를 마치고 차분하게 마실 수 있는 칵테일');
  const [abvPreference, setAbvPreference] = useState('중간 ~ 약간 높은 도수 (18~28%)');
  const [notes, setNotes] = useState('라임과 탄산수는 현재 없습니다.');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [followUp, setFollowUp] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const inventoryNames = ownedIds
    .map((id) => INGREDIENT_MAP[id]?.nameKo)
    .filter((n): n is string => Boolean(n));

  const readyTitles = matchedCocktails
    .filter((m) => m.status === 'ready')
    .slice(0, 6)
    .map((m) => `${m.recipe.nameKo}(${m.recipe.nameEn})`);

  const subTitles = matchedCocktails
    .filter((m) => m.status === 'substituted')
    .slice(0, 6)
    .map(
      (m) =>
        `${m.recipe.nameKo}(${m.appliedSubstitutions
          .map((s) => `${s.originalIngredient.nameKo}→${s.guide.substituteNameKo}`)
          .join(', ')})`
    );

  const nextBottleSummary = nextBottles[0]
    ? `${nextBottles[0].ingredient.nameKo} 추가 시 ${nextBottles[0].newlyReadyCount}종 해금 (${nextBottles[0].unlockedCocktails
        .slice(0, 4)
        .map((c) => c.nameKo)
        .join(', ')})`
    : '';

  const handleConsult = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inventoryNames.length === 0) {
      setError('위 홈 바 선반에서 보유하신 재료를 1개 이상 체크해 주세요.');
      return;
    }

    setLoading(true);
    setError(null);
    setSavedNotice(false);

    try {
      const res = await fetch('/api/bartender/consult', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inventoryNames,
          mood,
          abvPreference,
          notes,
          matchedReadyTitles: readyTitles,
          matchedSubstitutedTitles: subTitles,
          nextBottleSummary,
        }),
      });

      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok || !data.text) {
        throw new Error(data.error || '마스터 바텐더 상담 요청 중 오류가 발생했습니다.');
      }

      setTurns([{ role: 'model', text: data.text }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : '상담 응답을 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUp.trim() || loading) return;

    const userMsg = followUp.trim();
    const updatedTurns: ChatTurn[] = [...turns, { role: 'user', text: userMsg }];
    setTurns(updatedTurns);
    setFollowUp('');
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/bartender/consult', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inventoryNames,
          mood,
          abvPreference,
          notes,
          matchedReadyTitles: readyTitles,
          matchedSubstitutedTitles: subTitles,
          nextBottleSummary,
          followUpMessage: userMsg,
          history: turns,
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok || !data.text) {
        throw new Error(data.error || '답변을 불러오지 못했습니다.');
      }
      setTurns([...updatedTurns, { role: 'model', text: data.text }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : '답변을 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveCurrent = () => {
    const firstModelTurn = turns.find((t) => t.role === 'model');
    if (!firstModelTurn) return;
    if (!isLoggedIn) {
      onOpenAuth();
      return;
    }
    onSaveConsultation({
      id: `${Date.now()}`,
      createdAt: new Date().toISOString(),
      mood,
      abvPreference,
      notes,
      inventorySnapshot: inventoryNames,
      response: firstModelTurn.text,
    });
    setSavedNotice(true);
  };

  return (
    <section id="bartender" className="py-16 bg-white">
      <div className="max-w-6xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column: Master Bartender Persona & Request Form */}
          <div className="lg:col-span-5 space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#EFECE6] border border-[#E8E3DB] shrink-0">
                <img
                  src="/src/assets/images/master_bartender_portrait_1795763689512.jpg"
                  alt="50년 경력 마스터 바텐더 포트레이트"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <p className="text-xs font-medium tracking-wider text-[#9A4A1F] mb-1">
                  03. MASTER BARTENDER CONSULTATION
                </p>
                <h2 className="text-2xl font-semibold text-[#1C1917]">
                  50년 경력 마스터 바텐더
                </h2>
                <p className="text-xs text-[#78716C] mt-0.5">
                  IBA 공식 규격 · 3단계 당도/산도 대체 처방
                </p>
              </div>
            </div>

            <p className="text-sm text-[#57534E] leading-relaxed">
              체크해 두신 홈 바 선반({inventoryNames.length}종)과 오늘 밤의 기분을 말씀해 주시면, 지금 가진 재료로 가장 품격 있게 완성할 수 있는 한 잔을 정중히 처방해 드립니다.
            </p>

            <form onSubmit={handleConsult} className="space-y-4">
              <div>
                <label htmlFor="bartender-mood" className="block text-xs font-medium text-[#1C1917] mb-1.5">
                  오늘의 기분과 취향
                </label>
                <textarea
                  id="bartender-mood"
                  rows={2}
                  value={mood}
                  onChange={(e) => setMood(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E3DB] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#9A4A1F]"
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  {MOOD_PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setMood(preset)}
                      className="text-[11px] text-[#78716C] hover:text-[#9A4A1F] underline underline-offset-2 decoration-[#E8E3DB] text-left"
                    >
                      {preset.slice(0, 18)}…
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="bartender-abv" className="block text-xs font-medium text-[#1C1917] mb-1.5">
                  선호 도수
                </label>
                <select
                  id="bartender-abv"
                  value={abvPreference}
                  onChange={(e) => setAbvPreference(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E3DB] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#9A4A1F]"
                >
                  {ABV_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="bartender-notes" className="block text-xs font-medium text-[#1C1917] mb-1.5">
                  특이사항 및 없는 재료
                </label>
                <input
                  id="bartender-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="예: 라임과 탄산수는 현재 없습니다."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E3DB] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#9A4A1F]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium rounded-lg bg-[#9A4A1F] text-white hover:bg-[#7F3C18] disabled:opacity-60 transition-colors"
              >
                {loading && turns.length === 0 ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    선반을 살피며 조주법을 정리하고 있습니다…
                  </>
                ) : (
                  '바텐더에게 조주 의뢰하기'
                )}
              </button>
            </form>

            {savedConsultations.length > 0 && (
              <div className="pt-4 border-t border-[#E8E3DB]">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#78716C] mb-2.5">
                  <History className="w-3.5 h-3.5" />
                  <span>최근 저장한 바텐더 상담 노트 ({savedConsultations.length})</span>
                </div>
                <div className="space-y-2">
                  {savedConsultations.slice(0, 3).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setMood(item.mood);
                        setAbvPreference(item.abvPreference);
                        setNotes(item.notes);
                        setTurns([{ role: 'model', text: item.response }]);
                      }}
                      className="w-full text-left p-3 rounded-lg bg-[#FAF8F5] border border-[#E8E3DB] hover:border-[#9A4A1F] transition-colors"
                    >
                      <p className="text-xs font-medium text-[#1C1917] truncate">{item.mood}</p>
                      <p className="text-[11px] text-[#78716C] mt-0.5">
                        {new Date(item.createdAt).toLocaleDateString('ko-KR')} · 재료 {item.inventorySnapshot.length}종
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Prescription Output & Follow-Up */}
          <div className="lg:col-span-7">
            <div className="bg-[#FAF8F5] border border-[#E8E3DB] rounded-2xl p-6 sm:p-8 min-h-[460px] flex flex-col justify-between">
              {error && (
                <div className="mb-4 p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                  {error}
                </div>
              )}

              {turns.length === 0 ? (
                <div className="my-auto py-12 text-center max-w-md mx-auto space-y-4">
                  <p className="font-serif italic text-lg text-[#9A4A1F]">
                    “어서 오십시오. 오늘 선반에는 어떤 술들이 놓여 있나요?”
                  </p>
                  <p className="text-sm text-[#57534E] leading-relaxed">
                    좌측에서 오늘 밤의 기분과 선호 도수를 선택한 뒤 조주를 의뢰해 보세요. IBA 공식 102개 규격과 당도·산도 보정 엔진을 바탕으로 맞춤 4단계 처방을 내려드립니다.
                  </p>
                  <div className="pt-2 text-xs text-[#78716C]">
                    현재 선택된 재료: {inventoryNames.length > 0 ? inventoryNames.slice(0, 6).join(', ') : '없음'}
                    {inventoryNames.length > 6 ? ` 외 ${inventoryNames.length - 6}종` : ''}
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex items-center justify-between pb-4 border-b border-[#E8E3DB]">
                    <div>
                      <span className="text-xs font-medium text-[#9A4A1F]">마스터 바텐더 조주 처방전</span>
                      <p className="text-xs text-[#78716C] mt-0.5">
                        보유 재료 {inventoryNames.length}종 기준 · {abvPreference}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleSaveCurrent}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#D6CFC5] bg-white text-[#1C1917] hover:border-[#9A4A1F] transition-colors whitespace-nowrap shrink-0"
                    >
                      <BookmarkCheck className="w-3.5 h-3.5 text-[#9A4A1F]" />
                      {savedNotice ? '계정에 저장됨' : isLoggedIn ? '상담 노트 저장' : '로그인 후 저장'}
                    </button>
                  </div>

                  <div className="space-y-6">
                    {turns.map((turn, idx) => (
                      <div
                        key={idx}
                        className={
                          turn.role === 'user'
                            ? 'p-4 rounded-xl bg-white border border-[#E8E3DB] text-sm text-[#1C1917]'
                            : 'space-y-1'
                        }
                      >
                        {turn.role === 'user' ? (
                          <div>
                            <span className="text-[11px] font-medium text-[#78716C] block mb-1">
                              추가 질문
                            </span>
                            {turn.text}
                          </div>
                        ) : (
                          renderFormattedLines(turn.text)
                        )}
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleFollowUp} className="pt-4 border-t border-[#E8E3DB] flex gap-2">
                    <input
                      type="text"
                      value={followUp}
                      onChange={(e) => setFollowUp(e.target.value)}
                      placeholder="예: 위스키 사워에 달걀 흰자가 없을 때는 어떻게 흔들까요?"
                      className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-[#E8E3DB] rounded-lg text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#9A4A1F]"
                    />
                    <button
                      type="submit"
                      disabled={loading || !followUp.trim()}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium rounded-lg bg-[#1C1917] text-white hover:bg-[#9A4A1F] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                    >
                      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      추가 문의
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
