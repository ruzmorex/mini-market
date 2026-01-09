let projects = [];
let tasks = [];
let timeEntries = [];
let users = [];
let currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;

let timerInterval = null;
let timerSeconds = 0;
let currentTaskId = null;

document.addEventListener('DOMContentLoaded', () => {
    hideAllSections();
    
    if (currentUser) {
        showDashboard();
    } else {
        showLogin();
    }
    
    const reportDateInput = document.getElementById('reportDate');
    if (reportDateInput) {
        reportDateInput.valueAsDate = new Date();
    }
});

document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    const result = await api.login(email, password);
    if (result.success) {
        currentUser = result.user;
        localStorage.setItem('currentUser', JSON.stringify(result.user));
        showDashboard();
    } else {
        alert(result.error || 'Email yoki parol noto\'g\'ri!');
    }
});

document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('regName').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;
    
    const result = await api.register(name, email, password);
    if (result.success) {
        alert('Ro\'yxatdan o\'tish muvaffaqiyatli!');
        showLogin();
    } else {
        alert(result.error || 'Xatolik yuz berdi!');
    }
});

document.getElementById('resetForm').addEventListener('submit', (e) => {
    e.preventDefault();
    alert('Parolni tiklash havolasi emailga yuborildi! (Demo rejimda)');
    showLogin();
});

function showLogin() {
    console.log('Showing login page');
    hideAllSections();
    document.getElementById('authSection').classList.add('active');
}

function showRegister() {
    console.log('Showing register page');
    hideAllSections();
    document.getElementById('registerSection').classList.add('active');
}

function showPasswordReset() {
    console.log('Showing password reset page');
    hideAllSections();
    document.getElementById('resetSection').classList.add('active');
}

async function showDashboard() {
    hideAllSections();
    document.getElementById('dashboardSection').classList.add('active');
    
    // Update sidebar user info
    document.getElementById('sidebarUserName').textContent = currentUser.name;
    document.getElementById('sidebarUserRole').textContent = currentUser.role;
    document.getElementById('userAvatar').textContent = currentUser.name.charAt(0).toUpperCase();
    
    if (currentUser.role === 'admin') {
        document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'block');
    }
    
    await loadProjects();
    await loadTasks();
    await loadTimeEntries();
    await loadDashboardStats();
    if (currentUser.role === 'admin') {
        await loadUsers();
    }
}

// Sidebar Navigation
function showContent(contentName) {
    console.log('Showing:', contentName);
    
    // Remove active from all menu items
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // Add active to clicked menu item
    if (event && event.target) {
        event.target.closest('.menu-item').classList.add('active');
    }
    
    // Hide ALL content sections first
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
        section.style.display = 'none';
    });
    
    // Show ONLY selected content
    const targetContent = document.getElementById(contentName + 'Content');
    if (targetContent) {
        targetContent.style.display = 'block';
        targetContent.classList.add('active');
    }
    
    // Load specific content
    if (contentName === 'reports') generateReport();
    if (contentName === 'users') {
        if (currentUser.role === 'admin') {
            loadUsers();
        } else {
            alert('❌ Faqat administratorlar foydalanuvchilarni ko\'ra oladi!');
            showContent('dashboard');
            return;
        }
    }
    if (contentName === 'kanban') loadKanban();
    if (contentName === 'dashboard') loadDashboardStats();
    if (contentName === 'profile') loadProfile();
    
    // Close sidebar on mobile
    if (window.innerWidth <= 768) {
        document.getElementById('sidebar').classList.remove('open');
    }
}

function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
}

