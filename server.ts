import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import {
  loadLibraryData,
  persistLibraryData,
  initializeDefaultCredentials,
  getUserCredential,
  saveAuthSession,
  getAuthSession,
  deleteAuthSession,
  deleteExpiredSessions,
  type LibraryData,
} from './src/database';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import {
  INITIAL_BOOKS,
  INITIAL_USERS,
  INITIAL_TRANSACTIONS,
  INITIAL_RESERVATIONS,
  INITIAL_REVIEWS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PUBLICATIONS
} from './src/mockData';
import { Book, BorrowTransaction, Reservation, Review, NotificationItem, Publication, User } from './src/types';
import {
  randomBytes,
  createHash,
  scryptSync,
  timingSafeEqual,
} from 'crypto';
const app = express();
const PORT = 3000;

app.use(express.json());
console.log(
  process.env.GEMINI_API_KEY
    ? 'Gemini API key loaded successfully'
    : 'Gemini API key missing!'
);
// In-Memory state with initial seed data
// Persistent SQLite state
let books: LibraryData['books'] = [];
let users: LibraryData['users'] = [];
let transactions: LibraryData['transactions'] = [];
let reservations: LibraryData['reservations'] = [];
let reviews: LibraryData['reviews'] = [];
let notifications: LibraryData['notifications'] = [];
let publications: LibraryData['publications'] = [];

async function saveLibraryData(): Promise<void> {
  await persistLibraryData({
    books,
    users,
    transactions,
    reservations,
    reviews,
    notifications,
    publications,
  });
}
// -------------------------------------------------------------
// AUTHENTICATION
// -------------------------------------------------------------

const SESSION_COOKIE = 'smartlib_session';
const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;

type AuthRequest = Request & {
  authUser?: User;
};

function getCookie(req: Request, name: string): string | undefined {
  const cookies = req.headers.cookie?.split(';') || [];

  const cookie = cookies.find(item =>
    item.trim().startsWith(`${name}=`)
  );

  return cookie?.split('=').slice(1).join('=');
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

async function requireAuth(req: Request, res: Response, next: express.NextFunction) {
  try {
    const token = getCookie(req, SESSION_COOKIE);

    if (!token) {
      return res.status(401).json({ error: 'Please log in first.' });
    }

    const session = await getAuthSession(hashToken(token));

    if (!session || session.expires_at <= Date.now()) {
      if (session) {
        await deleteAuthSession(session.token_hash);
      }

      res.clearCookie(SESSION_COOKIE, { path: '/' });

      return res.status(401).json({
        error: 'Session expired. Please log in again.',
      });
    }

    const user = users.find(u => u.id === session.user_id);

    if (!user) {
      await deleteAuthSession(session.token_hash);

      return res.status(401).json({
        error: 'Account not found.',
      });
    }

    (req as AuthRequest).authUser = user;
    next();
  } catch (error) {
    next(error);
  }
}
function requireAdmin(req: Request, res: Response, next: express.NextFunction) {
  const user = (req as AuthRequest).authUser;

  if (!user || user.role !== 'admin') {
    return res.status(403).json({
      error: 'Librarian access required.'
    });
  }

  next();
}
function requireStudent(req: Request, res: Response, next: express.NextFunction) {
  const user = (req as AuthRequest).authUser;

  if (!user || user.role !== 'student') {
    return res.status(403).json({ error: 'Student access required.' });
  }

  next();
}
// LOGIN API
app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const { userId, password, role } = req.body;

    if (!userId || !password || !role) {
      return res.status(400).json({
        error: 'ID, password and role are required.'
      });
    }

    const user = users.find(
      u => u.id === userId && u.role === role
    );

    if (!user) {
      return res.status(401).json({
        error: 'Invalid ID, password or role.'
      });
    }

    const credential = await getUserCredential(user.id);

    if (!credential) {
      return res.status(401).json({
        error: 'Account credentials not configured.'
      });
    }

    const [salt, storedHash] = credential.password_hash.split(':');

    if (!salt || !storedHash) {
      return res.status(401).json({
        error: 'Invalid account credentials.'
      });
    }

    const suppliedHash = scryptSync(password, salt, 64);
    const expectedHash = Buffer.from(storedHash, 'hex');

    if (
      expectedHash.length !== suppliedHash.length ||
      !timingSafeEqual(expectedHash, suppliedHash)
    ) {
      return res.status(401).json({
        error: 'Invalid ID, password or role.'
      });
    }

    const token = randomBytes(32).toString('hex');
    const tokenHash = hashToken(token);
    const expiresAt = Date.now() + SESSION_DURATION;

    await saveAuthSession(tokenHash, user.id, expiresAt);

    res.cookie(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_DURATION,
    });

    return res.json({ user });

  } catch (error) {
    console.error('Login error:', error);

    return res.status(500).json({
      error: 'Unable to log in. Please try again.'
    });
  }
});
// CHECK CURRENT LOGIN
app.get('/api/auth/me', requireAuth, (req: Request, res: Response) => {
  res.json({
    user: (req as AuthRequest).authUser
  });
});
// LOGOUT API
app.post('/api/auth/logout', async (req: Request, res: Response) => {
  try {
    const token = getCookie(req, SESSION_COOKIE);

    if (token) {
      await deleteAuthSession(hashToken(token));
    }

    res.clearCookie(SESSION_COOKIE, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });

    return res.json({ success: true });

  } catch (error) {
    console.error('Logout error:', error);

    return res.status(500).json({
      error: 'Unable to log out. Please try again.'
    });
  }
});
// Gemini Client initialization
let aiClient: GoogleGenAI | null = null;
function getAIClient(): GoogleGenAI | null {
  if (!aiClient && process.env.GEMINI_API_KEY) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// Multi-model fallback runner to handle 503 "high demand" or rate limits gracefully
async function runGeminiWithFallback(params: {
  contents: any;
  config?: any;
  preferredModels?: string[];
}): Promise<string | null> {
  const ai = getAIClient();

  if (!ai || !process.env.GEMINI_API_KEY) {
    console.error('Gemini API key is missing.');
    return null;
  }

  const models = params.preferredModels || [
   'gemini-3.6-flash',
    'gemini-3.5-flash-lite',
    
    'gemini-3.8-flash'
  ];

  for (const model of models) {
    const startTime = Date.now();

    try {
      console.log(`Trying Gemini model: ${model}`);

      const response = await ai.models.generateContent({
        model,
        contents: params.contents,
        config: params.config,
      });

      const elapsed = Date.now() - startTime;

      if (response?.text) {
        console.log(
          `Gemini success: ${model} (${elapsed} ms)`
        );
        return response.text;
      }

      console.warn(
        `Empty Gemini response: ${model} (${elapsed} ms)`
      );

    } catch (err: any) {
      const elapsed = Date.now() - startTime;

      console.error(`Gemini failed: ${model}`);
      console.error(`Time taken: ${elapsed} ms`);
      console.error(`Status: ${err?.status || err?.code || 'Unknown'}`);
      console.error(`Reason: ${err?.message || err}`);
    }
  }

  console.error('All Gemini models failed.');
  return null;
}

// -------------------------------------------------------------
// REST API ROUTES
// -------------------------------------------------------------
// All remaining API routes require an authenticated session.

// Health check
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});
app.use('/api', requireAuth);
// Users
// GET CURRENT LOGGED-IN USER
app.get('/api/users/current', (req: Request, res: Response) => {
  const user = (req as AuthRequest).authUser;

  if (!user) {
    return res.status(401).json({
      error: 'User not authenticated'
    });
  }

  res.json(user);
});

