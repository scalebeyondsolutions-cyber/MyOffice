import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { DEFAULT_PAGES, DEFAULT_MODULES } from './seedData.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function init() {
  const host = process.env.DB_HOST || '127.0.0.1';
  const port = Number(process.env.DB_PORT || 3306);
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const dbName = process.env.DB_NAME || 'smarterp';

  const connConfig = { host, port, user, password, multipleStatements: true };
  if (process.env.DB_SSL === 'true') {
    connConfig.ssl = { minVersion: 'TLSv1.2', rejectUnauthorized: true };
    if (process.env.DB_SSL_CA && fs.existsSync(process.env.DB_SSL_CA)) {
      connConfig.ssl.ca = fs.readFileSync(process.env.DB_SSL_CA);
    }
  }

  const connection = await mysql.createConnection(connConfig);
  console.log(`Connected to MySQL/TiDB at ${host}:${port}`);

  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
  await connection.query(`USE \`${dbName}\``);

  const schemaSql = fs.readFileSync(path.resolve(__dirname, '../../database/schema.sql'), 'utf8');
  await connection.query(schemaSql);
  console.log('Schema applied successfully.');

  // Seed Pages
  for (const p of DEFAULT_PAGES) {
    await connection.execute(
      `INSERT INTO pages (main_menu, sub_menu, page_key, route_path, icon, menu_order, sub_order)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE main_menu=VALUES(main_menu), sub_menu=VALUES(sub_menu), route_path=VALUES(route_path), icon=VALUES(icon), menu_order=VALUES(menu_order), sub_order=VALUES(sub_order)`,
      [p.main_menu, p.sub_menu, p.page_key, p.route_path, p.icon, p.menu_order, p.sub_order]
    );
  }
  console.log(`Seeded ${DEFAULT_PAGES.length} pages.`);

  // Seed Modules & link matching pages
  for (const mod of DEFAULT_MODULES) {
    await connection.execute(
      `INSERT INTO modules (name, description) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE description=VALUES(description)`,
      [mod.name, mod.description]
    );
    const [[modRow]] = await connection.execute(`SELECT id FROM modules WHERE name = ?`, [mod.name]);
    const [pageRows] = await connection.execute(`SELECT id FROM pages WHERE main_menu = ?`, [mod.name]);
    for (const pg of pageRows) {
      await connection.execute(
        `INSERT IGNORE INTO module_pages (module_id, page_id) VALUES (?, ?)`,
        [modRow.id, pg.id]
      );
    }
  }
  console.log(`Seeded ${DEFAULT_MODULES.length} modules and linked default pages.`);

  // Seed Superadmin role
  const [[existingSuperRole]] = await connection.execute(
    `SELECT id FROM roles WHERE is_superadmin = 1 LIMIT 1`
  );
  let superRoleId;
  if (existingSuperRole) {
    superRoleId = existingSuperRole.id;
  } else {
    const [res] = await connection.execute(
      `INSERT INTO roles (company_id, name, description, is_superadmin) VALUES (NULL, 'Superadmin', 'Platform Super Administrator', 1)`
    );
    superRoleId = res.insertId;
  }

  // Seed Superadmin user
  const superPasswordHash = await bcrypt.hash('admin@123', 10);
  await connection.execute(
    `INSERT INTO users (organization_id, company_id, role_id, username, email, password_hash, full_name, is_active)
     VALUES (NULL, NULL, ?, 'superadmin', 'superadmin@myoffice.app', ?, 'Super Admin', 1)
     ON DUPLICATE KEY UPDATE role_id=VALUES(role_id)`,
    [superRoleId, superPasswordHash]
  );
  console.log('Seeded default superadmin user (superadmin / admin@123).');

  await connection.end();
  console.log('Database initialization complete!');
}

init().catch((err) => {
  console.error('Database initialization failed:', err);
  process.exit(1);
});
