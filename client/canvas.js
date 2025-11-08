class CanvasManager {
    constructor(canvasId, cursorsOverlayId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.cursorsOverlay = document.getElementById(cursorsOverlayId);
        
        this.isDrawing = false;
        this.currentTool = 'brush';
        this.currentColor = '#000000';
        this.currentLineWidth = 5;
        this.currentOperationId = null;
        
        // Drawing state
        this.operations = new Map(); // operationId -> operation data
        this.undoStack = [];
        this.redoStack = [];
        
        // Other users' cursors
        this.userCursors = new Map(); // userId -> cursor element
        
        this.setupCanvas();
        this.setupEventListeners();
    }

    setupCanvas() {
        // Set canvas size
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
        
        // Set default drawing styles
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
    }

    resizeCanvas() {
        const container = this.canvas.parentElement;
        const maxWidth = container.clientWidth - 40;
        const maxHeight = container.clientHeight - 40;
        
        // Maintain 16:9 aspect ratio
        const aspectRatio = 16 / 9;
        let width = maxWidth;
        let height = width / aspectRatio;
        
        if (height > maxHeight) {
            height = maxHeight;
            width = height * aspectRatio;
        }
        
        this.canvas.width = width;
        this.canvas.height = height;
        
        // Redraw all operations
        this.redrawCanvas();
    }

    setupEventListeners() {
        // Mouse events
        this.canvas.addEventListener('mousedown', (e) => this.startDrawing(e));
        this.canvas.addEventListener('mousemove', (e) => this.draw(e));
        this.canvas.addEventListener('mouseup', () => this.stopDrawing());
        this.canvas.addEventListener('mouseout', () => this.stopDrawing());
        
        // Touch events for mobile
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const mouseEvent = new MouseEvent('mousedown', {
                clientX: touch.clientX,
                clientY: touch.clientY
            });
            this.canvas.dispatchEvent(mouseEvent);
        });
        
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const mouseEvent = new MouseEvent('mousemove', {
                clientX: touch.clientX,
                clientY: touch.clientY
            });
            this.canvas.dispatchEvent(mouseEvent);
        });
        
        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            const mouseEvent = new MouseEvent('mouseup', {});
            this.canvas.dispatchEvent(mouseEvent);
        });
    }

    getCanvasCoordinates(e) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY
        };
    }

    startDrawing(e) {
        this.isDrawing = true;
        const coords = this.getCanvasCoordinates(e);
        
        // Generate operation ID
        this.currentOperationId = `op_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        // Store operation locally
        const operation = {
            id: this.currentOperationId,
            userId: 'local',
            color: this.currentColor,
            lineWidth: this.currentLineWidth,
            tool: this.currentTool,
            points: [coords],
            active: true,
            timestamp: Date.now()
        };
        
        this.operations.set(this.currentOperationId, operation);
        
        // Emit to server with operation ID
        if (window.websocketManager) {
            window.websocketManager.emitDrawStart(coords.x, coords.y, this.currentColor, this.currentLineWidth, this.currentTool, this.currentOperationId);
        }
        
        // Draw initial point
        this.drawPoint(coords.x, coords.y, this.currentColor, this.currentLineWidth, this.currentTool);
    }

    draw(e) {
        if (!this.isDrawing) return;
        
        const coords = this.getCanvasCoordinates(e);
        const operation = this.operations.get(this.currentOperationId);
        
        if (operation) {
            operation.points.push(coords);
            
            // Draw line segment
            const prevPoint = operation.points[operation.points.length - 2];
            this.drawLine(prevPoint, coords, operation.color, operation.lineWidth, operation.tool);
            
            // Emit to server
            if (window.websocketManager) {
                window.websocketManager.emitDrawMove(coords.x, coords.y, this.currentOperationId);
            }
        }
    }

    stopDrawing() {
        if (!this.isDrawing) return;
        
        this.isDrawing = false;
        
        const operation = this.operations.get(this.currentOperationId);
        if (operation) {
            operation.active = false;
        }
        
        // Emit to server
        if (window.websocketManager) {
            window.websocketManager.emitDrawEnd(this.currentOperationId);
        }
        
        this.currentOperationId = null;
    }

    drawPoint(x, y, color, lineWidth, tool) {
        this.ctx.save();
        
        if (tool === 'eraser') {
            this.ctx.globalCompositeOperation = 'destination-out';
            this.ctx.strokeStyle = 'rgba(0,0,0,1)';
        } else {
            this.ctx.globalCompositeOperation = 'source-over';
            this.ctx.strokeStyle = color;
        }
        
        this.ctx.lineWidth = lineWidth;
        this.ctx.beginPath();
        this.ctx.arc(x, y, lineWidth / 2, 0, Math.PI * 2);
        this.ctx.fillStyle = tool === 'eraser' ? 'rgba(0,0,0,1)' : color;
        this.ctx.fill();
        this.ctx.restore();
    }

    drawLine(from, to, color, lineWidth, tool) {
        this.ctx.save();
        
        if (tool === 'eraser') {
            this.ctx.globalCompositeOperation = 'destination-out';
            this.ctx.strokeStyle = 'rgba(0,0,0,1)';
        } else {
            this.ctx.globalCompositeOperation = 'source-over';
            this.ctx.strokeStyle = color;
        }
        
        this.ctx.lineWidth = lineWidth;
        this.ctx.beginPath();
        this.ctx.moveTo(from.x, from.y);
        this.ctx.lineTo(to.x, to.y);
        this.ctx.stroke();
        this.ctx.restore();
    }

    // Remote drawing methods
    handleRemoteDrawStart(userId, operationId, x, y, color, lineWidth, tool) {
        const operation = {
            id: operationId,
            userId,
            color,
            lineWidth,
            tool,
            points: [{ x, y }],
            active: true,
            timestamp: Date.now()
        };
        
        this.operations.set(operationId, operation);
        this.drawPoint(x, y, color, lineWidth, tool);
    }

    handleRemoteDrawMove(userId, operationId, x, y) {
        const operation = this.operations.get(operationId);
        if (!operation) return;
        
        const prevPoint = operation.points[operation.points.length - 1];
        operation.points.push({ x, y });
        this.drawLine(prevPoint, { x, y }, operation.color, operation.lineWidth, operation.tool);
    }

    handleRemoteDrawEnd(userId, operationId) {
        const operation = this.operations.get(operationId);
        if (operation) {
            operation.active = false;
        }
    }

    handleRemoteUndo(operationId) {
        const operation = this.operations.get(operationId);
        if (operation) {
            operation.undone = true;
            this.redrawCanvas();
        }
    }

    handleRemoteRedo(operationId) {
        const operation = this.operations.get(operationId);
        if (operation) {
            operation.undone = false;
            this.redrawCanvas();
        }
    }

    handleRemoteClear() {
        this.operations.clear();
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    // Load initial canvas state
    loadCanvasState(operations) {
        this.operations.clear();
        
        operations.forEach(op => {
            this.operations.set(op.id, {
                ...op,
                active: false,
                undone: false,
                timestamp: op.timestamp || Date.now()
            });
        });
        
        this.redrawCanvas();
    }

    redrawCanvas() {
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Redraw all non-undone operations
        for (const [id, operation] of this.operations.entries()) {
            if (operation.undone) continue;
            
            if (operation.points.length === 0) continue;
            
            // Draw first point
            const firstPoint = operation.points[0];
            this.drawPoint(firstPoint.x, firstPoint.y, operation.color, operation.lineWidth, operation.tool);
            
            // Draw lines between points
            for (let i = 1; i < operation.points.length; i++) {
                const prevPoint = operation.points[i - 1];
                const currPoint = operation.points[i];
                this.drawLine(prevPoint, currPoint, operation.color, operation.lineWidth, operation.tool);
            }
        }
    }

    // Tool setters
    setTool(tool) {
        this.currentTool = tool;
    }

    setColor(color) {
        this.currentColor = color;
    }

    setLineWidth(width) {
        this.currentLineWidth = width;
    }

    // Undo/Redo
    undo() {
        // Find the most recent non-undone operation
        let latestOp = null;
        let latestTime = 0;
        
        for (const [id, op] of this.operations.entries()) {
            if (!op.undone && !op.active && op.timestamp && op.timestamp > latestTime) {
                latestTime = op.timestamp;
                latestOp = { id, op };
            }
        }
        
        if (latestOp) {
            latestOp.op.undone = true;
            this.redrawCanvas();
            
            if (window.websocketManager) {
                window.websocketManager.emitUndo(latestOp.id);
            }
            
            return true;
        }
        
        return false;
    }

    redo() {
        // Find the most recent undone operation
        let latestOp = null;
        let latestTime = 0;
        
        for (const [id, op] of this.operations.entries()) {
            if (op.undone && op.timestamp && op.timestamp > latestTime) {
                latestTime = op.timestamp;
                latestOp = { id, op };
            }
        }
        
        if (latestOp) {
            latestOp.op.undone = false;
            this.redrawCanvas();
            
            if (window.websocketManager) {
                window.websocketManager.emitRedo(latestOp.id);
            }
            
            return true;
        }
        
        return false;
    }

    clear() {
        this.operations.clear();
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        if (window.websocketManager) {
            window.websocketManager.emitClear();
        }
    }

    // Cursor management
    updateUserCursor(userId, x, y, color, username) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = rect.width / this.canvas.width;
        const scaleY = rect.height / this.canvas.height;
        
        const screenX = rect.left + x * scaleX;
        const screenY = rect.top + y * scaleY;
        
        let cursor = this.userCursors.get(userId);
        
        if (!cursor) {
            cursor = document.createElement('div');
            cursor.className = 'cursor-indicator';
            cursor.style.borderColor = color;
            
            const label = document.createElement('div');
            label.className = 'cursor-label';
            label.textContent = username;
            cursor.appendChild(label);
            
            this.cursorsOverlay.appendChild(cursor);
            this.userCursors.set(userId, cursor);
        }
        
        cursor.style.left = `${screenX}px`;
        cursor.style.top = `${screenY}px`;
        cursor.style.borderColor = color;
        cursor.querySelector('.cursor-label').textContent = username;
    }

    removeUserCursor(userId) {
        const cursor = this.userCursors.get(userId);
        if (cursor) {
            cursor.remove();
            this.userCursors.delete(userId);
        }
    }

    clearAllCursors() {
        this.userCursors.forEach(cursor => cursor.remove());
        this.userCursors.clear();
    }
}

