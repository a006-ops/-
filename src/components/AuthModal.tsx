import React, { useState } from 'react';
import { Loader2, LogOut, X } from 'lucide-react';
import { BarState, UserProfile } from '../types/cocktail';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile | null;
  currentIngredients: string[];
  onAuthSuccess: (user: UserProfile, barState: BarState) => void;
  onLogout: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  user,
  currentIngredients,
  onAuthSuccess,
  onLogout,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        mode === 'login'
          ? { email, password }
          : { email, password, nickname, initialIngredients: currentIngredients };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as {
        user?: UserProfile;
        barState?: BarState;
        error?: string;
      };

      if (!res.ok || !data.user || !data.barState) {
        throw new Error(data.error || '인증 처리 중 문제가 발생했습니다.');
      }

      onAuthSuccess(data.user, data.barState);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '요청에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1C1917]/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-white border border-[#E8E3DB] rounded-2xl max-w-md w-full p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-[#E8E3DB]">
          <h2 className="text-lg font-semibold text-[#1C1917]">
            {user ? '내 홈 바 계정' : mode === 'login' ? '오늘 뭐 마심? 로그인' : '홈 바 멤버십 가입'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 rounded-lg text-[#78716C] hover:text-[#1C1917] hover:bg-[#FAF8F5]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {user ? (
          <div className="pt-5 space-y-5">
            <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E8E3DB]">
              <p className="text-xs text-[#78716C]">로그인된 손님</p>
              <p className="text-base font-semibold text-[#1C1917] mt-1">{user.nickname} 님</p>
              <p className="text-xs text-[#57534E] mt-0.5">{user.email}</p>
            </div>
            <p className="text-xs text-[#57534E] leading-relaxed">
              체크하신 홈 바 재료({currentIngredients.length}종), 즐겨찾기 레시피, 바텐더 상담 노트가 계정에 안전하게 동기화되고 있습니다.
            </p>
            <button
              type="button"
              onClick={() => {
                onLogout();
                onClose();
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-[#D6CFC5] text-[#1C1917] hover:border-red-400 hover:text-red-700 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              로그아웃
            </button>
          </div>
        ) : (
          <div className="pt-5 space-y-5">
            <div className="flex p-1 bg-[#EFECE6] rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${
                  mode === 'login' ? 'bg-white text-[#1C1917] shadow-xs' : 'text-[#57534E]'
                }`}
              >
                로그인
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${
                  mode === 'register' ? 'bg-white text-[#1C1917] shadow-xs' : 'text-[#57534E]'
                }`}
              >
                회원가입
              </button>
            </div>

            <p className="text-xs text-[#57534E] leading-relaxed">
              로그인하시면 내 홈 바 보유 재료, 즐겨찾는 IBA 레시피, 마스터 바텐더 상담 기록을 언제든 다시 불러올 수 있습니다.
            </p>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-nickname" className="block text-xs font-medium text-[#1C1917] mb-1">
                    바텐더가 부를 닉네임
                  </label>
                  <input
                    id="auth-nickname"
                    type="text"
                    required
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="예: 성수동 홈바"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E3DB] rounded-lg focus:outline-none focus:border-[#9A4A1F]"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-[#1C1917] mb-1">
                  이메일
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E3DB] rounded-lg focus:outline-none focus:border-[#9A4A1F]"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-medium text-[#1C1917] mb-1">
                  비밀번호 (6자 이상)
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E3DB] rounded-lg focus:outline-none focus:border-[#9A4A1F]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-medium rounded-lg bg-[#1C1917] text-white hover:bg-[#9A4A1F] disabled:opacity-60 transition-colors"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {mode === 'login' ? '로그인하기' : '가입하고 내 선반 저장하기'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
