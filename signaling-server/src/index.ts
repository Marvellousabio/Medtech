import WebSocket from 'ws';
import { v4 as uuidv4 } from 'uuid';

interface Room {
  id: string;
  participants: Map<string, WebSocket>;
}

const rooms = new Map<string, Room>();
const wss = new WebSocket.Server({ port: 8080 });

console.log('WebRTC Signaling Server running on port 8080');

wss.on('connection', (ws: WebSocket) => {
  console.log('New client connected');

  ws.on('message', (message: Buffer) => {
    try {
      const data = JSON.parse(message.toString());

      switch (data.type) {
        case 'join-room':
          handleJoinRoom(ws, data);
          break;
        case 'offer':
        case 'answer':
        case 'ice-candidate':
          handleSignalingMessage(ws, data);
          break;
        default:
          console.log('Unknown message type:', data.type);
      }
    } catch (error) {
      console.error('Error parsing message:', error);
    }
  });

  ws.on('close', () => {
    console.log('Client disconnected');
    // Clean up rooms when participants leave
    for (const [roomId, room] of rooms) {
      for (const [participantId, participantWs] of room.participants) {
        if (participantWs === ws) {
          room.participants.delete(participantId);
          // Notify other participants
          room.participants.forEach((otherWs) => {
            if (otherWs !== ws && otherWs.readyState === WebSocket.OPEN) {
              otherWs.send(JSON.stringify({
                type: 'participant-left',
                participantId
              }));
            }
          });
          break;
        }
      }
      // Remove empty rooms
      if (room.participants.size === 0) {
        rooms.delete(roomId);
      }
    }
  });
});

function handleJoinRoom(ws: WebSocket, data: any) {
  const { roomId, userId } = data;

  if (!rooms.has(roomId)) {
    rooms.set(roomId, {
      id: roomId,
      participants: new Map()
    });
  }

  const room = rooms.get(roomId)!;
  room.participants.set(userId, ws);

  // Notify existing participants
  room.participants.forEach((participantWs, participantId) => {
    if (participantId !== userId && participantWs.readyState === WebSocket.OPEN) {
      participantWs.send(JSON.stringify({
        type: 'participant-joined',
        participantId: userId
      }));
    }
  });

  // Send room info to the new participant
  ws.send(JSON.stringify({
    type: 'room-joined',
    roomId,
    participants: Array.from(room.participants.keys()).filter(id => id !== userId)
  }));

  console.log(`User ${userId} joined room ${roomId}`);
}

function handleSignalingMessage(ws: WebSocket, data: any) {
  const { roomId, targetId, ...messageData } = data;

  const room = rooms.get(roomId);
  if (!room) {
    console.error(`Room ${roomId} not found`);
    return;
  }

  const targetWs = room.participants.get(targetId);
  if (!targetWs || targetWs.readyState !== WebSocket.OPEN) {
    console.error(`Target participant ${targetId} not found or not connected`);
    return;
  }

  // Forward the signaling message
  targetWs.send(JSON.stringify({
    type: data.type,
    from: data.from,
    ...messageData
  }));

  console.log(`Forwarded ${data.type} from ${data.from} to ${targetId} in room ${roomId}`);
}