import 'dotenv/config';
import Database from 'better-sqlite3';
import { createClient } from '@supabase/supabase-js';

const db = new Database('smartlib.db', { readonly: true });

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY
);

const tables = [
  'users',
  'books',
  'transactions',
  'reservations',
  'reviews',
  'notifications',
  'publications'
];

async function migrate() {
  try {
    for (const table of tables) {
      const records = db.prepare(
        `SELECT id, data FROM ${table}`
      ).all();

      const rows = records.map(record => ({
        id: record.id,
        data: JSON.parse(record.data)
      }));

      if (rows.length > 0) {
        const { error } = await supabase
          .from(table)
          .upsert(rows, { onConflict: 'id' });

        if (error) throw error;
      }

      console.log(`${table}: ${rows.length} records migrated`);
    }

    const credentials = db.prepare(
      'SELECT user_id, password_hash FROM user_credentials'
    ).all();

    if (credentials.length > 0) {
      const { error } = await supabase
        .from('user_credentials')
        .upsert(credentials, { onConflict: 'user_id' });

      if (error) throw error;
    }

    console.log(`Credentials: ${credentials.length} migrated`);

    const sessions = db.prepare(
      'SELECT token_hash, user_id, expires_at FROM auth_sessions'
    ).all();

    if (sessions.length > 0) {
      const { error } = await supabase
        .from('auth_sessions')
        .upsert(sessions, { onConflict: 'token_hash' });

      if (error) throw error;
    }

    console.log(`Sessions: ${sessions.length} migrated`);
    console.log('Migration completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error.message);
  } finally {
    db.close();
  }
}

migrate();