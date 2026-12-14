import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, {type NextFunction, type Request, type Response} from 'express';

type UserRole = 'member' | 'admin';

interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  emailVerified: boolean;
  phone: string;
  avatarUrl: string | null;
  passwordHash: string | null;
  passwordSalt: string | null;
  coins: number;
  createdAt: string;
  isCommunityShowcase?: boolean;
}

interface SessionRecord {
  id: string;
  tokenHash: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

interface AdminSeatRecord {
  userId: string;
  name: string;
  email: string;
  sessionId: string;
  claimedAt: string;
}

interface PostRecord {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  caption: string;
  category: string;
  imageUrl: string;
  coinsAwarded: number;
  createdAt: string;
}

interface TransactionRecord {
  id: string;
  userId: string;
  userName: string;
  amount: number;
  reason: string;
  awardedByName: string;
  createdAt: string;
}

interface DatabaseState {
  users: UserRecord[];
  sessions: SessionRecord[];
  activeAdminSeat: AdminSeatRecord | null;
  posts: PostRecord[];
  transactions: TransactionRecord[];
}

interface AuthedRequest extends Request {
  auth?: {
    user: UserRecord;
    session: SessionRecord;
    isAdmin: boolean;
  };
}

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const DB_FILE = path.resolve(DATA_DIR, 'eco_snap_db.json');
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function ensureStorageDirs(): void {
  fs.mkdirSync(DATA_DIR, {recursive: true});
  fs.mkdirSync(UPLOADS_DIR, {recursive: true});
}

function createInitialState(): DatabaseState {
  const now = Date.now();
  const mayaId = 'member-maya-lin';
  const jordanId = 'member-jordan-vance';
  const elenaId = 'member-elena-rostova';

  return {
    users: [
      {
        id: mayaId,
        name: 'Maya Lin',
        email: 'maya.lin@nexora.community',
        role: 'member',
        emailVerified: true,
        phone: '',
        avatarUrl: null,
        passwordHash: null,
        passwordSalt: null,
        coins: 145,
        createdAt: new Date(now - 1000 * 60 * 60 * 72).toISOString(),
        isCommunityShowcase: true,
      },
      {
        id: jordanId,
        name: 'Jordan Vance',
        email: 'jordan.vance@nexora.community',
        role: 'member',
        emailVerified: true,
        phone: '',
        avatarUrl: null,
        passwordHash: null,
        passwordSalt: null,
        coins: 90,
        createdAt: new Date(now - 1000 * 60 * 60 * 48).toISOString(),
        isCommunityShowcase: true,
      },
      {
        id: elenaId,
        name: 'Elena Rostova',
        email: 'elena.rostova@nexora.community',
        role: 'member',
        emailVerified: true,
        phone: '',
        avatarUrl: null,
        passwordHash: null,
        passwordSalt: null,
        coins: 210,
        createdAt: new Date(now - 1000 * 60 * 60 * 36).toISOString(),
        isCommunityShowcase: true,
      },
    ],
    sessions: [],
    activeAdminSeat: null,
    posts: [
      {
        id: 'post-seed-compost',
        authorId: mayaId,
        authorName: 'Maya Lin',
        title: 'Neighborhood Two-Bay Compost Station',
        caption:
          'Turned 14 kg of kitchen greens and dried leaves into dark garden soil for the courtyard herb beds.',
        category: 'Photo',
        imageUrl: '/src/assets/images/eco_compost_garden_1797154277716.jpg',
        coinsAwarded: 45,
        createdAt: new Date(now - 1000 * 60 * 60 * 18).toISOString(),
      },
      {
        id: 'post-seed-cleanup',
        authorId: elenaId,
        authorName: 'Elena Rostova',
        title: 'Sunrise Shoreline Sorting Drive',
        caption:
          'Collected and separated glass bottles and aluminum cans along the north jetty before high tide.',
        category: 'Photo',
        imageUrl: '/src/assets/images/eco_beach_cleanup_1797154277909.jpg',
        coinsAwarded: 60,
        createdAt: new Date(now - 1000 * 60 * 60 * 12).toISOString(),
      },
      {
        id: 'post-seed-bike',
        authorId: jordanId,
        authorName: 'Jordan Vance',
        title: 'Zero-Car Weekday Commute Streak',
        caption:
          'Replaced all five morning metro-area drives with a 12 km canal path ride and refillable steel bottle.',
        category: 'Photo',
        imageUrl: '/src/assets/images/eco_bike_commute_1797154279625.jpg',
        coinsAwarded: 30,
        createdAt: new Date(now - 1000 * 60 * 60 * 6).toISOString(),
      },
      {
        id: 'post-seed-solar',
        authorId: mayaId,
        authorName: 'Maya Lin',
        title: 'Balcony Micro-Solar & Native Planters',
        caption:
          'Running laptop and irrigation timer off a 100W balcony panel surrounded by drought-hardy natives.',
        category: 'Photo',
        imageUrl: '/src/assets/images/eco_solar_balcony_1797154278718.jpg',
        coinsAwarded: 50,
        createdAt: new Date(now - 1000 * 60 * 60 * 2).toISOString(),
      },
    ],
    transactions: [
      {
        id: 'tx-seed-1',
        userId: mayaId,
        userName: 'Maya Lin',
        amount: 45,
        reason: 'Community Composting Impact Bonus',
        awardedByName: 'Circle Rewards',
        createdAt: new Date(now - 1000 * 60 * 60 * 17).toISOString(),
      },
      {
        id: 'tx-seed-2',
        userId: elenaId,
        userName: 'Elena Rostova',
        amount: 60,
        reason: 'Coastal Cleanup Lead Recognition',
        awardedByName: 'Circle Rewards',
        createdAt: new Date(now - 1000 * 60 * 60 * 11).toISOString(),
      },
      {
        id: 'tx-seed-3',
        userId: jordanId,
        userName: 'Jordan Vance',
        amount: 30,
        reason: '5-Day Bike Commute Milestone',
        awardedByName: 'Circle Rewards',
        createdAt: new Date(now - 1000 * 60 * 60 * 5).toISOString(),
      },
    ],
  };
}

function readDb(): DatabaseState {
  ensureStorageDirs();
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialState();
    writeDb(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as DatabaseState;
    if (!Array.isArray(parsed.users) || !Array.isArray(parsed.posts)) {
      const reset = createInitialState();
      writeDb(reset);
      return reset;
    }
    return {
      users: (parsed.users ?? []).map((u) => ({
        ...u,
        role: u.role === 'admin' ? 'admin' : 'member',
        emailVerified: typeof u.emailVerified === 'boolean' ? u.emailVerified : true,
        phone: typeof u.phone === 'string' ? u.phone : '',
        avatarUrl: typeof u.avatarUrl === 'string' ? u.avatarUrl : null,
      })),
      sessions: parsed.sessions ?? [],
      activeAdminSeat: parsed.activeAdminSeat ?? null,
      posts: parsed.posts ?? [],
      transactions: parsed.transactions ?? [],
    };
  } catch {
    const fallback = createInitialState();
    writeDb(fallback);
    return fallback;
  }
}

function writeDb(state: DatabaseState): void {
  ensureStorageDirs();
  const tempPath = `${DB_FILE}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tempPath, DB_FILE);
}

function hashPassword(password: string, salt?: string): {hash: string; salt: string} {
  const actualSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return {hash, salt: actualSalt};
}

function verifyPassword(password: string, expectedHash: string | null, salt: string | null): boolean {
  if (!expectedHash || !salt) return false;
  const computed = crypto.scryptSync(password, salt, 64).toString('hex');
  const a = Buffer.from(computed, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function createSession(db: DatabaseState, userId: string): {token: string; session: SessionRecord} {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  const session: SessionRecord = {
    id: crypto.randomUUID(),
    tokenHash: hashToken(token),
    userId,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + SESSION_TTL_MS).toISOString(),
  };
  db.sessions = db.sessions.filter((s) => new Date(s.expiresAt).getTime() > now);
  db.sessions.push(session);
  return {token, session};
}

function normalizeEmail(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

function computeStreakDays(posts: PostRecord[], userId: string): number {
  const dayKeys = new Set(
    posts
      .filter((p) => p.authorId === userId)
      .map((p) => new Date(p.createdAt).toISOString().slice(0, 10)),
  );
  if (dayKeys.size === 0) return 0;

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const todayKey = today.toISOString().slice(0, 10);

  const yesterday = new Date(today);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const yesterdayKey = yesterday.toISOString().slice(0, 10);

  let cursor: Date;
  if (dayKeys.has(todayKey)) {
    cursor = today;
  } else if (dayKeys.has(yesterdayKey)) {
    cursor = yesterday;
  } else {
    return 0;
  }

  let streak = 0;
  while (dayKeys.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor = new Date(cursor);
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

function sanitizeUser(user: UserRecord, db: DatabaseState) {
  const postCount = db.posts.filter((p) => p.authorId === user.id).length;
  const streakDays = computeStreakDays(db.posts, user.id);
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    emailVerified: Boolean(user.emailVerified),
    phone: user.phone ?? '',
    avatarUrl: user.avatarUrl ?? null,
    coins: user.coins,
    totalCoins: user.coins,
    postCount,
    streakDays,
    createdAt: user.createdAt,
    isActiveAdmin: user.role === 'admin' && db.activeAdminSeat?.userId === user.id,
  };
}

function enrichPosts(posts: PostRecord[], users: UserRecord[]) {
  const userById = new Map(users.map((u) => [u.id, u]));
  return [...posts]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((p) => {
      const author = userById.get(p.authorId);
      return {
        ...p,
        authorName: author?.name ?? p.authorName,
        authorAvatarUrl: author?.avatarUrl ?? null,
      };
    });
}

function sanitizeAdminSeat(seat: AdminSeatRecord | null) {
  if (!seat) {
    return {occupied: false as const};
  }
  return {
    occupied: true as const,
    adminName: seat.name,
    claimedAt: seat.claimedAt,
  };
}

function pruneExpiredSessions(db: DatabaseState): boolean {
  const now = Date.now();
  const beforeSessions = db.sessions.length;
  db.sessions = db.sessions.filter((s) => new Date(s.expiresAt).getTime() > now);
  let changed = db.sessions.length !== beforeSessions;
  if (db.activeAdminSeat) {
    const seatSessionExists = db.sessions.some(
      (s) => s.id === db.activeAdminSeat?.sessionId && s.userId === db.activeAdminSeat?.userId,
    );
    if (!seatSessionExists) {
      db.activeAdminSeat = null;
      changed = true;
    }
  }
  return changed;
}

function deleteUploadFileIfLocal(imageUrl: string): void {
  if (!imageUrl.startsWith('/api/uploads/')) return;
  const filename = path.basename(imageUrl);
  if (!/^[0-9a-f-]+\.(jpg|png|webp|gif)$/i.test(filename)) return;
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) return;
  if (fs.existsSync(resolved)) {
    fs.unlinkSync(resolved);
  }
}

function detectImageExtension(buffer: Buffer): {ext: string; mime: string} | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return {ext: 'jpg', mime: 'image/jpeg'};
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return {ext: 'png', mime: 'image/png'};
  }
  const gifSig = buffer.subarray(0, 6).toString('ascii');
  if (gifSig === 'GIF87a' || gifSig === 'GIF89a') {
    return {ext: 'gif', mime: 'image/gif'};
  }
  const riff = buffer.subarray(0, 4).toString('ascii');
  const webp = buffer.subarray(8, 12).toString('ascii');
  if (riff === 'RIFF' && webp === 'WEBP') {
    return {ext: 'webp', mime: 'image/webp'};
  }
  return null;
}

function isAllowedImageUrl(imageUrl: string): boolean {
  if (typeof imageUrl !== 'string') return false;
  if (imageUrl.startsWith('/api/uploads/')) {
    const file = imageUrl.slice('/api/uploads/'.length);
    return /^[0-9a-f-]+\.(jpg|png|webp|gif)$/i.test(file);
  }
  if (imageUrl.startsWith('/src/assets/images/')) {
    const file = imageUrl.slice('/src/assets/images/'.length);
    return /^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(file);
  }
  return false;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({error: 'Authentication required. Please sign in.'});
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({error: 'Authentication token missing.'});
    return;
  }
  const db = readDb();
  const pruned = pruneExpiredSessions(db);
  const tokenDigest = hashToken(token);
  const session = db.sessions.find((s) => s.tokenHash === tokenDigest);
  if (!session) {
    if (pruned) writeDb(db);
    res.status(401).json({error: 'Session expired or signed out. Please sign in again.'});
    return;
  }
  const user = db.users.find((u) => u.id === session.userId);
  if (!user) {
    db.sessions = db.sessions.filter((s) => s.id !== session.id);
    writeDb(db);
    res.status(401).json({error: 'Account no longer exists.'});
    return;
  }
  if (pruned) writeDb(db);
  const isAdmin =
    user.role === 'admin' &&
    db.activeAdminSeat?.userId === user.id &&
    db.activeAdminSeat?.sessionId === session.id;
  req.auth = {user, session, isAdmin};
  next();
}

function requireActiveAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (!req.auth?.isAdmin) {
      res.status(403).json({error: 'Active admin seat required for this operation.'});
      return;
    }
    next();
  });
}

async function startServer(): Promise<void> {
  ensureStorageDirs();
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({limit: '8mb'}));

  app.get('/api/bootstrap', (_req: Request, res: Response) => {
    const db = readDb();
    if (pruneExpiredSessions(db)) writeDb(db);
    const totalCoins = db.users.reduce((sum, u) => sum + u.coins, 0);
    res.json({
      adminSeat: sanitizeAdminSeat(db.activeAdminSeat),
      stats: {
        memberCount: db.users.length,
        postCount: db.posts.length,
        totalCoins,
      },
    });
  });

  app.post('/api/auth/register-member', (req: Request, res: Response) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 1 || name.length > 80) {
      res.status(400).json({error: 'Please enter your full name.'});
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({error: 'Please enter a valid email address.'});
      return;
    }
    if (password.length < 1) {
      res.status(400).json({error: 'Please enter a password.'});
      return;
    }

    const db = readDb();
    if (pruneExpiredSessions(db)) writeDb(db);

    const existing = db.users.find((u) => u.email === email);
    if (existing) {
      if (existing.role !== 'member') {
        res.status(403).json({
          error: 'This email is registered as an Admin account. Use the Admin Sign In portal.',
        });
        return;
      }
      res.status(409).json({error: 'An account with this email already exists. Please sign in instead.'});
      return;
    }

    const {hash, salt} = hashPassword(password);
    const now = new Date().toISOString();
    const newMember: UserRecord = {
      id: `user-${crypto.randomUUID()}`,
      name,
      email,
      role: 'member',
      emailVerified: true,
      phone: '',
      avatarUrl: null,
      passwordHash: hash,
      passwordSalt: salt,
      coins: 20,
      createdAt: now,
    };
    db.users.push(newMember);
    db.transactions.unshift({
      id: `tx-${crypto.randomUUID()}`,
      userId: newMember.id,
      userName: newMember.name,
      amount: 20,
      reason: 'Welcome Bonus on Registration',
      awardedByName: 'NEXORA System',
      createdAt: now,
    });

    const {token} = createSession(db, newMember.id);
    writeDb(db);

    res.status(201).json({
      token,
      user: sanitizeUser(newMember, db),
      isAdmin: false,
      adminSeat: sanitizeAdminSeat(db.activeAdminSeat),
      justRegistered: true,
    });
  });

  app.post('/api/auth/register-admin', (req: Request, res: Response) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 1 || name.length > 80) {
      res.status(400).json({error: 'Please enter your full name to register as Admin.'});
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({error: 'Please enter a valid email address.'});
      return;
    }
    if (password.length < 1) {
      res.status(400).json({error: 'Please enter a password.'});
      return;
    }

    const db = readDb();
    pruneExpiredSessions(db);

    if (db.activeAdminSeat !== null) {
      writeDb(db);
      res.status(409).json({
        error: `Admin registration is restricted because ${db.activeAdminSeat.name} is currently occupying the Admin seat. Use Admin Sign In instead.`,
      });
      return;
    }

    const existing = db.users.find((u) => u.email === email);
    if (existing) {
      if (existing.role !== 'admin') {
        res.status(403).json({
          error: 'This email is registered as a member account and cannot become an admin.',
        });
        return;
      }
      res.status(409).json({error: 'This admin account is already registered. Please use Sign In.'});
      return;
    }

    const {hash, salt} = hashPassword(password);
    const now = new Date().toISOString();
    const adminUser: UserRecord = {
      id: `user-${crypto.randomUUID()}`,
      name,
      email,
      role: 'admin',
      emailVerified: true,
      phone: '',
      avatarUrl: null,
      passwordHash: hash,
      passwordSalt: salt,
      coins: 50,
      createdAt: now,
    };
    db.users.push(adminUser);
    db.transactions.unshift({
      id: `tx-${crypto.randomUUID()}`,
      userId: adminUser.id,
      userName: adminUser.name,
      amount: 50,
      reason: 'Admin Account Registration Bonus',
      awardedByName: 'NEXORA System',
      createdAt: now,
    });

    const {token, session} = createSession(db, adminUser.id);
    db.activeAdminSeat = {
      userId: adminUser.id,
      name: adminUser.name,
      email: adminUser.email,
      sessionId: session.id,
      claimedAt: now,
    };
    writeDb(db);

    res.status(201).json({
      token,
      user: sanitizeUser(adminUser, db),
      isAdmin: true,
      adminSeat: sanitizeAdminSeat(db.activeAdminSeat),
    });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const asAdmin = req.body?.asAdmin === true;

    if (!isValidEmail(email) || password.length < 1) {
      res.status(400).json({error: 'Email and password are required.'});
      return;
    }

    const db = readDb();
    pruneExpiredSessions(db);
    const user = db.users.find((u) => u.email === email);

    if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
      res.status(401).json({error: 'Invalid email or password.'});
      return;
    }

    if (asAdmin) {
      if (user.role !== 'admin') {
        res.status(403).json({error: 'Member accounts do not have admin access.'});
        return;
      }
      if (db.activeAdminSeat && db.activeAdminSeat.userId !== user.id) {
        writeDb(db);
        res.status(409).json({
          error: `Admin seat is currently occupied by ${db.activeAdminSeat.name}. Only that admin can sign in until they log out.`,
        });
        return;
      }

      user.emailVerified = true;
      const {token, session} = createSession(db, user.id);
      db.activeAdminSeat = {
        userId: user.id,
        name: user.name,
        email: user.email,
        sessionId: session.id,
        claimedAt: db.activeAdminSeat?.claimedAt ?? new Date().toISOString(),
      };
      writeDb(db);

      res.json({
        token,
        user: sanitizeUser(user, db),
        isAdmin: true,
        adminSeat: sanitizeAdminSeat(db.activeAdminSeat),
      });
      return;
    }

    // Direct member login path
    user.emailVerified = true;
    const {token} = createSession(db, user.id);
    writeDb(db);

    res.json({
      token,
      user: sanitizeUser(user, db),
      isAdmin: false,
      adminSeat: sanitizeAdminSeat(db.activeAdminSeat),
    });
  });

  app.post('/api/auth/claim-admin', requireAuth, (req: AuthedRequest, res: Response) => {
    const auth = req.auth!;
    if (auth.user.role !== 'admin') {
      res.status(403).json({error: 'Registered member accounts cannot become admin.'});
      return;
    }

    const db = readDb();
    pruneExpiredSessions(db);

    if (db.activeAdminSeat && db.activeAdminSeat.userId !== auth.user.id) {
      writeDb(db);
      res.status(409).json({
        error: `Admin seat is currently held by ${db.activeAdminSeat.name}.`,
      });
      return;
    }

    db.activeAdminSeat = {
      userId: auth.user.id,
      name: auth.user.name,
      email: auth.user.email,
      sessionId: auth.session.id,
      claimedAt: new Date().toISOString(),
    };
    writeDb(db);

    const updatedUser = db.users.find((u) => u.id === auth.user.id)!;
    res.json({
      user: sanitizeUser(updatedUser, db),
      isAdmin: true,
      adminSeat: sanitizeAdminSeat(db.activeAdminSeat),
    });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res: Response) => {
    const auth = req.auth!;
    const db = readDb();
    db.sessions = db.sessions.filter((s) => s.id !== auth.session.id);

    let seatReleased = false;
    if (
      db.activeAdminSeat &&
      (db.activeAdminSeat.sessionId === auth.session.id || db.activeAdminSeat.userId === auth.user.id)
    ) {
      db.activeAdminSeat = null;
      seatReleased = true;
    }

    writeDb(db);
    res.json({
      loggedOut: true,
      seatReleased,
      adminSeat: sanitizeAdminSeat(db.activeAdminSeat),
    });
  });

  app.get('/api/me', requireAuth, (req: AuthedRequest, res: Response) => {
    const auth = req.auth!;
    const db = readDb();
    const user = db.users.find((u) => u.id === auth.user.id);
    if (!user) {
      res.status(401).json({error: 'User not found.'});
      return;
    }
    const myTransactions = db.transactions.filter((t) => t.userId === user.id);
    const leaderboard = [...db.users]
      .sort((a, b) => b.coins - a.coins)
      .slice(0, 10)
      .map((u) => ({
        id: u.id,
        name: u.name,
        avatarUrl: u.avatarUrl ?? null,
        coins: u.coins,
        postCount: db.posts.filter((p) => p.authorId === u.id).length,
        isActiveAdmin: u.role === 'admin' && db.activeAdminSeat?.userId === u.id,
      }));

    res.json({
      user: sanitizeUser(user, db),
      isAdmin: auth.isAdmin,
      adminSeat: sanitizeAdminSeat(db.activeAdminSeat),
      transactions: myTransactions,
      leaderboard,
    });
  });

  app.patch('/api/me/profile', requireAuth, (req: AuthedRequest, res: Response) => {
    const auth = req.auth!;
    const db = readDb();
    const user = db.users.find((u) => u.id === auth.user.id);
    if (!user) {
      res.status(401).json({error: 'Account not found.'});
      return;
    }

    if (req.body?.name !== undefined) {
      const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
      if (name.length < 1 || name.length > 80) {
        res.status(400).json({error: 'Full name must be between 1 and 80 characters.'});
        return;
      }
      user.name = name;
      for (const p of db.posts) {
        if (p.authorId === user.id) {
          p.authorName = name;
        }
      }
      if (db.activeAdminSeat?.userId === user.id) {
        db.activeAdminSeat.name = name;
      }
    }

    if (req.body?.phone !== undefined) {
      const phone = typeof req.body.phone === 'string' ? req.body.phone.trim() : '';
      if (phone.length > 30) {
        res.status(400).json({error: 'Phone number must be 30 characters or fewer.'});
        return;
      }
      user.phone = phone;
    }

    if (req.body?.avatarUrl !== undefined) {
      const avatarUrl = req.body.avatarUrl;
      if (avatarUrl === null || avatarUrl === '') {
        if (user.avatarUrl) deleteUploadFileIfLocal(user.avatarUrl);
        user.avatarUrl = null;
      } else if (typeof avatarUrl === 'string' && isAllowedImageUrl(avatarUrl)) {
        if (user.avatarUrl && user.avatarUrl !== avatarUrl) {
          deleteUploadFileIfLocal(user.avatarUrl);
        }
        user.avatarUrl = avatarUrl;
      } else {
        res.status(400).json({error: 'Invalid avatar image reference.'});
        return;
      }
    }

    writeDb(db);
    res.json({user: sanitizeUser(user, db)});
  });

  app.get('/api/posts', requireAuth, (_req: AuthedRequest, res: Response) => {
    const db = readDb();
    res.json({
      posts: enrichPosts(db.posts, db.users),
      adminSeat: sanitizeAdminSeat(db.activeAdminSeat),
    });
  });

  app.post('/api/uploads', requireAuth, (req: AuthedRequest, res: Response) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = /^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl);
    if (!match) {
      res.status(400).json({error: 'Please upload a valid PNG, JPG, WEBP, or GIF image.'});
      return;
    }
    const base64Data = match[2]!;
    const buffer = Buffer.from(base64Data, 'base64');

    if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
      res.status(400).json({error: 'Image must be between 1 byte and 5 MB.'});
      return;
    }

    const detected = detectImageExtension(buffer);
    if (!detected) {
      res.status(400).json({error: 'Unsupported or invalid image file contents.'});
      return;
    }

    ensureStorageDirs();
    const filename = `${crypto.randomUUID()}.${detected.ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({error: 'Invalid upload path.'});
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({imageUrl: `/api/uploads/${filename}`});
  });

