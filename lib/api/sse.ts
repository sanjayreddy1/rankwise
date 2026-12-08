/** Minimal Server-Sent Events helpers (rules.md: stream LLM responses to the UI). */
export function encodeSSE(payload: unknown): Uint8Array {
  return new TextEncoder().encode(`data: ${JSON.stringify(payload)}\n\n`);
}

export interface SSEController {
  enqueue: (payload: unknown) => void;
}

export function sseResponse(
  start: (controller: SSEController) => Promise<void>,
): Response {
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const sse: SSEController = {
        enqueue: (payload) => {
          try {
            controller.enqueue(encodeSSE(payload));
          } catch {
            // Client disconnected: ignore.
          }
        },
      };
      try {
        await start(sse);
        try {
          controller.close();
        } catch {
          // Ignore close errors.
        }
      } catch {
        try {
          controller.close();
        } catch {
          // Ignore close errors.
        }
      }
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "X-Accel-Buffering": "no",
    },
  });
}

/** Client-side SSE parse: yields parsed `data:` payloads. */
export async function* parseSSEMessages(
  response: Response,
): AsyncGenerator<unknown> {
  const reader = response.body?.getReader();
  if (!reader) return;
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const blocks = buffer.split("\n\n");
    buffer = blocks.pop() ?? "";
    for (const block of blocks) {
      for (const line of block.split("\n")) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) continue;
        const payload = trimmed.slice(5).trim();
        if (payload.length === 0) continue;
        try {
          yield JSON.parse(payload);
        } catch {
          // Ignore malformed events.
        }
      }
    }
  }
}
