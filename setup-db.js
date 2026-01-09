const mysql = require('mysql2/promise');
require('dotenv').config();

async function setupDatabase() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT || 3306
        });

        console.log('✅ MySQL ulanish muvaffaqiyatli!');

        // Create users table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS users (
                id INT PRIMARY KEY AUTO_INCREMENT,
                name VARCHAR(100) NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                role ENUM('user', 'admin') DEFAULT 'user',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log('✅ users jadvali yaratildi');

        // Create projects table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS projects (
                id INT PRIMARY KEY AUTO_INCREMENT,
                name VARCHAR(200) NOT NULL,
                description TEXT,
                created_by INT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
            )
        `);
        console.log('✅ projects jadvali yaratildi');

        // Create tasks table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS tasks (
                id INT PRIMARY KEY AUTO_INCREMENT,
                name VARCHAR(200) NOT NULL,
                project_id INT NOT NULL,
                assigned_to INT NOT NULL,
                status ENUM('yangi', 'jarayonda', 'tugallangan') DEFAULT 'yangi',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
                FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE CASCADE
            )
        `);
        console.log('✅ tasks jadvali yaratildi');

        // Create time_entries table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS time_entries (
                id INT PRIMARY KEY AUTO_INCREMENT,
                user_id INT NOT NULL,
                task_id INT,
                seconds INT NOT NULL,
                date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL
            )
        `);
        console.log('✅ time_entries jadvali yaratildi');

        // Create indexes
        try {
            await connection.query('CREATE INDEX idx_user_email ON users(email)');
        } catch (e) { /* Index already exists */ }
        try {
            await connection.query('CREATE INDEX idx_task_project ON tasks(project_id)');
        } catch (e) { /* Index already exists */ }
        try {
            await connection.query('CREATE INDEX idx_task_user ON tasks(assigned_to)');
        } catch (e) { /* Index already exists */ }
        try {
            await connection.query('CREATE INDEX idx_time_user ON time_entries(user_id)');
        } catch (e) { /* Index already exists */ }
        try {
            await connection.query('CREATE INDEX idx_time_task ON time_entries(task_id)');
        } catch (e) { /* Index already exists */ }
        try {
            await connection.query('CREATE INDEX idx_time_date ON time_entries(date)');
        } catch (e) { /* Index already exists */ }
        console.log('✅ Indexlar yaratildi');

        console.log('\n🎉 Database muvaffaqiyatli sozlandi!');
        
        await connection.end();
        process.exit(0);
    } catch (error) {
        console.error('❌ Xatolik:', error.message);
        process.exit(1);
    }
}

setupDatabase();
