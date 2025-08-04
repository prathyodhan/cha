// utils/extractToken.js
const jwt = require('jsonwebtoken');

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return null;

  const token = authHeader.replace("Bearer ", "");
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return decoded.id || decoded.userId; // adjust to match your token structure
  } catch (err) {
    console.error("❌ Token verification failed:", err.message);
    return null;
  }
}

module.exports = extractToken;
