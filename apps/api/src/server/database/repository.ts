import { DatabaseSync } from 'node:sqlite'
import { randomUUID } from 'node:crypto'
import { migrateDocument, snapshot, type Progress, type Work } from '@homepanel/schema'

export class DesignIdMismatch extends Error {}

/** Un solo proceso Astro escribe en SQLite. Cada revisión se inserta una sola vez. */
export function repository(file: string, device: string) {
  const db = new DatabaseSync(file)
  db.exec(`
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS panels(id TEXT PRIMARY KEY, hardware TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS designs(id TEXT PRIMARY KEY, name TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS design_revisions(
      revision INTEGER PRIMARY KEY, design TEXT REFERENCES designs(id),
      document TEXT NOT NULL, created TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS jobs(
      id TEXT PRIMARY KEY, revision INTEGER REFERENCES design_revisions(revision),
      panel TEXT REFERENCES panels(id), action TEXT, status TEXT, created TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS job_events(
      seq INTEGER PRIMARY KEY, job TEXT REFERENCES jobs(id), kind TEXT, message TEXT);
    CREATE TABLE IF NOT EXISTS artifacts(id TEXT PRIMARY KEY REFERENCES jobs(id), format TEXT);
    CREATE TABLE IF NOT EXISTS deployments(job TEXT PRIMARY KEY REFERENCES jobs(id), installed TEXT DEFAULT CURRENT_TIMESTAMP);
  `)
  db.prepare("INSERT OR IGNORE INTO panels VALUES (?, 'waveshare-7b')").run(device)
  function transaction<T>(fn: () => T) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const result = fn()
      db.exec('COMMIT')
      return result
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }
  function save(input: unknown, id: string) {
    const doc = snapshot(migrateDocument(input, id))
    if (doc.id !== id) throw new DesignIdMismatch('Identificador incompatible')
    return transaction(() => {
      db.prepare(
        'INSERT INTO designs VALUES (?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name',
      ).run(id, doc.name)
      const result = db
        .prepare('INSERT INTO design_revisions(design,document) VALUES(?,?)')
        .run(id, JSON.stringify(doc))
      return { revision: Number(result.lastInsertRowid), document: doc }
    })
  }
  function read(id: string, revision?: number) {
    const row = db
      .prepare(
        'SELECT revision, document FROM design_revisions WHERE design=? AND (? IS NULL OR revision=?) ORDER BY revision DESC LIMIT 1',
      )
      .get(id, revision ?? null, revision ?? null)
    if (row)
      return {
        revision: Number(row.revision),
        document: migrateDocument(JSON.parse(String(row.document)), id),
      }
  }
  function record(id: string, event: Progress) {
    transaction(() => {
      db.prepare('INSERT INTO job_events(job,kind,message) VALUES (?,?,?)').run(
        id,
        event.kind,
        event.message,
      )
      if (event.kind === 'log') return
      db.prepare('UPDATE jobs SET status=? WHERE id=?').run(event.kind, id)
      if (event.kind === 'complete') {
        const job = db.prepare('SELECT action FROM jobs WHERE id=?').get(id)
        if (job?.action === 'publish') db.prepare('INSERT INTO deployments(job) VALUES (?)').run(id)
        if (job?.action !== 'validate')
          db.prepare('INSERT INTO artifacts VALUES (?,?)').run(
            id,
            job?.action === 'publish' ? 'ota' : 'factory',
          )
      }
    })
  }
  // Una transferencia interrumpida requiere revisión humana antes de repetirla.
  for (const row of db.prepare("SELECT id FROM jobs WHERE status='running'").all())
    record(String(row.id), {
      kind: 'failed',
      message: 'Servidor reiniciado. Comprueba el estado del panel.',
    })
  return {
    save,
    read,
    record,
    screen(id: string, reference: number) {
      const last = db
        .prepare(
          `SELECT j.revision FROM deployments d JOIN jobs j ON j.id=d.job
        WHERE j.panel=? ORDER BY d.rowid DESC LIMIT 1`,
        )
        .get(device)
      const revision = last ? Number(last.revision) : reference
      if (!Number.isSafeInteger(revision) || revision < 1) return null
      const result = read(id, revision)
      if (!result || (!last && !result.document.homeStyle)) return null
      return { ...result, published: !!last }
    },
    close: () => db.close(),
    panels: () => db.prepare('SELECT * FROM panels').all(),
    designs: () => db.prepare('SELECT * FROM designs').all(),
    revisions: (id: string) =>
      db
        .prepare(
          `
          SELECT revision, created, (
            SELECT j.revision FROM deployments d JOIN jobs j ON j.id=d.job
            WHERE j.panel=? ORDER BY d.rowid DESC LIMIT 1
          ) IS revision AS published
          FROM design_revisions WHERE design=? ORDER BY revision DESC
        `,
        )
        .all(device, id)
        .map((row) => ({ ...row, published: Boolean(row.published) })),
    enqueue(revision: number, action: Work['action']) {
      const id = randomUUID()
      db.prepare("INSERT INTO jobs(id,revision,panel,action,status) VALUES (?,?,?,?,'queued')").run(
        id,
        revision,
        device,
        action,
      )
      return id
    },
    next() {
      const row = db
        .prepare(
          "SELECT jobs.*,design,document FROM jobs JOIN design_revisions USING(revision) WHERE status='queued' ORDER BY jobs.rowid LIMIT 1",
        )
        .get()
      if (!row) return
      db.prepare("UPDATE jobs SET status='running' WHERE id=?").run(row.id!)
      return {
        id: String(row.id),
        device: String(row.panel),
        action: row.action as Work['action'],
        raw: String(row.document),
      }
    },
    job: (id: string) =>
      db.prepare('SELECT * FROM jobs LEFT JOIN artifacts USING(id) WHERE id=?').get(id),
    events: (id: string, after: number) =>
      db
        .prepare('SELECT seq,kind,message FROM job_events WHERE job=? AND seq>? ORDER BY seq')
        .all(id, after),
  }
}
export type Repository = ReturnType<typeof repository>