async function loadDashboardStats() {
    if (currentUser.role === 'admin') {
        const stats = await api.getStats();
        document.getElementById('dashboardStats').innerHTML = `
            <div class="stats-grid">
                <div class="stat-card">
                    <h5>Foydalanuvchilar</h5>
                    <div class="value">${stats.users}</div>
                </div>
                <div class="stat-card">
                    <h5>Loyihalar</h5>
                    <div class="value">${stats.projects}</div>
                </div>
                <div class="stat-card">
                    <h5>Vazifalar</h5>
                    <div class="value">${stats.tasks}</div>
                </div>
                <div class="stat-card">
                    <h5>Umumiy vaqt</h5>
                    <div class="value">${formatTime(stats.totalTime)}</div>
                </div>
            </div>
        `;
    } else {
        const userTasks = tasks.filter(t => t.assigned_to === currentUser.id);
        const totalTime = timeEntries.reduce((sum, e) => sum + e.seconds, 0);
        document.getElementById('dashboardStats').innerHTML = `
            <div class="stats-grid">
                <div class="stat-card">
                    <h5>Mening vazifalarim</h5>
                    <div class="value">${userTasks.length}</div>
                </div>
                <div class="stat-card">
                    <h5>Umumiy vaqt</h5>
                    <div class="value">${formatTime(totalTime)}</div>
                </div>
            </div>
        `;
    }
}

function loadKanban() {
    const kanbanBoard = document.getElementById('kanbanBoard');
    const statuses = ['yangi', 'jarayonda', 'tugallangan'];
    
    kanbanBoard.innerHTML = `
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px;">
            ${statuses.map(status => `
                <div style="background: #f8f9fa; padding: 15px; border-radius: 8px;">
                    <h4 style="margin-bottom: 15px; text-transform: capitalize;">${status}</h4>
                    <div id="kanban-${status}">
                        ${tasks.filter(t => t.status === status).map(task => {
                            const project = projects.find(p => p.id === task.project_id);
                            return `
                                <div class="task-item" style="margin-bottom: 10px;">
                                    <div class="task-info">
                                        <strong>${task.name}</strong>
                                        <p style="font-size: 12px; color: #999;">${project ? project.name : ''}</p>
                                    </div>
                                </div>
                            `;
                        }).join('') || '<p style="color: #999; text-align: center;">Vazifa yo\'q</p>'}
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

function hideAllSections() {
    const sections = document.querySelectorAll('.section');
    sections.forEach(section => {
        section.classList.remove('active');
        section.style.display = 'none';
    });
}

function showSection(sectionId) {
    hideAllSections();
    const section = document.getElementById(sectionId);
    if (section) {
        section.style.display = 'block';
        section.classList.add('active');
    }
}

function logout() {
    if (timerInterval) stopTimer();
    currentUser = null;
    localStorage.removeItem('currentUser');
    showLogin();
}

// Tab Navigation
function showTab(tabName) {
    // Legacy function - now using sidebar
    showContent(tabName);
}

// Timer Functions
function startTimer() {
    if (tasks.length === 0) {
        alert('Avval vazifa yarating!');
        return;
    }
    
    timerInterval = setInterval(() => {
        timerSeconds++;
        updateTimerDisplay();
    }, 1000);
    
    document.getElementById('startBtn').disabled = true;
    document.getElementById('stopBtn').disabled = false;
}

async function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    
    if (timerSeconds > 0) {
        await saveTimeEntry(timerSeconds);
        timerSeconds = 0;
        updateTimerDisplay();
        await loadTasks();
    }
    
    document.getElementById('startBtn').disabled = false;
    document.getElementById('stopBtn').disabled = true;
}