app.put('/api/users/:id/goal', requireStudent, async (req: Request, res: Response) => {
  try {
    const currentUser = (req as AuthRequest).authUser!;

    if (req.params.id !== currentUser.id) {
      return res.status(403).json({
        error: 'You can only update your own reading goal.'
      });
    }

    const { monthlyTarget } = req.body;
    const user = users.find(u => u.id === currentUser.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    user.readingGoal.monthlyTarget =
      Number(monthlyTarget) || user.readingGoal.monthlyTarget;

    await saveLibraryData();

    res.json(user);

  } catch (error) {
    console.error('Error updating reading goal:', error);
    res.status(500).json({ error: 'Failed to update reading goal' });
  }
});

// Books CRUD & Filtering
app.get('/api/books', (req: Request, res: Response) => {
  const { q, category, availableOnly } = req.query;
  let results = [...books];

  if (category && category !== 'All') {
    results = results.filter(b => b.category.toLowerCase() === (category as string).toLowerCase());
  }

  if (availableOnly === 'true') {
    results = results.filter(b => b.availableCopies > 0);
  }

  if (q && typeof q === 'string') {
    const query = q.toLowerCase().trim();
    results = results.filter(b =>
      b.title.toLowerCase().includes(query) ||
      b.author.toLowerCase().includes(query) ||
      b.isbn.toLowerCase().includes(query) ||
      b.keywords.some(k => k.toLowerCase().includes(query)) ||
      b.category.toLowerCase().includes(query)
    );
  }

  res.json(results);
});

app.get('/api/books/:id', (req: Request, res: Response) => {
  const book = books.find(b => b.id === req.params.id);
  if (!book) return res.status(404).json({ error: 'Book not found' });
  res.json(book);
});

app.post('/api/books', requireAdmin, async (req: Request, res: Response) => {
  try {
    const {
      title, author, category, isbn, totalCopies,
      description, shelfLocation, coverUrl, pages, publishYear
    } = req.body;

    if (!title || !author || !category || !isbn) {
      return res.status(400).json({
        error: 'Missing required book fields'
      });
    }

    const copies = Number(totalCopies) || 1;

    const newBook: Book = {
      id: `book-${Date.now()}`,
      title,
      author,
      category,
      isbn,
      totalCopies: copies,
      availableCopies: copies,
      description: description || 'No synopsis provided.',
      coverUrl: coverUrl || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
      rating: 5.0,
      reviewCount: 0,
      publishYear: Number(publishYear) || new Date().getFullYear(),
      pages: Number(pages) || 250,
      shelfLocation: shelfLocation || 'General Collection',
      language: 'English',
      keywords: [
        category.toLowerCase(),
        author.toLowerCase(),
        ...title.toLowerCase().split(' ')
      ],
      trendingScore: 70,
    };

    books.unshift(newBook);

    await saveLibraryData();

    res.status(201).json(newBook);
  } catch (error) {
    console.error('Error adding book:', error);
    res.status(500).json({
      error: 'Failed to save book to database'
    });
  }
});

app.put('/api/books/:id', requireAdmin, async (req: Request, res: Response) => {
  try {
    const index = books.findIndex(b => b.id === req.params.id);

    if (index === -1) {
      return res.status(404).json({ error: 'Book not found' });
    }

    books[index] = {
      ...books[index],
      ...req.body,
      id: books[index].id
    };

    await saveLibraryData();

    res.json(books[index]);
  } catch (error) {
    console.error('Error updating book:', error);
    res.status(500).json({
      error: 'Failed to update book in database'
    });
  }
});
app.delete('/api/books/:id', requireAdmin, async (req: Request, res: Response) => {
  try {
    const index = books.findIndex(b => b.id === req.params.id);

    if (index === -1) {
      return res.status(404).json({ error: 'Book not found' });
    }

    const bookId = req.params.id;

    const activeBorrow = transactions.some(
      txn => txn.bookId === bookId && txn.status !== 'returned'
    );

    if (activeBorrow) {
      return res.status(400).json({
        error: 'Cannot delete this book because it is currently borrowed.'
      });
    }

    const activeReservation = reservations.some(
      reservation =>
        reservation.bookId === bookId &&
        (reservation.status === 'waiting' || reservation.status === 'ready_for_pickup')
    );

    if (activeReservation) {
      return res.status(400).json({
        error: 'Cannot delete this book because it has active reservations.'
      });
    }

    const deleted = books.splice(index, 1)[0];

    await saveLibraryData();

    res.json({ message: 'Book removed', book: deleted });

  } catch (error) {
    console.error('Error deleting book:', error);
    res.status(500).json({ error: 'Failed to delete book' });
  }
});
// Helper: Common Borrow Logic
async function executeBorrow(
  bookId: string,
  userId: string,
  res: Response
): Promise<BorrowTransaction | null> {
  try {
    const book = books.find(b => b.id === bookId);

    if (!book) {
      res.status(404).json({ error: 'Book not found' });
      return null;
    }

    const student = users.find(u => u.id === userId);

    if (!student || student.role !== 'student') {
      res.status(404).json({ error: 'Student account not found' });
      return null;
    }

    if (book.availableCopies <= 0) {
      res.status(400).json({
        error: 'No copies currently available. You can reserve this book to join the waitlist.'
      });
      return null;
    }

    book.availableCopies -= 1;

    const now = new Date();
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 14);

    const txn: BorrowTransaction = {
      id: `txn-${Date.now()}`,
      userId: student.id,
      userName: student.name,
      bookId: book.id,
      bookTitle: book.title,
      bookAuthor: book.author,
      bookCover: book.coverUrl,
      issueDate: now.toISOString(),
      dueDate: dueDate.toISOString(),
      status: 'borrowed',
      fineAmount: 0,
      finePaid: false,
    };

    transactions.unshift(txn);

    const notif: NotificationItem = {
      id: `notif-${Date.now()}`,
      userId: student.id,
      type: 'system',
      title: 'Book Issued Successfully',
      message: `You borrowed "${book.title}". Please return by ${dueDate.toLocaleDateString()}.`,
      timestamp: now.toISOString(),
      read: false,
      bookId: book.id,
    };

    notifications.unshift(notif);

    await saveLibraryData();

    return txn;
  } catch (error) {
    console.error('Error borrowing book:', error);
    res.status(500).json({
      error: 'Failed to save borrowing details'
    });
    return null;
  }
}