  app.get('/api/uploads/:filename', (req: Request, res: Response) => {
    const rawName = String(req.params.filename ?? '');
    if (!/^[0-9a-f-]+\.(jpg|png|webp|gif)$/i.test(rawName)) {
      res.status(404).json({error: 'File not found.'});
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, rawName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({error: 'File not found.'});
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(resolved);
  });

  app.post('/api/posts', requireAuth, (req: AuthedRequest, res: Response) => {
    const auth = req.auth!;
    const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const caption = typeof req.body?.caption === 'string' ? req.body.caption.trim() : '';
    const imageUrl = typeof req.body?.imageUrl === 'string' ? req.body.imageUrl.trim() : '';

    if (rawTitle.length > 120) {
      res.status(400).json({error: 'Post title must be 120 characters or fewer.'});
      return;
    }
    if (caption.length > 600) {
      res.status(400).json({error: 'Caption must be 600 characters or fewer.'});
      return;
    }
    if (!isAllowedImageUrl(imageUrl)) {
      res.status(400).json({error: 'Please capture or upload a photo.'});
      return;
    }

    const db = readDb();
    const author = db.users.find((u) => u.id === auth.user.id);
    if (!author) {
      res.status(401).json({error: 'Author account not found.'});
      return;
    }

    const postBonus = 10;
    const now = new Date().toISOString();
    const title = rawTitle || (caption ? caption.slice(0, 60) : 'Community Photo');

    const post: PostRecord = {
      id: `post-${crypto.randomUUID()}`,
      authorId: author.id,
      authorName: author.name,
      title,
      caption,
      category: 'Photo',
      imageUrl,
      coinsAwarded: postBonus,
      createdAt: now,
    };

    author.coins += postBonus;
    db.posts.unshift(post);
    db.transactions.unshift({
      id: `tx-${crypto.randomUUID()}`,
      userId: author.id,
      userName: author.name,
      amount: postBonus,
      reason: caption ? `Photo Snap: ${title}` : 'Community Photo Post',
      awardedByName: 'NEXORA Auto-Reward',
      createdAt: now,
    });

    writeDb(db);
    res.status(201).json({
      post: {
        ...post,
        authorAvatarUrl: author.avatarUrl ?? null,
      },
      coinsEarned: postBonus,
      updatedCoins: author.coins,
      user: sanitizeUser(author, db),
    });
  });

  app.delete('/api/posts/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    const auth = req.auth!;
    const postId = String(req.params.id ?? '');
    const db = readDb();
    const index = db.posts.findIndex((p) => p.id === postId);

    if (index === -1) {
      res.status(404).json({error: 'Post not found.'});
      return;
    }

    const post = db.posts[index]!;
    if (!auth.isAdmin && post.authorId !== auth.user.id) {
      res.status(403).json({error: 'Only the active admin or post author can delete this post.'});
      return;
    }

    db.posts.splice(index, 1);
    deleteUploadFileIfLocal(post.imageUrl);
    writeDb(db);

    res.json({deletedPostId: postId});
  });