function updateTimerDisplay() {
    const hours = Math.floor(timerSeconds / 3600);
    const minutes = Math.floor((timerSeconds % 3600) / 60);
    const seconds = timerSeconds % 60;
    
    document.getElementById('timerDisplay').textContent = 
        `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

function pad(num) {
    return num.toString().padStart(2, '0');
}

async function addManualTime() {
    const hours = parseInt(document.getElementById('manualHours').value) || 0;
    const minutes = parseInt(document.getElementById('manualMinutes').value) || 0;
    
    if (hours === 0 && minutes === 0) {
        alert('Vaqtni kiriting!');
        return;
    }
    
    const totalSeconds = (hours * 3600) + (minutes * 60);
    await saveTimeEntry(totalSeconds);
    
    document.getElementById('manualHours').value = '';
    document.getElementById('manualMinutes').value = '';
    alert('Vaqt qo\'shildi!');
    await loadTasks();
}

async function saveTimeEntry(seconds) {
    const taskId = currentTaskId || (tasks.length > 0 ? tasks[0].id : null);
    await api.createTimeEntry(currentUser.id, taskId, seconds);
    await loadTimeEntries();
}

// Project Functions
async function addProject() {
    const name = document.getElementById('projectName').value.trim();
    const desc = document.getElementById('projectDesc').value.trim();
    
    if (!name) {
        alert('Loyiha nomini kiriting!');
        return;
    }
    
    const result = await api.createProject(name, desc, currentUser.id);
    if (result.success) {
        document.getElementById('projectName').value = '';
        document.getElementById('projectDesc').value = '';
        await loadProjects();
    }
}

async function loadProjects() {
    projects = await api.getProjects();
    const projectsList = document.getElementById('projectsList');
    const taskProjectSelect = document.getElementById('taskProject');
    
    projectsList.innerHTML = '';
    taskProjectSelect.innerHTML = '<option value="">Loyihani tanlang</option>';
    
    projects.forEach(project => {
        const div = document.createElement('div');
        div.className = 'project-item';
        div.innerHTML = `
            <div class="project-info">
                <strong>${project.name}</strong>
                <p>${project.description || 'Tavsif yo\'q'}</p>
            </div>
            <div class="project-actions">
                <button class="btn-delete" onclick="deleteProject(${project.id})">O'chirish</button>
            </div>
        `;
        projectsList.appendChild(div);
        
        const option = document.createElement('option');
        option.value = project.id;
        option.textContent = project.name;
        taskProjectSelect.appendChild(option);
    });
}

async function deleteProject(id) {
    if (confirm('Loyihani o\'chirmoqchimisiz?')) {
        await api.deleteProject(id);
        await loadProjects();
    }
}

// Task Functions
async function addTask() {
    const name = document.getElementById('taskName').value.trim();
    const projectId = parseInt(document.getElementById('taskProject').value);
    
    if (!name) {
        alert('Vazifa nomini kiriting!');
        return;
    }
    
    if (!projectId) {
        alert('Loyihani tanlang!');
        return;
    }
    
    const result = await api.createTask(name, projectId, currentUser.id);
    if (result.success) {
        document.getElementById('taskName').value = '';
        await loadTasks();
    }
}

async function loadTasks() {
    tasks = await api.getTasks(currentUser.id, currentUser.role);
    const tasksList = document.getElementById('tasksList');
    tasksList.innerHTML = '';
    
    for (const task of tasks) {
        const project = projects.find(p => p.id === task.project_id);
        const timeData = await api.getTaskTime(task.id);
        
        const div = document.createElement('div');
        div.className = 'task-item';
        div.innerHTML = `
            <div class="task-info">
                <strong>${task.name}</strong>
                <p>Loyiha: ${project ? project.name : 'Noma\'lum'}</p>
                <p>Holat: ${task.status} | Vaqt: ${formatTime(timeData.total)}</p>
            </div>
            <div class="task-actions">
                <button class="btn-status" onclick="changeTaskStatus(${task.id}, '${task.status}')">Holat</button>
                ${currentUser.role === 'admin' ? `<button class="btn-assign" onclick="assignTask(${task.id})">Biriktirish</button>` : ''}
                <button class="btn-delete" onclick="deleteTask(${task.id})">O'chirish</button>
            </div>
        `;
        tasksList.appendChild(div);
    }
}

async function changeTaskStatus(id, currentStatus) {
    const statuses = ['yangi', 'jarayonda', 'tugallangan'];
    const currentIndex = statuses.indexOf(currentStatus);
    const newStatus = statuses[(currentIndex + 1) % statuses.length];
    
    await api.updateTaskStatus(id, newStatus);
    await loadTasks();
}

async function assignTask(id) {
    if (users.length === 0) {
        await loadUsers();
    }
    const usersList = users.map(u => `${u.id}: ${u.name}`).join('\n');
    const userId = prompt(`Foydalanuvchini tanlang:\n${usersList}\n\nID kiriting:`);
    
    if (userId) {
        await api.assignTask(id, parseInt(userId));
        await loadTasks();
    }
}

async function deleteTask(id) {
    if (confirm('Vazifani o\'chirmoqchimisiz?')) {
        await api.deleteTask(id);
        await loadTasks();
    }
}

function formatTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}s ${minutes}d`;
}

