import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { BookCatalogView } from './components/BookCatalogView';
import { MyLibraryView } from './components/MyLibraryView';
import { AIRecommendationsView } from './components/AIRecommendationsView';
import { ReservationsView } from './components/ReservationsView';
import { GamificationView } from './components/GamificationView';
import { PublicationsView } from './components/PublicationsView';
import { AdminDashboard } from './components/AdminDashboard';
import { BookDetailModal } from './components/BookDetailModal';
import { QRScannerModal } from './components/QRScannerModal';
import { Book, BorrowTransaction, Reservation, NotificationItem, Publication, User, UserRole } from './types';
import Login from './components/Login';
import { fireConfetti } from './utils/celebrate';

export function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null); // Default to student
  const [activeTab, setActiveTab] = useState<string>('catalog');
  const [books, setBooks] = useState<Book[]>([]);
  const [transactions, setTransactions] = useState<BorrowTransaction[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [publications, setPublications] = useState<Publication[]>([]);
  const [loading, setLoading] = useState(true);
  const [authChecking, setAuthChecking] = useState(true);
  // Modals state
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [isQRScannerOpen, setIsQRScannerOpen] = useState(false);

  // Toast / feedback message
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Initial Data Fetch
  useEffect(() => {
  checkSession();
}, []);

const checkSession = async () => {
  try {
    const res = await fetch('/api/auth/me', {
      credentials: 'include',
    });

    if (!res.ok) {
      setCurrentUser(null);
      return;
    }

    const data = await res.json();
    setCurrentUser(data.user);
    await fetchInitialData();
  } catch (error) {
    console.error('Session check failed:', error);
    setCurrentUser(null);
  } finally {
    setAuthChecking(false);
  }
};

 const fetchInitialData = async () => {
  setLoading(true);

  try {
    const [booksRes, txRes, resRes, pubRes] = await Promise.all([
      fetch('/api/books', { credentials: 'include' }).then(r => r.json()),
      fetch('/api/transactions', { credentials: 'include' }).then(r => r.json()),
      fetch('/api/reservations', { credentials: 'include' }).then(r => r.json()),
      fetch('/api/publications', { credentials: 'include' }).then(r => r.json()),
    ]);

    setBooks(booksRes);
    setTransactions(txRes);
    setReservations(resRes);
    setPublications(pubRes);
  } catch (err) {
    console.error('Error fetching data:', err);
  } finally {
    setLoading(false);
  }
};
const handleLogin = async (
  userId: string,
  password: string,
  role: 'student' | 'admin'
) => {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ userId, password, role }),
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || 'Invalid ID or password');
  }

  setCurrentUser(data.user);

  setActiveTab(
    data.user.role === 'admin' ? 'admin-dashboard' : 'catalog'
  );

  await fetchInitialData();
};

