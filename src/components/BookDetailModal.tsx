import React, { useState, useEffect } from 'react';
import {
  X,
  Star,
  MapPin,
  Calendar,
  BookOpen,
  QrCode,
  Users,
  CheckCircle2,
  Clock,
  Send,
  MessageSquare
} from 'lucide-react';
import { Book, Review, User } from '../types';
import { generateBookQR } from '../utils/qr';

interface BookDetailModalProps {
  book: Book | null;
  onClose: () => void;
  currentUser: User;
  onBorrow: (book: Book) => void;
  onReserve: (book: Book) => void;
  isAlreadyBorrowed: boolean;
  isAlreadyReserved: boolean;
  onReviewSubmitted: (bookId: string, rating: number, comment: string) => Promise<void>;
  reservationsCountForBook: number;
}

export const BookDetailModal: React.FC<BookDetailModalProps> = ({
  book,
  onClose,
  currentUser,
  onBorrow,
  onReserve,
  isAlreadyBorrowed,
  isAlreadyReserved,
  onReviewSubmitted,
  reservationsCountForBook,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [showQRView, setShowQRView] = useState(false);
  const [userRating, setUserRating] = useState(5);
  const [userComment, setUserComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewsList, setReviewsList] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  useEffect(() => {
    if (book) {
      generateBookQR(book.id, book.title, book.isbn).then(setQrDataUrl);
      // Fetch reviews
      setLoadingReviews(true);
      fetch(`/api/books/${book.id}/reviews`)
        .then(r => r.json())
        .then(data => {
          setReviewsList(data);
          setLoadingReviews(false);
        })
        .catch(() => setLoadingReviews(false));
    }
  }, [book]);

  if (!book) return null;

  const isAvailable = book.availableCopies > 0;

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userComment.trim()) return;
    setIsSubmittingReview(true);
    await onReviewSubmitted(book.id, userRating, userComment);
    setUserComment('');
    // refresh reviews
    const res = await fetch(`/api/books/${book.id}/reviews`);
    const data = await res.json();
    setReviewsList(data);
    setIsSubmittingReview(false);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6">
      <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2 rounded-full bg-slate-900/70 hover:bg-slate-900 text-white backdrop-blur-md transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Body */}
        <div className="flex flex-col md:flex-row">
          
          {/* Left Column: Book Cover & QR preview */}
          <div className="w-full md:w-2/5 bg-slate-50 p-6 flex flex-col items-center justify-between border-b md:border-b-0 md:border-r border-slate-200">
            <div className="w-full flex flex-col items-center">
              <div className="relative w-48 h-64 rounded-2xl overflow-hidden shadow-xl border border-slate-200">
                {showQRView && qrDataUrl ? (
                  <div className="w-full h-full bg-white p-4 flex flex-col items-center justify-center text-center">
                    <img src={qrDataUrl} alt="Book QR Code" className="w-36 h-36 mx-auto object-contain" />
                    <p className="font-mono text-[10px] text-slate-500 mt-2">{book.isbn}</p>
                    <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded mt-1">
                      Scannable Barcode
                    </span>
                  </div>
                ) : (
                  <img
                    src={book.coverUrl}
                    alt={book.title}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>

              {/* QR Toggle Button */}
              <button
                onClick={() => setShowQRView(!showQRView)}
                className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 shadow-sm transition-all"
              >
                <QrCode className="w-4 h-4 text-blue-600" />
                <span>{showQRView ? 'Show Book Cover' : 'View Unique QR Code'}</span>
              </button>
            </div>

            {/* Quick Metadata Box */}
            <div className="w-full mt-6 bg-white p-3.5 rounded-2xl border border-slate-200/80 text-xs space-y-2">
              <div className="flex items-center justify-between text-slate-600">
                <span className="flex items-center gap-1.5 font-medium">
                  <MapPin className="w-3.5 h-3.5 text-amber-500" /> Shelf Location:
                </span>
                <span className="font-mono font-bold text-slate-800">{book.shelfLocation}</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span className="flex items-center gap-1.5 font-medium">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" /> Published:
                </span>
                <span className="font-semibold text-slate-800">{book.publishYear}</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span className="flex items-center gap-1.5 font-medium">
                  <BookOpen className="w-3.5 h-3.5 text-slate-400" /> Pages:
                </span>
                <span className="font-semibold text-slate-800">{book.pages} pages</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span className="font-medium">ISBN-13:</span>
                <span className="font-mono text-[11px] text-slate-700">{book.isbn}</span>
              </div>
            </div>

          </div>

          {/* Right Column: Details, Availability, Reviews */}
          <div className="w-full md:w-3/5 p-6 md:p-8 flex flex-col justify-between max-h-[85vh] overflow-y-auto">
            <div>
              {/* Badge & Rating */}
              <div className="flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                  {book.category}
                </span>
                <div className="flex items-center gap-1.5 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                  <span className="font-bold text-xs text-amber-900">{book.rating}</span>
                  <span className="text-[11px] text-amber-700">({book.reviewCount} reviews)</span>
                </div>
              </div>

              {/* Title & Author */}
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-3 leading-snug">
                {book.title}
              </h2>
              <p className="text-sm font-medium text-slate-600 mt-1">by {book.author}</p>

              {/* Stock Status Bar */}
              <div className="mt-4 p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${isAvailable ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                  <span className="text-xs font-bold text-slate-800">
                    {isAvailable ? `${book.availableCopies} Copies Available` : 'All Copies Currently Checked Out'}
                  </span>
                </div>
                <span className="text-xs text-slate-500">Total: {book.totalCopies}</span>
              </div>

              {/* Queue Status Notice if 0 copies */}
              {!isAvailable && (
                <div className="mt-2.5 p-3 rounded-xl bg-purple-50 border border-purple-200 text-xs text-purple-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-purple-600 shrink-0" />
                  <span>
                    <strong>{reservationsCountForBook} student(s)</strong> currently waiting in the priority reservation queue.
                  </span>
                </div>
              )}

              {/* Description */}
              <div className="mt-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Synopsis</h4>
                <p className="text-xs sm:text-sm text-slate-700 mt-1.5 leading-relaxed">
                  {book.description}
                </p>
              </div>

              {/* Keywords / Tags */}
              <div className="mt-4 flex flex-wrap gap-1.5">
                {book.keywords.map(kw => (
                  <span key={kw} className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                    #{kw}
                  </span>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="mt-6 pt-4 border-t border-slate-200 flex items-center gap-3">
                {isAlreadyBorrowed ? (
                  <div className="w-full py-2.5 px-4 bg-blue-50 border border-blue-200 text-blue-800 text-xs font-bold rounded-xl flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-blue-600" />
                    You currently have this book on loan
                  </div>
                ) : isAlreadyReserved ? (
                  <div className="w-full py-2.5 px-4 bg-purple-50 border border-purple-200 text-purple-800 text-xs font-bold rounded-xl flex items-center justify-center gap-2">
                    <Clock className="w-4 h-4 text-purple-600" />
                    You are in the queue for this book
                  </div>
                ) : isAvailable ? (
                  <button
                    onClick={() => onBorrow(book)}
                    className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-500/20 transition-all active:scale-95 flex items-center justify-center gap-2"
                  >
                    <BookOpen className="w-4 h-4" /> Issue Book (14-Day Loan)
                  </button>
                ) : (
                  <button
                    onClick={() => onReserve(book)}
                    className="w-full py-3 px-4 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-md shadow-amber-500/20 transition-all active:scale-95 flex items-center justify-center gap-2"
                  >
                    <Users className="w-4 h-4" /> Join Waitlist Queue
                  </button>
                )}
              </div>

              {/* Reviews & Ratings Section */}
              <div className="mt-8 pt-6 border-t border-slate-200">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-blue-600" />
                    Student Reviews ({reviewsList.length})
                  </h4>
                </div>

                {/* Write Review Box */}
                <form onSubmit={handleSubmitReview} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-700">Rate this book:</span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          type="button"
                          key={star}
                          onClick={() => setUserRating(star)}
                          className="p-0.5 text-amber-400 hover:scale-110 transition-transform"
                        >
                          <Star className={`w-4 h-4 ${star <= userRating ? 'fill-amber-400' : 'text-slate-300'}`} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    value={userComment}
                    onChange={(e) => setUserComment(e.target.value)}
                    placeholder="Share your thoughts, key takeaways, or recommend chapters for other students..."
                    rows={2}
                    className="w-full text-xs p-2.5 bg-white rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 placeholder-slate-400"
                  />
                  <div className="flex justify-end mt-2">
                    <button
                      type="submit"
                      disabled={isSubmittingReview || !userComment.trim()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50 transition-all active:scale-95"
                    >
                      <Send className="w-3 h-3" />
                      {isSubmittingReview ? 'Posting...' : 'Post Review'}
                    </button>
                  </div>
                </form>

                {/* Reviews List */}
                <div className="space-y-3">
                  {loadingReviews ? (
                    <p className="text-xs text-slate-400 py-2">Loading reviews...</p>
                  ) : reviewsList.length === 0 ? (
                    <p className="text-xs text-slate-400 py-2">No reviews yet. Be the first student to review!</p>
                  ) : (
                    reviewsList.map(r => (
                      <div key={r.id} className="p-3 bg-white rounded-xl border border-slate-100 text-xs">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <img src={r.userAvatar} alt={r.userName} className="w-5 h-5 rounded-full object-cover" />
                            <span className="font-bold text-slate-800">{r.userName}</span>
                            {r.userDept && (
                              <span className="text-[10px] text-slate-400">• {r.userDept}</span>
                            )}
                          </div>
                          <div className="flex items-center">
                            {[...Array(r.rating)].map((_, i) => (
                              <Star key={i} className="w-3 h-3 text-amber-400 fill-amber-400" />
                            ))}
                          </div>
                        </div>
                        <p className="text-slate-600 mt-1.5 leading-relaxed">{r.comment}</p>
                      </div>
                    ))
                  )}
                </div>

              </div>

            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
