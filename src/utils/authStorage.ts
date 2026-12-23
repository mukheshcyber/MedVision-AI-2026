export interface StoredUser {
  id: string; // Generated login ID e.g. MV-482910
  fullName: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface AuthSession {
  userId: string;
  fullName: string;
  email: string;
  loggedInAt: string;
}

const USERS_KEY = 'medvision-ai-users-v2';
const SESSION_KEY = 'medvision-ai-session-v2';

export const DEMO_USER_ID = 'MV-100101';
export const DEMO_PASS = 'MedVision@2026';

async function hashPassword(password: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(`medvision::${password}`);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `fb_${btoa(password)}`;
}

function readUsers(): StoredUser[] {
  try {
    const raw = window.localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeUsers(users: StoredUser[]) {
  window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function generateUniqueUserId(existing: StoredUser[]): string {
  const taken = new Set(existing.map((u) => u.id.toUpperCase()));
  let candidate = '';
  do {
    const digits = Math.floor(100000 + Math.random() * 900000);
    candidate = `MV-${digits}`;
  } while (taken.has(candidate));
  return candidate;
}

async function ensureDemoUser(): Promise<StoredUser[]> {
  const users = readUsers();
  if (users.some((u) => u.id.toUpperCase() === DEMO_USER_ID)) {
    return users;
  }
  const demoUser: StoredUser = {
    id: DEMO_USER_ID,
    fullName: 'Dr. Kavita Iyer, MD',
    email: 'dr.iyer@medvision.ai',
    passwordHash: await hashPassword(DEMO_PASS),
    createdAt: '2026-01-01T00:00:00.000Z',
  };
  const updated = [demoUser, ...users];
  writeUsers(updated);
  return updated;
}

export function getCurrentSession(): AuthSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

export function logoutUser() {
  window.localStorage.removeItem(SESSION_KEY);
}

export async function loginWithId(userId: string, password: string): Promise<AuthSession> {
  const normalizedId = userId.trim().toUpperCase();
  if (!normalizedId || !password) {
    throw new Error('Please enter both your User ID and password.');
  }
  const users = await ensureDemoUser();
  const user = users.find((u) => u.id.toUpperCase() === normalizedId);
  if (!user) {
    throw new Error('No account found for that User ID. Please register first or use the demo ID.');
  }
  const incomingHash = await hashPassword(password);
  if (user.passwordHash !== incomingHash) {
    throw new Error('Incorrect password. Please try again.');
  }
  const session: AuthSession = {
    userId: user.id,
    fullName: user.fullName,
    email: user.email,
    loggedInAt: new Date().toISOString(),
  };
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export async function registerUser(params: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): Promise<{ id: string; fullName: string }> {
  const fullName = params.fullName.trim();
  const email = params.email.trim().toLowerCase();

  if (fullName.length < 2) {
    throw new Error('Please enter your full name.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Please enter a valid email address.');
  }
  if (params.password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }
  if (params.password !== params.confirmPassword) {
    throw new Error('Passwords do not match.');
  }

  const users = await ensureDemoUser();
  const newId = generateUniqueUserId(users);

  const newUser: StoredUser = {
    id: newId,
    fullName,
    email,
    passwordHash: await hashPassword(params.password),
    createdAt: new Date().toISOString(),
  };
  writeUsers([newUser, ...users]);

  return { id: newId, fullName };
}
