#!/usr/bin/env python3
"""Bake Vietnamese seed dialogue to the R2 paths used by StaticR2VoiceProvider."""

import argparse
import json
import re
import shlex
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
KEY = re.compile(r"voices/vi/[a-z0-9-]+/[a-z0-9-]+\.opus")


def load_lines():
    result = subprocess.run(
        ["pnpm", "exec", "tsx", "scripts/export-voice-lines.ts"],
        cwd=ROOT, capture_output=True, text=True, check=True,
    )
    lines = json.loads(result.stdout)
    keys = [line["key"] for line in lines]
    if len(keys) != len(set(keys)) or any(not KEY.fullmatch(key) for key in keys):
        raise ValueError("Seed manifest contains an invalid or duplicate R2 key.")
    return lines


def bake(tts, lines, output, overwrite):
    for line in lines:
        target = output / line["key"]
        if target.exists() and not overwrite:
            continue
        target.parent.mkdir(parents=True, exist_ok=True)
        with TemporaryDirectory(dir=target.parent) as tmp:
            wav = Path(tmp) / "source.wav"
            opus = Path(tmp) / "voice.opus"
            tts.save_audio(tts.synthesize(line["text"], voice=line["voice"]), str(wav))
            subprocess.run([
                "ffmpeg", "-nostdin", "-v", "error", "-i", str(wav), "-ac", "1",
                "-c:a", "libopus", "-application", "voip", "-b:a", "32k", str(opus),
            ], check=True)
            opus.replace(target)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", default="zeroweight-ai/ZeroTTS", help="Model ID or local model folder.")
    parser.add_argument("--output", type=Path, default=ROOT / "baked-voices")
    parser.add_argument("--manifest", action="store_true", help="Print the seed manifest without running ZeroTTS.")
    parser.add_argument("--limit", type=int, help="Bake only the first N lines for a local check.")
    parser.add_argument("--overwrite", action="store_true")
    parser.add_argument("--bucket", default="workplace-sparring-media", help="Bucket for printed upload commands.")
    args = parser.parse_args()
    if args.limit is not None and args.limit < 1:
        parser.error("--limit must be positive")
    lines = load_lines()[:args.limit]
    if args.manifest:
        print(json.dumps(lines, ensure_ascii=False, indent=2))
        return

    from zerotts import ZeroTTS

    bake(ZeroTTS.from_pretrained(args.model), lines, args.output, args.overwrite)
    for line in lines:
        print(shlex.join([
            "pnpm", "exec", "wrangler", "r2", "object", "put", "--remote",
            f'{args.bucket}/{line["key"]}', "--file", str(args.output / line["key"]),
            "--content-type", "audio/ogg",
        ]))


if __name__ == "__main__":
    main()
