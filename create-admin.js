const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function createAdmin() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT || 3306
        });

        console.log('✅ MySQL ulanish muvaffaqiyatli!\n');

        // Admin ma'lumotlari
        const adminData = {
            name: 'Administrator',
            email: 'admin@example.com',
            password: 'admin123',
            role: 'admin'
        };

        // Parolni shifrlash
        const hashedPassword = await bcrypt.hash(adminData.password, 10);

        // Admin yaratish
        const [result] = await connection.query(
            'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
            [adminData.name, adminData.email, hashedPassword, adminData.role]
        );

        console.log('🎉 Admin foydalanuvchi yaratildi!\n');
        console.log('Email:', adminData.email);
        console.log('Parol:', adminData.password);
        console.log('\n⚠️  Parolni o\'zgartirishni unutmang!');

        await connection.end();
        process.exit(0);
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            console.error('❌ Bu email allaqachon ro\'yxatdan o\'tgan!');
        } else {
            console.error('❌ Xatolik:', error.message);
        }
        process.exit(1);
    }
}

createAdmin();
