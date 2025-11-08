const { v4: uuidv4 } = require('uuid');

class DrawingState {
  constructor() {
    this.operations = new Map(); // operationId -> operation
    this.undoStack = []; // Stack of undone operations
    this.users = new Map(); // userId -> { color, activeOperations: Set }
  }

  addUser(userId, color) {
    this.users.set(userId, {
      color,
      activeOperations: new Set()
    });
  }

  removeUser(userId) {
    // Remove all operations by this user
    const user = this.users.get(userId);
    if (user) {
      user.activeOperations.forEach(opId => {
        this.operations.delete(opId);
      });
    }
    this.users.delete(userId);
  }

  startDraw(userId, x, y, color, lineWidth, tool) {
    const operationId = uuidv4();
    return this.startDrawWithId(userId, operationId, x, y, color, lineWidth, tool);
  }

  startDrawWithId(userId, operationId, x, y, color, lineWidth, tool) {
    const user = this.users.get(userId);
    
    const operation = {
      id: operationId,
      userId,
      color: color || user?.color || '#000000',
      lineWidth,
      tool: tool || 'brush',
      points: [{ x, y, timestamp: Date.now() }],
      timestamp: Date.now(),
      active: true
    };

    this.operations.set(operationId, operation);
    
    if (user) {
      user.activeOperations.add(operationId);
    }

    // Clear redo stack when new operation starts
    this.undoStack = [];

    return operationId;
  }

  addPoint(userId, operationId, x, y) {
    const operation = this.operations.get(operationId);
    if (operation && operation.userId === userId && operation.active) {
      operation.points.push({ x, y, timestamp: Date.now() });
    }
  }

  endDraw(userId, operationId) {
    const operation = this.operations.get(operationId);
    if (operation && operation.userId === userId) {
      operation.active = false;
    }
  }

  undo(operationId) {
    const operation = this.operations.get(operationId);
    if (!operation || operation.active) {
      return false;
    }

    // Mark as undone
    operation.undone = true;
    this.undoStack.push(operationId);
    return true;
  }

  redo(operationId) {
    const operation = this.operations.get(operationId);
    if (!operation || !operation.undone) {
      return false;
    }

    // Restore operation
    operation.undone = false;
    const index = this.undoStack.indexOf(operationId);
    if (index > -1) {
      this.undoStack.splice(index, 1);
    }
    return true;
  }

  clear() {
    this.operations.clear();
    this.undoStack = [];
  }

  getOperations() {
    // Return all non-undone operations
    const ops = [];
    for (const [id, op] of this.operations.entries()) {
      if (!op.undone) {
        ops.push({
          id: op.id,
          userId: op.userId,
          color: op.color,
          lineWidth: op.lineWidth,
          tool: op.tool,
          points: op.points,
          timestamp: op.timestamp
        });
      }
    }
    return ops;
  }

  getOperation(operationId) {
    return this.operations.get(operationId);
  }
}

module.exports = { DrawingState };

