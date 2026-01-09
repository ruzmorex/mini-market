const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkDatabase() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT || 3306
        });

        console.log('✅ MySQL ulanish muvaffaqiyatli!\n');

        // Check users
        const [users] = await connection.query('SELECT id, name, email, role, created_at FROM users');
        console.log('👥 FOYDALANUVCHILAR:', users.length, 'ta');
        users.forEach(u => {
            console.log(`  - ${u.name} (${u.email}) - ${u.role}`);
        });

        // Check projects
        const [projects] = await connection.query('SELECT * FROM projects');
        console.log('\n📁 LOYIHALAR:', projects.length, 'ta');
        projects.forEach(p => {
            console.log(`  - ${p.name}: ${p.description || 'Tavsif yo\'q'}`);
        });

        // Check tasks
        const [tasks] = await connection.query('SELECT * FROM tasks');
        console.log('\n✅ VAZIFALAR:', tasks.length, 'ta');
        tasks.forEach(t => {
            console.log(`  - ${t.name} (${t.status})`);
        });

        // Check time entries
        const [timeEntries] = await connection.query('SELECT * FROM time_entries');
        console.log('\n⏱️  VAQT YOZUVLARI:', timeEntries.length, 'ta');
        
        const [totalTime] = await connection.query('SELECT SUM(seconds) as total FROM time_entries');
        const total = totalTime[0].total || 0;
        const hours = Math.floor(total / 3600);
        const minutes = Math.floor((total % 3600) / 60);
        console.log(`  Umumiy vaqt: ${hours} soat ${minutes} daqiqa`);

        await connection.end();
        process.exit(0);
    } catch (error) {
        console.error('❌ Xatolik:', error.message);
        process.exit(1);
    }
}

checkDatabase();
