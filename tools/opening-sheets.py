"""Matched opening views. python tools/opening-sheets.py openA2 openB [--out open-review]"""
import argparse
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path("shots/benchmark")
MODES = {"baths": "Full-scale replay", "full": "Full-scale campaign",
         "compactReplay": "Compact replay", "compact": "Compact campaign"}


def load(name):
    if not name.replace("-", "").replace("_", "").isalnum():
        raise ValueError("Use a capture label")
    return json.loads((ROOT / name / "stats.json").read_text())


def match(view):
    settings = view["config"]
    return ([settings[k] for k in ("buffer", "quality", "scale", "pixelRatio", "capture")],
            [(f["position"], f["rotation"], f["fov"]) for f in view["frames"]])


def sheet(out, captures, modes, name, region=None, parity=False):
    # Native crops have the same bounds in each row and column. Never
    # substitute a different mode when the baseline lacks a particular view.
    width, height = captures[0][1]["views"]["baths"]["config"]["buffer"]
    if region:
        left, top, right, bottom = region
        if right > width or bottom > height:
            raise ValueError("Crop exceeds render size")
        w, h = right - left, bottom - top
    else:
        w, h = 1120, round(height * 1120 / width)
    result = Image.new("RGB", (18 + (w + 18) * len(captures), 18 + (h + 64) * len(modes)), "#10171f")
    draw = ImageDraw.Draw(result)
    font = ImageFont.truetype("segoeuib.ttf", 25)
    for col, (label, record) in enumerate(captures):
        build = record["version"].split()[0]
        if parity:
            prefix = "Replay" if col == 0 else "Campaign"
        else:
            prefix = ("Before", "After")[col] if len(captures) == 2 else "Current"
        x = 18 + (w + 18) * col
        for row, mode in enumerate(modes):
            y = 18 + (h + 64) * row
            if parity:
                mode = mode[col]
            descriptor = MODES[mode]
            if mode == "baths" and not record["views"][mode]["config"].get("city"):
                descriptor = "Standalone Baths"
            draw.text((x, y), descriptor, font=font, fill="#f3f2ee")
            draw.text((x+w, y), f"{prefix}   /   {build}", anchor="ra", font=font,
                      fill="#9fe8c5" if prefix != "Before" else "#cad3dd")
            with Image.open(ROOT / label / f"{mode}-{name}.png") as src:
                frame = src.crop(region) if region else src.resize((w, h), Image.Resampling.LANCZOS)
                result.paste(frame, (x, y + 46))
    result.save(out, quality=97, subsampling=0)
    print(out)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("before")
    parser.add_argument("after")
    parser.add_argument("--out")
    args = parser.parse_args()
    pair = [(n, load(n)) for n in (args.before, args.after)]
    reference = match(pair[0][1]["views"]["baths"])
    for label, record in pair:
        for mode, view in record["views"].items():
            if match(view) != reference:
                raise ValueError(f"Camera or settings mismatch for {label} {mode}")
    shared = [m for m in MODES if all(m in record["views"] for _, record in pair)]
    current = [m for m in MODES if m in pair[1][1]["views"]]
    out = ROOT / (args.out or f"{args.before}-vs-{args.after}")
    out.mkdir()
    sheet(out / "opening.jpg", pair, shared, "clean")
    sheet(out / "walk.jpg", pair, shared, "walk")
    sheet(out / "layouts.jpg", pair[1:], current, "clean")
    modes = [(a, b) for a, b in [("baths", "full"), ("compactReplay", "compact")]
             if a in current and b in current and pair[1][1]["views"][a]["config"].get("replay") == "baths"]
    if modes:
        sheet(out / "replay-campaign.jpg", [pair[1]] * 2, modes, "clean", parity=True)
        sheet(out / "replay-campaign-hud.jpg", [pair[1]] * 2, modes, "hud", parity=True)
    if reference[0][0] == [2560, 1600]:
        if modes:
            sheet(out / "replay-campaign-river.jpg", [pair[1]] * 2, modes, "clean", (810, 586, 1780, 968), parity=True)
        sheet(out / "river.jpg", pair, shared, "clean", (810, 586, 1780, 968))
        sheet(out / "ridge.jpg", pair, shared, "clean", (1570, 418, 2550, 840))


if __name__ == "__main__":
    main()