  // Admin Portal API Routes
  app.get('/api/admin/overview', requireActiveAdmin, (_req: AuthedRequest, res: Response) => {
    const db = readDb();
    const members = db.users.map((u) => ({
      ...sanitizeUser(u, db),
      isCommunityShowcase: Boolean(u.isCommunityShowcase),
    }));
    const posts = enrichPosts(db.posts, db.users);
    const transactions = db.transactions.slice(0, 50);
    const totalCoins = db.users.reduce((sum, u) => sum + u.coins, 0);

    res.json({
      adminSeat: sanitizeAdminSeat(db.activeAdminSeat),
      stats: {
        totalMembers: members.length,
        totalPosts: posts.length,
        totalCoins,
      },
      members,
      posts,
      transactions,
    });
  });

  app.post('/api/admin/members', requireActiveAdmin, (req: AuthedRequest, res: Response) => {
    const auth = req.auth!;
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const rawCoins = Number(req.body?.initialCoins ?? 0);

    if (name.length < 1 || name.length > 80) {
      res.status(400).json({error: 'Member name must be between 1 and 80 characters.'});
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({error: 'Please enter a valid email address.'});
      return;
    }
    if (password.length < 1) {
      res.status(400).json({error: 'Please enter a password for the member.'});
      return;
    }
    if (!Number.isInteger(rawCoins) || rawCoins < 0 || rawCoins > 10000000) {
      res.status(400).json({error: 'Initial coins must be a whole number (0 or greater).'});
      return;
    }

    const db = readDb();
    if (db.users.some((u) => u.email === email)) {
      res.status(409).json({error: 'A registered member with this email already exists.'});
      return;
    }

    const {hash, salt} = hashPassword(password);
    const now = new Date().toISOString();
    const newMember: UserRecord = {
      id: `user-${crypto.randomUUID()}`,
      name,
      email,
      role: 'member',
      emailVerified: true,
      phone: '',
      avatarUrl: null,
      passwordHash: hash,
      passwordSalt: salt,
      coins: rawCoins,
      createdAt: now,
    };
    db.users.push(newMember);

    if (rawCoins > 0) {
      db.transactions.unshift({
        id: `tx-${crypto.randomUUID()}`,
        userId: newMember.id,
        userName: newMember.name,
        amount: rawCoins,
        reason: 'Initial Coins Set by Admin',
        awardedByName: auth.user.name,
        createdAt: now,
      });
    }

    writeDb(db);
    res.status(201).json({
      member: sanitizeUser(newMember, db),
    });
  });