// Book Issue Routes (supports both endpoints)
// Book Issue Routes (supports both endpoints)
app.post('/api/books/:id/issue', requireStudent, async (req: Request, res: Response) => {
  const user = (req as AuthRequest).authUser!;

  const txn = await executeBorrow(req.params.id, user.id, res);

  if (txn) {
    const book = books.find(b => b.id === req.params.id);
    res.status(201).json({
      transaction: txn,
      updatedBook: book
    });
  }
});

app.post('/api/transactions/borrow', requireStudent, async (req: Request, res: Response) => {
  const { bookId } = req.body;
  const user = (req as AuthRequest).authUser!;

  if (!bookId) {
    return res.status(400).json({ error: 'Book ID is required' });
  }

  const txn = await executeBorrow(bookId, user.id, res);

  if (txn) {
    res.status(201).json(txn);
  }
});

// Helper: Common Return Logic
async function executeReturn(
  bookId: string | undefined,
  transactionId: string | undefined,
  res: Response
): Promise<BorrowTransaction | null> {
  try {
    let txn = transactionId
      ? transactions.find(t => t.id === transactionId)
      : null;

    if (!txn && bookId) {
      txn = transactions.find(
        t => t.bookId === bookId && t.status !== 'returned'
      );
    }

    if (!txn) {
      res.status(404).json({
        error: 'Active borrowing transaction not found'
      });
      return null;
    }
    if (txn.status === 'returned') {
  res.status(400).json({
    error: 'This book has already been returned.'
  });
  return null;
}


    const book = books.find(b => b.id === txn!.bookId);

    if (!book) {
      res.status(404).json({
        error: 'Associated book record not found'
      });
      return null;
    }

    const returnDate = new Date();
    const dueDate = new Date(txn.dueDate);
    let fine = 0;

    if (returnDate.getTime() > dueDate.getTime()) {
      const diffMs = returnDate.getTime() - dueDate.getTime();
      const overdueDays = Math.ceil(
        diffMs / (1000 * 60 * 60 * 24)
      );
      fine = Math.max(0, overdueDays * 0.50);
    }

    txn.returnDate = returnDate.toISOString();
    txn.status = 'returned';
    txn.fineAmount = fine;
    txn.finePaid = fine === 0;

    const waitingQueue = reservations
      .filter(r => r.bookId === book.id && r.status === 'waiting')
      .sort((a, b) => a.queuePosition - b.queuePosition);

    if (waitingQueue.length > 0) {
      const nextReservation = waitingQueue[0];
      nextReservation.status = 'ready_for_pickup';

      const holdExpiry = new Date();
      holdExpiry.setDate(holdExpiry.getDate() + 3);
      nextReservation.expiryDate = holdExpiry.toISOString();

      waitingQueue.slice(1).forEach((r, idx) => {
        r.queuePosition = idx + 1;
      });

      notifications.unshift({
        id: `notif-${Date.now()}-res`,
        userId: nextReservation.userId,
        type: 'reservation_ready',
        title: 'Reserved Book Ready for Pickup! 📖',
        message: `"${book.title}" is now held for you at the library circulation desk. Please collect by ${holdExpiry.toLocaleDateString()}.`,
        timestamp: new Date().toISOString(),
        read: false,
        bookId: book.id,
      });
    } else {
      book.availableCopies = Math.min(
        book.totalCopies,
        book.availableCopies + 1
      );
    }

    await saveLibraryData();

    return txn;
  } catch (error) {
    console.error('Error returning book:', error);
    res.status(500).json({
      error: 'Failed to save return details'
    });
    return null;
  }
}

