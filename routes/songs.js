import { Router } from 'express';
import db from '../db/database.js';

const router = Router();

router.get('/', (req, res) => {
  const query = (req.query.q || '').trim();

  const songs = db
    .prepare(
      `SELECT songs.*, albums.title AS album_title, artists.id AS artist_id, artists.name AS artist_name
       FROM songs
       INNER JOIN albums ON songs.album_id = albums.id
       INNER JOIN artists ON albums.artist_id = artists.id
       WHERE songs.title LIKE ? OR songs.title LIKE ?
       ORDER BY songs.id ASC`
    )
    .all(`${query}%`, `% ${query}%`);

    res.json(songs);
})

export default router;