// Time Entries
async function loadTimeEntries() {
    timeEntries = await api.getTimeEntries(currentUser.id);
}

// Reports
async function generateReport() {
    await loadTimeEntries();
    
    const type = document.getElementById('reportType').value;
    const date = new Date(document.getElementById('reportDate').value);
    const content = document.getElementById('reportContent');
    
    let filteredEntries = timeEntries;
    
    if (type === 'daily') {
        filteredEntries = filteredEntries.filter(e => {
            const entryDate = new Date(e.date);
            return entryDate.toDateString() === date.toDateString();
        });
    } else if (type === 'weekly') {
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay());
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 7);
        
        filteredEntries = filteredEntries.filter(e => {
            const entryDate = new Date(e.date);
            return entryDate >= weekStart && entryDate < weekEnd;
        });
    } else if (type === 'monthly') {
        filteredEntries = filteredEntries.filter(e => {
            const entryDate = new Date(e.date);
            return entryDate.getMonth() === date.getMonth() && 
                   entryDate.getFullYear() === date.getFullYear();
        });
    }
    
    const totalSeconds = filteredEntries.reduce((sum, e) => sum + e.seconds, 0);
    
    content.innerHTML = `
        <h4>Umumiy vaqt: ${formatTime(totalSeconds)}</h4>
        <div>
            ${filteredEntries.map(e => {
                const task = tasks.find(t => t.id === e.task_id);
                const project = task ? projects.find(p => p.id === task.project_id) : null;
                return `
                    <div class="report-item">
                        <strong>${task ? task.name : 'Noma\'lum vazifa'}</strong> - 
                        ${project ? project.name : 'Noma\'lum loyiha'} - 
                        ${formatTime(e.seconds)} - 
                        ${new Date(e.date).toLocaleString('uz-UZ')}
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

// Admin Functions
async function loadUsers() {
    if (currentUser.role !== 'admin') {
        console.log('Access denied: not admin');
        return;
    }
    
    console.log('Loading users...');
    
    try {
        users = await api.getUsers();
        console.log('Users loaded:', users);
        
        const usersList = document.getElementById('usersList');
        const userStats = document.getElementById('userStats');
        
        if (!usersList) {
            console.error('usersList element not found');
            return;
        }
        
        usersList.innerHTML = '';
        
        if (!users || users.length === 0) {
            usersList.innerHTML = '<p style="text-align: center; color: #999; padding: 20px;">Foydalanuvchilar topilmadi</p>';
            return;
        }
        
        // Count users by role
        const adminCount = users.filter(u => u.role === 'admin').length;
        const userCount = users.filter(u => u.role === 'user').length;
        
        // Display stats
        if (userStats) {
            userStats.innerHTML = `
                <div class="stats-grid">
                    <div class="stat-card">
                        <h5>👑 Administratorlar</h5>
                        <div class="value">${adminCount}</div>
                    </div>
                    <div class="stat-card">
                        <h5>👤 Oddiy foydalanuvchilar</h5>
                        <div class="value">${userCount}</div>
                    </div>
                    <div class="stat-card">
                        <h5>📊 Jami</h5>
                        <div class="value">${users.length}</div>
                    </div>
                </div>
            `;
        }
        
        // Display users list
        users.forEach(user => {
            const isCurrentUser = user.id === currentUser.id;
            const div = document.createElement('div');
            div.className = 'user-item';
            div.style.cssText = 'display: flex; align-items: center; padding: 20px; margin-bottom: 15px; background: #f8f9fa; border-radius: 8px; border-left: 4px solid ' + (user.role === 'admin' ? '#667eea' : '#95a5a6');
            
            div.innerHTML = `
                <div style="flex: 1;">
                    <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 5px;">
                        <strong style="font-size: 16px;">${user.name}</strong>
                        ${user.role === 'admin' ? '<span style="background: #667eea; color: white; padding: 2px 8px; border-radius: 12px; font-size: 11px; font-weight: 600;">ADMIN</span>' : '<span style="background: #95a5a6; color: white; padding: 2px 8px; border-radius: 12px; font-size: 11px; font-weight: 600;">USER</span>'}
                        ${isCurrentUser ? '<span style="background: #2ecc71; color: white; padding: 2px 8px; border-radius: 12px; font-size: 11px; font-weight: 600;">SIZ</span>' : ''}
                    </div>
                    <p style="color: #666; font-size: 14px; margin: 5px 0;">📧 ${user.email}</p>
                    <p style="color: #999; font-size: 12px; margin: 0;">📅 Ro'yxatdan o'tgan: ${new Date(user.created_at).toLocaleDateString('uz-UZ')}</p>
                </div>
                <div class="project-actions">
                    ${!isCurrentUser ? `
                        <button 
                            class="btn-status" 
                            onclick="changeUserRole(${user.id}, '${user.role}')"
                            style="padding: 10px 15px; font-weight: 600;">
                            ${user.role === 'admin' ? '⬇️ User' : '⬆️ Admin'}
                        </button>
                        <button 
                            class="btn-assign" 
                            onclick="editUser(${user.id}, '${user.name.replace(/'/g, "\\'")}', '${user.email}')"
                            style="padding: 10px 15px; font-weight: 600;">
                            ✏️ Tahrirlash
                        </button>
                        <button 
                            class="btn-delete" 
                            onclick="deleteUser(${user.id}, '${user.name.replace(/'/g, "\\'")}')"
                            style="padding: 10px 15px; font-weight: 600;">
                            🗑️ O'chirish
                        </button>
                    ` : '<span style="color: #999; font-size: 14px;">Profil bo\'limida tahrirlang</span>'}
                </div>
            `;
            usersList.appendChild(div);
        });
        
        console.log('Users displayed successfully');
    } catch (error) {
        console.error('Error loading users:', error);
        const usersList = document.getElementById('usersList');
        if (usersList) {
            usersList.innerHTML = '<p style="text-align: center; color: #e74c3c; padding: 20px;">❌ Xatolik: ' + error.message + '</p>';
        }
    }
}

