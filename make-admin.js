const mysql = require('mysql2/promise');
require('dotenv').config();

async function makeAdmin() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT || 3306
        });

        const email = 'nasriddinov@gmail.com';

        await connection.query('UPDATE users SET role = ? WHERE email = ?', ['admin', email]);

        console.log(`✅ ${email} admin qilindi!`);

        await connection.end();
        process.exit(0);
    } catch (error) {
        console.error('❌ Xatolik:', error.message);
        process.exit(1);
    }
}

makeAdmin();
