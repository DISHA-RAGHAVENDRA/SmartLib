export type UserRole = 'student' | 'admin';

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt?: string;
  isUnlocked: boolean;
  category: 'reading' | 'streak' | 'review' | 'community';
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  studentId: string;
  department: string;
  year: string;
  avatarUrl: string;
  readingStreak: number;
  lastActiveDate: string;
  badges: Badge[];
  readingGoal: {
    monthlyTarget: number;
    booksReadThisMonth: number;
    pagesReadThisMonth: number;
  };
  favoriteCategories: string[];
  totalFinesPaid: number;
  activeFines: number;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  category: string;
  isbn: string;
  totalCopies: number;
  availableCopies: number;
  description: string;
  coverUrl: string;
  rating: number;
  reviewCount: number;
  publishYear: number;
  pages: number;
  shelfLocation: string;
  language: string;
  featured?: boolean;
  trendingScore?: number;
  keywords: string[];
}

export interface BorrowTransaction {
  id: string;
  userId: string;
  userName: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  bookCover: string;
  issueDate: string;
  dueDate: string;
  returnDate?: string;
  status: 'borrowed' | 'returned' | 'overdue';
  fineAmount: number;
  finePaid: boolean;
}

export interface Reservation {
  id: string;
  userId: string;
  userName: string;
  bookId: string;
  bookTitle: string;
  bookCover: string;
  reservationDate: string;
  queuePosition: number;
  status: 'waiting' | 'ready_for_pickup' | 'fulfilled' | 'cancelled';
  expiryDate?: string;
}

export interface Review {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  userDept?: string;
  bookId: string;
  rating: number;
  comment: string;
  createdAt: string;
  helpfulCount: number;
  status: 'approved' | 'pending';
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: 'due_soon' | 'overdue' | 'reservation_ready' | 'fine_generated' | 'badge_unlocked' | 'system';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  bookId?: string;
}

export interface Publication {
  id: string;
  userId: string;
  authorName: string;
  authorDept: string;
  authorYear: string;
  title: string;
  type: 'article' | 'case_study' | 'summary' | 'notes';
  abstract: string;
  content: string;
  tags: string[];
  likes: number;
  likedBy: string[];
  createdAt: string;
  relatedBookId?: string;
  readingTimeMin: number;
}

export interface AnalyticsData {
  totalBooks: number;
  totalCopies: number;
  activeUsers: number;
  booksIssued: number;
  overdueCount: number;
  totalFinesCollected: number;
  unpaidFines: number;
  mostBorrowedBooks: { id: string; title: string; count: number; category: string }[];
  categoryDistribution: { category: string; count: number; percentage: number }[];
  monthlyBorrowTrends: { month: string; borrows: number; returns: number }[];
  overdueRatePercent: number;
}

export interface ReadingSessionLog {
  id: string;
  userId: string;
  bookId: string;
  bookTitle: string;
  minutes: number;
  pages: number;
  date: string;
  notes?: string;
}
