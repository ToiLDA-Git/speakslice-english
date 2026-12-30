import { useState, useEffect } from 'react';
import {
  Flame,
  Sparkles,
  Radio,
  Bookmark,
  RotateCcw,
  Cloud,
  CloudUpload,
  CloudDownload,
  LogOut,
  Volume2,
} from 'lucide-react';
import { useAppState } from '../state/AppState';
import { SCENES } from '../data/scenes';
import { listEnglishVoices, speakText, type VoiceOption } from '../lib/speech';
import {
  loadCloudSession,
  saveCloudSession,
  cloudRegister,
  cloudLogin,
  cloudLogout,
  cloudPushState,
  cloudPullState,
  type CloudSession,
} from '../lib/cloudSync';

export function ProfilePage() {
  const { state, updateSettings, importState, resetAll } = useAppState();
  const vi = state.settings.uiLang === 'vi';

  const [session, setSession] = useState<CloudSession | null>(loadCloudSession);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [voices, setVoices] = useState<VoiceOption[]>([]);

  useEffect(() => {
    const refresh = () => setVoices(listEnglishVoices(state.settings.accent));
    refresh();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener('voiceschanged', refresh);
      return () => window.speechSynthesis.removeEventListener('voiceschanged', refresh);
    }
  }, [state.settings.accent]);

  const stats = [
    { label: vi ? 'Chuỗi ngày' : 'Streak', value: `${state.streak} ${vi ? 'ngày' : 'days'}`, icon: Flame, tone: 'text-[#FB7185] bg-rose-500/15' },
    { label: vi ? 'Tổng điểm XP' : 'Total XP', value: `${state.xp}`, icon: Sparkles, tone: 'text-[#FBBF24] bg-amber-500/15' },
    { label: vi ? 'Tập đã xong' : 'Episodes done', value: `${state.completedScenes.length}/${SCENES.length}`, icon: Radio, tone: 'text-[#FF8B70] bg-[#FF5C38]/15' },
    { label: vi ? 'Cụm đã lưu' : 'Saved phrases', value: `${state.savedPhraseIds.length}`, icon: Bookmark, tone: 'text-[#34D399] bg-emerald-500/15' },
  ];

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSyncError(null);
    setSyncMessage(null);
    setSyncBusy(true);
    try {
      const s =
        authMode === 'register'
          ? await cloudRegister(username.trim(), password)
          : await cloudLogin(username.trim(), password);
      setSession(s);
      setPassword('');
      setSyncMessage(
        vi
          ? `Đã kết nối tài khoản @${s.username}. Bấm "Lưu lên Cloud" hoặc "Tải về máy".`
          : `Signed in as @${s.username}. Tap Push or Pull to sync.`
      );
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Connection failed.');
    } finally {
      setSyncBusy(false);
    }
  };

  const handlePush = async () => {
    if (!session) return;
    setSyncBusy(true);
    setSyncError(null);
    setSyncMessage(null);
    try {
      const updatedAt = await cloudPushState(session.token, state);
      const next = { ...session, lastSyncedAt: updatedAt };
      setSession(next);
      saveCloudSession(next);
      setSyncMessage(vi ? 'Đã lưu toàn bộ từ vựng & tiến độ lên Cloudflare D1.' : 'Saved progress to Cloudflare D1.');
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Push failed.');
    } finally {
      setSyncBusy(false);
    }
  };

  const handlePull = async () => {
    if (!session) return;
    setSyncBusy(true);
    setSyncError(null);
    setSyncMessage(null);
    try {
      const res = await cloudPullState(session.token);
      if (!res.state) {
        setSyncMessage(vi ? 'Tài khoản chưa có bản lưu trên Cloud.' : 'No cloud backup found yet.');
        return;
      }
      importState(res.state);
      const next = { ...session, lastSyncedAt: res.updatedAt ?? Date.now() };
      setSession(next);
      saveCloudSession(next);
      setSyncMessage(vi ? 'Đã tải tiến độ & thẻ nhớ mới nhất về máy này.' : 'Synced latest progress to this device.');
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Pull failed.');
    } finally {
      setSyncBusy(false);
    }
  };

  const handleLogout = async () => {
    await cloudLogout(session?.token);
    setSession(null);
    setSyncMessage(null);
    setSyncError(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white">
          {vi ? 'Cài đặt Studio' : 'Studio Settings'}
        </h1>
        <p className="text-sm text-[#A1A9B8] mt-1">
          {vi
            ? 'Lưu tức thì trên máy, kèm đồng bộ đa thiết bị miễn phí qua Cloudflare D1.'
            : 'Local-first storage with optional free Cloudflare D1 multi-device sync.'}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="rounded-2xl bg-[#171A21] border border-[var(--border-hairline)] p-4 space-y-2">
              <div className={`w-9 h-9 rounded-full flex items-center justify-center ${s.tone}`}>
                <Icon className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="tabular-nums text-xl font-extrabold text-white">{s.value}</div>
              <div className="text-xs text-[#A1A9B8]">{s.label}</div>
            </div>
          );
        })}
      </div>

      {/* Cloud Sync (Cloudflare D1) */}
      <section className="rounded-3xl bg-[#171A21] border border-[var(--border-hairline)] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#FF5C38]/15 text-[#FF5C38] flex items-center justify-center shrink-0">
              <Cloud className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {vi ? 'Đồng bộ Cloud (Điện thoại ↔ Laptop)' : 'Cloud Sync (Phone ↔ Laptop)'}
              </h2>
              <p className="text-xs text-[#A1A9B8]">
                {session
                  ? `@${session.username}${session.lastSyncedAt ? ` · ${new Date(session.lastSyncedAt).toLocaleString()}` : ''}`
                  : vi
                    ? 'Tạo tài khoản riêng để đồng bộ từ vựng, SRS và XP qua Cloudflare D1.'
                    : 'Create an account to sync saved phrases, SRS, and XP via Cloudflare D1.'}
              </p>
            </div>
          </div>
          {session && (
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-9 px-3 rounded-full border border-[var(--border-hairline)] text-xs font-semibold text-[#A1A9B8] hover:text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{vi ? 'Đăng xuất' : 'Sign out'}</span>
            </button>
          )}
        </div>

        {session ? (
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              disabled={syncBusy}
              onClick={handlePush}
              className="flex-1 min-h-11 px-5 rounded-full bg-[#FF5C38] text-[#0F1115] font-extrabold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#FF7152] disabled:opacity-50 cursor-pointer"
            >
              <CloudUpload className="w-4 h-4" aria-hidden="true" />
              {vi ? 'Lưu lên Cloud' : 'Push to Cloud'}
            </button>
            <button
              type="button"
              disabled={syncBusy}
              onClick={handlePull}
              className="flex-1 min-h-11 px-5 rounded-full bg-white/10 text-white font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-white/20 disabled:opacity-50 cursor-pointer"
            >
              <CloudDownload className="w-4 h-4" aria-hidden="true" />
              {vi ? 'Tải về máy này' : 'Pull to Device'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleAuthSubmit} className="space-y-3">
            <div className="inline-flex rounded-full bg-[#12151B] border border-[var(--border-hairline)] p-0.5">
              <button
                type="button"
                onClick={() => setAuthMode('register')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                  authMode === 'register' ? 'bg-white text-[#0F1115]' : 'text-[#A1A9B8]'
                }`}
              >
                {vi ? 'Tạo tài khoản' : 'Sign up'}
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                  authMode === 'login' ? 'bg-white text-[#0F1115]' : 'text-[#A1A9B8]'
                }`}
              >
                {vi ? 'Đăng nhập' : 'Sign in'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                name="username"
                autoComplete="username"
                spellCheck={false}
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={vi ? 'Tên đăng nhập…' : 'Username…'}
                className="min-h-11 px-4 rounded-full bg-[#0F1115] border border-[var(--border-hairline)] text-white placeholder:text-[#7C8596] text-base sm:text-sm"
              />
              <input
                type="password"
                name="password"
                autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={vi ? 'Mật khẩu (tối thiểu 6 ký tự)…' : 'Password (min 6 chars)…'}
                className="min-h-11 px-4 rounded-full bg-[#0F1115] border border-[var(--border-hairline)] text-white placeholder:text-[#7C8596] text-base sm:text-sm"
              />
              <button
                type="submit"
                disabled={syncBusy}
                className="min-h-11 px-5 rounded-full bg-[#FF5C38] text-[#0F1115] font-extrabold text-sm hover:bg-[#FF7152] disabled:opacity-50 cursor-pointer"
              >
                {syncBusy
                  ? vi
                    ? 'Đang xử lý…'
                    : 'Working…'
                  : authMode === 'register'
                    ? vi
                      ? 'Tạo & Kết nối'
                      : 'Create & Connect'
                    : vi
                      ? 'Đăng nhập'
                      : 'Sign in'}
              </button>
            </div>
          </form>
        )}

        {syncMessage && (
          <div aria-live="polite" className="text-xs text-[#6EE7B7] bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-3.5 py-2.5">
            {syncMessage}
          </div>
        )}
        {syncError && (
          <div aria-live="polite" className="text-xs text-[#FDA4AF] bg-rose-500/10 border border-rose-500/25 rounded-xl px-3.5 py-2.5">
            {syncError}
          </div>
        )}
      </section>

      {/* Natural Voice Studio Card */}
      <section className="rounded-3xl bg-[#171A21] border border-[var(--border-hairline)] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#FBBF24]/15 text-[#FBBF24] flex items-center justify-center shrink-0">
              <Volume2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {vi ? 'Giọng đọc tự nhiên (Studio Voice)' : 'Natural Voice Studio'}
              </h2>
              <p className="text-xs text-[#A1A9B8]">
                {vi
                  ? 'Ưu tiên giọng Neural/Enhanced trên máy, hoặc dùng OpenAI TTS như host podcast thật.'
                  : 'Auto-picks Neural/Enhanced device voices, or use OpenAI TTS for human-like audio.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              speakText("Hey, could I grab a medium iced oat latte?", {
                accent: state.settings.accent,
                rate: state.settings.speechRate,
              })
            }
            className="min-h-9 px-3.5 rounded-full bg-white/10 hover:bg-[#FF5C38] hover:text-[#0F1115] text-white text-xs font-bold cursor-pointer transition-colors shrink-0"
          >
            {vi ? 'Nghe thử' : 'Test'}
          </button>
        </div>

        <div className="space-y-2">
          <label htmlFor="voice-select" className="text-xs font-semibold text-[#A1A9B8] block">
            {vi ? 'Giọng đọc thiết bị (đã lọc giọng tự nhiên nhất lên đầu)' : 'Device voice (ranked most natural first)'}
          </label>
          <select
            id="voice-select"
            value={state.settings.preferredVoiceName ?? ''}
            onChange={(e) => updateSettings({ preferredVoiceName: e.target.value || undefined })}
            className="w-full min-h-11 px-4 rounded-full bg-[#0F1115] border border-[var(--border-hairline)] text-white text-sm"
          >
            <option value="">
              {vi ? 'Tự động chọn giọng tự nhiên nhất' : 'Auto-pick best natural voice'}
            </option>
            {voices.map((v) => (
              <option key={v.name} value={v.name}>
                {v.isNatural ? '★ ' : ''}{v.name} ({v.lang})
              </option>
            ))}
          </select>
        </div>

        <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2.5">
          <div className="text-xs font-semibold text-[#A1A9B8]">
            {vi
              ? 'Tuỳ chọn nâng cao: OpenAI TTS API Key (chỉ lưu trên máy này, KHÔNG gửi lên Cloud D1)'
              : 'Optional: OpenAI TTS API Key (stored locally only — never uploaded to D1)'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={state.settings.openAiApiKey ?? ''}
              onChange={(e) => updateSettings({ openAiApiKey: e.target.value })}
              placeholder="sk-…"
              aria-label="OpenAI API key for natural TTS"
              className="sm:col-span-2 min-h-11 px-4 rounded-full bg-[#0F1115] border border-[var(--border-hairline)] text-white placeholder:text-[#7C8596] text-base sm:text-sm"
            />
            <select
              aria-label="OpenAI voice style"
              value={state.settings.openAiVoice ?? 'coral'}
              onChange={(e) =>
                updateSettings({
                  openAiVoice: e.target.value as 'coral' | 'alloy' | 'nova' | 'sage' | 'echo' | 'ash',
                })
              }
              className="min-h-11 px-4 rounded-full bg-[#0F1115] border border-[var(--border-hairline)] text-white text-sm"
            >
              <option value="coral">Coral (Warm)</option>
              <option value="nova">Nova (Bright)</option>
              <option value="sage">Sage (Calm)</option>
              <option value="alloy">Alloy (Balanced)</option>
              <option value="echo">Echo (Male)</option>
              <option value="ash">Ash (Studio)</option>
            </select>
          </div>
        </div>
      </section>

      <section className="rounded-3xl bg-[#171A21] border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-bold text-white">
              {vi ? 'Giọng đọc ưu tiên' : 'Preferred accent'}
            </div>
            <div className="text-xs text-[#A1A9B8]">
              {vi ? 'Áp dụng cho nghe mẫu và nhận diện giọng nói.' : 'Used for audio playback and speech recognition.'}
            </div>
          </div>
          <div className="flex gap-1.5">
            {(['en-US', 'en-GB'] as const).map((acc) => (
              <button
                key={acc}
                type="button"
                onClick={() => updateSettings({ accent: acc })}
                className={`min-h-9 px-3.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  state.settings.accent === acc
                    ? 'bg-[#FF5C38] text-[#0F1115]'
                    : 'bg-white/10 text-[#A1A9B8] hover:text-white'
                }`}
              >
                {acc === 'en-US' ? 'US' : 'UK'}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-bold text-white">
              {vi ? 'Mục tiêu XP mỗi ngày' : 'Daily XP goal'}
            </div>
            <div className="text-xs text-[#A1A9B8]">
              {vi ? 'Khoảng 1–2 tập hội thoại ngắn mỗi ngày.' : 'About 1–2 short episodes per day.'}
            </div>
          </div>
          <div className="flex gap-1.5">
            {[40, 60, 100].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => updateSettings({ dailyGoalXp: g })}
                className={`tabular-nums min-h-9 px-3.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  state.settings.dailyGoalXp === g
                    ? 'bg-[#FF5C38] text-[#0F1115]'
                    : 'bg-white/10 text-[#A1A9B8] hover:text-white'
                }`}
              >
                {g}&nbsp;XP
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-bold text-white">
              {vi ? 'Hiện phiên âm IPA' : 'Show IPA transcriptions'}
            </div>
            <div className="text-xs text-[#A1A9B8]">
              {vi ? 'Luyện nghe đúng âm thay vì đoán theo mặt chữ.' : 'Train real sounds instead of guessing from spelling.'}
            </div>
          </div>
          <button
            type="button"
            aria-pressed={state.settings.showIpa}
            onClick={() => updateSettings({ showIpa: !state.settings.showIpa })}
            className={`min-h-9 px-4 rounded-full text-xs font-bold cursor-pointer transition-colors ${
              state.settings.showIpa ? 'bg-[#34D399] text-[#0F1115]' : 'bg-white/10 text-[#A1A9B8]'
            }`}
          >
            {state.settings.showIpa ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-bold text-white">
              {vi ? 'Ngôn ngữ giao diện' : 'Interface language'}
            </div>
            <div className="text-xs text-[#A1A9B8]">
              {vi ? 'Song ngữ Việt / Anh tức thì.' : 'Instant Vietnamese / English toggle.'}
            </div>
          </div>
          <div className="flex gap-1.5">
            {(['vi', 'en'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => updateSettings({ uiLang: lang })}
                className={`min-h-9 px-3.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  state.settings.uiLang === lang
                    ? 'bg-[#FF5C38] text-[#0F1115]'
                    : 'bg-white/10 text-[#A1A9B8] hover:text-white'
                }`}
              >
                {lang.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            if (window.confirm(vi ? 'Đặt lại toàn bộ tiến độ học tập?' : 'Reset all learning progress?')) {
              resetAll();
            }
          }}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#FB7185] hover:text-rose-300 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          {vi ? 'Đặt lại tiến độ' : 'Reset progress'}
        </button>
      </div>
    </div>
  );
}