// Book Return Routes (supports both endpoints)
app.post('/api/books/:id/return', requireAdmin, async (req: Request, res: Response) => {
  const { transactionId } = req.body;

  const txn = await executeReturn(
    req.params.id,
    transactionId,
    res
  );

  if (txn) {
    const book = books.find(b => b.id === txn.bookId);

    res.json({
      transaction: txn,
      updatedBook: book,
      fineGenerated: txn.fineAmount
    });
  }
});

app.post('/api/transactions/return', requireAdmin, async (req: Request, res: Response) => {
  const { transactionId, bookId } = req.body;

  const txn = await executeReturn(
    bookId,
    transactionId,
    res
  );

  if (txn) {
    res.json(txn);
  }
});

// Renew Transaction (+14 days)
app.post('/api/transactions/:id/renew', requireStudent, async (req: Request, res: Response) => {
  try {
    const currentUser = (req as AuthRequest).authUser!;

    const txn = transactions.find(t => t.id === req.params.id);

    if (!txn) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    // Students can renew only their own transactions.
    if (txn.userId !== currentUser.id) {
      return res.status(403).json({
        error: 'You cannot renew another student’s transaction.'
      });
    }

    if (txn.fineAmount > 0 && !txn.finePaid) {
      return res.status(400).json({
        error: 'Please clear the pending fine before renewing.'
      });
    }

    if (txn.status !== 'borrowed') {
      return res.status(400).json({
        error: 'Only active borrowed books can be renewed.'
      });
    }

    const currentDue = new Date(txn.dueDate);
    currentDue.setDate(currentDue.getDate() + 14);
    txn.dueDate = currentDue.toISOString();

    await saveLibraryData();

    res.json(txn);

  } catch (error) {
    console.error('Error renewing book:', error);
    res.status(500).json({ error: 'Failed to renew book' });
  }
});
// Pay Fine
app.post('/api/transactions/:id/pay-fine', requireStudent, async (req: Request, res: Response) => {
  try {
    const currentUser = (req as AuthRequest).authUser!;

    const txn = transactions.find(t => t.id === req.params.id);

    if (!txn) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    // Students can pay only their own fines.
    if (txn.userId !== currentUser.id) {
      return res.status(403).json({
        error: 'You cannot pay another student’s fine.'
      });
    }

    if (txn.finePaid) {
      return res.status(400).json({
        error: 'This fine has already been paid.'
      });
    }

    if (txn.fineAmount <= 0) {
      return res.status(400).json({
        error: 'There is no pending fine to pay.'
      });
    }

    txn.finePaid = true;

    const user = users.find(u => u.id === currentUser.id);

    if (user) {
      user.totalFinesPaid += txn.fineAmount;
      user.activeFines = Math.max(0, user.activeFines - txn.fineAmount);
    }

    notifications.unshift({
      id: `notif-${Date.now()}`,
      userId: currentUser.id,
      type: 'system',
      title: 'Fine Payment Confirmed',
      message: `Receipt #${txn.id.slice(-6).toUpperCase()}: Fee of ₹${txn.fineAmount.toFixed(2)} for "${txn.bookTitle}" has been cleared.`,
      timestamp: new Date().toISOString(),
      read: false,
    });

    await saveLibraryData();

    res.json(txn);

  } catch (error) {
    console.error('Error processing fine payment:', error);
    res.status(500).json({ error: 'Failed to process fine payment' });
  }
});
// Transactions list
app.get('/api/transactions', (req: Request, res: Response) => {
  const currentUser = (req as AuthRequest).authUser;

  if (!currentUser) {
    return res.status(401).json({ error: 'User not authenticated.' });
  }

  // Librarian can view all transactions or filter by user ID.
  if (currentUser.role === 'admin') {
    const { userId } = req.query;

    if (typeof userId === 'string') {
      return res.json(transactions.filter(t => t.userId === userId));
    }

    return res.json(transactions);
  }

  // Students can view only their own transactions.
  res.json(transactions.filter(t => t.userId === currentUser.id));
});

// Helper: Common Reservation Logic
async function executeReservation(
  bookId: string,
  userId: string,
  res: Response
): Promise<Reservation | null> {
  try {
    const book = books.find(b => b.id === bookId);

    if (!book) {
      res.status(404).json({ error: 'Book not found' });
      return null;
    }

    const student = users.find(u => u.id === userId);

    if (!student || student.role !== 'student') {
      res.status(404).json({ error: 'Student account not found' });
      return null;
    }

    const existingRes = reservations.find(
      r => r.bookId === book.id &&
           r.userId === student.id &&
           r.status === 'waiting'
    );

    if (existingRes) {
      res.status(400).json({
        error: `You are already in queue at position #${existingRes.queuePosition}`
      });
      return null;
    }

    const currentQueueCount = reservations.filter(
      r => r.bookId === book.id && r.status === 'waiting'
    ).length;

    const newPosition = currentQueueCount + 1;

    const newReservation: Reservation = {
      id: `res-${Date.now()}`,
      userId: student.id,
      userName: student.name,
      bookId: book.id,
      bookTitle: book.title,
      bookCover: book.coverUrl,
      reservationDate: new Date().toISOString(),
      queuePosition: newPosition,
      status: 'waiting',
    };

    reservations.push(newReservation);

    notifications.unshift({
      id: `notif-${Date.now()}`,
      userId: student.id,
      type: 'system',
      title: 'Book Reserved in Waiting List',
      message: `You joined the queue for "${book.title}". Your queue priority is #${newPosition}.`,
      timestamp: new Date().toISOString(),
      read: false,
      bookId: book.id,
    });

    await saveLibraryData();

    return newReservation;
  } catch (error) {
    console.error('Error reserving book:', error);
    res.status(500).json({
      error: 'Failed to save reservation'
    });
    return null;
  }
}

