import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  BookOpen,
  Users,
  AlertTriangle,
  DollarSign,
  Plus,
  BarChart3,
  TrendingUp,
  QrCode,
  Edit,
  Trash2,
  Search,
  CheckCircle2,
  Clock,
  Printer,
  X
} from 'lucide-react';
import { Book, AnalyticsData, User, BorrowTransaction } from '../types';
import { generateBookQR } from '../utils/qr';

interface AdminDashboardProps {
  currentUser: User;
  books: Book[];
  transactions: BorrowTransaction[];
  onAddNewBook: (bookData: any) => Promise<void>;
  onDeleteBook: (bookId: string) => Promise<void>;
  onOpenQRScanner: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  currentUser,
  books,
  transactions,
  onAddNewBook,
  onDeleteBook,
  onOpenQRScanner,
}) => {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');
  const [selectedBookForQR, setSelectedBookForQR] = useState<{ book: Book; qrUrl: string } | null>(null);

  // New Book Form state
  const [newTitle, setNewTitle] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newCategory, setNewCategory] = useState('Computer Science');
  const [newIsbn, setNewIsbn] = useState('');
  const [newCopies, setNewCopies] = useState(4);
  const [newShelf, setNewShelf] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPages, setNewPages] = useState(380);
  const [newYear, setNewYear] = useState(2024);
  const [newCover, setNewCover] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchAnalytics();
  }, [books.length, transactions.length]);

  const fetchAnalytics = async () => {
    try {
      const res = await fetch('/api/analytics');
      const data = await res.json();
      setAnalytics(data);
    } catch (e) {
      console.error('Failed to load analytics:', e);
    } finally {
      setLoadingAnalytics(false);
    }
  };

  const handleCreateBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newAuthor.trim() || !newIsbn.trim()) return;

    setIsSubmitting(true);
    await onAddNewBook({
      title: newTitle,
      author: newAuthor,
      category: newCategory,
      isbn: newIsbn,
      totalCopies: newCopies,
      shelfLocation: newShelf || `Stack ${newCategory.slice(0, 2).toUpperCase()}-101`,
      description: newDesc,
      pages: newPages,
      publishYear: newYear,
      coverUrl: newCover || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    });

    setNewTitle('');
    setNewAuthor('');
    setNewIsbn('');
    setNewDesc('');
    setNewShelf('');
    setIsSubmitting(false);
    setShowAddModal(false);
  };

  const handlePrintQR = async (book: Book) => {
    const qrUrl = await generateBookQR(book.id, book.title, book.isbn);
    setSelectedBookForQR({ book, qrUrl });
  };

  const filteredBooks = books.filter(b =>
    b.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
    b.author.toLowerCase().includes(searchFilter.toLowerCase()) ||
    b.isbn.toLowerCase().includes(searchFilter.toLowerCase()) ||
    b.category.toLowerCase().includes(searchFilter.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-semibold border border-indigo-400/30 mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            Librarian Administration Console
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Library Operations & Popularity Analytics
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-xl">
            Real-time control over book acquisitions, QR catalog stickers, loan transactions, overdue fines, and borrowing metrics.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Book</span>
          </button>
          <button
            onClick={onOpenQRScanner}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs backdrop-blur-sm transition-all"
          >
            <QrCode className="w-4 h-4 text-blue-400" />
            <span>Circulation Scanner</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      {analytics && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">
              <span>Catalog Books</span>
              <BookOpen className="w-4 h-4 text-blue-600" />
            </div>
            <span className="text-2xl font-black text-slate-900">{analytics.totalBooks}</span>
            <p className="text-[11px] text-slate-500 mt-1">{analytics.totalCopies} physical copies</p>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">
              <span>Active Borrowers</span>
              <Users className="w-4 h-4 text-indigo-600" />
            </div>
            <span className="text-2xl font-black text-slate-900">{analytics.activeUsers}</span>
            <p className="text-[11px] text-slate-500 mt-1">Enrolled students</p>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">
              <span>Loans In Circulation</span>
              <Clock className="w-4 h-4 text-emerald-600" />
            </div>
            <span className="text-2xl font-black text-slate-900">{analytics.booksIssued}</span>
            <p className="text-[11px] text-emerald-600 font-semibold mt-1">Currently with students</p>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">
              <span>Overdue Items</span>
              <AlertTriangle className="w-4 h-4 text-rose-600" />
            </div>
            <span className="text-2xl font-black text-rose-600">{analytics.overdueCount}</span>
            <p className="text-[11px] text-rose-600 font-semibold mt-1">{analytics.overdueRatePercent}% overdue rate</p>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs col-span-2 lg:col-span-1">
            <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">
              <span>Fines Collected</span>
              
            </div>
            <span className="text-2xl font-black text-slate-900">₹{analytics.totalFinesCollected.toFixed(2)}</span>
            <p className="text-[11px] text-amber-700 font-medium mt-1">₹{analytics.unpaidFines.toFixed(2)} pending</p>
          </div>
        </div>
      )}

      {/* Analytics Visualizations: 2 Columns */}
      {analytics && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Most Borrowed Books (6 cols) */}
          <div className="lg:col-span-6 bg-white rounded-3xl p-6 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-base text-slate-900">Most Borrowed Titles</h3>
              </div>
              <span className="text-xs text-slate-400">Semester Aggregates</span>
            </div>

            <div className="space-y-3">
              {analytics.mostBorrowedBooks.map((item, idx) => (
                <div key={item.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800 truncate max-w-[280px]">
                      {idx + 1}. {item.title}
                    </span>
                    <span className="font-mono text-slate-500 font-semibold">{item.count} borrows</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full"
                      style={{ width: `${Math.min(100, (item.count / 20) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Monthly Borrow Trends (6 cols) */}
          <div className="lg:col-span-6 bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-indigo-600" />
                  <h3 className="font-bold text-base text-slate-900">Monthly Borrowing Trends</h3>
                </div>
                <div className="flex items-center gap-3 text-[11px]">
                  <span className="flex items-center gap-1 text-blue-600 font-semibold">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Borrows
                  </span>
                  <span className="flex items-center gap-1 text-emerald-600 font-semibold">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Returns
                  </span>
                </div>
              </div>

              {/* Bar Chart Representation */}
              <div className="h-44 flex items-end justify-between gap-3 pt-4 px-2 border-b border-slate-100">
                {analytics.monthlyBorrowTrends.map(trend => {
                  const maxVal = 150;
                  const borrowH = Math.round((trend.borrows / maxVal) * 100);
                  const returnH = Math.round((trend.returns / maxVal) * 100);

                  return (
                    <div key={trend.month} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                      <div className="w-full flex items-end justify-center gap-1 h-full">
                        <div
                          className="w-3 sm:w-4 bg-blue-600 rounded-t-sm transition-all"
                          style={{ height: `${borrowH}%` }}
                          title={`${trend.month} Borrows: ${trend.borrows}`}
                        />
                        <div
                          className="w-3 sm:w-4 bg-emerald-500 rounded-t-sm transition-all"
                          style={{ height: `${returnH}%` }}
                          title={`${trend.month} Returns: ${trend.returns}`}
                        />
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase">{trend.month}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 pt-3 flex items-center justify-between text-xs text-slate-500">
              <span>Peak Circulation: <strong>September (Semester Midterms)</strong></span>
              <span>Overall Return Compliance: <strong>92.4%</strong></span>
            </div>
          </div>

        </div>
      )}

      {/* Book Catalog Management Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-base text-slate-900">Inventory Catalog Management</h3>
            <p className="text-xs text-slate-500 mt-0.5">Generate QR stickers, edit copy allocations, and manage stack locations</p>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Filter by title, author, ISBN..."
              className="text-xs pl-9 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full sm:w-64"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4">Book</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">ISBN</th>
                <th className="py-3 px-4">Shelf Stack</th>
                <th className="py-3 px-4">Available / Total</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredBooks.map(book => (
                <tr key={book.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <img src={book.coverUrl} alt={book.title} className="w-8 h-11 object-cover rounded shadow-xs shrink-0" />
                      <div className="min-w-0">
                        <span className="font-bold text-slate-900 block truncate max-w-xs">{book.title}</span>
                        <span className="text-[11px] text-slate-500">by {book.author}</span>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">
                      {book.category}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px]">{book.isbn}</td>
                  <td className="py-3 px-4 font-mono font-medium text-slate-800">{book.shelfLocation}</td>
                  <td className="py-3 px-4">
                    <span className={`font-bold ${book.availableCopies === 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                      {book.availableCopies}
                    </span>
                    <span className="text-slate-400"> / {book.totalCopies}</span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handlePrintQR(book)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                        title="Generate QR Sticker for Physical Book"
                      >
                        <QrCode className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Remove "${book.title}" from library database?`)) {
                            onDeleteBook(book.id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Delete Book"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* QR Code Sticker Modal */}
      {selectedBookForQR && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 text-center animate-in zoom-in-95 duration-150">
            <button
              onClick={() => setSelectedBookForQR(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-slate-900">Physical Book QR Sticker</h3>
            <p className="text-xs text-slate-500 mt-1">{selectedBookForQR.book.title}</p>

            <div className="my-5 p-4 bg-white border-2 border-dashed border-slate-300 rounded-2xl inline-block">
              <img src={selectedBookForQR.qrUrl} alt="QR Code" className="w-48 h-48 mx-auto" />
              <p className="font-mono text-xs font-bold text-slate-800 mt-2">
                ISBN: {selectedBookForQR.book.isbn}
              </p>
              <p className="font-mono text-[11px] text-slate-500">
                Shelf: {selectedBookForQR.book.shelfLocation}
              </p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => {
                  window.print();
                }}
                className="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" /> Print Sticker
              </button>
              <button
                onClick={() => setSelectedBookForQR(null)}
                className="py-2 px-4 rounded-xl bg-slate-100 text-slate-700 font-semibold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add New Book Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6">
          <div className="relative w-full max-w-xl bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-150">
            <button
              onClick={() => setShowAddModal(false)}
              className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-blue-600" />
              Acquisition: Add Book to Catalog
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter cataloging details. The system automatically assigns a unique QR tracking code.
            </p>

            <form onSubmit={handleCreateBook} className="mt-5 space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Book Title</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Modern Operating Systems (5th Ed)"
                  required
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Author(s)</label>
                  <input
                    type="text"
                    value={newAuthor}
                    onChange={(e) => setNewAuthor(e.target.value)}
                    placeholder="Andrew S. Tanenbaum"
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Computer Science">Computer Science</option>
                    <option value="Software Engineering">Software Engineering</option>
                    
                    <option value="Personal Development">Personal Development</option>
                    <option value="Business & Innovation">Business & Innovation</option>
                    <option value="Mathematics & Physics">Mathematics & Physics</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">ISBN-13</label>
                  <input
                    type="text"
                    value={newIsbn}
                    onChange={(e) => setNewIsbn(e.target.value)}
                    placeholder="978-0133591620"
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Total Copies</label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={newCopies}
                    onChange={(e) => setNewCopies(Number(e.target.value))}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Shelf Stack Location</label>
                  <input
                    type="text"
                    value={newShelf}
                    onChange={(e) => setNewShelf(e.target.value)}
                    placeholder="Stack OS-204, Row 1"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Synopsis / Description</label>
                <textarea
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Overview of curriculum coverage and chapters..."
                  rows={2}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold disabled:opacity-50 shadow-sm"
                >
                  {isSubmitting ? 'Cataloging...' : 'Catalog Book'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
