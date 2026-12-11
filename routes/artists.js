import { Router } from 'express';
import db from '../db/database.js';

const router = Router();

router.get('/', (req, res) => {
  const query = (req.query.q || '').trim();

const artists = db
    .prepare(
      `SELECT * FROM artists
       WHERE name LIKE ? OR name LIKE ?
       ORDER BY id ASC`
    )
    .all(`${query}%`, `% ${query}%`);

  res.json(artists);
});

router.get('/:id', (req, res) => {
  const artist = db.prepare('SELECT * FROM artists WHERE id = ?').get(req.params.id);
  
  if (!artist) {
    return res.status(404).json({error: 'Artist not Found'})
  }

  const albums = db.prepare(
    'SELECT * FROM albums WHERE artist_id = ? ORDER BY id ASC'
  ).all(req.params.id);

  const songs = db.prepare(
    'SELECT * FROM songs WHERE album_id = ? ORDER BY id ASC'
  )

  const albumsWithSongs = albums.map((album) => ({
    ...album,
    songs: songs.all(album.id)
  }));

  res.json({...artist, albums: albumsWithSongs });
});

export default router;