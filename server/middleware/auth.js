import jwt from 'jsonwebtoken';
import { query } from '../db/pool.js';

const JWT_SECRET = process.env.JWT_SECRET || 'myoffice-super-secret-jwt-key-change-in-production';

export function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const rows = await query(
      `SELECT u.id, u.username, u.email, u.full_name, u.profile_image,
              u.organization_id, u.company_id, u.role_id, u.is_active,
              r.name AS role_name, r.is_superadmin
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.id = ? LIMIT 1`,
      [decoded.id]
    );

    if (!rows.length || !rows[0].is_active) {
      return res.status(401).json({ message: 'Account inactive or not found' });
    }

    const user = rows[0];

    // If not superadmin, verify company license is still valid & active
    if (!user.is_superadmin && user.company_id) {
      const compRows = await query(
        `SELECT id, name, code, is_active, license_valid_from, license_valid_to
         FROM companies WHERE id = ? LIMIT 1`,
        [user.company_id]
      );
      if (!compRows.length || !compRows[0].is_active) {
        return res.status(403).json({ message: 'Company account is inactive' });
      }
      const company = compRows[0];
      const today = new Date().toISOString().slice(0, 10);
      if (company.license_valid_to && company.license_valid_to < today) {
        return res.status(403).json({ message: 'Company license has expired. Please contact administrator.' });
      }
      if (company.license_valid_from && company.license_valid_from > today) {
        return res.status(403).json({ message: 'Company license is not yet active.' });
      }
      req.company = company;
    }

    req.user = user;
    req.companyId = user.company_id;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

export function requireSuperadmin(req, res, next) {
  if (!req.user || !req.user.is_superadmin) {
    return res.status(403).json({ message: 'Superadmin access required' });
  }
  next();
}

export function requireCompanyUser(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required' });
  }
  if (req.user.is_superadmin) {
    return res.status(403).json({ message: 'This endpoint is scoped to company users only' });
  }
  if (!req.companyId) {
    return res.status(403).json({ message: 'No company associated with this user' });
  }
  next();
}
