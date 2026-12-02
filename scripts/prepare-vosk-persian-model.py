#!/usr/bin/env python3
"""Download the official small Persian Vosk model and package it for vosk-browser."""

from __future__ import annotations

import os
import subprocess
import tarfile
import tempfile
import zipfile
from pathlib import Path


MODEL_URL = "https://alphacephei.com/vosk/models/vosk-model-small-fa-0.42.zip"
OUTPUT_DIR = Path(__file__).resolve().parents[1] / "dist" / "voice-test-assets"
ARCHIVE_NAME = "vosk-model-small-fa-0.42.tar.gz"
MODEL_DIR_NAME = "vosk-model-small-fa-0.42"
CHUNK_SIZE = 28_000_000  # Keep each Git-hosted file below the Sites 32 MiB object limit.


def download_archive(destination: Path) -> None:
    subprocess.run(["curl", "--fail", "--location", "--silent", "--show-error", "--output", str(destination), MODEL_URL], check=True)


def main() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="vosk-fa-") as temporary_directory:
        temporary = Path(temporary_directory)
        source_zip = temporary / "model.zip"
        extracted = temporary / "extracted"
        extracted.mkdir()
        print(f"Downloading {MODEL_URL}")
        download_archive(source_zip)
        with zipfile.ZipFile(source_zip) as archive:
            archive.extractall(extracted)

        model_dir = extracted / MODEL_DIR_NAME
        if not (model_dir / "am" / "final.mdl").is_file():
            raise RuntimeError(f"Expected Vosk model files under {model_dir}")

        temporary_tar = temporary / ARCHIVE_NAME
        with tarfile.open(temporary_tar, "w:gz") as archive:
            archive.add(model_dir, arcname="model")

        part_paths = []
        with temporary_tar.open("rb") as source:
            index = 0
            while chunk := source.read(CHUNK_SIZE):
                part_path = OUTPUT_DIR / f"{ARCHIVE_NAME}.part-{index:02d}"
                temporary_part = temporary / part_path.name
                temporary_part.write_bytes(chunk)
                os.replace(temporary_part, part_path)
                part_paths.append(part_path)
                index += 1

        for stale_part in OUTPUT_DIR.glob(f"{ARCHIVE_NAME}.part-*"):
            if stale_part not in part_paths:
                stale_part.unlink()
        (OUTPUT_DIR / ARCHIVE_NAME).unlink(missing_ok=True)

    total_size = sum(part.stat().st_size for part in part_paths)
    print(f"Created {len(part_paths)} model chunks ({total_size / (1024 * 1024):.1f} MiB total)")


if __name__ == "__main__":
    main()
