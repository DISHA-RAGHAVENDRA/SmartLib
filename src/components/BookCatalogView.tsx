import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  Sparkles,
  BookOpen,
  ArrowUpDown,
  CheckCircle,
  SlidersHorizontal,
  X
} from 'lucide-react';
import { Book, User, BorrowTransaction, Reservation } from '../types';
import { BookCard } from './BookCard';

interface BookCatalogViewProps {
  books: Book[];
  currentUser: User;
  transactions: BorrowTransaction[];
  reservations: Reservation[];
  onSelectBook: (book: Book) => void;
  onShowQR: (book: Book) => void;
  onQuickBorrow: (book: Book) => void;
  onQuickReserve: (book: Book) => void;
  onOpenAIRecommendations: () => void;
}

export const BookCatalogView: React.FC<BookCatalogViewProps> = ({
  books,
  currentUser,
  transactions,
  reservations,
  onSelectBook,
  onShowQR,
  onQuickBorrow,
  onQuickReserve,
  onOpenAIRecommendations,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortBy, setSortBy] = useState<'popularity' | 'rating' | 'newest' | 'title'>('popularity');

  const categories = ['All', 'Computer Science', 'Software Engineering', 'Artificial Intelligence', 'Personal Development', 'Business & Innovation'];

 const filteredAndSortedBooks = useMemo(() => {
  const borrowCounts = new Map<string, number>();

  transactions.forEach(transaction => {
    borrowCounts.set(
      transaction.bookId,
      (borrowCounts.get(transaction.bookId) || 0) + 1
    );
  });

  return books
    .filter(book => {
      const matchesQuery =
        !searchQuery.trim() ||
        book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        book.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
        book.isbn.toLowerCase().includes(searchQuery.toLowerCase()) ||
        book.keywords.some(k =>
          k.toLowerCase().includes(searchQuery.toLowerCase())
        );

      const matchesCategory =
        selectedCategory === 'All' ||
        book.category === selectedCategory;

      const matchesAvailability =
        !onlyAvailable || book.availableCopies > 0;

      return matchesQuery && matchesCategory && matchesAvailability;
    })
    .sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'newest') return b.publishYear - a.publishYear;
      if (sortBy === 'title') return a.title.localeCompare(b.title);

      return (borrowCounts.get(b.id) || 0) -
             (borrowCounts.get(a.id) || 0);
    });
}, [
  books,
  transactions,
  searchQuery,
  selectedCategory,
  onlyAvailable,
  sortBy
]);

  const borrowedBookIds = new Set(
    transactions
      .filter(t => t.userId === currentUser.id && (t.status === 'borrowed' || t.status === 'overdue'))
      .map(t => t.bookId)
  );

  const reservedBookIds = new Set(
    reservations
      .filter(r => r.userId === currentUser.id && (r.status === 'waiting' || r.status === 'ready_for_pickup'))
      .map(r => r.bookId)
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Search & Hero Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-blue-600 uppercase tracking-wider block mb-1">
              Campus Library Catalog
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Explore & Discover Knowledge
            </h1>
            <p className="text-slate-500 text-xs sm:text-sm mt-1">
              Search across {books.length} curated volumes with instant QR checkouts and waitlist queues.
            </p>
          </div>

          <button
            onClick={onOpenAIRecommendations}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold text-xs shadow-md shadow-blue-500/20 hover:from-blue-700 hover:to-indigo-700 transition-all shrink-0"
          >
            <Sparkles className="w-4 h-4 text-blue-200" />
            <span>AI Suggestions For You</span>
          </button>
        </div>

        {/* Search Bar with Input */}
        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by book title, author, keyword, or ISBN..."
              className="w-full text-xs pl-10 pr-10 py-3 rounded-2xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 placeholder-slate-400"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Sort Control */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e: any) => setSortBy(e.target.value)}
                className="text-xs py-3 pl-3 pr-8 rounded-2xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold text-slate-700"
              >
                <option value="popularity">Sort: Most Popular</option>
                <option value="rating">Sort: Highest Rated</option>
                <option value="newest">Sort: Newest Edition</option>
                <option value="title">Sort: Title (A-Z)</option>
              </select>
            </div>

            {/* In-Stock Filter Toggle */}
            <button
              onClick={() => setOnlyAvailable(!onlyAvailable)}
              className={`flex items-center gap-1.5 px-4 py-3 rounded-2xl text-xs font-bold transition-all border ${
                onlyAvailable
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <CheckCircle className={`w-3.5 h-3.5 ${onlyAvailable ? 'text-emerald-600' : 'text-slate-400'}`} />
              <span className="hidden sm:inline">In Stock Only</span>
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                selectedCategory === cat
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Catalog Status Bar */}
      <div className="flex items-center justify-between text-xs text-slate-500 px-1">
        <span>Showing <strong>{filteredAndSortedBooks.length}</strong> books matching filters</span>
        {selectedCategory !== 'All' && (
          <span className="text-blue-600 font-medium">Category: {selectedCategory}</span>
        )}
      </div>

      {/* Books Grid */}
      {filteredAndSortedBooks.length === 0 ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200 text-slate-400">
          <BookOpen className="w-12 h-12 mx-auto text-slate-300 mb-3" />
          <h3 className="text-base font-bold text-slate-700">No matching books found</h3>
          <p className="text-xs mt-1">Try tweaking your search keywords or clear category filters.</p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
              setOnlyAvailable(false);
            }}
            className="mt-4 px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredAndSortedBooks.map(book => (
            <BookCard
              key={book.id}
              book={book}
              onSelect={onSelectBook}
              onShowQR={onShowQR}
              onQuickBorrow={onQuickBorrow}
              onQuickReserve={onQuickReserve}
              isAlreadyBorrowed={borrowedBookIds.has(book.id)}
              isAlreadyReserved={reservedBookIds.has(book.id)}
            />
          ))}
        </div>
      )}

    </div>
  );
};
