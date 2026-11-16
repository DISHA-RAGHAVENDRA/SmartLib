import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  DollarSign,
  QrCode,
  RotateCcw,
  CreditCard,
  FileText,
  ShieldCheck,
  Receipt
} from 'lucide-react';
import { BorrowTransaction, User } from '../types';

interface MyLibraryViewProps {
  currentUser: User;
  transactions: BorrowTransaction[];
  onReturnBook: (transaction: BorrowTransaction) => void;
  onPayFine: (transaction: BorrowTransaction) => void;
  onOpenQRScanner: () => void;
  onRenewBook: (transaction: BorrowTransaction) => void;
}

export const MyLibraryView: React.FC<MyLibraryViewProps> = ({
  currentUser,
  transactions,
  onReturnBook,
  onPayFine,
  onOpenQRScanner,
  onRenewBook,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'active' | 'history' | 'fines'>('active');

  const activeLoans = transactions.filter(t => t.status === 'borrowed' || t.status === 'overdue');
  const pastLoans = transactions.filter(t => t.status === 'returned');
  const finesList = transactions.filter(t => t.fineAmount > 0);
  const totalUnpaidFines = transactions
    .filter(t => !t.finePaid && t.fineAmount > 0)
    .reduce((acc, t) => acc + t.fineAmount, 0);

  const getDaysDiff = (targetDateStr: string) => {
    const target = new Date(targetDateStr);
    const now = new Date();
    const diffTime = target.getTime() - now.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Top Header Card */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">My Library & Loans</h1>
          <p className="text-xs text-slate-500 mt-1">
            Track active checkouts, loan periods, automatic late fee calculations, and return receipts.
          </p>
        </div>

        {/* Quick Fine Status Summary Badge */}
        <div className="flex items-center gap-3">
          <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-right">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Active Fine</span>
            <span className={`text-base font-extrabold ${totalUnpaidFines > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
              ₹{totalUnpaidFines.toFixed(2)}
            </span>
          </div>

          <button
            onClick={onOpenQRScanner}
            className="flex items-center gap-2 px-4 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-bold shadow-sm transition-all"
          >
            <QrCode className="w-4 h-4 text-blue-400" />
            <span>Scan to Return</span>
          </button>
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveSubTab('active')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ₹{
            activeSubTab === 'active'
              ? 'bg-blue-600 text-slate shadow-sm'
              : 'text-slate-600 hover:text-blue-700 hover:bg-blue-50'
          }`}
        >
          Currently Borrowed ({activeLoans.length})
        </button>
        <button
          onClick={() => setActiveSubTab('fines')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ₹{
            activeSubTab === 'fines'
              ? 'bg-blue-600 text-slate shadow-sm'
              : 'text-slate-600 hover:text-blue-700 hover:bg-blue-50'
          }`}
        >
          
          Fines Management
          {totalUnpaidFines > 0 && (
            <span className="px-1.5 py-0.2 bg-rose-500 text-white text-[10px] rounded-full">
              ₹{totalUnpaidFines.toFixed(2)}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveSubTab('history')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ₹{
            activeSubTab === 'history'
              ? 'bg-blue-600 text-slate shadow-sm'
              : 'text-slate-600 hover:text-blue-700 hover:bg-blue-50'
          }`}
        >
          Borrowing History ({pastLoans.length})
        </button>
      </div>

      {/* Tab 1: Active Loans */}
      {activeSubTab === 'active' && (
        <div>
          {activeLoans.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 text-slate-400">
              <BookOpen className="w-12 h-12 mx-auto text-slate-300 mb-3" />
              <h3 className="text-sm font-bold text-slate-700">No Books Currently Borrowed</h3>
              <p className="text-xs mt-1">Explore our catalog to issue your next academic read.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeLoans.map(loan => {
                const daysRemaining = getDaysDiff(loan.dueDate);
                const isOverdue = daysRemaining < 0 || loan.status === 'overdue';
                const overdueDays = isOverdue ? Math.abs(daysRemaining) : 0;
                // Live computed late fine
                const computedFine = isOverdue ? Math.max(loan.fineAmount, overdueDays * 0.50) : 0;

                return (
                  <div
                    key={loan.id}
                    className={`bg-white rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                      isOverdue ? 'border-rose-300 bg-rose-50/20' : 'border-slate-200 shadow-sm'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <img
                        src={loan.bookCover}
                        alt={loan.bookTitle}
                        className="w-20 h-28 rounded-xl object-cover shadow-sm shrink-0 border border-slate-200"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-mono text-slate-400">#{loan.id}</span>
                          {isOverdue ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                              <AlertTriangle className="w-3 h-3" /> Overdue by {overdueDays} days
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                              <Clock className="w-3 h-3" /> Due in {daysRemaining} days
                            </span>
                          )}
                        </div>

                        <h3 className="font-bold text-sm text-slate-900 mt-1 line-clamp-1">
                          {loan.bookTitle}
                        </h3>
                        <p className="text-xs text-slate-500">by {loan.bookAuthor}</p>

                        <div className="mt-3 text-xs space-y-1 text-slate-600">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>Issued: {new Date(loan.issueDate).toLocaleDateString()}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            <span className={isOverdue ? 'font-bold text-rose-600' : ''}>
                              Deadline: {new Date(loan.dueDate).toLocaleDateString()}
                            </span>
                          </div>
                        </div>

                        {/* Automatic Fine Formula Callout */}
                        {isOverdue && (
                          <div className="mt-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                            <span className="font-bold block">Automatic Fine Applied:</span>
                            <span className="text-[11px] font-mono">
                              {overdueDays} Overdue Days × ₹0.50/day = <strong>₹{computedFine.toFixed(2)}</strong>
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons Footer */}
                    <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        onClick={() => onRenewBook(loan)}
                        disabled={isOverdue}
                        className="flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-blue-600 disabled:opacity-40 disabled:cursor-not-allowed"
                        title={isOverdue ? 'Cannot renew overdue book with active fine' : 'Extend by 14 days'}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Renew (+14 Days)</span>
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => onReturnBook(loan)}
                          className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition-all"
                        >
                          Return Book
                        </button>
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Fines Management */}
      {activeSubTab === 'fines' && (
        <div className="space-y-6">
          {/* Fine Formula Banner */}
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl p-4 border border-amber-200 flex items-center justify-between text-xs text-amber-900">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <span className="font-bold">Transparent Fine Policy:</span>
                <p className="text-amber-800 text-[11px] mt-0.5">
                  Late fines are calculated strictly as <strong>Overdue Days × ₹0.50 / day</strong>. Settling fees unblocks renewals and new borrows.
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="text-[10px] uppercase font-bold text-amber-600 block">Total Paid to Date</span>
              <span className="font-extrabold text-slate-800 text-sm">₹{currentUser.totalFinesPaid.toFixed(2)}</span>
            </div>
          </div>

          {/* Fines Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900">Overdue Invoices & Fines</h3>
              <span className="text-xs text-slate-500">Auto-updated hourly</span>
            </div>

            {finesList.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                You have a spotless borrowing record! No fines or penalties recorded.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {finesList.map(item => (
                  <div key={item.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{item.bookTitle}</span>
                        {item.finePaid ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Cleared & Paid
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                            Pending Payment
                          </span>
                        )}
                      </div>
                      <p className="text-slate-500 text-[11px] mt-1">
                        Due Date: {new Date(item.dueDate).toLocaleDateString()} • Invoice #{item.id.slice(-6).toUpperCase()}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono font-extrabold text-sm text-slate-900">
                        ₹{item.fineAmount.toFixed(2)}
                      </span>
                      {!item.finePaid ? (
                        <button
                          onClick={() => onPayFine(item)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs shadow-sm transition-all"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          Pay Fee
                        </button>
                      ) : (
                        <span className="flex items-center gap-1 text-slate-400 text-xs">
                          <Receipt className="w-3.5 h-3.5" /> Settled
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Past Borrowing History */}
      {activeSubTab === 'history' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-100">
            <h3 className="font-bold text-sm text-slate-900">Completed Loans</h3>
          </div>
          {pastLoans.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No previous returns on record.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {pastLoans.map(p => (
                <div key={p.id} className="p-4 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <img src={p.bookCover} alt={p.bookTitle} className="w-10 h-14 rounded object-cover shadow-xs" />
                    <div>
                      <h4 className="font-bold text-slate-900">{p.bookTitle}</h4>
                      <p className="text-slate-500 text-[11px]">by {p.bookAuthor}</p>
                      <p className="text-[10px] text-slate-400 mt-1">
                        Returned on {p.returnDate ? new Date(p.returnDate).toLocaleDateString() : 'N/A'}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full text-[11px] font-semibold border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Returned
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  );
};
