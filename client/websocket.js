class WebSocketManager {
    constructor() {
        this.socket = null;
        this.roomId = null;
        this.userId = null;
        this.username = null;
        this.connected = false;
    }

    connect() {
        this.socket = io();
        
        this.socket.on('connect', () => {
            this.connected = true;
            this.updateStatus('Connected', true);
            console.log('Connected to server');
        });

        this.socket.on('disconnect', () => {
            this.connected = false;
            this.updateStatus('Disconnected', false);
            console.log('Disconnected from server');
        });

        this.socket.on('canvas-state', (data) => {
            console.log('Received canvas state:', data);
            if (window.canvasManager) {
                window.canvasManager.loadCanvasState(data.operations);
            }
            if (window.uiManager) {
                window.uiManager.updateUsersList(data.users);
            }
        });

        this.socket.on('draw-start-confirm', (data) => {
            // Server confirmed the operation ID - no action needed as we already have it
            // This is mainly for future use if we need to handle ID conflicts
        });

        this.socket.on('draw-start', (data) => {
            if (window.canvasManager && data.userId !== this.userId) {
                window.canvasManager.handleRemoteDrawStart(
                    data.userId,
                    data.operationId,
                    data.x,
                    data.y,
                    data.color,
                    data.lineWidth,
                    data.tool
                );
            }
        });

        this.socket.on('draw-move', (data) => {
            if (window.canvasManager && data.userId !== this.userId) {
                window.canvasManager.handleRemoteDrawMove(
                    data.userId,
                    data.operationId,
                    data.x,
                    data.y
                );
            }
        });

        this.socket.on('draw-end', (data) => {
            if (window.canvasManager && data.userId !== this.userId) {
                window.canvasManager.handleRemoteDrawEnd(data.userId, data.operationId);
            }
        });

        this.socket.on('cursor-move', (data) => {
            if (window.canvasManager && data.userId !== this.userId) {
                // Get user info from UI manager
                const user = window.uiManager?.getUser(data.userId);
                if (user) {
                    window.canvasManager.updateUserCursor(
                        data.userId,
                        data.x,
                        data.y,
                        user.color,
                        user.username
                    );
                }
            }
        });

        this.socket.on('undo', (data) => {
            if (window.canvasManager) {
                window.canvasManager.handleRemoteUndo(data.operationId);
            }
        });

        this.socket.on('redo', (data) => {
            if (window.canvasManager) {
                window.canvasManager.handleRemoteRedo(data.operationId);
            }
        });

        this.socket.on('clear-canvas', (data) => {
            if (window.canvasManager) {
                window.canvasManager.handleRemoteClear();
            }
        });

        this.socket.on('user-joined', (data) => {
            console.log('User joined:', data);
            if (window.uiManager) {
                window.uiManager.addUser(data);
            }
        });

        this.socket.on('user-left', (data) => {
            console.log('User left:', data);
            if (window.canvasManager) {
                window.canvasManager.removeUserCursor(data.userId);
            }
            if (window.uiManager) {
                window.uiManager.removeUser(data.userId);
            }
        });

        this.socket.on('users-updated', (users) => {
            if (window.uiManager) {
                window.uiManager.updateUsersList(users);
            }
        });
    }

    joinRoom(roomId, username) {
        if (!this.socket || !this.connected) {
            this.connect();
            // Wait for connection before joining
            this.socket.once('connect', () => {
                this.doJoinRoom(roomId, username);
            });
        } else {
            this.doJoinRoom(roomId, username);
        }
    }

    doJoinRoom(roomId, username) {
        this.roomId = roomId;
        this.username = username;
        this.userId = this.socket.id;
        
        this.socket.emit('join-room', {
            roomId: roomId,
            username: username
        });
    }

    emitDrawStart(x, y, color, lineWidth, tool, operationId) {
        if (this.socket && this.roomId) {
            this.socket.emit('draw-start', {
                roomId: this.roomId,
                x,
                y,
                color,
                lineWidth,
                tool,
                operationId
            });
        }
    }

    onDrawStartConfirm(callback) {
        if (this.socket) {
            this.socket.on('draw-start-confirm', callback);
        }
    }

    emitDrawMove(x, y, operationId) {
        if (this.socket && this.roomId) {
            this.socket.emit('draw-move', {
                roomId: this.roomId,
                x,
                y,
                operationId
            });
        }
    }

    emitDrawEnd(operationId) {
        if (this.socket && this.roomId) {
            this.socket.emit('draw-end', {
                roomId: this.roomId,
                operationId
            });
        }
    }

    emitCursorMove(x, y) {
        if (this.socket && this.roomId) {
            this.socket.emit('cursor-move', {
                roomId: this.roomId,
                x,
                y
            });
        }
    }

    emitUndo(operationId) {
        if (this.socket && this.roomId) {
            this.socket.emit('undo', {
                roomId: this.roomId,
                operationId
            });
        }
    }

    emitRedo(operationId) {
        if (this.socket && this.roomId) {
            this.socket.emit('redo', {
                roomId: this.roomId,
                operationId
            });
        }
    }

    emitClear() {
        if (this.socket && this.roomId) {
            this.socket.emit('clear-canvas', {
                roomId: this.roomId
            });
        }
    }

    updateStatus(message, connected) {
        const statusEl = document.getElementById('status');
        if (statusEl) {
            statusEl.textContent = message;
            statusEl.className = `status ${connected ? 'connected' : 'disconnected'}`;
        }
    }
}

