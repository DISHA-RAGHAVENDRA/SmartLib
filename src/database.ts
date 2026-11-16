import { randomBytes, scryptSync } from 'crypto';
import { supabase } from './supabase';
import { INITIAL_USERS } from './mockData';

import {
  Book,
  User,
  BorrowTransaction,
  Reservation,
  Review,
  NotificationItem,
  Publication,
} from './types';

export interface LibraryData {
  books: Book[];
  users: User[];
  transactions: BorrowTransaction[];
  reservations: Reservation[];
  reviews: Review[];
  notifications: NotificationItem[];
  publications: Publication[];
}

export interface UserCredential {
  user_id: string;
  password_hash: string;
}

export interface AuthSession {
  token_hash: string;
  user_id: string;
  expires_at: number;
}

function throwIfError(error: any) {
  if (error) {
    throw new Error(error.message || 'Supabase database error');
  }
}

async function readTable<T>(tableName: string): Promise<T[]> {
  const { data, error } = await supabase
    .from(tableName)
    .select('id, data');

  throwIfError(error);

  return (data || []).map((row: any) => row.data as T);
}

export async function loadLibraryData(): Promise<LibraryData> {
  const [
    books,
    users,
    transactions,
    reservations,
    reviews,
    notifications,
    publications,
  ] = await Promise.all([
    readTable<Book>('books'),
    readTable<User>('users'),
    readTable<BorrowTransaction>('transactions'),
    readTable<Reservation>('reservations'),
    readTable<Review>('reviews'),
    readTable<NotificationItem>('notifications'),
    readTable<Publication>('publications'),
  ]);

  const librarian = users.find(
    user => user.id === 'usr-admin-01'
  );

  if (librarian && librarian.name !== 'Mr Vinay.C') {
    librarian.name = 'Mr Vinay.C';

    const { error } = await supabase
      .from('users')
      .upsert({
        id: librarian.id,
        data: librarian,
      }, { onConflict: 'id' });

    throwIfError(error);
  }

  return {
    books,
    users,
    transactions,
    reservations,
    reviews,
    notifications,
    publications,
  };
}

async function syncTable<T extends { id: string }>(
  tableName: string,
  records: T[]
) {
  const { data: existingRows, error: readError } = await supabase
    .from(tableName)
    .select('id');

  throwIfError(readError);

  if (records.length > 0) {
    const rows = records.map(record => ({
      id: record.id,
      data: record,
    }));

    const { error } = await supabase
      .from(tableName)
      .upsert(rows, { onConflict: 'id' });

    throwIfError(error);
  }

  const currentIds = new Set(records.map(record => record.id));

  const staleIds = (existingRows || [])
    .map((row: any) => row.id)
    .filter((id: string) => !currentIds.has(id));

  if (staleIds.length > 0) {
    const { error } = await supabase
      .from(tableName)
      .delete()
      .in('id', staleIds);

    throwIfError(error);
  }
}

export async function persistLibraryData(data: LibraryData) {
  await Promise.all([
    syncTable('books', data.books),
    syncTable('users', data.users),
    syncTable('transactions', data.transactions),
    syncTable('reservations', data.reservations),
    syncTable('reviews', data.reviews),
    syncTable('notifications', data.notifications),
    syncTable('publications', data.publications),
  ]);
}

// -------------------------------------------------------------
// USER CREDENTIALS
// -------------------------------------------------------------

export async function saveUserCredential(
  userId: string,
  passwordHash: string
) {
  const { error } = await supabase
    .from('user_credentials')
    .upsert({
      user_id: userId,
      password_hash: passwordHash,
    }, { onConflict: 'user_id' });

  throwIfError(error);
}

export async function getUserCredential(
  userId: string
): Promise<UserCredential | undefined> {
  const { data, error } = await supabase
    .from('user_credentials')
    .select('user_id, password_hash')
    .eq('user_id', userId)
    .maybeSingle();

  throwIfError(error);

  return data || undefined;
}

// -------------------------------------------------------------
// AUTHENTICATION SESSIONS
// -------------------------------------------------------------

export async function saveAuthSession(
  tokenHash: string,
  userId: string,
  expiresAt: number
) {
  const { error } = await supabase
    .from('auth_sessions')
    .upsert({
      token_hash: tokenHash,
      user_id: userId,
      expires_at: expiresAt,
    }, { onConflict: 'token_hash' });

  throwIfError(error);
}

export async function getAuthSession(
  tokenHash: string
): Promise<AuthSession | undefined> {
  const { data, error } = await supabase
    .from('auth_sessions')
    .select('token_hash, user_id, expires_at')
    .eq('token_hash', tokenHash)
    .maybeSingle();

  throwIfError(error);

  return data || undefined;
}

export async function deleteAuthSession(tokenHash: string) {
  const { error } = await supabase
    .from('auth_sessions')
    .delete()
    .eq('token_hash', tokenHash);

  throwIfError(error);
}

export async function deleteExpiredSessions() {
  const { error } = await supabase
    .from('auth_sessions')
    .delete()
    .lte('expires_at', Date.now());

  throwIfError(error);
}

// -------------------------------------------------------------
// INITIALIZE DEFAULT CREDENTIALS
// -------------------------------------------------------------

export async function initializeDefaultCredentials() {
  const userIds = INITIAL_USERS.map(user => user.id);

  if (userIds.length === 0) return;

  const { data, error } = await supabase
    .from('user_credentials')
    .select('user_id')
    .in('user_id', userIds);

  throwIfError(error);

  const existingIds = new Set(
    (data || []).map((row: any) => row.user_id)
  );

  const password = 'Sjbit';

  const missingCredentials = INITIAL_USERS
    .filter(user => !existingIds.has(user.id))
    .map(user => {
      const salt = randomBytes(16).toString('hex');
      const hash = scryptSync(password, salt, 64).toString('hex');

      return {
        user_id: user.id,
        password_hash: `${salt}:${hash}`,
      };
    });

  if (missingCredentials.length > 0) {
    const { error: insertError } = await supabase
      .from('user_credentials')
      .insert(missingCredentials);

    throwIfError(insertError);
  }
}