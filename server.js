import express from 'express';
import cors from 'cors';

import { requireApiKey } from './middleware/auth.js';
import artistRouter from './routes/artists.js';
import albumRouter from './routes/albums.js';
import songsRouter from './routes/songs.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Public health check (place BEFORE app.use('/api', ...))
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString()
  });
});

// Auth middleware: require valid x-api-key on all /api routes
app.use('/api', requireApiKey);

// 1. GET /api/artists || GET /api/artists/id
app.use('/api/artists', artistRouter);

// 3. GET /api/albums/ || GET /api/albums/id
app.use('/api/albums', albumRouter);

// 4. GET /api/songs?q=... — search songs by title (or return all if q is empty)
app.use('/api/songs', songsRouter);

app.listen(PORT, () => {
  console.log(`GritTunes API running on http://localhost:${PORT}`);
});

// Catch-all for unknown routes
app.use((req, res) => {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({
    error: 'Internal server error'
  });
});