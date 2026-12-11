import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';

// 1. Open or create the file-backed SQLite database inside ./db/
const dbPath = new URL('./grittunes.sqlite', import.meta.url);
const db = new DatabaseSync(dbPath);

// Generates a unique Picsum width/height pair per entity type & ID
function getPicsumUrl(base, id) {
  return `https://picsum.photos/${base + id}/${base + id}`;
}

// 2. Create tables and indexes
db.exec(`
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS artists (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    genre TEXT,
    country TEXT,
    formed_year INTEGER,
    image_url TEXT
  );

  CREATE TABLE IF NOT EXISTS albums (
    id INTEGER PRIMARY KEY,
    artist_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    release_year INTEGER,
    cover_url TEXT,
    FOREIGN KEY (artist_id) REFERENCES artists(id)
  );

  CREATE TABLE IF NOT EXISTS songs (
    id INTEGER PRIMARY KEY,
    album_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    track_number INTEGER,
    duration_seconds INTEGER,
    cover_url TEXT,
    FOREIGN KEY (album_id) REFERENCES albums(id)
  );

  CREATE INDEX IF NOT EXISTS idx_albums_artist_id ON albums(artist_id);
  CREATE INDEX IF NOT EXISTS idx_songs_album_id ON songs(album_id);
  CREATE INDEX IF NOT EXISTS idx_songs_title ON songs(title COLLATE NOCASE);
`);

// 3. Seed from data/music_catalog.json only if the database is empty
const { count } = db.prepare('SELECT COUNT(*) AS count FROM artists').get();

if (count === 0) {
  const jsonPath = new URL('../data/music_catalog.json', import.meta.url);
  const catalog = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));

  const insertArtist = db.prepare(
    'INSERT INTO artists (id, name, genre, country, formed_year, image_url) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const insertAlbum = db.prepare(
    'INSERT INTO albums (id, artist_id, title, release_year, cover_url) VALUES (?, ?, ?, ?, ?)'
  );
  const insertSong = db.prepare(
    'INSERT INTO songs (id, album_id, title, track_number, duration_seconds, cover_url) VALUES (?, ?, ?, ?, ?, ?)'
  );

  db.exec('BEGIN');
  try {
    for (const artist of catalog.artists) {
      insertArtist.run(
        artist.id,
        artist.name,
        artist.genre ?? null,
        artist.country ?? null,
        artist.formedYear ?? null,
        artist.imageUrl ?? getPicsumUrl(200, artist.id)
      );
    }

    for (const album of catalog.albums) {
      insertAlbum.run(
        album.id,
        album.artistId,
        album.title,
        album.releaseYear ?? null,
        album.coverUrl ?? getPicsumUrl(213, album.id)
      );
    }

    for (const song of catalog.songs) {
      insertSong.run(
        song.id,
        song.albumId,
        song.title,
        song.trackNumber ?? null,
        song.durationSeconds ?? null,
        song.coverUrl ?? getPicsumUrl(247, song.id)
      );
    }

    db.exec('COMMIT');
    const totals = {
      artists: db.prepare('SELECT COUNT(*) AS n FROM artists').get().n,
      albums: db.prepare('SELECT COUNT(*) AS n FROM albums').get().n,
      songs: db.prepare('SELECT COUNT(*) AS n FROM songs').get().n
    };
    console.log('Database seeded successfully:', totals);
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export default db;