// Reservation Routes
app.get('/api/reservations', (req: Request, res: Response) => {
  const currentUser = (req as AuthRequest).authUser;

  if (!currentUser) {
    return res.status(401).json({ error: 'User not authenticated.' });
  }

  // Librarian can view all reservations or filter by user ID.
  if (currentUser.role === 'admin') {
    const { userId } = req.query;

    if (typeof userId === 'string') {
      return res.json(reservations.filter(r => r.userId === userId));
    }

    return res.json(reservations);
  }

  // Students can view only their own reservations.
  res.json(reservations.filter(r => r.userId === currentUser.id));
});

// Create reservation – students can reserve for themselves only.
// Reservation Routes
app.post('/api/reservations', requireStudent, async (req: Request, res: Response) => {
  const { bookId } = req.body;
  const currentUser = (req as AuthRequest).authUser!;

  if (!bookId) {
    return res.status(400).json({ error: 'Book ID is required' });
  }

  const reservation = await executeReservation(
    bookId,
    currentUser.id,
    res
  );

  if (reservation) {
    res.status(201).json(reservation);
  }
});

app.post('/api/books/:id/reserve', requireStudent, async (req: Request, res: Response) => {
  const currentUser = (req as AuthRequest).authUser!;

  const reservation = await executeReservation(
    req.params.id,
    currentUser.id,
    res
  );

  if (reservation) {
    res.status(201).json({
      reservation,
      queuePosition: reservation.queuePosition
    });
  }
});

async function executeCancelReservation(
  id: string,
  res: Response
): Promise<Reservation | null> {
  try {
    const resIndex = reservations.findIndex(r => r.id === id);

    if (resIndex === -1) {
      res.status(404).json({ error: 'Reservation not found' });
      return null;
    }

    const cancelled = reservations[resIndex];
    cancelled.status = 'cancelled';

    // Re-adjust queue positions of others waiting for same book
    const waiting = reservations
      .filter(r => r.bookId === cancelled.bookId && r.status === 'waiting')
      .sort((a, b) => a.queuePosition - b.queuePosition);

    waiting.forEach((r, idx) => {
      r.queuePosition = idx + 1;
    });

    await saveLibraryData();

    return cancelled;
  } catch (error) {
    console.error('Error cancelling reservation:', error);
    res.status(500).json({
      error: 'Failed to cancel reservation'
    });
    return null;
  }
}

// Delete reservation
app.delete('/api/reservations/:id', async (req: Request, res: Response) => {
  const currentUser = (req as AuthRequest).authUser!;

  const existingReservation = reservations.find(
    r => r.id === req.params.id
  );

  if (!existingReservation) {
    return res.status(404).json({ error: 'Reservation not found.' });
  }

  if (
    currentUser.role !== 'admin' &&
    existingReservation.userId !== currentUser.id
  ) {
    return res.status(403).json({
      error: 'You cannot cancel this reservation.'
    });
  }

  const cancelled = await executeCancelReservation(req.params.id, res);

  if (cancelled) {
    res.json({
      message: 'Reservation cancelled',
      reservation: cancelled
    });
  }
});

// Cancel reservation – students can cancel their own;
// librarians can cancel any reservation.
app.post('/api/reservations/:id/cancel', async (req: Request, res: Response) => {
  const currentUser = (req as AuthRequest).authUser!;

  const existingReservation = reservations.find(
    r => r.id === req.params.id
  );

  if (!existingReservation) {
    return res.status(404).json({
      error: 'Reservation not found.'
    });
  }

  if (
    currentUser.role !== 'admin' &&
    existingReservation.userId !== currentUser.id
  ) {
    return res.status(403).json({
      error: 'You cannot cancel this reservation.'
    });
  }

  const cancelled = await executeCancelReservation(req.params.id, res);

  if (cancelled) {
    res.json({
      message: 'Reservation cancelled',
      reservation: cancelled
    });
  }
});
// Notifications Endpoints (supports both /api/notifications and /api/notifications/:userId)
app.get('/api/notifications', (req: Request, res: Response) => {
  const currentUser = (req as AuthRequest).authUser;

  if (!currentUser) {
    return res.status(401).json({ error: 'User not authenticated.' });
  }

  // Librarian can view all notifications or filter by user ID.
  if (currentUser.role === 'admin') {
    const { userId } = req.query;

    if (typeof userId === 'string') {
      return res.json(
        notifications.filter(n => n.userId === userId)
      );
    }

    return res.json(notifications);
  }

  // Students can view only their own notifications.
  res.json(
    notifications.filter(n => n.userId === currentUser.id)
  );
});

app.get('/api/notifications/:userId', (req: Request, res: Response) => {
  const currentUser = (req as AuthRequest).authUser!;
  const { userId } = req.params;

  if (
    currentUser.role !== 'admin' &&
    currentUser.id !== userId
  ) {
    return res.status(403).json({
      error: 'You cannot access another user’s notifications.'
    });
  }

  res.json(
    notifications.filter(n => n.userId === userId)
  );
});

async function markNotifRead(id: string, res: Response) {
  try {
    const notif = notifications.find(n => n.id === id);

    if (!notif) {
      return res.status(404).json({
        error: 'Notification not found'
      });
    }

    notif.read = true;

    await saveLibraryData();

    return res.json({
      success: true,
      notification: notif
    });
  } catch (error) {
    console.error('Error updating notification:', error);
    return res.status(500).json({
      error: 'Failed to update notification'
    });
  }
}

