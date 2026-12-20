// Vercel serverless entry point - wraps the Express app in server.js
let handler;
try {
  handler = require('../server');
} catch (err) {
  handler = (req, res) => {
    res.status(500).json({
      error: 'Server init failed',
      message: String(err && err.message),
      stack: String(err && err.stack).split('\n').slice(0, 5),
      hasEnv: {
        projectId: Boolean(process.env.FIREBASE_PROJECT_ID),
        clientEmail: Boolean(process.env.FIREBASE_CLIENT_EMAIL),
        privateKey: Boolean(process.env.FIREBASE_PRIVATE_KEY),
        privateKeyLen: (process.env.FIREBASE_PRIVATE_KEY || '').length,
      },
    });
  };
}
module.exports = handler;
