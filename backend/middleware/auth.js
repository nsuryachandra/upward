const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');

function extractToken(req) {
  if (req.cookies && req.cookies.upward_token) {
    return req.cookies.upward_token;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }
  return null;
}

async function protect(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({
        message: 'Authentication required. Please sign in to continue.',
        code: 'AUTH_REQUIRED',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      const isExpired = err.name === 'TokenExpiredError';
      return res.status(401).json({
        message: isExpired
          ? 'Your session has expired. Please sign in again.'
          : 'Invalid authentication token. Please sign in again.',
        code: isExpired ? 'SESSION_EXPIRED' : 'INVALID_TOKEN',
      });
    }

    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(401).json({
        message: 'Account not found. Please sign in again.',
        code: 'AUTH_REQUIRED',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        message: 'Your account has been deactivated. Contact a platform administrator for assistance.',
        code: 'ACCOUNT_DEACTIVATED',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

async function optionalAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      req.user = null;
      return next();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId);
    req.user = user && user.isActive ? user : null;
    next();
  } catch {
    req.user = null;
    next();
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: 'Authentication required.',
        code: 'AUTH_REQUIRED',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access denied. You are signed in as ${req.user.role}, which does not have permission for this resource.`,
        code: 'FORBIDDEN_ROLE',
        currentRole: req.user.role,
        requiredRoles: allowedRoles,
      });
    }

    next();
  };
}

function validateObjectId(paramName = 'id') {
  return (req, res, next) => {
    const value = req.params[paramName];
    if (!value || !mongoose.Types.ObjectId.isValid(value)) {
      return res.status(400).json({
        message: `Invalid identifier provided for ${paramName}.`,
        code: 'INVALID_ID',
      });
    }
    next();
  };
}

function isValidObjectId(value) {
  return Boolean(value && mongoose.Types.ObjectId.isValid(String(value)));
}

module.exports = {
  protect,
  optionalAuth,
  requireRole,
  validateObjectId,
  isValidObjectId,
};
