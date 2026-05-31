import { Pool, types } from "pg";

// Force PostgreSQL NUMERIC (OID 1700) and INT8 (OID 20) to be parsed as JavaScript numbers
types.setTypeParser(1700, (val) => parseFloat(val));
types.setTypeParser(20, (val) => parseInt(val, 10));
import { 
  SourceVideo, 
  Clip, 
  TikTokAccount, 
  ScheduledPost, 
  VideoAnalytics, 
  AppNotification,
  VideoStatus,
  ClipStatus,
  CalendarStatus
} from "./types";
import { 
  INITIAL_VIDEOS, 
  INITIAL_CLIPS, 
  INITIAL_ACCOUNTS, 
  INITIAL_SCHEDULED_POSTS, 
  INITIAL_ANALYTICS, 
  INITIAL_NOTIFICATIONS 
} from "./data";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgresql://postgres:postgres@postgres:5432/clipflow?sslmode=disable",
});

export async function query(text: string, params?: any[]) {
  return pool.query(text, params);
}

export async function initDatabase() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // 1. Create tables
    await client.query(`
      CREATE TABLE IF NOT EXISTS videos (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT,
        source TEXT,
        "videoUrl" TEXT,
        duration INTEGER,
        "fileSize" TEXT,
        format TEXT,
        resolution TEXT,
        "dateImported" TEXT,
        thumbnail TEXT,
        status TEXT,
        "clipsCount" INTEGER DEFAULT 0,
        notes TEXT
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS accounts (
        id TEXT PRIMARY KEY,
        name TEXT,
        username TEXT NOT NULL,
        avatar TEXT,
        followers INTEGER DEFAULT 0,
        niche TEXT,
        language TEXT,
        country TEXT,
        "postFrequency" TEXT,
        "targetPostsPerDay" INTEGER DEFAULT 1,
        "bestPostTime" TEXT,
        "apiConnected" BOOLEAN DEFAULT true,
        "publishMode" TEXT,
        notes TEXT
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS clips (
        id TEXT PRIMARY KEY,
        "sourceVideoId" TEXT REFERENCES videos(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        "startTime" NUMERIC,
        "endTime" NUMERIC,
        duration NUMERIC,
        thumbnail TEXT,
        "videoUrl" TEXT,
        status TEXT,
        format TEXT,
        caption TEXT,
        hashtags TEXT,
        "tiktokAccountId" TEXT,
        "scheduledAt" TEXT,
        "cropMode" TEXT,
        "textTop" TEXT,
        watermark TEXT,
        logo TEXT,
        "progressBar" BOOLEAN DEFAULT false,
        "fontTitle" TEXT,
        "fontColor" TEXT,
        "textPosition" TEXT,
        preset TEXT,
        "subtitlesStyle" TEXT,
        subtitles JSONB
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS scheduler (
        id TEXT PRIMARY KEY,
        "clipId" TEXT REFERENCES clips(id) ON DELETE CASCADE,
        "tiktokAccountId" TEXT REFERENCES accounts(id) ON DELETE CASCADE,
        caption TEXT,
        hashtags TEXT,
        "scheduledAt" TEXT NOT NULL,
        timezone TEXT,
        status TEXT,
        "publishMode" TEXT,
        notes TEXT,
        error TEXT
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS analytics (
        id TEXT PRIMARY KEY,
        "clipId" TEXT REFERENCES clips(id) ON DELETE CASCADE,
        "tiktokAccountId" TEXT REFERENCES accounts(id) ON DELETE CASCADE,
        views INTEGER DEFAULT 0,
        likes INTEGER DEFAULT 0,
        comments INTEGER DEFAULT 0,
        shares INTEGER DEFAULT 0,
        saves INTEGER DEFAULT 0,
        "engagementRate" NUMERIC DEFAULT 0,
        "clipScore" NUMERIC DEFAULT 0,
        "postedAt" TEXT,
        "tiktokUrl" TEXT
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        title TEXT NOT NULL,
        message TEXT,
        url TEXT,
        "createdAt" TEXT NOT NULL,
        read BOOLEAN DEFAULT false
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS logs (
        id SERIAL PRIMARY KEY,
        action TEXT NOT NULL,
        timestamp TEXT NOT NULL
      );
    `);

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Failed to initialize PostgreSQL database:", err);
  } finally {
    client.release();
  }
}

