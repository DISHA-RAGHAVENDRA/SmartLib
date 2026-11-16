import React from 'react';
import {
  Users,
  Clock,
  CheckCircle2,
  AlertCircle,
  XCircle,
  BookOpen,
  ArrowRight,
  ShieldAlert
} from 'lucide-react';
import { Reservation, User } from '../types';

interface ReservationsViewProps {
  currentUser: User;
  reservations: Reservation[];
  onCancelReservation: (reservation: Reservation) => void;
  onClaimReservedBook: (reservation: Reservation) => void;
}

export const ReservationsView: React.FC<ReservationsViewProps> = ({
  currentUser,
  reservations,
  onCancelReservation,
  onClaimReservedBook,
}) => {
  const userReservations = reservations.filter(r => r.userId === currentUser.id);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 text-purple-700 text-xs font-semibold border border-purple-200 mb-2">
            <Users className="w-3.5 h-3.5" />
            FIFO Priority Waiting List
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Smart Book Reservations</h1>
          <p className="text-xs text-slate-500 mt-1">
            When all copies of high-demand books are loaned out, our automated queue prioritizes returns and reserves copies for 72 hours.
          </p>
        </div>

        <div className="p-3 bg-purple-50 rounded-2xl border border-purple-200 text-right">
          <span className="text-[10px] font-bold text-purple-600 uppercase tracking-wider block">My Active Holds</span>
          <span className="text-base font-extrabold text-purple-950">
            {userReservations.filter(r => r.status !== 'cancelled' && r.status !== 'fulfilled').length} Books
          </span>
        </div>
      </div>

      {/* Queue Flow Diagram */}
      <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-sm">
        <h3 className="text-xs font-bold text-blue-400 uppercase tracking-wider mb-3">
          How the SmartLib Queue Works:
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700">
            <span className="text-blue-400 font-bold block mb-1">1. Book Unavailable</span>
            <p className="text-slate-300 text-[11px]">All physical copies currently issued to other students.</p>
          </div>
          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700">
            <span className="text-blue-400 font-bold block mb-1">2. Join Queue</span>
            <p className="text-slate-300 text-[11px]">System assigns exact queue position (FIFO order).</p>
          </div>
          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700">
            <span className="text-blue-400 font-bold block mb-1">3. Book Returned</span>
            <p className="text-slate-300 text-[11px]">Librarian scans return; first student gets priority hold.</p>
          </div>
          <div className="p-3 bg-emerald-900/60 rounded-xl border border-emerald-700/80">
            <span className="text-emerald-400 font-bold block mb-1">4. 72hr Pickup Hold</span>
            <p className="text-emerald-200 text-[11px]">Instant notification dispatched with hold deadline.</p>
          </div>
        </div>
      </div>

      {/* Active User Reservations List */}
      <div>
        <h2 className="text-base font-bold text-slate-900 mb-3">Your Queue Positions</h2>
        
        {userReservations.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 text-slate-400">
            <Users className="w-12 h-12 mx-auto text-slate-300 mb-3" />
            <h3 className="text-sm font-bold text-slate-700">No Active Reservations</h3>
            <p className="text-xs mt-1">
              Browse the catalog. Any book with 0 available copies can be reserved with one click.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {userReservations.map(res => (
              <div
                key={res.id}
                className={`bg-white rounded-2xl border p-5 flex flex-col justify-between shadow-sm transition-all ${
                  res.status === 'ready_for_pickup'
                    ? 'border-emerald-300 bg-emerald-50/20'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex items-start gap-4">
                  <img
                    src={res.bookCover}
                    alt={res.bookTitle}
                    className="w-18 h-26 rounded-xl object-cover shadow-sm shrink-0 border border-slate-200"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-slate-400">#{res.id}</span>
                      
                      {res.status === 'ready_for_pickup' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Ready for Pickup!
                        </span>
                      ) : res.status === 'waiting' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
                          <Clock className="w-3.5 h-3.5 text-purple-600" /> Queue Position #{res.queuePosition}
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold text-slate-400">
                          {res.status}
                        </span>
                      )}
                    </div>

                    <h3 className="font-bold text-sm text-slate-900 mt-1 line-clamp-1">
                      {res.bookTitle}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Reserved on {new Date(res.reservationDate).toLocaleDateString()}
                    </p>

                    {res.status === 'ready_for_pickup' ? (
                      <div className="mt-3 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                        <span className="font-bold block">Held at Circulation Desk:</span>
                        <p className="text-[11px] text-emerald-800 mt-0.5">
                          A copy has been returned and locked for you. Please claim by {res.expiryDate ? new Date(res.expiryDate).toLocaleDateString() : '72 hours'}.
                        </p>
                      </div>
                    ) : (
                      <div className="mt-3 p-2.5 rounded-xl bg-purple-50 border border-purple-200 text-xs text-purple-900">
                        <span className="font-bold block">Priority Status:</span>
                        <p className="text-[11px] text-purple-800 mt-0.5">
                          You are #{res.queuePosition} in line. When an earlier borrower returns this book, it will immediately be held for you.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <button
                    onClick={() => onCancelReservation(res)}
                    className="text-xs text-slate-500 hover:text-rose-600 font-semibold"
                  >
                    Cancel Hold
                  </button>

                  {res.status === 'ready_for_pickup' && (
                    <button
                      onClick={() => onClaimReservedBook(res)}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Claim & Issue Now
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};
