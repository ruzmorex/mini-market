const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Static fayllarni serve qilish
app.use(express.static(path.join(__dirname)));

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

pool.getConnection()
    .then(conn => {
        console.log('✅ MySQL ulanish muvaffaqiyatli!');
        conn.release();
    })
    .catch(err => {
        console.error('❌ MySQL ulanish xatosi:', err.message);
    });

app.post('/api/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        
        const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
        if (existing.length > 0) {
            return res.status(400).json({ error: 'Email allaqachon ro\'yxatdan o\'tgan' });
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
        const [result] = await pool.query(
            'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
            [name, email, hashedPassword, 'user']
        );
        
        res.json({ success: true, userId: result.insertId });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        const [users] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
        if (users.length === 0) {
            return res.status(401).json({ error: 'Email yoki parol noto\'g\'ri' });
        }
        
        const user = users[0];
        const validPassword = await bcrypt.compare(password, user.password);
        
        if (!validPassword) {
            return res.status(401).json({ error: 'Email yoki parol noto\'g\'ri' });
        }
        
        delete user.password;
        res.json({ success: true, user });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/projects', async (req, res) => {
    try {
        const [projects] = await pool.query('SELECT * FROM projects ORDER BY created_at DESC');
        res.json(projects);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/projects', async (req, res) => {
    try {
        const { name, description, createdBy } = req.body;
        const [result] = await pool.query(
            'INSERT INTO projects (name, description, created_by) VALUES (?, ?, ?)',
            [name, description, createdBy]
        );
        res.json({ success: true, projectId: result.insertId });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/projects/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM projects WHERE id = ?', [req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/tasks', async (req, res) => {
    try {
        const userId = req.query.userId;
        const role = req.query.role;
        
        let query = 'SELECT * FROM tasks';
        let params = [];
        
        if (role !== 'admin') {
            query += ' WHERE assigned_to = ?';
            params.push(userId);
        }
        
        query += ' ORDER BY created_at DESC';
        const [tasks] = await pool.query(query, params);
        res.json(tasks);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/tasks', async (req, res) => {
    try {
        const { name, projectId, assignedTo } = req.body;
        const [result] = await pool.query(
            'INSERT INTO tasks (name, project_id, assigned_to, status) VALUES (?, ?, ?, ?)',
            [name, projectId, assignedTo, 'yangi']
        );
        res.json({ success: true, taskId: result.insertId });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/api/tasks/:id/status', async (req, res) => {
    try {
        const { status } = req.body;
        await pool.query('UPDATE tasks SET status = ? WHERE id = ?', [status, req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/api/tasks/:id/assign', async (req, res) => {
    try {
        const { userId } = req.body;
        await pool.query('UPDATE tasks SET assigned_to = ? WHERE id = ?', [userId, req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/tasks/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM tasks WHERE id = ?', [req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/time-entries', async (req, res) => {
    try {
        const userId = req.query.userId;
        const [entries] = await pool.query(
            'SELECT * FROM time_entries WHERE user_id = ? ORDER BY date DESC',
            [userId]
        );
        res.json(entries);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/time-entries', async (req, res) => {
    try {
        const { userId, taskId, seconds } = req.body;
        const [result] = await pool.query(
            'INSERT INTO time_entries (user_id, task_id, seconds) VALUES (?, ?, ?)',
            [userId, taskId, seconds]
        );
        res.json({ success: true, entryId: result.insertId });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/time-entries/task/:taskId', async (req, res) => {
    try {
        const [result] = await pool.query(
            'SELECT SUM(seconds) as total FROM time_entries WHERE task_id = ?',
            [req.params.taskId]
        );
        res.json({ total: result[0].total || 0 });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/users', async (req, res) => {
    try {
        const [users] = await pool.query('SELECT id, name, email, role, created_at FROM users');
        res.json(users);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/api/users/:id/role', async (req, res) => {
    try {
        const { role } = req.body;
        await pool.query('UPDATE users SET role = ? WHERE id = ?', [role, req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/api/users/:id/profile', async (req, res) => {
    try {
        const { name, email } = req.body;
        
        const [existing] = await pool.query('SELECT id FROM users WHERE email = ? AND id != ?', [email, req.params.id]);
        if (existing.length > 0) {
            return res.status(400).json({ error: 'Bu email allaqachon ishlatilmoqda' });
        }
        
        await pool.query('UPDATE users SET name = ?, email = ? WHERE id = ?', [name, email, req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/api/users/:id/password', async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        
        const [users] = await pool.query('SELECT password FROM users WHERE id = ?', [req.params.id]);
        if (users.length === 0) {
            return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
        }
        
        const validPassword = await bcrypt.compare(currentPassword, users[0].password);
        if (!validPassword) {
            return res.status(401).json({ error: 'Joriy parol noto\'g\'ri' });
        }
        
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, req.params.id]);
        
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/api/users/:id/admin-update', async (req, res) => {
    try {
        const { name, email } = req.body;
        
        const [existing] = await pool.query('SELECT id FROM users WHERE email = ? AND id != ?', [email, req.params.id]);
        if (existing.length > 0) {
            return res.status(400).json({ error: 'Bu email allaqachon ishlatilmoqda' });
        }
        
        await pool.query('UPDATE users SET name = ?, email = ? WHERE id = ?', [name, email, req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/users/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM users WHERE id = ?', [req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/stats', async (req, res) => {
    try {
        const [userCount] = await pool.query('SELECT COUNT(*) as count FROM users');
        const [projectCount] = await pool.query('SELECT COUNT(*) as count FROM projects');
        const [taskCount] = await pool.query('SELECT COUNT(*) as count FROM tasks');
        const [timeTotal] = await pool.query('SELECT SUM(seconds) as total FROM time_entries');
        
        res.json({
            users: userCount[0].count,
            projects: projectCount[0].count,
            tasks: taskCount[0].count,
            totalTime: timeTotal[0].total || 0
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server: http://localhost:${PORT}`);
});