// Mark notification as read
app.post('/api/notifications/:id/read', async (req: Request, res: Response) => {
  const currentUser = (req as AuthRequest).authUser!;

  const notification = notifications.find(
    n => n.id === req.params.id
  );

  if (!notification) {
    return res.status(404).json({
      error: 'Notification not found.'
    });
  }

  if (
    currentUser.role !== 'admin' &&
    notification.userId !== currentUser.id
  ) {
    return res.status(403).json({
      error: 'You cannot update this notification.'
    });
  }

  await markNotifRead(req.params.id, res);
});

app.put('/api/notifications/:id/read', async (req: Request, res: Response) => {
  const currentUser = (req as AuthRequest).authUser!;

  const notification = notifications.find(
    n => n.id === req.params.id
  );

  if (!notification) {
    return res.status(404).json({
      error: 'Notification not found.'
    });
  }

  if (
    currentUser.role !== 'admin' &&
    notification.userId !== currentUser.id
  ) {
    return res.status(403).json({
      error: 'You cannot update this notification.'
    });
  }

  await markNotifRead(req.params.id, res);
});
app.post('/api/notifications/clear-all', async (req: Request, res: Response) => {
  try {
    const currentUser = (req as AuthRequest).authUser!;
    const { userId } = req.body;

    if (currentUser.role === 'admin') {
      if (userId) {
        notifications = notifications.filter(
          n => n.userId !== userId
        );
      } else {
        notifications = [];
      }
    } else {
      notifications = notifications.filter(
        n => n.userId !== currentUser.id
      );
    }

    await saveLibraryData();

    res.json({ success: true });
  } catch (error) {
    console.error('Error clearing notifications:', error);
    res.status(500).json({
      error: 'Failed to clear notifications'
    });
  }
});

app.delete('/api/notifications', async (req: Request, res: Response) => {
  try {
    const currentUser = (req as AuthRequest).authUser!;

    if (currentUser.role === 'admin') {
      const { userId } = req.query;

      if (typeof userId === 'string') {
        notifications = notifications.filter(n => n.userId !== userId);
      } else {
        notifications = [];
      }
    } else {
      // Students can clear only their own notifications.
      notifications = notifications.filter(
        n => n.userId !== currentUser.id
      );
    }

    await saveLibraryData();

    res.json({ success: true });

  } catch (error) {
    console.error('Error clearing notifications:', error);
    res.status(500).json({
      error: 'Failed to clear notifications'
    });
  }
});

// Reviews & Ratings
app.get('/api/books/:id/reviews', (req: Request, res: Response) => {
  const bookReviews = reviews.filter(r => r.bookId === req.params.id && r.status === 'approved');
  res.json(bookReviews);
});

async function executeAddReview(
  body: any,
  currentUser: User,
  res: Response
): Promise<Review | null> {
  try {
    const { bookId, rating, comment } = body;

    const book = books.find(b => b.id === bookId);

    if (!book) {
      res.status(404).json({ error: 'Book not found' });
      return null;
    }

    const newReview: Review = {
      id: `rev-${Date.now()}`,
      userId: currentUser.id,
      userName: currentUser.name,
      userAvatar: currentUser.avatarUrl,
      userDept: currentUser.department,
      bookId: book.id,
      rating: Math.min(5, Math.max(1, Number(rating) || 5)),
      comment: comment || 'Great read!',
      createdAt: new Date().toISOString(),
      helpfulCount: 0,
      status: 'approved',
    };

    reviews.unshift(newReview);

    // Recalculate book average rating
    const allBookReviews = reviews.filter(
      r => r.bookId === book.id
    );

    const totalStars = allBookReviews.reduce(
      (sum, r) => sum + r.rating,
      0
    );

    book.reviewCount = allBookReviews.length;
    book.rating = parseFloat(
      (totalStars / allBookReviews.length).toFixed(1)
    );

    await saveLibraryData();

    return newReview;
  } catch (error) {
    console.error('Error adding review:', error);
    res.status(500).json({
      error: 'Failed to save review'
    });
    return null;
  }
}

// Review Routes
app.post('/api/reviews', requireStudent, async (req: Request, res: Response) => {
  const currentUser = (req as AuthRequest).authUser!;

  const review = await executeAddReview(
    req.body,
    currentUser,
    res
  );

  if (review) {
    res.status(201).json(review);
  }
});

app.post('/api/books/:id/review', requireStudent, async (req: Request, res: Response) => {
  const currentUser = (req as AuthRequest).authUser!;

  const review = await executeAddReview(
    { ...req.body, bookId: req.params.id },
    currentUser,
    res
  );

  if (review) {
    const book = books.find(b => b.id === req.params.id);

    res.status(201).json({
      review,
      updatedRating: book?.rating,
      reviewCount: book?.reviewCount
    });
  }
});
// Publications (Articles & Case Studies)
app.get('/api/publications', (req: Request, res: Response) => {
  res.json(publications);
});

app.post('/api/publications', requireStudent, async (req: Request, res: Response) => {
  try {
    const { title, type, abstract, content, tags, relatedBookId } = req.body;
    const currentUser = (req as AuthRequest).authUser!;

    const user = users.find(u => u.id === currentUser.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!title || !abstract || !content) {
      return res.status(400).json({
        error: 'Title, abstract, and content are required'
      });
    }

    const newPub: Publication = {
      id: `pub-${Date.now()}`,
      userId: user.id,
      authorName: user.name,
      authorDept: user.department,
      authorYear: user.year,
      title,
      type: type || 'article',
      abstract,
      content,
      tags: Array.isArray(tags)
        ? tags
        : (tags ? tags.split(',').map((s: string) => s.trim()) : ['Academic']),
      likes: 0,
      likedBy: [],
      createdAt: new Date().toISOString(),
      relatedBookId: relatedBookId || undefined,
      readingTimeMin: Math.max(2, Math.ceil(content.split(' ').length / 200)),
    };

    publications.unshift(newPub);

    // Award Contributor badge if not already unlocked
    const contributorBadge = user.badges.find(
      b => b.id === 'badge-contributor'
    );

    if (contributorBadge && !contributorBadge.isUnlocked) {
      contributorBadge.isUnlocked = true;
      contributorBadge.unlockedAt = new Date().toISOString();
    }

    notifications.unshift({
      id: `notif-${Date.now()}`,
      userId: user.id,
      type: 'badge_unlocked',
      title: 'Research Published! 🚀',
      message: `Your ${newPub.type.replace('_', ' ')} "${newPub.title}" is now published to the SmartLib E-Library community.`,
      timestamp: new Date().toISOString(),
      read: false,
    });

    await saveLibraryData();

    res.status(201).json(newPub);

  } catch (error) {
    console.error('Error publishing research:', error);
    res.status(500).json({ error: 'Failed to publish research' });
  }
});

