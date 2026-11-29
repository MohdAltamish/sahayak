// GET /api/auth-config
// Returns public Firebase Web client configuration from environment variables.
// Only public client config fields (apiKey, authDomain, projectId, appId) are
// returned; never exposes any server/admin credentials. Returns { configured: false }
// in keyless mode so the app boots with zero configuration.

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const apiKey = (process.env.FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY || '').trim();
  const authDomain = (process.env.FIREBASE_AUTH_DOMAIN || process.env.VITE_FIREBASE_AUTH_DOMAIN || '').trim();
  const projectId = (process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || '').trim();
  const appId = (process.env.FIREBASE_APP_ID || process.env.VITE_FIREBASE_APP_ID || '').trim();
  const storageBucket = (process.env.FIREBASE_STORAGE_BUCKET || process.env.VITE_FIREBASE_STORAGE_BUCKET || '').trim();
  const messagingSenderId = (process.env.FIREBASE_MESSAGING_SENDER_ID || process.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '').trim();
  const authEmulatorUrl = (
    process.env.FIREBASE_AUTH_EMULATOR_URL ||
    process.env.VITE_FIREBASE_AUTH_EMULATOR_URL ||
    ''
  ).trim();

  if (!apiKey || !authDomain || !projectId) {
    return res.status(200).json({ configured: false });
  }

  return res.status(200).json({
    configured: true,
    config: {
      apiKey,
      authDomain,
      projectId,
      ...(appId ? { appId } : {}),
      ...(storageBucket ? { storageBucket } : {}),
      ...(messagingSenderId ? { messagingSenderId } : {}),
    },
    ...(authEmulatorUrl ? { authEmulatorUrl } : {}),
  });
}
