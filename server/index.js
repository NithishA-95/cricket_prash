require('dotenv').config();
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const Player = require('./models/Player');
const { login, logout, requireAdmin } = require('./auth');

const app = express();
const PORT = process.env.PORT || 5000;

const EDITABLE_FIELDS = ['fullName', 'mobileNumber', 'playingRole', 'battingStyle', 'bowlingStyle', 'jerseyNumber', 'jerseySize'];

app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));

const pick = (body, fields) =>
  Object.fromEntries(fields.filter((f) => body?.[f] !== undefined).map((f) => [f, body[f]]));

const serialize = (player) => {
  const { _id, __v, photoBase64, ...rest } = player.toObject();
  return { ...rest, id: _id.toString(), hasPhoto: Boolean(photoBase64) };
};

// Connect on demand and retry on the next request if a connection attempt fails.
const requireDatabase = async (req, res, next) => {
  try {
    if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set');
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
    }
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    return res.status(503).json({ message: 'The database is unavailable right now. Please try again later.' });
  }
  next();
};

app.post('/api/login', login);
app.post('/api/logout', logout);

// Public: number of registered players
app.get('/api/players/count', requireDatabase, async (req, res) => {
  res.json({ count: await Player.countDocuments() });
});

// Public: register a player
app.post('/api/players', requireDatabase, async (req, res) => {
  const player = await Player.create(pick(req.body, [...EDITABLE_FIELDS, 'photoBase64']));
  res.status(201).json(serialize(player));
});

// Admin: list players. Photos are served separately to keep this response small.
app.get('/api/players', requireAdmin, requireDatabase, async (req, res) => {
  const fields = Object.fromEntries([...EDITABLE_FIELDS, 'registeredAt'].map((f) => [f, 1]));
  const players = await Player.aggregate([
    {
      $project: {
        ...fields,
        _id: 0,
        id: { $toString: '$_id' },
        hasPhoto: { $gt: [{ $strLenBytes: { $ifNull: ['$photoBase64', ''] } }, 0] }
      }
    },
    { $sort: { registeredAt: -1 } }
  ]);
  res.json(players);
});

// Admin: one player's photo
app.get('/api/players/:id/photo', requireAdmin, requireDatabase, async (req, res) => {
  const player = await Player.findById(req.params.id).select('photoBase64');
  const match = /^data:(image\/(?:jpeg|png|webp|gif));base64,(.+)$/.exec(player?.photoBase64 || '');
  if (!match) return res.status(404).json({ message: 'Photo not found' });
  res.set({ 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' });
  res.type(match[1]).send(Buffer.from(match[2], 'base64'));
});

// Admin: update a player
app.put('/api/players/:id', requireAdmin, requireDatabase, async (req, res) => {
  const player = await Player.findByIdAndUpdate(
    req.params.id,
    { $set: pick(req.body, EDITABLE_FIELDS) },
    { returnDocument: 'after', runValidators: true }
  );
  if (!player) return res.status(404).json({ message: 'Player not found' });
  res.json(serialize(player));
});

// Admin: delete a player
app.delete('/api/players/:id', requireAdmin, requireDatabase, async (req, res) => {
  const player = await Player.findByIdAndDelete(req.params.id);
  if (!player) return res.status(404).json({ message: 'Player not found' });
  res.json({ message: 'Player deleted' });
});

app.use('/api', (req, res) => res.status(404).json({ message: 'Not found' }));

// Vercel serves the frontend itself and runs this file as a serverless function.
if (!process.env.VERCEL) {
  const dist = path.join(__dirname, '../dist');
  app.use(express.static(dist));
  app.get(/^(.*)$/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

// Express recognises error handlers by their four arguments.
app.use((error, req, res, _next) => {
  if (error.name === 'ValidationError') {
    const message = Object.values(error.errors)
      .map((e) => (e.name === 'CastError' ? `Invalid value for ${e.path}` : e.message))
      .join('. ');
    return res.status(400).json({ message });
  }
  if (error.name === 'CastError') return res.status(400).json({ message: `Invalid value for ${error.path}` });
  if (error.type === 'entity.too.large') return res.status(413).json({ message: 'Photo is too large' });
  if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid request' });
  console.error(error);
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;
