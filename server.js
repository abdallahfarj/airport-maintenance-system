const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const sqlite3 = require('sqlite3').verbose();

const PORT = 3000;
const DB_FILE = './airport.db';

// إنشاء قاعدة البيانات
const db = new sqlite3.Database(DB_FILE, (err) => {
    if (err) {
        console.error("❌ خطأ في الاتصال:", err);
    } else {
        console.log("✓ تم الاتصال بقاعدة البيانات");
        initializeDatabase();
    }
});

function initializeDatabase() {
    db.serialize(() => {
        // جدول المستخدمين
        db.run(`
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE,
                password TEXT,
                name TEXT NOT NULL,
                email TEXT,
                phone TEXT,
                role TEXT DEFAULT 'technician',
                department TEXT,
                created_at TEXT,
                updated_at TEXT
            )
        `);

        // إدراج مستخدمين افتراضيين
        db.run(`
            INSERT OR IGNORE INTO users (username, password, name, email, phone, role, department, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, ["admin", "admin123", "System Administrator", "admin@airport.jo", "+966501234567", "admin", "IT", new Date().toISOString(), new Date().toISOString()], (err) => {
            if (!err) console.log("✓ تم إدراج مستخدم admin");
        });

        // جدول الأصول
        db.run(`
            CREATE TABLE IF NOT EXISTS assets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                location TEXT,
                type TEXT,
                status TEXT DEFAULT 'working',
                created_at TEXT,
                updated_at TEXT
            )
        `);

        // جدول المهام
        db.run(`
            CREATE TABLE IF NOT EXISTS tasks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                description TEXT,
                asset_id INTEGER,
                assigned_to INTEGER,
                status TEXT DEFAULT 'pending',
                priority TEXT DEFAULT 'medium',
                due_date TEXT,
                created_at TEXT,
                updated_at TEXT
            )
        `);

        // جدول الصيانة
        db.run(`
            CREATE TABLE IF NOT EXISTS maintenance (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                asset_id INTEGER,
                maintenance_type TEXT,
                description TEXT,
                technician_id INTEGER,
                start_date TEXT,
                end_date TEXT,
                cost REAL,
                status TEXT DEFAULT 'pending',
                created_at TEXT,
                updated_at TEXT
            )
        `);

        // جدول التقارير
        db.run(`
            CREATE TABLE IF NOT EXISTS reports (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                description TEXT,
                report_type TEXT,
                data TEXT,
                created_by INTEGER,
                created_at TEXT
            )
        `);

        console.log("✓ تم إنشاء جميع الجداول");
    });
}

// إنشاء السيرفر
const server = http.createServer((req, res) => {
    // إضافة CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');

    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }

    const parsedUrl = url.parse(req.url, true);
    const pathname = parsedUrl.pathname;

    // API: تسجيل الدخول
    if (pathname === '/api/login' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', () => {
            try {
                const data = JSON.parse(body);
                const { username, password } = data;

                console.log('محاولة الدخول:', username);

                db.get(
                    "SELECT * FROM users WHERE username = ? AND password = ?",
                    [username, password],
                    (err, user) => {
                        if (err) {
                            console.error('Database error:', err);
                            res.writeHead(500);
                            res.end(JSON.stringify({ success: false, message: "Database error" }));
                        } else if (!user) {
                            res.writeHead(401);
                            res.end(JSON.stringify({ success: false, message: "Username not found" }));
                        } else {
                            console.log('✓ الدخول بنجاح:', username);
                            res.writeHead(200);
                            res.end(JSON.stringify({ success: true, user: user }));
                        }
                    }
                );
            } catch (e) {
                res.writeHead(400);
                res.end(JSON.stringify({ success: false, message: "Invalid JSON" }));
            }
        });
        return;
    }

    // API: إضافة أصل جديد
    if (pathname === '/api/assets' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', () => {
            try {
                const data = JSON.parse(body);
                const { name, location, type, status } = data;

                console.log('إضافة أصل جديد:', name);

                const stmt = db.prepare(`
                    INSERT INTO assets (name, location, type, status, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                `);

                stmt.run([name, location, type, status || 'working', new Date().toISOString(), new Date().toISOString()], function(err) {
                    stmt.finalize();
                    if (err) {
                        console.error('Error adding asset:', err);
                        res.writeHead(500);
                        res.end(JSON.stringify({ success: false, error: err.message }));
                    } else {
                        console.log('✓ تم إضافة أصل جديد:', name);
                        res.writeHead(200);
                        res.end(JSON.stringify({ success: true, id: this.lastID }));
                    }
                });
            } catch (e) {
                res.writeHead(400);
                res.end(JSON.stringify({ success: false, message: "Invalid JSON" }));
            }
        });
        return;
    }

    // API: الحصول على جميع الأصول
    if (pathname === '/api/assets' && req.method === 'GET') {
        console.log('تحميل الأصول');
        db.all("SELECT * FROM assets", [], (err, assets) => {
            if (err) {
                console.error('Error loading assets:', err);
                res.writeHead(500);
                res.end(JSON.stringify({ error: err.message }));
            } else {
                console.log('✓ تم تحميل', assets.length, 'أصول');
                res.writeHead(200);
                res.end(JSON.stringify(assets || []));
            }
        });
        return;
    }

    // API: إضافة مهمة جديدة
    if (pathname === '/api/tasks' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', () => {
            try {
                const data = JSON.parse(body);
                const { title, description, status, priority } = data;

                console.log('إضافة مهمة جديدة:', title);

                const stmt = db.prepare(`
                    INSERT INTO tasks (title, description, status, priority, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                `);

                stmt.run([title, description, status || 'pending', priority || 'medium', new Date().toISOString(), new Date().toISOString()], function(err) {
                    stmt.finalize();
                    if (err) {
                        console.error('Error adding task:', err);
                        res.writeHead(500);
                        res.end(JSON.stringify({ success: false, error: err.message }));
                    } else {
                        console.log('✓ تم إضافة مهمة جديدة:', title);
                        res.writeHead(200);
                        res.end(JSON.stringify({ success: true, id: this.lastID }));
                    }
                });
            } catch (e) {
                res.writeHead(400);
                res.end(JSON.stringify({ success: false, message: "Invalid JSON" }));
            }
        });
        return;
    }

    // API: الحصول على جميع المهام
    if (pathname === '/api/tasks' && req.method === 'GET') {
        console.log('تحميل المهام');
        db.all("SELECT * FROM tasks", [], (err, tasks) => {
            if (err) {
                console.error('Error loading tasks:', err);
                res.writeHead(500);
                res.end(JSON.stringify({ error: err.message }));
            } else {
                console.log('✓ تم تحميل', tasks.length, 'مهمة');
                res.writeHead(200);
                res.end(JSON.stringify(tasks || []));
            }
        });
        return;
    }

    // API: الإحصائيات
    if (pathname === '/api/statistics' && req.method === 'GET') {
        console.log('تحميل الإحصائيات');
        db.all(`
            SELECT 
                (SELECT COUNT(*) FROM assets) as assets,
                (SELECT COUNT(*) FROM tasks) as tasks,
                (SELECT COUNT(*) FROM maintenance) as maintenance,
                (SELECT COUNT(*) FROM users) as users
        `, [], (err, result) => {
            if (err) {
                console.error('Error loading statistics:', err);
                res.writeHead(500);
                res.end(JSON.stringify({ error: err.message }));
            } else {
                console.log('✓ الإحصائيات:', result[0]);
                res.writeHead(200);
                res.end(JSON.stringify(result[0] || { assets: 0, tasks: 0, maintenance: 0, users: 0 }));
            }
        });
        return;
    }

    // API: الحصول على جميع المستخدمين
    if (pathname === '/api/users' && req.method === 'GET') {
        db.all("SELECT id, username, name, email, role FROM users", [], (err, users) => {
            if (err) {
                res.writeHead(500);
                res.end(JSON.stringify({ error: err.message }));
            } else {
                res.writeHead(200);
                res.end(JSON.stringify(users || []));
            }
        });
        return;
    }

    // صفحة HTML الرئيسية
    if (pathname === '/' || pathname === '/index.html') {
        const filePath = path.join(__dirname, 'index.html');
        fs.readFile(filePath, 'utf-8', (err, data) => {
            if (err) {
                res.writeHead(404);
                res.setHeader('Content-Type', 'text/plain');
                res.end('File not found');
            } else {
                res.setHeader('Content-Type', 'text/html; charset=utf-8');
                res.writeHead(200);
                res.end(data);
            }
        });
        return;
    }

    // 404
    res.writeHead(404);
    res.end(JSON.stringify({ error: "Not found" }));
});

server.listen(PORT, '0.0.0.0', () => {
    console.log(`
╔════════════════════════════════════════════════════════════════════════════╗
║ نظام إدارة صيانة المطار                                                  ║
║ Airport Maintenance Management System                                      ║
╠════════════════════════════════════════════════════════════════════════════╣
║ الخادم يعمل على الرابط:                                                   ║
║ Server running at:                                                         ║
║ http://localhost:${PORT}                                                   ║
║                                                                            ║
║ بيانات الدخول:                                                            ║
║ Username: admin                                                            ║
║ Password: admin123                                                         ║
║                                                                            ║
║ ✓ جميع البيانات محفوظة في قاعدة البيانات                              ║
║ ✓ All data is saved in the database                                      ║
╚════════════════════════════════════════════════════════════════════════════╝
    `);
});