  app.delete('/api/admin/members/:id', requireActiveAdmin, (req: AuthedRequest, res: Response) => {
    const auth = req.auth!;
    const targetId = String(req.params.id ?? '');

    if (targetId === auth.user.id) {
      res.status(400).json({
        error: 'You currently hold the active admin seat. Log out first before removing your own account.',
      });
      return;
    }

    const db = readDb();
    const idx = db.users.findIndex((u) => u.id === targetId);
    if (idx === -1) {
      res.status(404).json({error: 'Member account not found.'});
      return;
    }

    const removedUser = db.users[idx]!;
    db.users.splice(idx, 1);
    db.sessions = db.sessions.filter((s) => s.userId !== targetId);
    if (removedUser.avatarUrl) {
      deleteUploadFileIfLocal(removedUser.avatarUrl);
    }

    const removedPosts = db.posts.filter((p) => p.authorId === targetId);
    for (const p of removedPosts) {
      deleteUploadFileIfLocal(p.imageUrl);
    }
    db.posts = db.posts.filter((p) => p.authorId !== targetId);

    writeDb(db);
    res.json({
      deletedMemberId: targetId,
      deletedMemberName: removedUser.name,
      removedPostCount: removedPosts.length,
    });
  });

  app.post('/api/admin/award-coins', requireActiveAdmin, (req: AuthedRequest, res: Response) => {
    const auth = req.auth!;
    const userId = typeof req.body?.userId === 'string' ? req.body.userId.trim() : '';
    const amount = Number(req.body?.amount);
    const reason =
      typeof req.body?.reason === 'string' && req.body.reason.trim().length > 0
        ? req.body.reason.trim().slice(0, 160)
        : 'Admin Coin Award';

    if (!userId) {
      res.status(400).json({error: 'Please select a registered member account.'});
      return;
    }
    if (!Number.isInteger(amount) || amount < 1 || amount > 10000000) {
      res.status(400).json({error: 'Coin amount must be a whole number of at least 1.'});
      return;
    }

    const db = readDb();
    const target = db.users.find((u) => u.id === userId);
    if (!target) {
      res.status(404).json({error: 'Member account not found.'});
      return;
    }

    target.coins += amount;
    const tx: TransactionRecord = {
      id: `tx-${crypto.randomUUID()}`,
      userId: target.id,
      userName: target.name,
      amount,
      reason,
      awardedByName: auth.user.name,
      createdAt: new Date().toISOString(),
    };
    db.transactions.unshift(tx);
    writeDb(db);

    res.json({
      member: sanitizeUser(target, db),
      transaction: tx,
    });
  });

  app.delete('/api/admin/posts/:id', requireActiveAdmin, (req: AuthedRequest, res: Response) => {
    const postId = String(req.params.id ?? '');
    const db = readDb();
    const index = db.posts.findIndex((p) => p.id === postId);

    if (index === -1) {
      res.status(404).json({error: 'Post not found.'});
      return;
    }

    const [removed] = db.posts.splice(index, 1);
    if (removed) {
      deleteUploadFileIfLocal(removed.imageUrl);
    }
    writeDb(db);

    res.json({deletedPostId: postId});
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({error: 'API endpoint not found.'});
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NEXORA server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
