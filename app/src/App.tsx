import { useState, useEffect, useRef, useCallback } from 'react';
import type { Quote } from './data/quotes';
import { quotes } from './data/quotes';
import './App.css';

type Category = 'all' | 'existentialism' | 'ethics' | 'logic' | 'metaphysics' | 'epistemology' | 'political' | 'aesthetics';

const CATEGORY_LABELS: Record<Category, string> = {
  all: 'すべて',
  existentialism: '実存主義',
  ethics: '倫理学',
  logic: '論理学',
  metaphysics: '形而上学',
  epistemology: '認識論',
  political: '政治哲学',
  aesthetics: '美学',
};

function App() {
  const [displayedQuotes, setDisplayedQuotes] = useState<Quote[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<Category>('all');
  const [favorites, setFavorites] = useState<number[]>([]);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // ローカルストレージからお気に入りを読み込む
  useEffect(() => {
    const savedFavorites = localStorage.getItem('philosophy-favorites');
    if (savedFavorites) {
      setFavorites(JSON.parse(savedFavorites));
    }
  }, []);

  // お気に入りをローカルストレージに保存
  useEffect(() => {
    localStorage.setItem('philosophy-favorites', JSON.stringify(favorites));
  }, [favorites]);

  // フィルタリングされた名言を取得
  const getFilteredQuotes = useCallback(() => {
    let filtered = quotes;

    // カテゴリフィルター
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(q => q.category === selectedCategory);
    }

    // お気に入りフィルター
    if (showFavoritesOnly) {
      filtered = filtered.filter(q => favorites.includes(q.id));
    }

    // 検索フィルター
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        q =>
          q.text.toLowerCase().includes(query) ||
          q.author.toLowerCase().includes(query)
      );
    }

    return filtered;
  }, [selectedCategory, showFavoritesOnly, favorites, searchQuery]);

  // ランダムシャッフル
  const shuffleArray = <T,>(array: T[]): T[] => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  };

  // 初期ロード
  useEffect(() => {
    const filtered = getFilteredQuotes();
    const shuffled = shuffleArray(filtered);
    setDisplayedQuotes(shuffled.slice(0, 10));
  }, [selectedCategory, showFavoritesOnly, searchQuery, getFilteredQuotes]);

  // 追加ロード
  const loadMore = useCallback(() => {
    if (isLoading) return;

    setIsLoading(true);
    setTimeout(() => {
      const filtered = getFilteredQuotes();
      const shuffled = shuffleArray(filtered);
      const newQuotes = shuffled.filter(
        q => !displayedQuotes.some(dq => dq.id === q.id)
      );

      if (newQuotes.length > 0) {
        setDisplayedQuotes(prev => [...prev, ...newQuotes.slice(0, 5)]);
      } else {
        // 重複を許可して追加ロード
        setDisplayedQuotes(prev => [...prev, ...shuffled.slice(0, 5)]);
      }
      setIsLoading(false);
    }, 300);
  }, [isLoading, getFilteredQuotes, displayedQuotes]);

  // Intersection Observer
  useEffect(() => {
    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    observerRef.current = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && !isLoading) {
          loadMore();
        }
      },
      { threshold: 0.5 }
    );

    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [loadMore, isLoading]);

  // お気に入りトグル
  const toggleFavorite = (id: number) => {
    setFavorites(prev =>
      prev.includes(id) ? prev.filter(fid => fid !== id) : [...prev, id]
    );
  };

  // ランダムジャンプ
  const jumpToRandom = () => {
    const filtered = getFilteredQuotes();
    const shuffled = shuffleArray(filtered);
    setDisplayedQuotes(shuffled.slice(0, 10));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // カテゴリ別の件数を計算
  const getCategoryCount = (category: Category): number => {
    if (category === 'all') return quotes.length;
    return quotes.filter(q => q.category === category).length;
  };

  return (
    <div className="app">
      <header className="header">
        <h1 className="title">🏛️ 無限スクロール哲学名言</h1>
        <p className="subtitle">225の哲学者の名言を無限にスクロール</p>
      </header>

      <div className="controls">
        <div className="search-bar">
          <input
            type="text"
            placeholder="名言または哲学者を検索...（例: ニーチェ、実存、自由）"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="category-filters">
          {(Object.keys(CATEGORY_LABELS) as Category[]).map(cat => (
            <button
              key={cat}
              className={`category-btn ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {CATEGORY_LABELS[cat]} ({getCategoryCount(cat)})
            </button>
          ))}
        </div>

        <div className="action-buttons">
          <button
            className={`favorites-btn ${showFavoritesOnly ? 'active' : ''}`}
            onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
          >
            ⭐ お気に入り ({favorites.length})
          </button>
          <button className="random-btn" onClick={jumpToRandom}>
            🎲 ランダムジャンプ
          </button>
        </div>
      </div>

      <div className="quotes-container">
        {displayedQuotes.length === 0 ? (
          <div className="empty-state">
            {showFavoritesOnly && favorites.length === 0 ? (
              <>
                <p>まだお気に入りの名言がありません</p>
                <p className="hint">気に入った名言の右上の ☆ をクリックして保存してみましょう</p>
              </>
            ) : searchQuery.trim() ? (
              <>
                <p>「{searchQuery}」に該当する名言が見つかりませんでした</p>
                <p className="hint">別のキーワードで試してみてください（例: ニーチェ、実存、自由）</p>
              </>
            ) : (
              <p>該当する名言が見つかりませんでした</p>
            )}
          </div>
        ) : (
          displayedQuotes.map((quote, index) => (
            <div key={`${quote.id}-${index}`} className="quote-card">
              <button
                className={`favorite-icon ${favorites.includes(quote.id) ? 'favorited' : ''}`}
                onClick={() => toggleFavorite(quote.id)}
                aria-label="お気に入りに追加"
              >
                {favorites.includes(quote.id) ? '⭐' : '☆'}
              </button>
              <blockquote className="quote-text">「{quote.text}」</blockquote>
              <p className="quote-author">— {quote.author}</p>
              <span className="quote-category">{CATEGORY_LABELS[quote.category]}</span>
            </div>
          ))
        )}

        <div ref={loadMoreRef} className="load-trigger">
          {isLoading && <div className="loading-spinner">読み込み中...</div>}
        </div>
      </div>

      <footer className="footer">
        <p>© 2026 無限スクロール哲学名言 | スクロールして新しい名言を発見しよう</p>
      </footer>
    </div>
  );
}

export default App;
