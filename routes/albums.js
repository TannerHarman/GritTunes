import { Router } from 'express';
import db from '../db/database.js';

const router = Router();

router.get('/', (req, res) => {
  const query = (req.query.q || '').trim();
  
  const albums = db
    .prepare(
      `SELECT albums.*, artists.name AS artist_name
       FROM albums
       INNER JOIN artists ON albums.artist_id = artists.id
       WHERE albums.title LIKE ? OR albums.title LIKE ?
       ORDER BY albums.id ASC`
    )
    .all(`${query}%`, `% ${query}%`);

  res.json(albums);
});

router.get('/:id', (req, res) => {
  const album = db.prepare(`
    SELECT albums.*, artists.name AS artist_name
    FROM albums
    INNER JOIN artists ON albums.artist_id = artists.id
    WHERE albums.id = ?`)
    .get(req.params.id);
  
  if (!album) {
    return res.status(404).json({error: 'Album not Found'})
  }

  const songs = db.prepare(
    'SELECT * FROM songs WHERE album_id = ? ORDER BY id ASC'
  ).all(req.params.id);

  res.json({...album, songs });
});

export default router;