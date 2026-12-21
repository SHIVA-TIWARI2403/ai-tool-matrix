import React from 'react';
import {
  Sparkles,
  Scale,
  PlusCircle,
  Search,
  LogIn,
  LogOut,
  ShieldCheck,
  Heart,
} from 'lucide-react';
import { signOutUser } from '../lib/supabase';

export default function Header({
  onSelectCategory,
  compareCount,
  onOpenCompare,
  onOpenSubmitModal,
  onOpenAuthModal,
  onOpenAdminModal,
  user,
  searchQuery,
  setSearchQuery,
  favoritesCount = 0,
  isFavoritesActive = false,
  onSelectFavorites,
}) {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/85 backdrop-blur-md transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-2 sm:gap-4">
          {/* Logo & Brand */}
          <div
            className="flex items-center gap-2.5 sm:gap-3 cursor-pointer shrink-0"
            onClick={() => onSelectCategory('all')}
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-tr from-orange-500 via-amber-500 to-orange-400 flex items-center justify-center shadow-lg shadow-orange-500/25 ring-1 ring-white/50">
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg sm:text-xl tracking-tight text-slate-900">
                  Tool
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-600 to-amber-500">
                    Matrix
                  </span>
                </span>
                <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-bold bg-orange-50 text-orange-600 border border-orange-200 rounded-full">
                  AI Directory
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">
                Side-by-side specs & pricing
              </p>
            </div>
          </div>

          {/* Desktop Search in Header */}
          <div className="flex-1 max-w-md hidden md:block">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search tools (e.g. Runway, FLUX, Claude, NotebookLM)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-8 py-2 text-sm bg-white/90 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 shadow-sm transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Clear search"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Compare Trigger Button */}
            <button
              onClick={onOpenCompare}
              className={`relative flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                compareCount > 0
                  ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/25 hover:brightness-105 active:scale-95'
                  : 'bg-white text-slate-700 border border-slate-200/90 hover:border-orange-400 hover:text-orange-600 shadow-sm'
              }`}
              title="Open Compare Matrix"
            >
              <Scale
                className={`w-4 h-4 ${compareCount > 0 ? 'text-white' : 'text-orange-500'}`}
              />
              <span className="hidden sm:inline">Compare</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-xs font-bold ${
                  compareCount > 0
                    ? 'bg-white text-orange-600'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {compareCount}
              </span>
            </button>

            {/* My Favorites Button (Visible when signed in or when local bookmarks exist) */}
            {(user || favoritesCount > 0) && (
              <button
                onClick={onSelectFavorites}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-sm cursor-pointer border ${
                  isFavoritesActive
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 border-orange-400 text-white shadow-orange-500/25'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-rose-400 hover:text-rose-600'
                }`}
                title="View your saved tools"
              >
                <Heart
                  className={`w-4 h-4 ${
                    isFavoritesActive
                      ? 'fill-white text-white'
                      : favoritesCount > 0
                        ? 'fill-rose-500 text-rose-500'
                        : 'text-slate-400'
                  }`}
                />
                <span className="hidden md:inline">Saved</span>
                {favoritesCount > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-xs font-bold border ${
                      isFavoritesActive
                        ? 'bg-white/20 text-white border-white/30'
                        : 'bg-rose-50 text-rose-600 border-rose-200'
                    }`}
                  >
                    {favoritesCount}
                  </span>
                )}
              </button>
            )}

            {/* Submit Tool (Now visible on mobile & desktop!) */}
            <button
              onClick={onOpenSubmitModal}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-white border border-slate-200 text-slate-700 hover:border-orange-400 hover:text-orange-600 shadow-sm transition-all cursor-pointer"
              title="Submit an AI Tool"
            >
              <PlusCircle className="w-4 h-4 text-orange-500" />
              <span className="hidden sm:inline lg:hidden">Submit</span>
              <span className="hidden lg:inline">Submit Tool</span>
            </button>

            {/* Admin Dashboard Trigger */}
            <button
              onClick={onOpenAdminModal}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-bold bg-orange-50 text-orange-600 border border-orange-200 hover:bg-orange-100/80 shadow-sm transition-all cursor-pointer"
              title="Open Admin & Database View"
            >
              <ShieldCheck className="w-4 h-4 text-orange-600" />
              <span className="hidden md:inline">Admin DB</span>
            </button>

            {/* User Auth Profile / Login Button */}
            {user ? (
              <div className="flex items-center gap-1.5 sm:gap-2 bg-white border border-slate-200 px-2 sm:px-2.5 py-1.5 rounded-xl shadow-sm">
                <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-gradient-to-tr from-orange-500 to-amber-500 text-white flex items-center justify-center font-bold text-xs uppercase shadow-sm">
                  {user.email?.charAt(0) || 'U'}
                </div>
                <div className="hidden xl:block text-left text-xs">
                  <span className="block font-semibold text-slate-800 truncate max-w-[120px]">
                    {user.email}
                  </span>
                </div>
                <button
                  onClick={signOutUser}
                  className="text-slate-400 hover:text-rose-500 p-1 cursor-pointer transition-colors"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={onOpenAuthModal}
                className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-gradient-to-r from-orange-500 to-amber-500 hover:brightness-105 active:scale-95 text-white transition-all shadow-md shadow-orange-500/20 cursor-pointer"
                title="Sign In"
              >
                <LogIn className="w-4 h-4" />
                <span className="hidden sm:inline">Sign In</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Search Bar (< 768px) */}
        <div className="md:hidden pb-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search AI tools (Runway, FLUX, Claude, NotebookLM)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-8 py-2 text-xs sm:text-sm bg-white/95 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 shadow-xs transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Clear mobile search"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
