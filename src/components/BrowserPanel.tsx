import React, { useState, useMemo } from 'react';
import { Search, Star, Plus, FolderOpen, Sparkles, Sliders, Disc3, Music } from 'lucide-react';
import type { BrowserCategory, BrowserItem } from '../types/daw';
import { STARTER_LIBRARY_ITEMS } from '../data/starterProject';

interface BrowserPanelProps {
  onAddItem: (item: BrowserItem) => void;
  onImportProjectClick: () => void;
}

const CATEGORIES: { id: BrowserCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'instruments', label: 'Inst' },
  { id: 'effects', label: 'FX' },
  { id: 'samples', label: 'Samples' },
  { id: 'patterns', label: 'Patterns' },
  { id: 'projects', label: 'Projects' },
];

export const BrowserPanel: React.FC<BrowserPanelProps> = ({
  onAddItem,
  onImportProjectClick,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<BrowserCategory>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(['lib-inst-logdrum', 'lib-fx-vocal-tune']);

  const toggleFavorite = (id: string) => {
    setFavoriteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STARTER_LIBRARY_ITEMS.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (favoritesOnly && !favoriteIds.includes(item.id)) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [query, category, favoritesOnly, favoriteIds]);

  const getCategoryIcon = (cat: BrowserItem['category']) => {
    switch (cat) {
      case 'instruments':
        return <Music className="w-3.5 h-3.5 text-violet-400" aria-hidden="true" />;
      case 'effects':
        return <Sliders className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />;
      case 'samples':
        return <Disc3 className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />;
      case 'patterns':
        return <Sparkles className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />;
      case 'projects':
        return <FolderOpen className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />;
    }
  };

  return (
    <aside
      aria-label="Sound and Plugin Browser"
      className="h-full flex flex-col bg-[#13131A] border-r border-[#242430] min-w-0"
    >
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-[#22222E]">
        <h2 className="font-display text-xs font-semibold tracking-wide text-[#E6E6F0]">
          Library Browser
        </h2>
        <button
          type="button"
          onClick={() => setFavoritesOnly(!favoritesOnly)}
          aria-pressed={favoritesOnly}
          aria-label="Filter favorites"
          className={`p-1.5 rounded transition-colors ${
            favoritesOnly
              ? 'bg-amber-500/20 text-amber-300'
              : 'text-[#84849C] hover:text-white hover:bg-[#1E1E28]'
          }`}
        >
          <Star className={`w-3.5 h-3.5 ${favoritesOnly ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Search */}
      <div className="p-2.5 border-b border-[#1E1E28] space-y-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#74748C] absolute left-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search browser library"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search instruments, FX..."
            className="w-full bg-[#0E0E12] border border-[#272734] rounded-md pl-8 pr-2.5 py-1.5 text-xs text-[#F0F0F6] placeholder-[#68687E] focus:outline-none focus:border-violet-500"
          />
        </div>

        {/* Category Segmented Tabs */}
        <div className="flex flex-wrap items-center gap-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                category === cat.id
                  ? 'bg-violet-600 text-white'
                  : 'bg-[#1A1A24] text-[#9898B0] hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Items */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {filteredItems.length === 0 ? (
          <div className="py-8 px-3 text-center">
            <p className="text-xs text-[#8A8AA2]">No library items match your filter.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('all');
                setFavoritesOnly(false);
              }}
              className="mt-2 text-xs text-violet-400 hover:text-violet-300 underline"
            >
              Reset filters
            </button>
          </div>
        ) : (
          filteredItems.map((item) => {
            const isFav = favoriteIds.includes(item.id);
            const statusText =
              item.implementationStatus === 'available-m1'
                ? 'Ready in M1'
                : item.implementationStatus === 'prototype-m2'
                  ? 'DSP in M2'
                  : 'Planned Future';

            return (
              <div
                key={item.id}
                className="group rounded-md border border-transparent hover:border-[#2C2C3A] hover:bg-[#191922] p-2 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <span className="mt-0.5 shrink-0">{getCategoryIcon(item.category)}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#ECECF4] truncate">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-[#82829A] truncate">
                        {item.subtitle}
                      </div>
                      <div className="text-[10px] text-[#6E6E84] mt-0.5 truncate">
                        {item.tags.join(' · ')} · {statusText}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      aria-label={`Favorite ${item.name}`}
                      onClick={() => toggleFavorite(item.id)}
                      className={`p-1 rounded transition-colors ${
                        isFav
                          ? 'text-amber-400'
                          : 'text-[#6A6A80] opacity-70 group-hover:opacity-100 hover:text-white'
                      }`}
                    >
                      <Star className={`w-3 h-3 ${isFav ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Add ${item.name} to project`}
                      onClick={() => onAddItem(item)}
                      className="px-2 py-1 rounded bg-[#222230] hover:bg-violet-600 text-[#E0E0EE] hover:text-white text-[11px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{item.category === 'projects' ? 'Load' : 'Add'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer Action */}
      <div className="p-2.5 border-t border-[#22222E]">
        <button
          type="button"
          onClick={onImportProjectClick}
          className="w-full py-1.5 px-3 rounded bg-[#1A1A24] hover:bg-[#242432] border border-[#2B2B3A] text-xs text-[#D6D6E6] flex items-center justify-center gap-1.5 transition-colors"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          <span>Import Project JSON</span>
        </button>
      </div>
    </aside>
  );
};
