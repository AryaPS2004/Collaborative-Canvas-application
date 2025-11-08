# 🏗️ Architecture Documentation

## Overview

This collaborative canvas application uses a client-server architecture with WebSocket-based real-time communication. The system is designed to handle multiple concurrent users drawing on a shared canvas with instant synchronization.

## System Architecture

```
┌─────────────┐         WebSocket          ┌─────────────┐
│   Client 1  │◄──────────────────────────►│             │
│  (Browser)  │                             │   Server    │
└─────────────┘                             │  (Node.js)  │
                                            │             │
┌─────────────┐         WebSocket          │             │
│   Client 2  │◄──────────────────────────►│             │
│  (Browser)  │                             └─────────────┘
└─────────────┘
```

## Data Flow

### Drawing Event Flow

```
User Action (Mouse/Touch)
    ↓
Canvas Manager (canvas.js)
    ↓
WebSocket Manager (websocket.js)
    ↓
Socket.io Client
    ↓
Socket.io Server (server.js)
    ↓
Drawing State Manager (drawing-state.js)
    ↓
Broadcast to All Clients in Room
    ↓
Remote Canvas Managers
    ↓
Canvas Rendering
```

### Detailed Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT SIDE                           │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐  │
│  │   HTML/CSS   │───►│  Canvas API  │───►│ Canvas Draw  │  │
│  │   (UI)       │    │  (Events)    │    │  (Rendering) │  │
│  └──────────────┘    └──────────────┘    └──────────────┘  │
│         │                    │                    │          │
│         └────────────────────┼────────────────────┘          │
│                              │                               │
│                    ┌─────────▼─────────┐                    │
│                    │  Canvas Manager   │                    │
│                    │   (canvas.js)     │                    │
│                    │                   │                    │
│                    │ - Drawing Logic   │                    │
│                    │ - State Tracking  │                    │
│                    │ - Redraw Logic    │                    │
│                    └─────────┬─────────┘                    │
│                              │                               │
│                    ┌─────────▼─────────┐                    │
│                    │ WebSocket Manager │                    │
│                    │  (websocket.js)   │                    │
│                    │                   │                    │
│                    │ - Event Emission  │                    │
│                    │ - Event Handling  │                    │
│                    └─────────┬─────────┘                    │
│                              │                               │
└──────────────────────────────┼───────────────────────────────┘
                               │
                    WebSocket Protocol
                               │
┌──────────────────────────────┼───────────────────────────────┐
│                        SERVER SIDE                            │
├──────────────────────────────┼───────────────────────────────┤
│                              │                               │
│                    ┌─────────▼─────────┐                    │
│                    │  Socket.io Server │                    │
│                    │   (server.js)     │                    │
│                    │                   │                    │
│                    │ - Connection Mgmt │                    │
│                    │ - Room Routing    │                    │
│                    │ - Event Broadcast │                    │
│                    └─────────┬─────────┘                    │
│                              │                               │
│         ┌────────────────────┼────────────────────┐          │
│         │                    │                    │          │
│  ┌──────▼──────┐    ┌────────▼────────┐   ┌──────▼──────┐  │
│  │ Room Manager│    │ Drawing State   │   │   Express   │  │
│  │ (rooms.js)  │    │ (drawing-state) │   │   (Static)  │  │
│  │             │    │                 │   │             │  │
│  │ - User Mgmt │    │ - Operations    │   │ - File Serve│  │
│  │ - Colors    │    │ - Undo/Redo     │   │             │  │
│  └─────────────┘    └─────────────────┘   └─────────────┘  │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

## WebSocket Protocol

### Message Types

#### Client → Server

1. **join-room**
```javascript
{
  roomId: string,
  username: string
}
```

2. **draw-start**
```javascript
{
  roomId: string,
  x: number,
  y: number,
  color: string,
  lineWidth: number,
  tool: 'brush' | 'eraser'
}
```

3. **draw-move**
```javascript
{
  roomId: string,
  x: number,
  y: number,
  operationId: string
}
```

4. **draw-end**
```javascript
{
  roomId: string,
  operationId: string
}
```

5. **cursor-move**
```javascript
{
  roomId: string,
  x: number,
  y: number
}
```

6. **undo**
```javascript
{
  roomId: string,
  operationId: string
}
```

