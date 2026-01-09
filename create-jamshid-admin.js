const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function createJamshidAdmin() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT || 3306
        });

        console.log('✅ MySQL ulanish muvaffaqiyatli!\n');

        // Jamshid admin ma'lumotlari
        const adminData = {
            name: 'Umirzoqov Jamshid',
            email: 'umirzoqovjamshid707@gmail.com',
            password: 'umirzoqov.jamshid7',
            role: 'admin'
        };

        // Check if user already exists
        const [existing] = await connection.query(
            'SELECT id FROM users WHERE email = ?',
            [adminData.email]
        );

        if (existing.length > 0) {
            // Update existing user to admin
            await connection.query(
                'UPDATE users SET role = ? WHERE email = ?',
                ['admin', adminData.email]
            );
            console.log('✅ Mavjud foydalanuvchi admin qilindi!');
        } else {
            // Create new admin user
            const hashedPassword = await bcrypt.hash(adminData.password, 10);
            await connection.query(
                'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
                [adminData.name, adminData.email, hashedPassword, adminData.role]
            );
            console.log('✅ Yangi admin foydalanuvchi yaratildi!');
        }

        console.log('\n📧 Email:', adminData.email);
        console.log('🔑 Parol:', adminData.password);
        console.log('👑 Rol: admin');

        await connection.end();
        process.exit(0);
    } catch (error) {
        console.error('❌ Xatolik:', error.message);
        process.exit(1);
    }
}

createJamshidAdmin();
