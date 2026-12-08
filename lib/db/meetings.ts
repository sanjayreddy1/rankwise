import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/db/prisma";

export interface MeetingRecord {
  id: string;
  title: string;
  code: string;
  hostId: string;
  hostName?: string;
  hostEmail?: string;
  status: string;
  invitees: Array<{ email: string; invitedAt: string }>;
  createdAt: Date;
  updatedAt: Date;
}

// In-memory fallback map if Postgres database is in mock/offline test mode
const inMemoryMeetings = new Map<string, MeetingRecord>();

export function generateMeetingCode(): string {
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let code = "RW-";
  const bytes = randomBytes(4);
  for (let i = 0; i < 4; i++) {
    code += chars[bytes[i]! % chars.length];
  }
  code += "-";
  const bytes2 = randomBytes(2);
  for (let i = 0; i < 2; i++) {
    code += chars[bytes2[i]! % chars.length];
  }
  return code;
}

export async function createMeetingRecord(input: {
  title: string;
  hostId: string;
  invitees: string[];
  hostName?: string;
  hostEmail?: string;
}): Promise<MeetingRecord> {
  const code = generateMeetingCode();
  const inviteeObjects = input.invitees.map((email) => ({
    email: email.trim().toLowerCase(),
    invitedAt: new Date().toISOString(),
  }));

  try {
    const row = await prisma.meeting.create({
      data: {
        title: input.title,
        code,
        hostId: input.hostId,
        status: "active",
        invitees: inviteeObjects,
      },
    });

    const record: MeetingRecord = {
      id: row.id,
      title: row.title,
      code: row.code,
      hostId: row.hostId,
      hostName: input.hostName,
      hostEmail: input.hostEmail,
      status: row.status,
      invitees: inviteeObjects,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
    inMemoryMeetings.set(code, record);
    return record;
  } catch {
    // Graceful offline fallback
    const fallbackRecord: MeetingRecord = {
      id: `meet_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title: input.title,
      code,
      hostId: input.hostId,
      hostName: input.hostName,
      hostEmail: input.hostEmail,
      status: "active",
      invitees: inviteeObjects,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    inMemoryMeetings.set(code, fallbackRecord);
    return fallbackRecord;
  }
}

export async function findMeetingByCode(code: string): Promise<MeetingRecord | null> {
  const cleanCode = code.trim().toUpperCase();

  try {
    const row = await prisma.meeting.findUnique({
      where: { code: cleanCode },
      include: {
        host: {
          select: { name: true, email: true },
        },
      },
    });

    if (row) {
      return {
        id: row.id,
        title: row.title,
        code: row.code,
        hostId: row.hostId,
        hostName: row.host?.name,
        hostEmail: row.host?.email,
        status: row.status,
        invitees: Array.isArray(row.invitees)
          ? (row.invitees as Array<{ email: string; invitedAt: string }>)
          : [],
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      };
    }
  } catch {
    // Database check failed, consult in-memory store
  }

  return inMemoryMeetings.get(cleanCode) ?? null;
}

export async function listHostMeetings(hostId: string): Promise<MeetingRecord[]> {
  try {
    const rows = await prisma.meeting.findMany({
      where: { hostId },
      orderBy: { createdAt: "desc" },
    });

    if (rows.length > 0) {
      return rows.map((r) => ({
        id: r.id,
        title: r.title,
        code: r.code,
        hostId: r.hostId,
        status: r.status,
        invitees: Array.isArray(r.invitees)
          ? (r.invitees as Array<{ email: string; invitedAt: string }>)
          : [],
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      }));
    }
  } catch {
    // Database query fallback
  }

  const list: MeetingRecord[] = [];
  for (const m of inMemoryMeetings.values()) {
    if (m.hostId === hostId) list.push(m);
  }
  return list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}