app.post('/api/publications/:id/like', requireStudent, async (req: Request, res: Response) => {
  try {
    const currentUser = (req as AuthRequest).authUser!;

    const pub = publications.find(p => p.id === req.params.id);

    if (!pub) {
      return res.status(404).json({ error: 'Publication not found' });
    }

    const userId = currentUser.id;
    const hasLiked = pub.likedBy.includes(userId);

    if (hasLiked) {
      pub.likedBy = pub.likedBy.filter(id => id !== userId);
      pub.likes = Math.max(0, pub.likes - 1);
    } else {
      pub.likedBy.push(userId);
      pub.likes += 1;
    }

    await saveLibraryData();

    res.json(pub);

  } catch (error) {
    console.error('Error updating publication likes:', error);
    res.status(500).json({ error: 'Failed to update publication likes' });
  }
});
// Analytics (For Admin Dashboard & Library Statistics)
app.get('/api/analytics', requireAdmin, (req: Request, res: Response) => {
  const totalBooks = books.length;
  const totalCopies = books.reduce((acc, b) => acc + b.totalCopies, 0);
  const activeUsers = users.length;
  const booksIssued = transactions.filter(t => t.status === 'borrowed' || t.status === 'overdue').length;
  const overdueCount = transactions.filter(t => t.status === 'overdue').length;
  const totalFinesCollected = users.reduce((acc, u) => acc + u.totalFinesPaid, 0);
  const unpaidFines = transactions
    .filter(t => !t.finePaid && t.fineAmount > 0)
    .reduce((acc, t) => acc + t.fineAmount, 0);

  // Category breakdown
  const categoryCounts: Record<string, number> = {};
  books.forEach(b => {
    categoryCounts[b.category] = (categoryCounts[b.category] || 0) + 1;
  });

  const categoryDistribution = Object.entries(categoryCounts).map(([cat, count]) => ({
    category: cat,
    count,
    percentage: Math.round((count / totalBooks) * 100),
  }));

  // Most borrowed
  const borrowCounts: Record<string, number> = {};
  transactions.forEach(t => {
    borrowCounts[t.bookId] = (borrowCounts[t.bookId] || 0) + 1;
  });

  const mostBorrowedBooks = books
    .map(b => ({
      id: b.id,
      title: b.title,
      category: b.category,
      count: borrowCounts[b.id] || (b.trendingScore ? Math.round(b.trendingScore / 10) : 3),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const monthlyBorrowTrends = [
    { month: 'Apr', borrows: 42, returns: 38 },
    { month: 'May', borrows: 68, returns: 60 },
    { month: 'Jun', borrows: 95, returns: 88 },
    { month: 'Jul', borrows: 52, returns: 58 },
    { month: 'Aug', borrows: 110, returns: 96 },
    { month: 'Sep', borrows: 134, returns: 118 },
  ];

  res.json({
    totalBooks,
    totalCopies,
    activeUsers,
    booksIssued,
    overdueCount,
    totalFinesCollected,
    unpaidFines,
    mostBorrowedBooks,
    categoryDistribution,
    monthlyBorrowTrends,
    overdueRatePercent: booksIssued > 0 ? Math.round((overdueCount / booksIssued) * 100) : 0,
  });
});

// -------------------------------------------------------------
// AI-POWERED FEATURES (Gemini API Integration with Fallbacks)
// -------------------------------------------------------------

// 1. AI Content-Based Book Recommendation

app.post('/api/recommendations', requireStudent, async (req: Request, res: Response) => {
  const user = (req as AuthRequest).authUser!;

  // User's borrowed books
  const userTxns = transactions.filter(t => t.userId === user.id);
  const borrowedBookIds = new Set(userTxns.map(t => t.bookId));
  const borrowedBooks = books.filter(b => borrowedBookIds.has(b.id));

  // Compute similarity score algorithmically first
  const scoredBooks = books
    .filter(b => !borrowedBookIds.has(b.id))
    .map(book => {
      let score = 0;

      if (user.favoriteCategories.includes(book.category)) score += 35;

      borrowedBooks.forEach(bb => {
        if (bb.author === book.author) score += 40;
        if (bb.category === book.category) score += 20;

        const sharedKeywords = book.keywords.filter(k => bb.keywords.includes(k));
        score += sharedKeywords.length * 10;
      });

      score += Math.round(book.rating * 5);
      return { book, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  let aiRationale: Record<string, string> = {};

  try {
    const prompt = `You are the AI Chief Recommender at SmartLib University Library.
Student profile:
- Name: ${user.name}
- Department: ${user.department}
- Borrowed books: ${borrowedBooks.map(b => `"${b.title}" (${b.category})`).join(', ') || 'None yet'}
- Favorite fields: ${user.favoriteCategories.join(', ')}

Top Candidate Books:
${scoredBooks.map(sb => `- ID: ${sb.book.id} | Title: "${sb.book.title}" by ${sb.book.author} | Category: ${sb.book.category}`).join('\n')}

For each candidate book ID, write a 1-sentence personalized academic rationale explaining specifically why this student will benefit from reading it based on their previous borrowing and research interests.
Respond ONLY in valid JSON format.`;

    const textOutput = await runGeminiWithFallback({
      contents: prompt,
      config: { responseMimeType: 'application/json' },
      preferredModels: [ 'gemini-3.6-flash','gemini-3.5-flash-lite','gemini-3.8-flash']
    });

    if (textOutput) {
      aiRationale = JSON.parse(textOutput);
    }
  } catch {
    // Graceful fallback to algorithmic recommendations.
  }

  const finalRecommendations = scoredBooks.map(({ book, score }) => ({
    book,
    score,
    aiReason: aiRationale[book.id] ||
      `Recommended for your studies in ${user.department} due to high affinity with ${book.category} (${book.rating}★).`,
  }));

  res.json({ recommendations: finalRecommendations });
});

// 2. "Ask the Library" - Conversational AI Assistant
app.post('/api/ask-library', async (req: Request, res: Response) => {
  const { question, currentBookContext } = req.body;

  if (!question || typeof question !== 'string') {
    return res.status(400).json({ error: 'Question is required' });
  }

  try {
    const catalogSummary = books.map(b =>
      `[${b.id}] "${b.title}" by ${b.author} (${b.category}, Shelf: ${b.shelfLocation}, Avail: ${b.availableCopies}/${b.totalCopies}, Rating: ${b.rating})`
    ).join('\n');

    const systemPrompt = `You are "SmartLib AI", the friendly, knowledgeable head research librarian for the Smart Library Management System.
You have instant knowledge of the current library catalog:
${catalogSummary}

When students ask questions:
1. Provide thoughtful, encouraging academic guidance, book recommendations, learning roadmaps, or concept explanations.
2. Whenever relevant, cite the exact books from the library catalog using their Title and Shelf Location so the student can find them immediately in the stacks.
3. Keep answers well-formatted with markdown, bold titles, and bullet points.
4. If they ask about loans, returns, fines, or reservations, explain the policy (14-day loan period, late fine is  ₹0.50/day, reservation queue automatically alerts when copies return).`;

    const aiText = await runGeminiWithFallback({
      contents: [
        { text: systemPrompt },
        { text: `Student query: "${question}" ${currentBookContext ? `\n(Currently viewing book: ${currentBookContext})` : ''}` }
      ],
      preferredModels: [  'gemini-3.6-flash','gemini-3.5-flash-lite','gemini-3.8-flash']
    });

    if (aiText) {
      return res.json({ answer: aiText });
    }

    // High-quality domain knowledge fallback if AI service is temporarily unavailable
    const q = question.toLowerCase();
    let answer = `Hello! I am **SmartLib AI**. `;

    if (q.includes('recommend') || q.includes('next') || q.includes('what to read')) {
      answer += `Based on popular student checkouts this semester, I recommend starting with **"Designing Data-Intensive Applications"** by Martin Kleppmann (Shelf: Stack DB-405) if you are studying distributed systems, or **"Clean Code"** by Robert C. Martin (Shelf: Stack CS-102) for software craftsmanship!`;
    } else if (q.includes('fine') || q.includes('overdue') || q.includes('late')) {
      answer += `At SmartLib, our standard loan duration is **14 days**. Overdue fees are computed strictly as: \`Fine = Overdue Days ×  ₹0.50/day\`. You can settle any active fine directly from your Student Dashboard with instant clearance.`;
    } else if (q.includes('reserve') || q.includes('queue') || q.includes('waiting')) {
      answer += `If all copies of a book are checked out (Available: 0), you can click **Reserve**. Our system enqueues your request in FIFO order. As soon as another member returns the book, the system holds it for 72 hours and notifies you immediately!`;
    } else {
      answer += `You can search our catalog of engineering, algorithms, AI, and systems books using the search bar above. Try querying by ISBN, author, or topic. You can also scan any book's QR code with your camera to issue or return it instantly!`;
    }

    return res.json({ answer });
  } catch (err: any) {
    res.json({
      answer: `Hello! I am **SmartLib AI**. You can explore our catalog of engineering and computer science books. Try querying by ISBN, author, or topic, or scan any book QR code to issue or return it instantly.`
    });
  }
});

// CRITICAL: Catch-all for undefined /api/* routes to prevent serving index.html
app.all('/api/*', (req: Request, res: Response) => {
  res.status(404).json({ error: `API endpoint not found: ${req.method} ${req.originalUrl}` });
});

// -------------------------------------------------------------
// VITE MIDDLEWARE / PRODUCTION STATIC SERVING
// -------------------------------------------------------------
async function startServer() {
  try {
    console.log('Connecting to Supabase...');

    // Load existing SmartLib data
    const libraryData = await loadLibraryData();

    // Initialize missing credentials without overwriting existing ones
    await initializeDefaultCredentials();

    // Remove expired login sessions
    await deleteExpiredSessions();

    // Load data into application memory
    books = libraryData.books;
    users = libraryData.users;
    transactions = libraryData.transactions;
    reservations = libraryData.reservations;
    reviews = libraryData.reviews;
    notifications = libraryData.notifications;
    publications = libraryData.publications;

    console.log('Supabase data loaded successfully.');
    console.log(`Books loaded: ${books.length}`);
    console.log(`Users loaded: ${users.length}`);

    // Start Vite or production static serving
    if (process.env.NODE_ENV !== 'production') {
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });

      app.use(vite.middlewares);
    } else {
      const distPath = path.join(process.cwd(), 'dist');

      app.use(express.static(distPath));

      app.get('*', (req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }

    // Start Express only after database initialization
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`SmartLib Server running on http://0.0.0.0:${PORT}`);
    });

  } catch (error) {
    console.error('Failed to initialize SmartLib:', error);
    process.exit(1);
  }
}

startServer();