const handleLogout = async () => {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
  } catch (error) {
    console.error('Logout failed:', error);
  }

  setCurrentUser(null);
  setBooks([]);
  setTransactions([]);
  setReservations([]);
  setNotifications([]);
  setPublications([]);
  setSelectedBook(null);
  setIsQRScannerOpen(false);
  setActiveTab('catalog');
};
// Fetch notifications for the logged-in user
useEffect(() => {
  if (currentUser) {
    fetchNotifications();
  } else {
    setNotifications([]);
  }
}, [currentUser?.id]);
  const fetchNotifications = async () => {
  if (!currentUser) return;

  try {
    const res = await fetch(
      `/api/notifications/${currentUser.id}`,
      {
        credentials: 'include',
      }
    );

    if (!res.ok) return;

    const data = await res.json();

    if (Array.isArray(data)) {
      setNotifications(data);
    }
  } catch (error) {
    console.error('Error fetching notifications:', error);
  }
};

 

  // Borrow Book Handler
  const handleBorrowBook = async (book: Book) => {
    if (!currentUser) return;
    try {
      const res = await fetch('/api/transactions/borrow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          bookId: book.id,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        alert(errData.error || 'Unable to borrow book');
        return;
      }

      const newTx = await res.json();
      setTransactions(prev => [newTx, ...prev]);

      // Decrement available copies locally
      setBooks(prev =>
        prev.map(b => (b.id === book.id ? { ...b, availableCopies: Math.max(0, b.availableCopies - 1) } : b))
      );

      // Close modal if open
      setSelectedBook(null);

      // Celebrate
      fireConfetti();
      showToast(`Success! "${book.title}" issued for 14 days.`);
    } catch (err) {
      alert('Failed to issue book');
    }
  };

  // Return Book Handler
  const handleReturnBook = async (tx: BorrowTransaction) => {
    try {
      const res = await fetch('/api/transactions/return', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactionId: tx.id }),
      });

      const updatedTx = await res.json();
      setTransactions(prev => prev.map(t => (t.id === tx.id ? updatedTx : t)));

      // Increment available copies locally
      setBooks(prev =>
        prev.map(b => (b.id === tx.bookId ? { ...b, availableCopies: Math.min(b.totalCopies, b.availableCopies + 1) } : b))
      );

      if (updatedTx.fineAmount > 0) {
        showToast(`Book returned! Late fine of $${updatedTx.fineAmount.toFixed(2)} recorded.`);
      } else {
        showToast(`Book "${tx.bookTitle}" successfully returned. Thank you!`);
      }
    } catch (e) {
      alert('Return failed');
    }
  };

  // Renew Book (+14 days)
  const handleRenewBook = async (tx: BorrowTransaction) => {
    try {
      const res = await fetch(`/api/transactions/${tx.id}/renew`, {
        method: 'POST',
      });
      const updated = await res.json();
      setTransactions(prev => prev.map(t => (t.id === tx.id ? updated : t)));
      showToast('Loan renewed for an additional 14 days!');
    } catch (e) {
      alert('Renewal failed');
    }
  };

  // Pay Fine
  const handlePayFine = async (tx: BorrowTransaction) => {
    try {
      const res = await fetch(`/api/transactions/${tx.id}/pay-fine`, {
        method: 'POST',
      });
      const updated = await res.json();
      setTransactions(prev => prev.map(t => (t.id === tx.id ? updated : t)));

      // Update student total fines paid
      setCurrentUser(u => {
  if (!u) return null;

  return {
    ...u,
    totalFinesPaid: u.totalFinesPaid + tx.fineAmount,
  };
});

      fireConfetti();
      showToast(`Fine of $${tx.fineAmount.toFixed(2)} paid. Receipt generated!`);
    } catch (e) {
      alert('Payment processing failed');
    }
  };

  // Reserve Book (Join Queue)
  const handleReserveBook = async (book: Book) => {
    if (!currentUser) return;
    try {
      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          bookId: book.id,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.error || 'Reservation failed');
        return;
      }

      const newReservation = await res.json();
      setReservations(prev => [...prev, newReservation]);
      setSelectedBook(null);
      showToast(`Reserved! You are #${newReservation.queuePosition} in line for "${book.title}".`);
    } catch (e) {
      alert('Failed to reserve book');
    }
  };

  // Cancel Reservation
  const handleCancelReservation = async (reservation: Reservation) => {
    try {
      await fetch(`/api/reservations/${reservation.id}`, { method: 'DELETE' });
      setReservations(prev => prev.filter(r => r.id !== reservation.id));
      showToast('Reservation hold cancelled.');
    } catch (e) {
      alert('Failed to cancel reservation');
    }
  };

  // Claim Reserved Book (when ready for pickup)
  const handleClaimReservedBook = async (reservation: Reservation) => {
    const book = books.find(b => b.id === reservation.bookId);
    if (!book) return;

    // Issue book
    await handleBorrowBook(book);
    // Mark reservation fulfilled
    setReservations(prev =>
      prev.map(r => (r.id === reservation.id ? { ...r, status: 'fulfilled' } : r))
    );
  };

  // Add New Book (Admin)
  const handleAddNewBook = async (bookData: any) => {
    try {
      const res = await fetch('/api/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bookData),
      });
      const created = await res.json();
      setBooks(prev => [created, ...prev]);
      fireConfetti();
      showToast(`Book "${created.title}" added to library catalog!`);
    } catch (e) {
      alert('Failed to catalog book');
    }
  };

  // Delete Book (Admin)
  const handleDeleteBook = async (bookId: string) => {
    try {
      await fetch(`/api/books/${bookId}`, { method: 'DELETE' });
      setBooks(prev => prev.filter(b => b.id !== bookId));
      showToast('Book removed from library catalog.');
    } catch (e) {
      alert('Failed to delete book');
    }
  };

  // Publish Paper
  const handlePublishPaper = async (pubData: any) => {
    if (!currentUser) return;
    try {
      const res = await fetch('/api/publications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...pubData,
          authorId: currentUser.id,
          authorName: currentUser.name,
          authorDept: currentUser.department,
        }),
      });
      const created = await res.json();
      setPublications(prev => [created, ...prev]);
      fireConfetti();
      showToast('Paper successfully published to university E-Library repository!');
    } catch (e) {
      alert('Failed to publish article');
    }
  };

  // Like Paper
  const handleLikePaper = async (pubId: string) => {
    if (!currentUser) return;
    try {
      const res = await fetch(`/api/publications/${pubId}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id }),
      });
      const updated = await res.json();
      setPublications(prev => prev.map(p => (p.id === pubId ? updated : p)));
    } catch (e) {
      console.error(e);
    }
  };

  // Submit Book Review
  const handleReviewSubmit = async (bookId: string, rating: number, comment: string) => {
    if (!currentUser) return;
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookId,
          userId: currentUser.id,
          userName: currentUser.name,
          userAvatar: currentUser.avatarUrl,
          userDept: currentUser.department,
          rating,
          comment,
        }),
      });
      const newReview = await res.json();

      // Recalculate book average rating locally
      setBooks(prev =>
        prev.map(b => {
          if (b.id === bookId) {
            const newCount = b.reviewCount + 1;
            const newAvg = Number(((b.rating * b.reviewCount + rating) / newCount).toFixed(1));
            return { ...b, reviewCount: newCount, rating: newAvg };
          }
          return b;
        })
      );

      fireConfetti();
      showToast('Thank you for rating and reviewing this book!');
    } catch (e) {
      alert('Failed to submit review');
    }
  };

  // QR Barcode Scanned callback
  const handleBookScanned = (book: Book, action: 'issue' | 'return' | 'view') => {
    if (action === 'issue') {
      handleBorrowBook(book);
    } else if (action === 'return') {
      const activeTx = transactions.find(
        t => t.bookId === book.id && (t.status === 'borrowed' || t.status === 'overdue')
      );
      if (activeTx) {
        handleReturnBook(activeTx);
      } else {
        alert(`No active borrower on record for "${book.title}".`);
      }
    } else {
      setSelectedBook(book);
    }
  };

  // Mark notification read
  const handleMarkNotificationRead = async (id: string) => {
    try {
      await fetch(`/api/notifications/${id}/read`, { method: 'POST' });
      setNotifications(prev =>
        prev.map(n => (n.id === id ? { ...n, read: true } : n))
      );
    } catch (e) {
      console.error(e);
    }
  };

  const handleClearAllNotifications = () => {
    setNotifications([]);
  };

  // Update Reading Goal target
 const handleUpdateGoal = (newGoal: number) => {
  setCurrentUser(u => {
    if (!u) return null;

    return {
      ...u,
      readingGoal: {
        ...u.readingGoal,
        monthlyTarget: newGoal,
      },
    };
  });

  showToast(`Monthly goal adjusted to ${newGoal} books!`);
};

const isSelectedBookBorrowed = selectedBook && currentUser
  ? transactions.some(
      t =>
        t.bookId === selectedBook.id &&
        t.userId === currentUser.id &&
        (t.status === 'borrowed' || t.status === 'overdue')
    )
  : false;

const isSelectedBookReserved = selectedBook && currentUser
  ? reservations.some(
      r =>
        r.bookId === selectedBook.id &&
        r.userId === currentUser.id &&
        (r.status === 'waiting' || r.status === 'ready_for_pickup')
    )
  : false;

const reservationsCountForSelectedBook = selectedBook
  ? reservations.filter(
      r => r.bookId === selectedBook.id && r.status === 'waiting'
    ).length
  : 0;
  
      // Show loading screen while checking login session
if (authChecking) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100">
      <div className="text-center">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>

        <p className="text-sm text-slate-500">
          Checking login...
        </p>
      </div>
    </div>
  );
}


// Show login page if user is not logged in
if (!currentUser) {
  return <Login onLogin={handleLogin} />;
}
return (
    <div className="min-h-screen bg-slate-100/70 text-slate-800 flex flex-col font-sans">
      
      {/* Toast Notification Banner */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-3 rounded-2xl shadow-xl border border-slate-700 animate-in slide-in-from-bottom-4 duration-200 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping"></span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Header */}
      <Header
        currentUser={currentUser}
        onLogout={handleLogout}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenQRScanner={() => setIsQRScannerOpen(true)}
        notifications={notifications}
        onMarkNotificationRead={handleMarkNotificationRead}
        onClearAllNotifications={handleClearAllNotifications}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {loading ? (
          <div className="h-96 flex flex-col items-center justify-center gap-3 text-slate-400">
            <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs font-medium">Connecting to campus library server...</p>
          </div>
        ) : (
          <>
            {activeTab === 'catalog' && (
              <BookCatalogView
                books={books}
                currentUser={currentUser}
                transactions={transactions}
                reservations={reservations}
                onSelectBook={setSelectedBook}
                onShowQR={setSelectedBook}
                onQuickBorrow={handleBorrowBook}
                onQuickReserve={handleReserveBook}
                onOpenAIRecommendations={() => setActiveTab('recommendations')}
              />
            )}

            {activeTab === 'my-library' && (
              <MyLibraryView
                currentUser={currentUser}
                transactions={transactions}
                onReturnBook={handleReturnBook}
                onPayFine={handlePayFine}
                onOpenQRScanner={() => setIsQRScannerOpen(true)}
                onRenewBook={handleRenewBook}
              />
            )}

            {activeTab === 'recommendations' && (
              <AIRecommendationsView
                currentUser={currentUser}
                onSelectBook={setSelectedBook}
                onBorrowBook={handleBorrowBook}
              />
            )}

            {activeTab === 'reservations' && (
              <ReservationsView
                currentUser={currentUser}
                reservations={reservations}
                onCancelReservation={handleCancelReservation}
                onClaimReservedBook={handleClaimReservedBook}
              />
            )}

            {activeTab === 'reading-dashboard' && (
              <GamificationView
                currentUser={currentUser}
                onUpdateGoal={handleUpdateGoal}
              />
            )}

            {activeTab === 'publications' && (
              <PublicationsView
                currentUser={currentUser}
                publications={publications}
                onPublishNew={handlePublishPaper}
                onLikePublication={handleLikePaper}
              />
            )}

            {activeTab === 'admin-dashboard' && (
              <AdminDashboard
                currentUser={currentUser}
                books={books}
                transactions={transactions}
                onAddNewBook={handleAddNewBook}
                onDeleteBook={handleDeleteBook}
                onOpenQRScanner={() => setIsQRScannerOpen(true)}
              />
            )}
          </>
        )}
      </main>

      {/* Book Detail & Reviews Modal */}
      {selectedBook && (
        <BookDetailModal
          book={selectedBook}
          onClose={() => setSelectedBook(null)}
          currentUser={currentUser}
          onBorrow={handleBorrowBook}
          onReserve={handleReserveBook}
          isAlreadyBorrowed={isSelectedBookBorrowed}
          isAlreadyReserved={isSelectedBookReserved}
          onReviewSubmitted={handleReviewSubmit}
          reservationsCountForBook={reservationsCountForSelectedBook}
        />
      )}

      {/* QR Code Camera / Demo Scanner Modal */}
      <QRScannerModal
        isOpen={isQRScannerOpen}
        onClose={() => setIsQRScannerOpen(false)}
        books={books}
        onBookScanned={handleBookScanned}
      />

      {/* Modern Footer */}
      <footer className="bg-white border-t border-slate-200 mt-12 py-6 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>© 2026 SmartLib: AI-Powered Library Management System. University Academic Network.</p>
          <div className="flex items-center gap-4 text-slate-500">
            <span>Fast Automated FIFO Queues</span>
            <span>•</span>
            <span>QR Barcode Tracking</span>
            <span>•</span>
            <span>Gemini AI Assistance</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
export default App;
