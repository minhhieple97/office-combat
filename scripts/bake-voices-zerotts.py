#!/usr/bin/env python3
"""Bake Vietnamese seed dialogue to the R2 paths used by StaticR2VoiceProvider."""

import argparse
import json
import re
import shlex
import subprocess
import sys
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
        target.parent.mkdir(parents=True, exist_ok=True)
        with TemporaryDirectory(dir=target.parent) as tmp:
            wav = Path(tmp) / "source.wav"
            opus = Path(tmp) / "voice.opus"
            tts.save_audio(tts.synthesize(line["text"], voice=line["voice"]), str(wav))
            subprocess.run([
                "ffmpeg", "-nostdin", "-v", "error", "-i", str(wav), "-ac", "1",
                "-c:a", "libopus", "-application", "voip", "-b:a", "32k", str(opus),
            ], check=True)
            if overwrite:
                opus.replace(target)
            else:
                try:
                    target.hardlink_to(opus)
                except FileExistsError:
                    continue
        yield line["key"], target


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", default="zeroweight-ai/ZeroTTS", help="Model ID or local model folder.")
    parser.add_argument("--output", type=Path, default=ROOT / "baked-voices")
    parser.add_argument("--scenario", action="append", metavar="SLUG", help="Limit to this scenario. Repeat to select more.")
    parser.add_argument("--manifest", action="store_true", help="Print the seed manifest without running ZeroTTS.")
    parser.add_argument("--limit", type=int, help="Limit baking to the first N pending lines.")
    parser.add_argument("--overwrite", action="store_true", help="Bake existing clips again.")
    parser.add_argument("--bucket", default="workplace-sparring-media", help="Bucket for printed upload commands.")
    args = parser.parse_args()
    if args.limit is not None and args.limit < 1:
        parser.error("--limit must be positive")
    lines = load_lines()
    if args.scenario:
        known = {line["key"].split("/")[2] for line in lines}
        unknown = set(args.scenario) - known
        if unknown:
            parser.error(f"Unknown scenarios: {', '.join(sorted(unknown))}")
        lines = [line for line in lines if line["key"].split("/")[2] in args.scenario]
    if args.manifest:
        print(json.dumps(lines[:args.limit], ensure_ascii=False, indent=2))
        return

    pending = [line for line in lines if args.overwrite or not (args.output / line["key"]).exists()]
    if not pending:
        print("All seed clips already exist.", file=sys.stderr)
        return

    from zerotts import ZeroTTS

    for key, target in bake(ZeroTTS.from_pretrained(args.model), pending[:args.limit], args.output, args.overwrite):
        print(shlex.join([
            "pnpm", "exec", "wrangler", "r2", "object", "put", "--remote",
            f"{args.bucket}/{key}", "--file", str(target),
            "--content-type", "audio/ogg",
        ]), flush=True)


if __name__ == "__main__":
    main()
