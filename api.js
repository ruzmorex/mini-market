// Production da o'z URL ishlatadi, local da localhost
const API_URL = window.location.hostname === 'localhost' 
    ? 'http://localhost:3000/api' 
    : `${window.location.origin}/api`;

const api = {
    async register(name, email, password) {
        const response = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password })
        });
        return response.json();
    },

    async login(email, password) {
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        return response.json();
    },

    async getProjects() {
        const response = await fetch(`${API_URL}/projects`);
        return response.json();
    },

    async createProject(name, description, createdBy) {
        const response = await fetch(`${API_URL}/projects`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, description, createdBy })
        });
        return response.json();
    },

    async deleteProject(id) {
        const response = await fetch(`${API_URL}/projects/${id}`, {
            method: 'DELETE'
        });
        return response.json();
    },

    async getTasks(userId, role) {
        const response = await fetch(`${API_URL}/tasks?userId=${userId}&role=${role}`);
        return response.json();
    },

    async createTask(name, projectId, assignedTo) {
        const response = await fetch(`${API_URL}/tasks`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, projectId, assignedTo })
        });
        return response.json();
    },

    async updateTaskStatus(id, status) {
        const response = await fetch(`${API_URL}/tasks/${id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });
        return response.json();
    },

    async assignTask(id, userId) {
        const response = await fetch(`${API_URL}/tasks/${id}/assign`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId })
        });
        return response.json();
    },

    async deleteTask(id) {
        const response = await fetch(`${API_URL}/tasks/${id}`, {
            method: 'DELETE'
        });
        return response.json();
    },

    async getTimeEntries(userId) {
        const response = await fetch(`${API_URL}/time-entries?userId=${userId}`);
        return response.json();
    },

    async createTimeEntry(userId, taskId, seconds) {
        const response = await fetch(`${API_URL}/time-entries`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, taskId, seconds })
        });
        return response.json();
    },

    async getTaskTime(taskId) {
        const response = await fetch(`${API_URL}/time-entries/task/${taskId}`);
        return response.json();
    },

    async getUsers() {
        const response = await fetch(`${API_URL}/users`);
        return response.json();
    },

    async getStats() {
        const response = await fetch(`${API_URL}/stats`);
        return response.json();
    },

    async changeUserRole(userId, role) {
        const response = await fetch(`${API_URL}/users/${userId}/role`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role })
        });
        return response.json();
    },

    async updateProfile(userId, name, email) {
        const response = await fetch(`${API_URL}/users/${userId}/profile`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email })
        });
        return response.json();
    },

    async changePassword(userId, currentPassword, newPassword) {
        const response = await fetch(`${API_URL}/users/${userId}/password`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ currentPassword, newPassword })
        });
        return response.json();
    },

    async updateUserByAdmin(userId, name, email) {
        const response = await fetch(`${API_URL}/users/${userId}/admin-update`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email })
        });
        return response.json();
    },

    async deleteUser(userId) {
        const response = await fetch(`${API_URL}/users/${userId}`, {
            method: 'DELETE'
        });
        return response.json();
    }
};
