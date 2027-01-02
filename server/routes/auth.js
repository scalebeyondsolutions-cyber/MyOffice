import express from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../db/pool.js';
import { authenticate, signToken } from '../middleware/auth.js';

const router = express.Router();

async function buildSessionPayload(user) {
  let pages = [];
  let appSettings = null;
  let company = null;

  let landingPageRoute = '/dashboard';
  if (!user.is_superadmin && user.company_id) {
    pages = await query(
      `SELECT DISTINCT p.id, p.main_menu, p.sub_menu, p.page_key, p.route_path, p.icon, p.menu_order, p.sub_order
       FROM pages p
       JOIN role_pages rp ON rp.page_id = p.id
       WHERE rp.role_id = ? AND p.is_active = 1
       ORDER BY p.menu_order ASC, p.sub_order ASC`,
      [user.role_id]
    );

    const roleRows = await query(
      `SELECT p.route_path
       FROM roles r
       JOIN pages p ON p.id = r.landing_page_id
       WHERE r.id = ? LIMIT 1`,
      [user.role_id]
    );
    if (roleRows.length && roleRows[0].route_path) {
      landingPageRoute = roleRows[0].route_path;
    }

    const settingsRows = await query(
      `SELECT company_name, description, address, city, pincode, gst_no, msme_no, logo
       FROM app_settings WHERE company_id = ? LIMIT 1`,
      [user.company_id]
    );
    appSettings = settingsRows[0] || null;

    const compRows = await query(
      `SELECT id, code, name, logo, license_valid_from, license_valid_to
       FROM companies WHERE id = ? LIMIT 1`,
      [user.company_id]
    );
    company = compRows[0] || null;
  }

  return {
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      full_name: user.full_name || user.username,
      profile_image: user.profile_image || null,
      organization_id: user.organization_id,
      company_id: user.company_id,
      role_id: user.role_id,
      role_name: user.role_name,
      is_superadmin: Boolean(user.is_superadmin),
      landing_page_route: landingPageRoute,
    },
    company,
    appSettings: appSettings || (company ? { company_name: company.name, logo: company.logo } : { company_name: 'MyOffice', logo: null }),
    pages,
  };
}

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required' });
    }

    const rows = await query(
      `SELECT u.id, u.username, u.email, u.full_name, u.profile_image,
              u.password_hash, u.organization_id, u.company_id, u.role_id, u.is_active,
              r.name AS role_name, r.is_superadmin
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.username = ? OR u.email = ?
       LIMIT 1`,
      [username.trim(), username.trim()]
    );

    if (!rows.length) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    const user = rows[0];
    if (!user.is_active) {
      return res.status(403).json({ message: 'Your user account is inactive' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    // Strict license period check for company users
    if (!user.is_superadmin && user.company_id) {
      const compRows = await query(
        `SELECT id, code, name, is_active, license_valid_from, license_valid_to, organization_id
         FROM companies WHERE id = ? LIMIT 1`,
        [user.company_id]
      );
      if (!compRows.length || !compRows[0].is_active) {
        return res.status(403).json({ message: 'Company is inactive. Contact support.' });
      }
      const company = compRows[0];

      // Also check organization status
      const orgRows = await query(
        `SELECT is_active FROM organizations WHERE id = ? LIMIT 1`,
        [company.organization_id]
      );
      if (orgRows.length && !orgRows[0].is_active) {
        return res.status(403).json({ message: 'Organization is inactive. Contact support.' });
      }

      const today = new Date().toISOString().slice(0, 10);
      if (company.license_valid_to && company.license_valid_to < today) {
        return res.status(403).json({
          message: `License expired on ${company.license_valid_to}. Login is disabled until license is renewed.`,
        });
      }
      if (company.license_valid_from && company.license_valid_from > today) {
        return res.status(403).json({
          message: `License is valid starting from ${company.license_valid_from}.`,
        });
      }
    }

    const token = signToken({
      id: user.id,
      username: user.username,
      company_id: user.company_id,
      role_id: user.role_id,
      is_superadmin: Boolean(user.is_superadmin),
    });

    const session = await buildSessionPayload(user);
    return res.json({ token, ...session });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ message: 'Server error during login' });
  }
});

router.get('/me', authenticate, async (req, res) => {
  try {
    const session = await buildSessionPayload(req.user);
    return res.json(session);
  } catch (err) {
    console.error('Session fetch error:', err);
    return res.status(500).json({ message: 'Failed to load user session' });
  }
});

router.put('/profile', authenticate, async (req, res) => {
  try {
    const { profile_image, full_name } = req.body || {};
    const nextName = (full_name !== undefined && full_name.trim()) ? full_name.trim() : req.user.full_name;
    await query(
      `UPDATE users SET profile_image = ?, full_name = ? WHERE id = ?`,
      [profile_image !== undefined ? profile_image : req.user.profile_image, nextName, req.user.id]
    );
    return res.json({
      message: 'Profile updated successfully',
      profile_image: profile_image !== undefined ? profile_image : req.user.profile_image,
      full_name: nextName,
    });
  } catch (err) {
    console.error('Profile update error:', err);
    return res.status(500).json({ message: 'Failed to update profile' });
  }
});

router.put('/password', authenticate, async (req, res) => {
  try {
    const { current_password, new_password } = req.body || {};
    if (!current_password || !new_password) {
      return res.status(400).json({ message: 'Current password and new password are required' });
    }
    if (new_password.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }
    const rows = await query(`SELECT password_hash FROM users WHERE id = ? LIMIT 1`, [req.user.id]);
    if (!rows.length) return res.status(404).json({ message: 'User not found' });

    const ok = await bcrypt.compare(current_password, rows[0].password_hash);
    if (!ok) return res.status(400).json({ message: 'Current password is incorrect' });

    const hash = await bcrypt.hash(new_password, 10);
    await query(`UPDATE users SET password_hash = ? WHERE id = ?`, [hash, req.user.id]);
    return res.json({ message: 'Password changed successfully' });
  } catch (err) {
    console.error('Password change error:', err);
    return res.status(500).json({ message: 'Failed to change password' });
  }
});

export default router;
