// Vercel serverless entry point - wraps the Express app in server.js
let handler;
try {
  handler = require('../server');
} catch (err) {
  console.error('Server initialization failed');
  handler = (req, res) => {
    res.status(500).json({ error: 'Internal server error' });
  };
}
module.exports = handler;
