import { DurableObject } from 'cloudflare:workers';
import type { Tally, Vote } from '../src/game/contract.ts';
import { boardKey, boardSize, type Score, type Standing } from '../src/game/scores.ts';

export const retentionSeconds = 30 * 86400;

type BoardRow = Omit<Standing, 'mine'> & { mine: number };

export class MatchdayStore extends DurableObject {
  private readonly sql = this.ctx.storage.sql;

  constructor(ctx: DurableObjectState, env: Cloudflare.Env) {
    super(ctx, env);
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS scores (
        browser_id TEXT NOT NULL, set_key TEXT NOT NULL, ref TEXT NOT NULL DEFAULT (hex(randomblob(3))),
        score INTEGER NOT NULL, correct INTEGER NOT NULL, time_ms INTEGER NOT NULL, created_at INTEGER NOT NULL,
        PRIMARY KEY (browser_id, set_key)
      );
      CREATE INDEX IF NOT EXISTS standings ON scores (set_key, score DESC, correct DESC, time_ms, created_at, browser_id);
      CREATE INDEX IF NOT EXISTS scores_expiry ON scores (created_at);
      CREATE TABLE IF NOT EXISTS calls (
        browser_id TEXT NOT NULL, drill TEXT NOT NULL, choice TEXT NOT NULL, line_position INTEGER NOT NULL,
        club TEXT, source TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (browser_id, drill)
      );
      CREATE INDEX IF NOT EXISTS by_drill ON calls (drill, line_position);
      CREATE INDEX IF NOT EXISTS calls_expiry ON calls (created_at);
    `);
  }

  leaderboard(browser: string | null, result: Score | null): Standing[] {
    const now = Date.now();
    const cutoff = now - retentionSeconds * 1000;
    if (browser && result) {
      this.sql.exec(`
        INSERT INTO scores (browser_id, set_key, score, correct, time_ms, created_at) VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT (browser_id, set_key) DO UPDATE SET
          score = excluded.score, correct = excluded.correct, time_ms = excluded.time_ms, created_at = excluded.created_at
        WHERE created_at <= ? OR (excluded.score, excluded.correct, -excluded.time_ms) > (score, correct, -time_ms)
      `, browser, boardKey, result.score, result.correct, result.elapsedMs, now, cutoff);
    }
    const rows = this.sql.exec<BoardRow>(`
      WITH ranked AS (
        SELECT row_number() OVER (ORDER BY score DESC, correct DESC, time_ms, created_at, browser_id) AS rank,
               ref, score, correct, time_ms AS elapsedMs, browser_id IS ? AS mine
        FROM scores WHERE set_key = ? AND created_at > ?
      )
      SELECT * FROM ranked WHERE rank <= ? OR mine LIMIT ?
    `, browser, boardKey, cutoff, boardSize, browser ? boardSize + 1 : boardSize);
    return rows.toArray().map(row => ({ ...row, mine: Boolean(row.mine) }));
  }

  vote(browser: string, vote: Vote): Tally {
    const now = Date.now();
    this.sql.exec(`
      INSERT INTO calls (browser_id, drill, choice, line_position, club, source, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (browser_id, drill) DO NOTHING
    `, browser, vote.drill, vote.call, vote.line ?? -1, vote.club, vote.source, now);
    const others = 'FROM calls WHERE drill = ? AND browser_id <> ? AND created_at > ?';
    const params = [vote.drill, browser, now - retentionSeconds * 1000];
    const counts = "count(*) AS total, count(*) FILTER (WHERE choice IN ('onside','red card','goal','penalty')) AS first";
    const { total, first } = this.sql.exec<{ total: number; first: number }>(`SELECT ${counts} ${others}`, ...params).one();
    if (total < 5) return { total, first, median: null, groups: [] };
    const { median } = vote.line === null ? { median: null } : this.sql.exec<{ median: number }>(`
      SELECT avg(line_position) AS median FROM (SELECT line_position ${others} ORDER BY line_position LIMIT ? OFFSET ?)
    `, ...params, 2 - total % 2, Math.floor((total - 1) / 2)).one();
    const groups = this.sql.exec<Tally['groups'][number]>(`
      SELECT club, ${counts} ${others} AND club IS NOT NULL GROUP BY club HAVING count(*) >= 5 ORDER BY total DESC, club
    `, ...params).toArray();
    return { total, first, median, groups };
  }

  forgetScores(browser: string) {
    this.sql.exec('DELETE FROM scores WHERE browser_id = ?', browser);
  }

  forgetVotes(browser: string) {
    this.sql.exec('DELETE FROM calls WHERE browser_id = ?', browser);
  }

  expire() {
    const cutoff = Date.now() - retentionSeconds * 1000;
    this.sql.exec('DELETE FROM scores WHERE created_at <= ?', cutoff);
    this.sql.exec('DELETE FROM calls WHERE created_at <= ?', cutoff);
  }
}
