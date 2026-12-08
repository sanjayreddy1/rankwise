export interface WebRtcSignalMessage {
  id: string;
  type: "join" | "offer" | "answer" | "candidate" | "leave" | "ping";
  senderId: string;
  senderName: string;
  targetId?: string; // If undefined, broadcast to all other peers in room
  data?: unknown;
  timestamp: number;
}

export interface RoomPeer {
  id: string;
  name: string;
  lastSeen: number;
}

interface RoomState {
  peers: Map<string, RoomPeer>;
  messages: WebRtcSignalMessage[];
  delivered: Map<string, Set<string>>; // peerId -> Set of delivered message IDs
}

const rooms = new Map<string, RoomState>();

function getOrCreateRoom(code: string): RoomState {
  const norm = code.toUpperCase();
  let room = rooms.get(norm);
  if (!room) {
    room = {
      peers: new Map(),
      messages: [],
      delivered: new Map(),
    };
    rooms.set(norm, room);
  }
  return room;
}

/**
 * Clean up peers inactive for > 20 seconds and messages older than 60 seconds.
 */
function cleanupRoom(room: RoomState): void {
  const now = Date.now();
  for (const [peerId, peer] of room.peers.entries()) {
    if (now - peer.lastSeen > 20_000) {
      room.peers.delete(peerId);
      room.delivered.delete(peerId);
    }
  }
  room.messages = room.messages.filter((m) => now - m.timestamp < 60_000);
}

export function registerPeer(code: string, peerId: string, name: string): void {
  const room = getOrCreateRoom(code);
  room.peers.set(peerId, { id: peerId, name, lastSeen: Date.now() });
  if (!room.delivered.has(peerId)) {
    room.delivered.set(peerId, new Set());
  }
  cleanupRoom(room);
}

export function postSignal(
  code: string,
  msg: Omit<WebRtcSignalMessage, "id" | "timestamp">,
): WebRtcSignalMessage {
  const room = getOrCreateRoom(code);
  const fullMsg: WebRtcSignalMessage = {
    ...msg,
    id: `sig_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    timestamp: Date.now(),
  };

  room.messages.push(fullMsg);
  // Mark as delivered to sender
  const senderDelivered = room.delivered.get(msg.senderId);
  if (senderDelivered) {
    senderDelivered.add(fullMsg.id);
  }

  // Update sender last seen
  const peer = room.peers.get(msg.senderId);
  if (peer) {
    peer.lastSeen = Date.now();
  } else {
    registerPeer(code, msg.senderId, msg.senderName);
  }

  cleanupRoom(room);
  return fullMsg;
}

export function pollSignals(
  code: string,
  peerId: string,
): { signals: WebRtcSignalMessage[]; activePeers: RoomPeer[] } {
  const room = getOrCreateRoom(code);
  const now = Date.now();

  const peer = room.peers.get(peerId);
  if (peer) {
    peer.lastSeen = now;
  }

  let deliveredSet = room.delivered.get(peerId);
  if (!deliveredSet) {
    deliveredSet = new Set();
    room.delivered.set(peerId, deliveredSet);
  }

  // Find messages meant for this peer or broadcast, not yet delivered
  const pending = room.messages.filter((m) => {
    if (m.senderId === peerId) return false;
    if (m.targetId && m.targetId !== peerId) return false;
    if (deliveredSet!.has(m.id)) return false;
    return true;
  });

  for (const m of pending) {
    deliveredSet.add(m.id);
  }

  cleanupRoom(room);

  return {
    signals: pending,
    activePeers: Array.from(room.peers.values()),
  };
}

export function leaveRoom(code: string, peerId: string): void {
  const norm = code.toUpperCase();
  const room = rooms.get(norm);
  if (!room) return;

  room.peers.delete(peerId);
  room.delivered.delete(peerId);

  postSignal(code, {
    type: "leave",
    senderId: peerId,
    senderName: "Participant",
  });
}
