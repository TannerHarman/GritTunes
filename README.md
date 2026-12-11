# GritTunes REST API

A lightweight, read-only RESTful API built with **Node.js**, **Express**, and **SQLite** to serve music catalog data (12 artists, 34 albums, and 365 tracks). Designed for fast relational lookups, word-boundary search filtering, and seamless frontend consumption.

---

## Live Deployment & Quick Test

- **Base URL:** [https://grittunes.onrender.com](https://grittunes.onrender.com)
- **API Key:** Provided separately in the submission message (replace `<YOUR_API_KEY>` in the examples below).
- **Note on Cold Starts:** This service runs on Render's free tier and spins down after 15 minutes of inactivity. The first request after an idle period may take 30–60 seconds to wake up.

```bash
# 1. Public health check (no API key required)
curl https://grittunes.onrender.com/health

# 2. Unauthorized request check (returns 401)
curl -i https://grittunes.onrender.com/api/artists

# 3. Fetch all artists (authenticated via x-api-key header)
curl -H "x-api-key: your-test-api-key" \
  https://grittunes.onrender.com/api/artists

# 4. Search songs starting with "h" on any word boundary
curl -H "x-api-key: your-test-api-key" \
  "https://grittunes.onrender.com/api/songs?q=h"
```

---

## Authentication

All routes under `/api/*` are protected by API key authentication (`middleware/auth.js`):

* **Header (Recommended):** Pass `x-api-key: <YOUR_API_KEY>` in the request headers.
* **Query Parameter (Browser Fallback):** Pass `?api_key=<YOUR_API_KEY>` in the URL for quick browser testing.
* **Unauthorized Response (`401`):** Requests missing a valid key return:
  ```json
  { "error": "Unauthorized: invalid or missing API key" }
  ```

---

## API Endpoints

### Health
* **`GET /health`** *(Public)* — Returns server status and current timestamp.

### Artists
* **`GET /api/artists`** — Returns all artists sorted alphabetically.
  * *Query param:* `?q=<term>` — Filters by word-start match on artist `name`.
* **`GET /api/artists/:id`** — Returns a single artist along with their nested `albums` and each album's ordered `songs`.

### Albums
* **`GET /api/albums`** — Returns all albums with joined `artist_name`.
  * *Query param:* `?q=<term>` — Filters by word-start match on album `title`.
* **`GET /api/albums/:id`** — Returns a single album, its `artist_name`, and its ordered `songs`.

### Songs
* **`GET /api/songs`** — Returns all songs with joined `album_title`, `artist_id`, and `artist_name`.
  * *Query param:* `?q=<term>` — Filters by word-start match on song `title`.

### Sample Response Shapes

**`GET /api/artists/2`**
```json
{
  "id": 2,
  "name": "The Midnight Cartographers",
  "genre": "Indie Rock",
  "country": "United Kingdom",
  "formed_year": 2009,
  "albums": [
    {
      "id": 3,
      "artist_id": 2,
      "title": "Inside Summer",
      "release_year": 2012,
      "songs": [
        {
          "id": 21,
          "album_id": 3,
          "title": "Maybe Tomorrow",
          "track_number": 1,
          "duration_seconds": 270
        }
      ]
    }
  ]
}
```

**`GET /api/songs?q=h`**
```json
[
  {
    "id": 42,
    "album_id": 5,
    "title": "Velvet Harbor",
    "track_number": 3,
    "duration_seconds": 198,
    "album_title": "Coastal Lines",
    "artist_id": 2,
    "artist_name": "Clara Vance"
  }
]
```

---

## Project Structure

```text
GritTunes/
├── data/
│   └── music_catalog.json   # Source catalog dataset
├── db/
│   ├── database.js          # SQLite connection, schema setup, indexes & auto-seeding
│   └── grittunes.sqlite     # Local relational database file
├── middleware/
│   └── auth.js              # x-api-key / ?api_key= validation middleware
├── routes/
│   ├── artists.js           # /api/artists & /api/artists/:id handlers
│   ├── albums.js            # /api/albums & /api/albums/:id handlers
│   └── songs.js             # /api/songs?q=... handler
├── .env.example             # Environment variable template
├── package.json
└── server.js                # Express app setup, CORS, middleware & error handling
```

---

## Local Setup & Installation

### Prerequisites
- **Node.js `>= 22.0.0`** (required for built-in `node:sqlite` and native `.env` file support)

1. **Clone the repository and install dependencies:**
   ```bash
   git clone <your-repo-url>
   cd GritTunes
   npm install
   ```

2. **Configure environment variables:**
   Create a `.env` file in the root directory (or export variables in your shell):
   ```env
   PORT=3000
   API_KEY=grittunes-dev-key
   ```
3. **Configure environment variables:**
   Change NPM Start script to 
   ```
     "start": "node --env-file=.env server.js"
   ```
4. **Start the server:**
   ```bash
   npm start
   ```
   On startup, `db/database.js` automatically creates the `artists`, `albums`, and `songs` tables (if they do not exist) and seeds them from `data/music_catalog.json`.

---

## Architecture & Design Decisions

* **Relational SQLite over In-Memory JSON Filtering:** Loading `music_catalog.json` into normalized SQLite tables (`artists` $\rightarrow$ `albums` $\rightarrow$ `songs`) with foreign keys and indexes eliminates repetitive JavaScript `.filter()`/`.find()` loops, supports clean `INNER JOIN` payloads for frontend views, and provides a straightforward migration path to PostgreSQL or MySQL at scale.
* **Word-Boundary SQL Search (`LIKE ? OR LIKE ?`):** Collection search routes match the beginning of any word in a title or name by binding `${q}%` and `% ${q}%` to prepared statements. This prevents SQL injection while avoiding noisy mid-word substring matches (e.g., searching `h` matches `"Velvet Harbor"` without matching `"Midnight"`).
* **Lightweight List Views vs. Nested Detail Views:** List routes (`GET /api/artists`, `GET /api/albums`) return flat arrays to keep directory payloads small, while detail routes (`GET /api/artists/:id`, `GET /api/albums/:id`) hydrate child records in a single round-trip for instant UI rendering.
* **Modular Express Architecture:** Routing, database initialization, and authentication are decoupled into separate modules (`routes/`, `db/`, `middleware/`) to keep `server.js` readable and maintainable.