async function changeUserRole(userId, currentRole) {
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    const user = users.find(u => u.id === userId);
    
    if (confirm(`${user.name}ni ${newRole === 'admin' ? 'ADMINISTRATOR' : 'ODDIY FOYDALANUVCHI'} qilmoqchimisiz?`)) {
        const result = await api.changeUserRole(userId, newRole);
        if (result.success) {
            alert(`✅ ${user.name} muvaffaqiyatli ${newRole === 'admin' ? 'administrator' : 'oddiy foydalanuvchi'} qilindi!`);
            await loadUsers();
        } else {
            alert('❌ Xatolik yuz berdi!');
        }
    }
}

async function loadAdminStats() {
    // Legacy function - now using loadDashboardStats
    await loadDashboardStats();
}

// Profile Functions
function loadProfile() {
    document.getElementById('profileName').value = currentUser.name;
    document.getElementById('profileEmail').value = currentUser.email;
    document.getElementById('profileRole').value = currentUser.role === 'admin' ? 'Administrator' : 'Foydalanuvchi';
    
    // Load profile image
    const savedImage = localStorage.getItem(`profileImage_${currentUser.id}`);
    const preview = document.getElementById('profileImagePreview');
    if (savedImage) {
        preview.innerHTML = `<img src="${savedImage}" style="width: 100%; height: 100%; object-fit: cover;">`;
    } else {
        preview.innerHTML = currentUser.name.charAt(0).toUpperCase();
    }
    
    // Update sidebar avatar
    updateSidebarAvatar();
}

function handleImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
        alert('❌ Faqat rasm fayllarini yuklash mumkin!');
        return;
    }
    
    if (file.size > 2 * 1024 * 1024) {
        alert('❌ Rasm hajmi 2MB dan kichik bo\'lishi kerak!');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        const imageData = e.target.result;
        localStorage.setItem(`profileImage_${currentUser.id}`, imageData);
        
        const preview = document.getElementById('profileImagePreview');
        preview.innerHTML = `<img src="${imageData}" style="width: 100%; height: 100%; object-fit: cover;">`;
        
        updateSidebarAvatar();
        alert('✅ Rasm muvaffaqiyatli yuklandi!');
    };
    reader.readAsDataURL(file);
}

