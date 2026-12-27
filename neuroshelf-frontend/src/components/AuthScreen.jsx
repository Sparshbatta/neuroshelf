import React, { useState } from 'react';
import {
  BookOpen,
  Lock,
  Mail,
  User,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  Sun,
  Moon,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';

export default function AuthScreen({ darkMode, onToggleDarkMode }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState('');

  const isLoading = useAuthStore((s) => s.isLoading);
  const authError = useAuthStore((s) => s.authError);
  const login = useAuthStore((s) => s.login);
  const register = useAuthStore((s) => s.register);
  const clearError = useAuthStore((s) => s.clearError);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setNotice('');
    clearError();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setNotice('');
    clearError();

    if (!username.trim() || !password) return;
    if (mode === 'register' && !email.trim()) return;

    if (mode === 'login') {
      await login({ username: username.trim(), password });
    } else {
      const result = await register({
        username: username.trim(),
        email: email.trim(),
        password,
      });

      if (result.ok && !result.autoLoggedIn) {
        setNotice('Account created! Please sign in with your new credentials.');
        setMode('login');
      }
    }
  };

  return (
    <div className="min-h-screen w-screen flex flex-col bg-[#FAF9F6] dark:bg-[#171615] text-[#1F1E1C] dark:text-[#ECEAE4] relative overflow-hidden">
      {/* Subtle top-right theme toggle */}
      <div className="absolute top-5 right-5 z-10">
        <button
          type="button"
          onClick={onToggleDarkMode}
          title={darkMode ? 'Switch to Warm Light theme' : 'Switch to Charcoal Dark theme'}
          className="p-2 rounded-xl bg-[#F4F2EC] dark:bg-[#1F1E1C] border border-[#DCD6C8] dark:border-[#34312D] text-[#6B665E] dark:text-[#9C968C] hover:border-[#D97757]/60 transition-colors cursor-pointer"
        >
          {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md space-y-6">
          {/* Brand Header */}
          <div className="text-center space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-[#D97757] text-white flex items-center justify-center mx-auto shadow-sm">
              <BookOpen className="w-6 h-6" />
            </div>
            <div className="flex items-center justify-center gap-2">
              <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#1F1E1C] dark:text-[#F4F2EC]">
                NeuroShelf
              </h1>
              <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#D97757]/15 text-[#B44D2D] dark:text-[#F0987B]">
                KB
              </span>
            </div>
            <p className="text-sm text-[#6B665E] dark:text-[#9C968C] max-w-sm mx-auto">
              Sign in to access your indexed knowledge base, RAG chat, and semantic search.
            </p>
          </div>

          {/* Auth Card */}
          <div className="rounded-2xl bg-[#F4F2EC] dark:bg-[#1F1E1C] border border-[#DCD6C8] dark:border-[#34312D] shadow-lg overflow-hidden">
            {/* Mode Toggle */}
            <div className="p-1.5 bg-[#EAE6DC]/70 dark:bg-[#171615]/70 border-b border-[#E4DFD3] dark:border-[#2E2C29] grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  mode === 'login'
                    ? 'bg-[#FAF9F6] dark:bg-[#2A2825] text-[#1F1E1C] dark:text-[#F4F2EC] shadow-2xs'
                    : 'text-[#6B665E] dark:text-[#9C968C] hover:text-[#1F1E1C] dark:hover:text-[#ECEAE4]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`py-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  mode === 'register'
                    ? 'bg-[#FAF9F6] dark:bg-[#2A2825] text-[#1F1E1C] dark:text-[#F4F2EC] shadow-2xs'
                    : 'text-[#6B665E] dark:text-[#9C968C] hover:text-[#1F1E1C] dark:hover:text-[#ECEAE4]'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {authError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              {notice && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs flex items-start gap-2">
                  <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{notice}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-username"
                  className="block text-xs font-medium text-[#3F3B35] dark:text-[#D5D0C5]"
                >
                  Username
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8A847A]" />
                  <input
                    id="auth-username"
                    type="text"
                    required
                    autoFocus
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter your username"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#171615] border border-[#DCD6C8] dark:border-[#34312D] text-[#1F1E1C] dark:text-[#ECEAE4] placeholder-[#8A847A] focus:outline-none focus:border-[#D97757]"
                  />
                </div>
              </div>

              {mode === 'register' && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-medium text-[#3F3B35] dark:text-[#D5D0C5]"
                  >
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8A847A]" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#171615] border border-[#DCD6C8] dark:border-[#34312D] text-[#1F1E1C] dark:text-[#ECEAE4] placeholder-[#8A847A] focus:outline-none focus:border-[#D97757]"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-[#3F3B35] dark:text-[#D5D0C5]"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8A847A]" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#171615] border border-[#DCD6C8] dark:border-[#34312D] text-[#1F1E1C] dark:text-[#ECEAE4] placeholder-[#8A847A] focus:outline-none focus:border-[#D97757]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8A847A] hover:text-[#3F3B35] dark:hover:text-[#ECEAE4] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={
                  isLoading ||
                  !username.trim() ||
                  !password ||
                  (mode === 'register' && !email.trim())
                }
                className="w-full mt-2 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#D97757] hover:bg-[#C26142] text-white text-sm font-medium transition-colors shadow-xs disabled:opacity-45 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{mode === 'login' ? 'Signing in...' : 'Creating account...'}</span>
                  </>
                ) : (
                  <>
                    <span>{mode === 'login' ? 'Sign In' : 'Create Account & Sign In'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          <p className="text-center text-[11px] font-mono text-[#8A847A]">
            Protected by JWT · Spring Boot :8090
          </p>
        </div>
      </div>
    </div>
  );
}
