class UIManager {
    constructor() {
        this.users = new Map(); // userId -> user data
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Join room button
        const joinBtn = document.getElementById('join-btn');
        joinBtn.addEventListener('click', () => this.handleJoinRoom());

        // Enter key on inputs
        const usernameInput = document.getElementById('username-input');
        const roomInput = document.getElementById('room-input');
        
        [usernameInput, roomInput].forEach(input => {
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.handleJoinRoom();
                }
            });
        });

        // Tool buttons
        document.querySelectorAll('.tool-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const tool = btn.dataset.tool;
                if (window.canvasManager) {
                    window.canvasManager.setTool(tool);
                }
            });
        });

        // Color picker
        const colorInput = document.getElementById('color-input');
        colorInput.addEventListener('change', (e) => {
            if (window.canvasManager) {
                window.canvasManager.setColor(e.target.value);
            }
        });

        // Color presets
        document.querySelectorAll('.color-preset').forEach(preset => {
            preset.addEventListener('click', (e) => {
                const color = e.target.dataset.color;
                colorInput.value = color;
                if (window.canvasManager) {
                    window.canvasManager.setColor(color);
                }
            });
        });

        // Stroke width
        const strokeWidthInput = document.getElementById('stroke-width');
        const strokeWidthValue = document.getElementById('stroke-width-value');
        
        strokeWidthInput.addEventListener('input', (e) => {
            const width = e.target.value;
            strokeWidthValue.textContent = `${width}px`;
            if (window.canvasManager) {
                window.canvasManager.setLineWidth(parseInt(width));
            }
        });

        // Action buttons
        document.getElementById('undo-btn').addEventListener('click', () => {
            if (window.canvasManager) {
                window.canvasManager.undo();
            }
        });

        document.getElementById('redo-btn').addEventListener('click', () => {
            if (window.canvasManager) {
                window.canvasManager.redo();
            }
        });

        document.getElementById('clear-btn').addEventListener('click', () => {
            if (confirm('Are you sure you want to clear the entire canvas?')) {
                if (window.canvasManager) {
                    window.canvasManager.clear();
                }
            }
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Ctrl+Z or Cmd+Z for undo
            if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
                e.preventDefault();
                if (window.canvasManager) {
                    window.canvasManager.undo();
                }
            }
            // Ctrl+Shift+Z or Cmd+Shift+Z for redo
            if ((e.ctrlKey || e.metaKey) && e.key === 'z' && e.shiftKey) {
                e.preventDefault();
                if (window.canvasManager) {
                    window.canvasManager.redo();
                }
            }
        });

        // Track cursor movement on canvas for remote users
        const canvas = document.getElementById('drawing-canvas');
        if (canvas) {
            canvas.addEventListener('mousemove', (e) => {
                if (window.canvasManager && window.websocketManager && window.websocketManager.roomId) {
                    const coords = window.canvasManager.getCanvasCoordinates(e);
                    window.websocketManager.emitCursorMove(coords.x, coords.y);
                }
            });
        }
    }

    handleJoinRoom() {
        const usernameInput = document.getElementById('username-input');
        const roomInput = document.getElementById('room-input');
        
        const username = usernameInput.value.trim() || `User${Math.floor(Math.random() * 1000)}`;
        const roomId = roomInput.value.trim() || 'main';

        if (window.websocketManager) {
            window.websocketManager.joinRoom(roomId, username);
            usernameInput.disabled = true;
            roomInput.disabled = true;
            document.getElementById('join-btn').disabled = true;
        }
    }

    updateUsersList(users) {
        this.users.clear();
        users.forEach(user => {
            this.users.set(user.id, user);
        });
        this.renderUsersList();
    }

    addUser(userData) {
        this.users.set(userData.userId, {
            id: userData.userId,
            username: userData.username,
            color: userData.color
        });
        this.renderUsersList();
    }

    removeUser(userId) {
        this.users.delete(userId);
        this.renderUsersList();
    }

    getUser(userId) {
        return this.users.get(userId);
    }

    renderUsersList() {
        const usersListEl = document.getElementById('users-list');
        usersListEl.innerHTML = '';

        if (this.users.size === 0) {
            usersListEl.innerHTML = '<div style="color: #999; font-size: 12px;">No users online</div>';
            return;
        }

        this.users.forEach(user => {
            const userItem = document.createElement('div');
            userItem.className = 'user-item';
            
            const colorIndicator = document.createElement('div');
            colorIndicator.className = 'user-color-indicator';
            colorIndicator.style.background = user.color;
            
            const username = document.createElement('span');
            username.textContent = user.username;
            
            userItem.appendChild(colorIndicator);
            userItem.appendChild(username);
            usersListEl.appendChild(userItem);
        });
    }
}

// Initialize application
document.addEventListener('DOMContentLoaded', () => {
    // Initialize managers
    window.canvasManager = new CanvasManager('drawing-canvas', 'cursors-overlay');
    window.websocketManager = new WebSocketManager();
    window.uiManager = new UIManager();

    // Connect to server
    window.websocketManager.connect();

    console.log('Application initialized');
});

