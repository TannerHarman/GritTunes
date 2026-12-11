export function requireApiKey(req, res, next) {
    const API_KEY = process.env.API_KEY || 'grittunes-dev-key';
    const providedKey = req.header('x-api-key') || req.query.api_key;
    
  if (!providedKey || providedKey !== API_KEY) {
    return res.status(401).json({ error: 'Unauthorized: invalid or missing x-api-key' });
  }
  next();
}