export async function clearDatabase() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("TRUNCATE TABLE logs, analytics, scheduler, clips, accounts, videos, notifications CASCADE");
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function seedDatabase() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Clean tables first to avoid unique key conflicts on seed
    await client.query("TRUNCATE TABLE logs, analytics, scheduler, clips, accounts, videos, notifications CASCADE");

    // Insert videos
    for (const v of INITIAL_VIDEOS) {
      await client.query(`
        INSERT INTO videos (id, title, description, source, "videoUrl", duration, "fileSize", format, resolution, "dateImported", thumbnail, status, "clipsCount", notes)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      `, [v.id, v.title, v.description, v.source, v.videoUrl, v.duration, v.fileSize, v.format, v.resolution, v.dateImported, v.thumbnail, v.status, v.clipsCount, v.notes]);
    }

    // Insert accounts
    for (const a of INITIAL_ACCOUNTS) {
      await client.query(`
        INSERT INTO accounts (id, name, username, avatar, niche, language, country, "postFrequency", "targetPostsPerDay", "bestPostTime", "apiConnected", "publishMode", notes)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      `, [a.id, a.name, a.username, a.avatar, a.niche, a.language, a.country, a.postFrequency, a.targetPostsPerDay, a.bestPostTime, a.apiConnected, a.publishMode, a.notes]);
    }

    // Insert clips
    for (const c of INITIAL_CLIPS) {
      await client.query(`
        INSERT INTO clips (id, "sourceVideoId", title, "startTime", "endTime", duration, thumbnail, "videoUrl", status, format, caption, hashtags, "tiktokAccountId", "scheduledAt", "cropMode", "textTop", watermark, logo, "progressBar", "fontTitle", "fontColor", "textPosition", preset, "subtitlesStyle", subtitles)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25)
      `, [
        c.id, c.sourceVideoId, c.title, c.startTime, c.endTime, c.duration, c.thumbnail, c.videoUrl, c.status, c.format, c.caption, c.hashtags, c.tiktokAccountId, c.scheduledAt,
        c.cropMode, c.textTop, c.watermark, c.logo, c.progressBar || false, c.fontTitle, c.fontColor, c.textPosition, c.preset, c.subtitlesStyle, JSON.stringify(c.subtitles || [])
      ]);
    }

    // Insert scheduler
    for (const s of INITIAL_SCHEDULED_POSTS) {
      await client.query(`
        INSERT INTO scheduler (id, "clipId", "tiktokAccountId", caption, hashtags, "scheduledAt", timezone, status, "publishMode", notes, error)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      `, [s.id, s.clipId, s.tiktokAccountId, s.caption, s.hashtags, s.scheduledAt, s.timezone, s.status, s.publishMode, s.notes, s.error || null]);
    }

    // Insert analytics
    for (const an of INITIAL_ANALYTICS) {
      await client.query(`
        INSERT INTO analytics (id, "clipId", "tiktokAccountId", views, likes, comments, shares, saves, "engagementRate", "clipScore", "postedAt", "tiktokUrl")
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      `, [an.id, an.clipId, an.tiktokAccountId, an.views, an.likes, an.comments, an.shares, an.saves, an.engagementRate, an.clipScore, an.postedAt, an.tiktokUrl || null]);
    }

    // Insert notifications
    for (const n of INITIAL_NOTIFICATIONS) {
      await client.query(`
        INSERT INTO notifications (id, type, title, message, url, "createdAt", read)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [n.id, n.type, n.title, n.message, n.url, n.createdAt, n.read]);
    }

    // Log seed
    await client.query(`
      INSERT INTO logs (action, timestamp)
      VALUES ($1, $2)
    `, ["Database Seeded", new Date().toISOString()]);

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

// Data Fetchers and Writers for use by Server API

export async function getVideos(): Promise<SourceVideo[]> {
  const res = await pool.query('SELECT * FROM videos ORDER BY "dateImported" DESC');
  return res.rows;
}

export async function getVideoById(id: string): Promise<SourceVideo | null> {
  const res = await pool.query('SELECT * FROM videos WHERE id = $1', [id]);
  return res.rows[0] || null;
}

export async function insertVideo(v: SourceVideo): Promise<SourceVideo> {
  await pool.query(`
    INSERT INTO videos (id, title, description, source, "videoUrl", duration, "fileSize", format, resolution, "dateImported", thumbnail, status, "clipsCount", notes)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
  `, [v.id, v.title, v.description, v.source, v.videoUrl, v.duration, v.fileSize, v.format, v.resolution, v.dateImported, v.thumbnail, v.status, v.clipsCount, v.notes]);
  return v;
}

export async function updateVideoClipsCount(videoId: string, increment: number) {
  await pool.query(`
    UPDATE videos SET "clipsCount" = "clipsCount" + $1 WHERE id = $2
  `, [increment, videoId]);
}

export async function getClips(): Promise<Clip[]> {
  const res = await pool.query('SELECT * FROM clips ORDER BY id DESC');
  return res.rows.map(row => ({
    ...row,
    subtitles: typeof row.subtitles === "string" ? JSON.parse(row.subtitles) : row.subtitles
  }));
}

export async function getClipById(id: string): Promise<Clip | null> {
  const res = await pool.query('SELECT * FROM clips WHERE id = $1', [id]);
  if (!res.rows[0]) return null;
  const row = res.rows[0];
  return {
    ...row,
    subtitles: typeof row.subtitles === "string" ? JSON.parse(row.subtitles) : row.subtitles
  };
}

export async function insertClip(c: Clip): Promise<Clip> {
  await pool.query(`
    INSERT INTO clips (id, "sourceVideoId", title, "startTime", "endTime", duration, thumbnail, "videoUrl", status, format, caption, hashtags, "tiktokAccountId", "scheduledAt", "cropMode", "textTop", watermark, logo, "progressBar", "fontTitle", "fontColor", "textPosition", preset, "subtitlesStyle", subtitles)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25)
  `, [
    c.id, c.sourceVideoId, c.title, c.startTime, c.endTime, c.duration, c.thumbnail, c.videoUrl, c.status, c.format, c.caption, c.hashtags, c.tiktokAccountId, c.scheduledAt,
    c.cropMode, c.textTop, c.watermark, c.logo, c.progressBar || false, c.fontTitle, c.fontColor, c.textPosition, c.preset, c.subtitlesStyle, JSON.stringify(c.subtitles || [])
  ]);
  return c;
}

export async function updateClip(id: string, fields: Partial<Clip>): Promise<Clip> {
  const current = await getClipById(id);
  if (!current) throw new Error("Clip not found");
  const updated = { ...current, ...fields };

  await pool.query(`
    UPDATE clips SET
      title = $1, "startTime" = $2, "endTime" = $3, duration = $4, thumbnail = $5, "videoUrl" = $6,
      status = $7, format = $8, caption = $9, hashtags = $10, "tiktokAccountId" = $11, "scheduledAt" = $12,
      "cropMode" = $13, "textTop" = $14, watermark = $15, logo = $16, "progressBar" = $17, "fontTitle" = $18,
      "fontColor" = $19, "textPosition" = $20, preset = $21, "subtitlesStyle" = $22, subtitles = $23
    WHERE id = $24
  `, [
    updated.title, updated.startTime, updated.endTime, updated.duration, updated.thumbnail, updated.videoUrl,
    updated.status, updated.format, updated.caption, updated.hashtags, updated.tiktokAccountId, updated.scheduledAt,
    updated.cropMode, updated.textTop, updated.watermark, updated.logo, updated.progressBar, updated.fontTitle,
    updated.fontColor, updated.textPosition, updated.preset, updated.subtitlesStyle, JSON.stringify(updated.subtitles || []), id
  ]);

  return updated;
}

export async function deleteClip(id: string) {
  await pool.query('DELETE FROM clips WHERE id = $1', [id]);
}

export async function getAccounts(): Promise<TikTokAccount[]> {
  const res = await pool.query('SELECT * FROM accounts ORDER BY id ASC');
  return res.rows;
}

export async function getAccountById(id: string): Promise<TikTokAccount | null> {
  const res = await pool.query('SELECT * FROM accounts WHERE id = $1', [id]);
  return res.rows[0] || null;
}

export async function insertAccount(a: TikTokAccount): Promise<TikTokAccount> {
  await pool.query(`
    INSERT INTO accounts (id, name, username, avatar, niche, language, country, "postFrequency", "targetPostsPerDay", "bestPostTime", "apiConnected", "publishMode", notes)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
  `, [a.id, a.name, a.username, a.avatar, a.niche, a.language, a.country, a.postFrequency, a.targetPostsPerDay, a.bestPostTime, a.apiConnected, a.publishMode, a.notes]);
  return a;
}

export async function getScheduledPosts(): Promise<ScheduledPost[]> {
  const res = await pool.query('SELECT * FROM scheduler ORDER BY "scheduledAt" ASC');
  return res.rows;
}

export async function insertScheduledPost(s: ScheduledPost): Promise<ScheduledPost> {
  await pool.query(`
    INSERT INTO scheduler (id, "clipId", "tiktokAccountId", caption, hashtags, "scheduledAt", timezone, status, "publishMode", notes, error)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
  `, [s.id, s.clipId, s.tiktokAccountId, s.caption, s.hashtags, s.scheduledAt, s.timezone, s.status, s.publishMode, s.notes, s.error || null]);
  return s;
}

export async function updateScheduledPost(id: string, fields: Partial<ScheduledPost>): Promise<ScheduledPost> {
  const res = await pool.query('SELECT * FROM scheduler WHERE id = $1', [id]);
  if (!res.rows[0]) throw new Error("Scheduled post not found");
  const current = res.rows[0];
  const updated = { ...current, ...fields };

  await pool.query(`
    UPDATE scheduler SET
      "clipId" = $1, "tiktokAccountId" = $2, caption = $3, hashtags = $4, "scheduledAt" = $5,
      timezone = $6, status = $7, "publishMode" = $8, notes = $9, error = $10
    WHERE id = $11
  `, [updated.clipId, updated.tiktokAccountId, updated.caption, updated.hashtags, updated.scheduledAt, updated.timezone, updated.status, updated.publishMode, updated.notes, updated.error || null, id]);

  return updated;
}

export async function deleteScheduledPost(id: string) {
  await pool.query('DELETE FROM scheduler WHERE id = $1', [id]);
}

export async function deleteScheduledPostsByClipId(clipId: string) {
  await pool.query('DELETE FROM scheduler WHERE "clipId" = $1', [clipId]);
}

export async function getAnalytics(): Promise<VideoAnalytics[]> {
  const res = await pool.query('SELECT * FROM analytics ORDER BY "postedAt" DESC');
  return res.rows;
}

export async function insertAnalytics(an: VideoAnalytics): Promise<VideoAnalytics> {
  await pool.query(`
    INSERT INTO analytics (id, "clipId", "tiktokAccountId", views, likes, comments, shares, saves, "engagementRate", "clipScore", "postedAt", "tiktokUrl")
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
  `, [an.id, an.clipId, an.tiktokAccountId, an.views, an.likes, an.comments, an.shares, an.saves, an.engagementRate, an.clipScore, an.postedAt, an.tiktokUrl || null]);
  return an;
}

export async function getNotifications(): Promise<AppNotification[]> {
  const res = await pool.query('SELECT * FROM notifications ORDER BY "createdAt" DESC');
  return res.rows;
}

export async function insertNotification(n: AppNotification): Promise<AppNotification> {
  await pool.query(`
    INSERT INTO notifications (id, type, title, message, url, "createdAt", read)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
  `, [n.id, n.type, n.title, n.message, n.url, n.createdAt, n.read]);
  return n;
}

export async function markAllNotificationsAsRead() {
  await pool.query('UPDATE notifications SET read = true');
}

export async function clearNotifications() {
  await pool.query('DELETE FROM notifications');
}

export async function logAction(action: string) {
  await pool.query('INSERT INTO logs (action, timestamp) VALUES ($1, $2)', [action, new Date().toISOString()]);
}