7. **redo**
```javascript
{
  roomId: string,
  operationId: string
}
```

8. **clear-canvas**
```javascript
{
  roomId: string
}
```

#### Server → Client

1. **canvas-state** (sent on join)
```javascript
{
  operations: Array<Operation>,
  users: Array<User>
}
```

2. **draw-start**
```javascript
{
  userId: string,
  operationId: string,
  x: number,
  y: number,
  color: string,
  lineWidth: number,
  tool: string
}
```

3. **draw-move**
```javascript
{
  userId: string,
  operationId: string,
  x: number,
  y: number
}
```

4. **draw-end**
```javascript
{
  userId: string,
  operationId: string
}
```

5. **cursor-move**
```javascript
{
  userId: string,
  x: number,
  y: number
}
```

6. **undo**
```javascript
{
  operationId: string,
  userId: string
}
```

7. **redo**
```javascript
{
  operationId: string,
  userId: string
}
```

8. **clear-canvas**
```javascript
{
  userId: string
}
```

9. **user-joined**
```javascript
{
  userId: string,
  username: string,
  color: string
}
```

10. **user-left**
```javascript
{
  userId: string
}
```

11. **users-updated**
```javascript
Array<User>
```

## Undo/Redo Strategy

### Problem
Global undo/redo is challenging because:
- Operations from multiple users happen concurrently
- Need to maintain consistent state across all clients
- Must handle conflicts when User A undoes User B's action

### Solution

#### Operation Tracking
- Each drawing operation gets a unique `operationId`
- Operations are timestamped
- Operations maintain an `undone` flag

#### Undo Process
1. Client finds the most recent non-undone operation (by timestamp)
2. Client marks it as undone locally and redraws
3. Client emits `undo` event with `operationId` to server
4. Server marks operation as undone in `DrawingState`
5. Server broadcasts `undo` to all clients in room
6. All clients mark the operation as undone and redraw

#### Redo Process
1. Client finds the most recent undone operation (by timestamp)
2. Client marks it as active locally and redraws
3. Client emits `redo` event with `operationId` to server
4. Server marks operation as active in `DrawingState`
5. Server broadcasts `redo` to all clients in room
6. All clients mark the operation as active and redraw

#### Conflict Resolution
- Operations are identified by unique IDs, not by order
- When multiple users undo simultaneously, each operation is handled independently
- The `undone` flag ensures operations can be toggled without affecting others
- Timestamp-based ordering ensures consistent undo/redo behavior

### Limitations
- Undo/redo is based on operation timestamps, not a strict stack
- Simultaneous undos may not follow exact chronological order
- Very rapid operations may cause slight inconsistencies

## Performance Decisions

### 1. Path Optimization

**Decision**: Send individual points during drawing, not complete paths

**Rationale**:
- Reduces latency - users see drawing in real-time
- Allows for smooth, continuous drawing
- Points are lightweight (just x, y coordinates)

**Trade-off**:
- More network messages
- Server must handle high-frequency events

### 2. Canvas Redrawing Strategy

**Decision**: Redraw entire canvas on undo/redo, incremental drawing during active strokes

**Rationale**:
- Undo/redo requires full state consistency
- Incremental drawing during active strokes is more performant
- Canvas operations are fast enough for small to medium drawings

**Trade-off**:
- Large drawings may lag on undo/redo
- Could be optimized with layer caching

### 3. Event Batching

**Decision**: Send each `draw-move` event individually (no batching)

**Rationale**:
- Real-time feel is more important than network efficiency
- Simpler implementation
- Works well for small groups

**Trade-off**:
- Higher network traffic
- Could batch events for better scalability

### 4. State Management

**Decision**: Server maintains full operation history, clients maintain local copy

**Rationale**:
- New users can receive complete canvas state
- Server is source of truth
- Clients can work offline temporarily

**Trade-off**:
- Server memory grows with canvas complexity
- No persistence means state is lost on restart

### 5. Cursor Tracking

**Decision**: Send cursor position on every mousemove event

**Rationale**:
- Smooth cursor tracking for better collaboration
- Low overhead (just x, y coordinates)

**Trade-off**:
- High frequency events
- Could throttle for better performance

## Conflict Resolution

