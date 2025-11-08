# 🎨 Collaborative Canvas

A real-time multi-user drawing application where multiple people can draw simultaneously on the same canvas with instant synchronization.

## ✨ Features

- **Real-time Drawing**: See other users' drawings as they draw (not after they finish)
- **Multiple Tools**: Brush and eraser with customizable colors and stroke widths
- **User Indicators**: Visual cursor positions showing where other users are drawing
- **Global Undo/Redo**: Undo and redo operations work across all users
- **User Management**: See who's online with color-coded user indicators
- **Room System**: Join different rooms to collaborate with specific groups
- **Conflict Resolution**: Handles simultaneous drawing from multiple users seamlessly

## 🚀 Quick Start

### Prerequisites

- Node.js (v14 or higher)
- npm (comes with Node.js)

### Installation

1. Clone or download this repository

2. Install dependencies:
```bash
npm install
```

3. Start the server:
```bash
npm start
```

4. Open your browser and navigate to:
```
http://localhost:3000
```

5. Enter a username and room ID (or use default "main" room)

6. Start drawing!

## 🧪 Testing with Multiple Users

To test the collaborative features:

1. **Multiple Browser Windows**: Open the application in multiple browser windows/tabs
2. **Different Devices**: Access `http://localhost:3000` from different devices on the same network
3. **Different Rooms**: Use different room IDs to create separate drawing sessions

### Testing Steps:

1. Open the app in two browser windows
2. Join the same room with different usernames
3. Draw in one window and watch it appear in real-time in the other
4. Try drawing simultaneously from both windows
5. Test undo/redo - undo in one window should affect all windows
6. Test the eraser tool
7. Change colors and stroke widths
8. Watch cursor indicators move as other users move their mouse

## 🛠️ Technical Stack

- **Frontend**: Vanilla JavaScript, HTML5 Canvas, CSS3
- **Backend**: Node.js, Express.js
- **Real-time Communication**: Socket.io (WebSockets)
- **No Frameworks**: Pure DOM manipulation and Canvas API

## 📁 Project Structure

```
collaborative-canvas/
├── client/
│   ├── index.html          # Main HTML structure
│   ├── style.css           # Styling
│   ├── canvas.js           # Canvas drawing logic
│   ├── websocket.js        # WebSocket client communication
│   └── main.js             # Application initialization & UI
├── server/
│   ├── server.js           # Express + Socket.io server
│   ├── rooms.js            # Room management logic
│   └── drawing-state.js    # Canvas state management
├── package.json
├── README.md
└── ARCHITECTURE.md         # Technical architecture documentation
```

## 🎮 Usage

### Drawing Tools

- **Brush**: Click and drag to draw
- **Eraser**: Select eraser tool and click/drag to erase
- **Color Picker**: Click the color input or use preset colors
- **Stroke Width**: Adjust the slider to change brush/eraser size

### Keyboard Shortcuts

- `Ctrl+Z` (or `Cmd+Z` on Mac): Undo last operation
- `Ctrl+Shift+Z` (or `Cmd+Shift+Z` on Mac): Redo last undone operation

### Actions

- **Undo**: Reverses the last drawing operation (affects all users)
- **Redo**: Restores the last undone operation (affects all users)
- **Clear**: Clears the entire canvas (affects all users)

## ⚠️ Known Limitations

1. **No Persistence**: Canvas state is lost when the server restarts
2. **No Authentication**: Anyone with the room ID can join
3. **Limited Scalability**: Designed for small to medium groups (10-20 users)
4. **No Image Export**: Cannot save/download the canvas as an image
5. **Browser Compatibility**: Requires modern browsers with Canvas and WebSocket support
6. **Mobile Touch**: Touch events work but may have slight lag on some devices

## 🐛 Known Bugs

- Cursor indicators may occasionally not update smoothly on slow connections
- Very rapid drawing may cause some points to be skipped
- Undo/redo may not work perfectly if operations happen simultaneously from multiple users

## ⏱️ Time Spent

- **Planning & Architecture**: 2 hours
- **Backend Development**: 3 hours
- **Frontend Development**: 4 hours
- **Testing & Debugging**: 2 hours
- **Documentation**: 1 hour

**Total**: ~12 hours

## 📝 License

MIT License - feel free to use this project for learning purposes.

## 🤝 Contributing

This is an assignment project, but suggestions and improvements are welcome!

## 📧 Support

For issues or questions, please check the ARCHITECTURE.md file for technical details.

