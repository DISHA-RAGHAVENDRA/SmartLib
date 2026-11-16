import React from 'react';
import { Star, MapPin, QrCode, Bookmark, Check } from 'lucide-react';
import { Book } from '../types';

interface BookCardProps {
  book: Book;
  onSelect: (book: Book) => void;
  onShowQR: (book: Book) => void;
  onQuickBorrow?: (book: Book) => void;
  onQuickReserve?: (book: Book) => void;
  isAlreadyBorrowed?: boolean;
  isAlreadyReserved?: boolean;
}

export const BookCard: React.FC<BookCardProps> = ({
  book,
  onSelect,
  onShowQR,
  onQuickBorrow,
  onQuickReserve,
  isAlreadyBorrowed,
  isAlreadyReserved,
}) => {
  const isAvailable = book.availableCopies > 0;

  return (
    <div className="group relative bg-white rounded-2xl border border-slate-200/80 hover:border-blue-400/80 hover:shadow-lg hover:shadow-blue-500/5 transition-all duration-200 flex flex-col overflow-hidden">
      {/* Book Cover Banner */}
      <div className="relative h-48 bg-slate-100 overflow-hidden cursor-pointer" onClick={() => onSelect(book)}>
        <img
          src={book.coverUrl}
          alt={book.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent opacity-80" />

        {/* Category Pill */}
        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/90 backdrop-blur-md text-slate-800 shadow-sm">
          {book.category}
        </span>

        {/* QR Code Quick Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onShowQR(book);
          }}
          className="absolute top-3 right-3 p-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-900 text-white backdrop-blur-md transition-all active:scale-95 shadow-sm"
          title="View Scannable QR Code"
        >
          <QrCode className="w-4 h-4 text-blue-300" />
        </button>

        {/* Shelf Tag at bottom of cover */}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-white text-xs">
          <span className="flex items-center gap-1 font-mono text-[11px] bg-slate-900/60 backdrop-blur-sm px-2 py-0.5 rounded">
            <MapPin className="w-3 h-3 text-amber-400" />
            {book.shelfLocation}
          </span>
          <div className="flex items-center gap-1 bg-black/40 px-1.5 py-0.5 rounded backdrop-blur-sm">
            <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
            <span className="font-bold text-[11px]">{book.rating}</span>
          </div>
        </div>
      </div>

      {/* Book Content */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <h3
            onClick={() => onSelect(book)}
            className="font-bold text-slate-900 text-sm line-clamp-1 hover:text-blue-600 cursor-pointer transition-colors"
            title={book.title}
          >
            {book.title}
          </h3>
          <p className="text-xs text-slate-500 mt-1 line-clamp-1">by {book.author}</p>
          <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
            {book.description}
          </p>
        </div>

        {/* Status & Action Footer */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <div>
            {isAvailable ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                {book.availableCopies} available
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                Waitlist Active
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {isAlreadyBorrowed ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-1 rounded-lg">
                <Check className="w-3.5 h-3.5" /> On Loan
              </span>
            ) : isAlreadyReserved ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-purple-700 bg-purple-50 px-2 py-1 rounded-lg">
                <Bookmark className="w-3.5 h-3.5" /> Reserved
              </span>
            ) : isAvailable ? (
              <button
                onClick={() => onQuickBorrow ? onQuickBorrow(book) : onSelect(book)}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-all active:scale-95"
              >
                Borrow
              </button>
            ) : (
              <button
                onClick={() => onQuickReserve ? onQuickReserve(book) : onSelect(book)}
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-sm transition-all active:scale-95"
              >
                Reserve
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
