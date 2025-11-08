const { v4: uuidv4 } = require('uuid');

// Predefined colors for users
const USER_COLORS = [
  '#FF6B6B', // Red
  '#4ECDC4', // Teal
  '#45B7D1', // Blue
  '#FFA07A', // Light Salmon
  '#98D8C8', // Mint
  '#F7DC6F', // Yellow
  '#BB8FCE', // Purple
  '#85C1E2', // Sky Blue
  '#F8B739', // Orange
  '#52BE80'  // Green
];

class RoomManager {
  constructor() {
    this.rooms = new Map(); // roomId -> { users: Map<socketId, user> }
  }

  createRoom(roomId) {
    if (!this.rooms.has(roomId)) {
      this.rooms.set(roomId, {
        users: new Map()
      });
    }
  }

  hasRoom(roomId) {
    return this.rooms.has(roomId);
  }

  addUser(roomId, socketId, username) {
    if (!this.rooms.has(roomId)) {
      this.createRoom(roomId);
    }

    const room = this.rooms.get(roomId);
    
    // Assign color based on number of users
    const colorIndex = room.users.size % USER_COLORS.length;
    const color = USER_COLORS[colorIndex];

    const user = {
      id: socketId,
      username: username || `User ${room.users.size + 1}`,
      color: color,
      joinedAt: Date.now()
    };

    room.users.set(socketId, user);
    return user;
  }

  removeUser(roomId, socketId) {
    const room = this.rooms.get(roomId);
    if (room) {
      room.users.delete(socketId);
    }
  }

  getUserRoom(socketId) {
    for (const [roomId, room] of this.rooms.entries()) {
      if (room.users.has(socketId)) {
        return roomId;
      }
    }
    return null;
  }

  getRoomUsers(roomId) {
    const room = this.rooms.get(roomId);
    if (!room) return [];
    
    return Array.from(room.users.values());
  }

  getUser(roomId, socketId) {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    return room.users.get(socketId) || null;
  }

  deleteRoom(roomId) {
    this.rooms.delete(roomId);
  }
}

module.exports = { RoomManager };

