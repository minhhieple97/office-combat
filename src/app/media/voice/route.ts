import { getContainer } from "@/application/container";
import { voiceMediaKeySchema } from "@/application/dtos/voice.dto";
import { handle, parse, problem } from "@/app/api/v1/_lib/response";

export function GET(request: Request) {
  return handle(async () => {
    const key = parse(voiceMediaKeySchema, new URL(request.url).searchParams.get("key"));
    const { storage } = await getContainer();
    const object = await storage.read(key);
    if (!object) return problem(404, "AUDIO_NOT_FOUND", "Audio file not found.");
    const mimeType = /\.(?:opus|ogg)$/.test(key) ? "audio/ogg" : key.endsWith(".mp3") ? "audio/mpeg" : "audio/wav";
    return new Response(object.bytes, {
      headers: {
        "Content-Type": mimeType,
        "Content-Length": String(object.bytes.byteLength),
        "Cache-Control": "public, max-age=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  });
}
