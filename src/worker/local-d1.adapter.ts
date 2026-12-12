import Database from 'better-sqlite3';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

class SqlitePreparedStatement {
  private readonly db: Database.Database;
  private readonly sql: string;
  private boundValues: unknown[] = [];

  constructor(db: Database.Database, sql: string, boundValues: unknown[] = []) {
    this.db = db;
    this.sql = sql;
    this.boundValues = boundValues;
  }

  bind(...values: unknown[]): D1PreparedStatement {
    return new SqlitePreparedStatement(this.db, this.sql, values) as unknown as D1PreparedStatement;
  }

  private toNamedParams(): Record<string, unknown> {
    const params: Record<string, unknown> = {};
    this.boundValues.forEach((v, idx) => {
      params[String(idx + 1)] = v === undefined ? null : v;
    });
    return params;
  }

  async first<T = Record<string, unknown>>(colName?: string): Promise<T | null> {
    const stmt = this.db.prepare(this.sql);
    const row = stmt.get(this.toNamedParams()) as Record<string, unknown> | undefined;
    if (!row) {
      return null;
    }
    if (colName) {
      return (row[colName] as T) ?? null;
    }
    return row as T;
  }

  async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
    const stmt = this.db.prepare(this.sql);
    const results = stmt.all(this.toNamedParams()) as T[];
    return {
      results,
      success: true,
      meta: {
        duration: 0,
        size_after: 0,
        rows_read: results.length,
        rows_written: 0,
        last_row_id: 0,
        changed_db: false,
        changes: 0
      }
    };
  }

  async run<T = Record<string, unknown>>(): Promise<D1Result<T>> {
    const stmt = this.db.prepare(this.sql);
    const info = stmt.run(this.toNamedParams());
    return {
      results: [],
      success: true,
      meta: {
        duration: 0,
        size_after: 0,
        rows_read: 0,
        rows_written: info.changes,
        last_row_id: Number(info.lastInsertRowid),
        changed_db: info.changes > 0,
        changes: info.changes
      }
    };
  }
}

function applyAllMigrations(sqlite: Database.Database): void {
  const migrationsDir = resolve(process.cwd(), 'migrations');
  const migrationFiles = readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  for (const file of migrationFiles) {
    sqlite.exec(readFileSync(resolve(migrationsDir, file), 'utf-8'));
  }
}

export function createInMemoryD1Database(): D1Database {
  const sqlite = new Database(':memory:');
  applyAllMigrations(sqlite);

  return {
    prepare(query: string): D1PreparedStatement {
      return new SqlitePreparedStatement(sqlite, query) as unknown as D1PreparedStatement;
    },
    async dump(): Promise<ArrayBuffer> {
      return new ArrayBuffer(0);
    },
    async batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> {
      const results: D1Result<T>[] = [];
      for (const s of statements) {
        results.push(await s.run<T>());
      }
      return results;
    },
    async exec(query: string): Promise<D1ExecResult> {
      sqlite.exec(query);
      return { count: 1, duration: 0 };
    },
    withSession(): D1DatabaseSession {
      return this as unknown as D1DatabaseSession;
    }
  } as unknown as D1Database;
}