function removeProfileImage() {
    if (confirm('Profil rasmini o\'chirmoqchimisiz?')) {
        localStorage.removeItem(`profileImage_${currentUser.id}`);
        const preview = document.getElementById('profileImagePreview');
        preview.innerHTML = currentUser.name.charAt(0).toUpperCase();
        preview.style.background = '#667eea';
        updateSidebarAvatar();
        alert('✅ Rasm o\'chirildi!');
    }
}

function updateSidebarAvatar() {
    const savedImage = localStorage.getItem(`profileImage_${currentUser.id}`);
    const avatar = document.getElementById('userAvatar');
    
    if (savedImage) {
        avatar.innerHTML = `<img src="${savedImage}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;">`;
    } else {
        avatar.innerHTML = currentUser.name.charAt(0).toUpperCase();
        avatar.style.background = '#667eea';
    }
}

async function updateProfile(event) {
    event.preventDefault();
    
    const newName = document.getElementById('profileName').value.trim();
    const newEmail = document.getElementById('profileEmail').value.trim();
    
    if (!newName || !newEmail) {
        alert('❌ Barcha maydonlarni to\'ldiring!');
        return;
    }
    
    try {
        const result = await api.updateProfile(currentUser.id, newName, newEmail);
        if (result.success) {
            currentUser.name = newName;
            currentUser.email = newEmail;
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            
            document.getElementById('sidebarUserName').textContent = newName;
            document.getElementById('userAvatar').textContent = newName.charAt(0).toUpperCase();
            
            updateSidebarAvatar();
            alert('✅ Profil muvaffaqiyatli yangilandi!');
        } else {
            alert('❌ ' + (result.error || 'Xatolik yuz berdi!'));
        }
    } catch (error) {
        alert('❌ Xatolik: ' + error.message);
    }
}

async function changePassword(event) {
    event.preventDefault();
    
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    if (newPassword !== confirmPassword) {
        alert('❌ Yangi parollar mos kelmadi!');
        return;
    }
    
    if (newPassword.length < 6) {
        alert('❌ Parol kamida 6 ta belgidan iborat bo\'lishi kerak!');
        return;
    }
    
    try {
        const result = await api.changePassword(currentUser.id, currentPassword, newPassword);
        if (result.success) {
            alert('✅ Parol muvaffaqiyatli o\'zgartirildi!');
            document.getElementById('passwordForm').reset();
        } else {
            alert('❌ ' + (result.error || 'Joriy parol noto\'g\'ri!'));
        }
    } catch (error) {
        alert('❌ Xatolik: ' + error.message);
    }
}

async function editUser(userId, currentName, currentEmail) {
    const newName = prompt('Yangi ism:', currentName);
    if (!newName) return;
    
    const newEmail = prompt('Yangi email:', currentEmail);
    if (!newEmail) return;
    
    const result = await api.updateUserByAdmin(userId, newName, newEmail);
    if (result.success) {
        alert('✅ Foydalanuvchi muvaffaqiyatli yangilandi!');
        await loadUsers();
    } else {
        alert('❌ ' + (result.error || 'Xatolik yuz berdi!'));
    }
}

async function deleteUser(userId, userName) {
    if (confirm(`⚠️ DIQQAT!\n\n${userName}ni o'chirmoqchimisiz?\n\nBu amal qaytarilmaydi va foydalanuvchining barcha ma'lumotlari o'chiriladi!`)) {
        const confirmText = prompt('Tasdiqlash uchun "DELETE" so\'zini kiriting:');
        if (confirmText === 'DELETE') {
            const result = await api.deleteUser(userId);
            if (result.success) {
                alert('✅ Foydalanuvchi muvaffaqiyatli o\'chirildi!');
                await loadUsers();
            } else {
                alert('❌ ' + (result.error || 'Xatolik yuz berdi!'));
            }
        } else {
            alert('❌ Tasdiq bekor qilindi');
        }
    }
}
