const crypto = require('crypto');

const COOKIE = 'admin_session';
const SESSION_MS = 12 * 60 * 60 * 1000;
const MIN_PASSWORD_LENGTH = 10;
const MAX_FAILURES = 10;
const FAILURE_WINDOW_MS = 15 * 60 * 1000;

// Per server instance, so this slows guessing rather than fully preventing it.
const failures = new Map();

const username = () => process.env.ADMIN_USERNAME || 'admin';
const password = () => process.env.ADMIN_PASSWORD || '';
const isConfigured = () => password().length >= MIN_PASSWORD_LENGTH;

const sha256 = (value) => crypto.createHash('sha256').update(value).digest();
const safeEqual = (a, b) => crypto.timingSafeEqual(sha256(a), sha256(b));

// Changing the admin password signs out every existing session.
const sign = (value) =>
  crypto.createHmac('sha256', sha256(`${password()}|${process.env.MONGODB_URI || ''}`)).update(value).digest('hex');

const cookieOptions = (req) => ({ httpOnly: true, sameSite: 'strict', secure: req.secure, path: '/api' });

const readCookie = (req) => {
  const entry = (req.headers.cookie || '').split(';').map((c) => c.trim()).find((c) => c.startsWith(`${COOKIE}=`));
  return entry ? entry.slice(COOKIE.length + 1) : '';
};

const recentFailures = (ip) => {
  const entry = failures.get(ip);
  if (!entry || Date.now() - entry.since > FAILURE_WINDOW_MS) {
    failures.delete(ip);
    return 0;
  }
  return entry.count;
};

const login = (req, res) => {
  if (!isConfigured()) {
    return res.status(503).json({ message: `Admin login is not set up. Set ADMIN_PASSWORD (at least ${MIN_PASSWORD_LENGTH} characters) on the server.` });
  }
  if (recentFailures(req.ip) >= MAX_FAILURES) {
    return res.status(429).json({ message: 'Too many failed attempts. Try again in 15 minutes.' });
  }

  const body = req.body || {};
  const userOk = safeEqual(String(body.username ?? ''), username());
  const passwordOk = safeEqual(String(body.password ?? ''), password());
  if (!userOk || !passwordOk) {
    const count = recentFailures(req.ip) + 1;
    failures.set(req.ip, { count, since: failures.get(req.ip)?.since ?? Date.now() });
    return res.status(401).json({ message: 'Invalid username or password' });
  }

  failures.delete(req.ip);
  const expires = String(Date.now() + SESSION_MS);
  res.cookie(COOKIE, `${expires}.${sign(expires)}`, { ...cookieOptions(req), maxAge: SESSION_MS });
  res.json({ message: 'Signed in' });
};

const logout = (req, res) => {
  res.clearCookie(COOKIE, cookieOptions(req));
  res.json({ message: 'Signed out' });
};

const requireAdmin = (req, res, next) => {
  const [expires = '', signature = ''] = readCookie(req).split('.');
  if (isConfigured() && Number(expires) > Date.now() && safeEqual(signature, sign(expires))) return next();
  res.status(401).json({ message: 'Please sign in as admin' });
};

module.exports = { login, logout, requireAdmin };
