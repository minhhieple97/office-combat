import { getContainer } from "@/application/container";
import { voiceMediaKeySchema } from "@/application/dtos/voice.dto";
import { handle, parse, problem } from "@/app/api/v1/_lib/response";

function byteRange(header: string | null, size: number) {
  const range = header?.match(/^bytes=(\d*)-(\d*)$/);
  if (!range || (!range[1] && !range[2])) return;
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = !range[1] || !range[2] ? size - 1 : Math.min(Number(range[2]), size - 1);
  return { start, end, satisfiable: start <= end && (Boolean(range[1]) || Number(range[2]) > 0) };
}

export function GET(request: Request) {
  return handle(async () => {
    const key = parse(voiceMediaKeySchema, new URL(request.url).searchParams.get("key"));
    const { storage } = await getContainer();
    const object = await storage.read(key);
    if (!object) return problem(404, "AUDIO_NOT_FOUND", "Audio file not found.");
    const mimeType = /\.(?:opus|ogg)$/.test(key) ? "audio/ogg" : key.endsWith(".mp3") ? "audio/mpeg" : "audio/wav";
    const size = object.bytes.byteLength;
    const headers = {
      "Content-Type": mimeType,
      "Content-Length": String(size),
      "Cache-Control": key.startsWith("voices/generated/") ? "private, no-store" : "public, max-age=86400",
      "Cross-Origin-Resource-Policy": "same-origin",
      "X-Content-Type-Options": "nosniff",
      "Accept-Ranges": "bytes",
    };
    const range = byteRange(request.headers.has("if-range") ? null : request.headers.get("range"), size);
    if (!range) return new Response(object.bytes, { headers });
    if (!range.satisfiable) return problem(416, "INVALID_RANGE", "The requested byte range is outside the audio file.",
      { "Content-Range": `bytes */${size}`, "Cache-Control": "no-store" });
    const { start, end } = range;
    return new Response(object.bytes.slice(start, end + 1), { status: 206, headers: {
      ...headers,
      "Content-Range": `bytes ${start}-${end}/${size}`,
      "Content-Length": String(end - start + 1),
    } });
  });
}
