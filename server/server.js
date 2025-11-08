const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { RoomManager } = require('./rooms');
const { DrawingState } = require('./drawing-state');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3000;

// Serve static files from client directory
app.use(express.static(path.join(__dirname, '../client')));

// Serve index.html for root route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/index.html'));
});

const roomManager = new RoomManager();
const drawingStates = new Map(); // roomId -> DrawingState

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join-room', ({ roomId, username }) => {
    socket.join(roomId);
    
    // Initialize room if it doesn't exist
    if (!roomManager.hasRoom(roomId)) {
      roomManager.createRoom(roomId);
      drawingStates.set(roomId, new DrawingState());
    }

    // Add user to room
    const user = roomManager.addUser(roomId, socket.id, username);
    
    // Initialize drawing state for this user
    const drawingState = drawingStates.get(roomId);
    drawingState.addUser(socket.id, user.color);

    // Send current canvas state to new user
    socket.emit('canvas-state', {
      operations: drawingState.getOperations(),
      users: roomManager.getRoomUsers(roomId)
    });

    // Notify others in room
    socket.to(roomId).emit('user-joined', {
      userId: socket.id,
      username: user.username,
      color: user.color
    });

    // Send updated user list
    io.to(roomId).emit('users-updated', roomManager.getRoomUsers(roomId));

    console.log(`${username} joined room ${roomId}`);
  });

  socket.on('draw-start', ({ roomId, x, y, color, lineWidth, tool, operationId: clientOperationId }) => {
    const drawingState = drawingStates.get(roomId);
    if (!drawingState) return;

    // Use client's operation ID if provided, otherwise generate one
    let operationId;
    if (clientOperationId) {
      operationId = drawingState.startDrawWithId(socket.id, clientOperationId, x, y, color, lineWidth, tool);
    } else {
      operationId = drawingState.startDraw(socket.id, x, y, color, lineWidth, tool);
    }
    
    socket.to(roomId).emit('draw-start', {
      userId: socket.id,
      operationId,
      x,
      y,
      color,
      lineWidth,
      tool
    });
    
    // Send back the operation ID to the client that initiated it
    socket.emit('draw-start-confirm', { operationId });
  });

  socket.on('draw-move', ({ roomId, x, y, operationId }) => {
    const drawingState = drawingStates.get(roomId);
    if (!drawingState) return;

    drawingState.addPoint(socket.id, operationId, x, y);
    
    socket.to(roomId).emit('draw-move', {
      userId: socket.id,
      operationId,
      x,
      y
    });
  });

  socket.on('draw-end', ({ roomId, operationId }) => {
    const drawingState = drawingStates.get(roomId);
    if (!drawingState) return;

    drawingState.endDraw(socket.id, operationId);
    
    socket.to(roomId).emit('draw-end', {
      userId: socket.id,
      operationId
    });
  });

  socket.on('cursor-move', ({ roomId, x, y }) => {
    socket.to(roomId).emit('cursor-move', {
      userId: socket.id,
      x,
      y
    });
  });

  socket.on('undo', ({ roomId, operationId }) => {
    const drawingState = drawingStates.get(roomId);
    if (!drawingState) return;

    const undone = drawingState.undo(operationId);
    if (undone) {
      io.to(roomId).emit('undo', {
        operationId,
        userId: socket.id
      });
    }
  });

  socket.on('redo', ({ roomId, operationId }) => {
    const drawingState = drawingStates.get(roomId);
    if (!drawingState) return;

    const redone = drawingState.redo(operationId);
    if (redone) {
      io.to(roomId).emit('redo', {
        operationId,
        userId: socket.id
      });
    }
  });

  socket.on('clear-canvas', ({ roomId }) => {
    const drawingState = drawingStates.get(roomId);
    if (!drawingState) return;

    drawingState.clear();
    io.to(roomId).emit('clear-canvas', {
      userId: socket.id
    });
  });

  socket.on('disconnect', () => {
    const roomId = roomManager.getUserRoom(socket.id);
    if (roomId) {
      roomManager.removeUser(roomId, socket.id);
      const drawingState = drawingStates.get(roomId);
      if (drawingState) {
        drawingState.removeUser(socket.id);
      }

      socket.to(roomId).emit('user-left', {
        userId: socket.id
      });

      io.to(roomId).emit('users-updated', roomManager.getRoomUsers(roomId));

      // Clean up empty rooms
      if (roomManager.getRoomUsers(roomId).length === 0) {
        roomManager.deleteRoom(roomId);
        drawingStates.delete(roomId);
      }
    }

    console.log('User disconnected:', socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