### Simultaneous Drawing

**Problem**: Multiple users draw at the same time in overlapping areas

**Solution**:
- Each operation is independent with unique ID
- Canvas uses `source-over` composite operation (normal drawing)
- Last operation drawn appears on top
- This is expected behavior - users can see each other's work

### Eraser Conflicts

**Problem**: User A draws while User B erases the same area

**Solution**:
- Eraser uses `destination-out` composite operation
- Erases everything underneath, regardless of who drew it
- This is expected behavior - collaborative editing

### Undo Conflicts

**Problem**: User A undoes while User B is still drawing

**Solution**:
- Active operations cannot be undone
- Only completed operations can be undone
- Undo operations are independent and don't block new drawing

### Network Latency

**Problem**: Different users have different network speeds

**Solution**:
- Client-side prediction: local drawing appears immediately
- Server broadcasts to all clients for consistency
- Operations are idempotent - receiving same event twice is safe
- Timestamps ensure correct ordering

## State Synchronization

### Initial State Sync

When a user joins:
1. Server sends complete `canvas-state` with all operations
2. Client loads operations and redraws canvas
3. Client receives user list

### Ongoing Sync

During active drawing:
1. Each drawing event is immediately broadcast
2. Clients apply events as they arrive
3. No explicit sync needed - events are the sync mechanism

### Recovery

If connection is lost:
1. Client shows disconnected status
2. On reconnect, client can request full state (not implemented)
3. Current implementation: user must refresh to rejoin

## Room Management

### Room Structure
```javascript
{
  roomId: string,
  users: Map<socketId, {
    id: string,
    username: string,
    color: string,
    joinedAt: timestamp
  }>
}
```

### User Colors
- Predefined color palette (10 colors)
- Colors assigned based on join order
- Colors cycle if more than 10 users

### Room Lifecycle
1. Room created when first user joins
2. Room persists while users are active
3. Room deleted when last user leaves
4. Drawing state cleared when room is deleted

## Canvas Operations

### Drawing Implementation

**Brush Tool**:
```javascript
ctx.globalCompositeOperation = 'source-over';
ctx.strokeStyle = color;
ctx.lineWidth = lineWidth;
ctx.lineCap = 'round';
ctx.lineJoin = 'round';
```

**Eraser Tool**:
```javascript
ctx.globalCompositeOperation = 'destination-out';
ctx.strokeStyle = 'rgba(0,0,0,1)';
```

### Path Rendering

**During Active Stroke**:
- Draw line segments incrementally
- Each `draw-move` event adds a point and draws a line

**On Redraw**:
- Iterate through all operations
- For each operation, draw all points as connected lines
- Skip undone operations

## Security Considerations

### Current Limitations
- No authentication
- No authorization
- No rate limiting
- No input validation (beyond basic checks)

### Potential Improvements
- Validate coordinates are within canvas bounds
- Limit operation size (max points per operation)
- Rate limit events per user
- Add authentication/authorization
- Sanitize usernames

## Scalability

### Current Design
- Suitable for 10-20 concurrent users per room
- Single server instance
- In-memory state storage

### Scaling Challenges
1. **Memory**: Operation history grows with usage
2. **Network**: High-frequency events don't scale linearly
3. **CPU**: Canvas redrawing is CPU-intensive

### Potential Improvements
1. **Horizontal Scaling**: Use Redis for shared state
2. **Event Batching**: Batch draw-move events
3. **Layer Caching**: Cache canvas layers for faster redraw
4. **Operation Cleanup**: Remove old operations periodically
5. **CDN**: Serve static files via CDN

## Testing Strategy

### Manual Testing
- Multiple browser windows
- Different devices
- Network throttling
- Rapid drawing
- Simultaneous operations

### Automated Testing (Not Implemented)
- Unit tests for drawing logic
- Integration tests for WebSocket communication
- Load testing for concurrent users

## Future Enhancements

1. **Persistence**: Save canvas state to database
2. **Image Export**: Download canvas as PNG/JPG
3. **More Tools**: Shapes, text, images
4. **Layers**: Multiple drawing layers
5. **History**: View canvas history over time
6. **Permissions**: Room owners, moderators
7. **Mobile Optimization**: Better touch handling
8. **Offline Support**: Queue operations when offline

