"""Compare two Warm Water capture sets. See docs/visual-loop.md."""
import argparse
import json
import math
from functools import lru_cache
from pathlib import Path
import re
from statistics import median
import subprocess
import sys
import uuid

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
REPORTS = ROOT / 'shots/review'
SETUP = ('quality', 'resolution', 'renderScale', 'samples')
CAMERA = ('position', 'rotation', 'fov', 'hud', 'adapter')
WALK = ('x', 'y', 'z', 'yaw', 'dy')
# Require both an absolute and a relative increase.
LIMITS = {'calls': (20, .05), 'triangles': (20000, .05),
          'gpu_ms': (1, .25), 'submit_ms': (1, .3), 'dedicated_MiB': (128, .08)}


def label(text):
    if not re.fullmatch('[a-zA-Z0-9][a-zA-Z0-9_-]*', text):
        raise ValueError(f'Invalid capture label {text!r}')
    return text


def require(ok, message):
    if not ok:
        raise ValueError(message)


def source(root, kind, name):
    return root / 'shots' / ('visual' if kind == 'fixed' else 'walk') / label(name)


def load(root, kind, name):
    path = source(root, kind, name)
    fixed = kind == 'fixed'
    meta = json.loads((path / 'stats.json' if fixed else path.with_suffix('.json')).read_text('utf8'))
    require(not meta.get('errors'), f'{name} game errors {meta.get("errors")}')
    rows = {}
    for i, row in enumerate(meta['scenes' if fixed else 'views']):
        key = label(row['name']) if fixed else str(i)
        require(key not in rows and (fixed or row['n'] == i), f'{name} duplicate or out of order {key}')
        for k in CAMERA if fixed else WALK:
            require(k in row, f'{name} {key} missing {k}. Capture a fresh baseline.')
        calls = row['calls' if fixed else 'draws']
        tris = row['triangles' if fixed else 'tris']
        require(calls > 1 and tris > 1, f'{name} {key} invalid counters, recapture with current probe')
        rows[key] = row
    require(rows, f'{name} empty')
    if not fixed and 'timing' in meta:
        timing = meta['timing']
        selected = timing['views']
        require(timing['method'] == 'walk-render-v1' and timing['samples'] == 24 and
                timing['resolution'] == [1280, 720] and timing['quality'] == 'ultra' and
                timing['renderScale'] == 1 and timing['fov'] == 75 and timing['adapter'] and
                selected and selected == sorted(set(selected)), f'{name} invalid timing configuration')
        require(selected == [r['n'] for r in rows.values() if 'submitMs' in r or 'gpuBatchMsPerFrame' in r],
                f'{name} incomplete timing set')
        for n in selected:
            row = rows[str(n)]
            gpu, cpu = row['gpuBatchMsPerFrame'], row['submitMs']
            require(all(math.isfinite(t) and t > 0 for t in (gpu, cpu['median'], cpu['p95'])) and
                    cpu['median'] <= cpu['p95'], f'{name} view {n} invalid timing')

    if fixed:
        expected = {'patrol', 'street', 'garden', 'neighbour', 'vista'}
        if meta.get('details'):
            expected.update(('portrait', 'window'))
        require(expected <= rows.keys(), f'{name} incomplete, missing {expected - rows.keys()}')
    return path, meta, rows


def match(kind, runs):
    _, base, first = runs[0]
    for path, meta, rows in runs[1:]:
        if kind == 'walk':
            require(base.get('timing') == meta.get('timing'), f'{path.name} mismatched renderer or timing views')
        if kind == 'walk' and 'hour' in base and 'hour' in meta:
            require(base['hour'] == meta['hour'], f'{path.name} mismatched walk hour')
        if kind == 'fixed':
            for k in SETUP:
                require(base[k] == meta[k], f'{path.name} mismatched {k}')
        require(first.keys() == rows.keys(), f'{path.name} changed scene set {first.keys() ^ rows.keys()}')
        for key in first:
            for k in CAMERA if kind == 'fixed' else WALK:
                require(first[key][k] == rows[key][k],
                        f'{path.name} {key} mismatched {k}: {first[key][k]} vs {rows[key][k]}')


@lru_cache(maxsize=3)
def walk_sheet(file):
    with Image.open(file) as im:
        require(im.size == (2000, 1128), f'{file} unexpected walk sheet dimensions')
        return im.convert('RGB')


def frame(run, key):
    path, meta, _ = run
    if 'scenes' in meta:
        with Image.open(path / f'{key}.png') as im:
            require(list(im.size) == meta['resolution'], f'{path.name} {key} wrong PNG dimensions')
            return im.convert('RGB')
    sheet, cell = divmod(int(key), 12)
    x, y = (cell % 4) * 500, (cell // 4) * 376
    # Exclude the route distance label. Its value can change between runs.
    return walk_sheet(f'{path}-{sheet+1}.jpg').crop((x, y + 24, x + 500, y + 376))


def pixels(first, second):
    a, b = [np.array(im.resize((384, 216), Image.Resampling.BOX), dtype=np.int16)
            for im in (first, second)]
    diff = np.abs(a-b).max(axis=2)
    # Report the centre of the most changed patch as fractions of frame size.
    tiles = diff.reshape(9, 24, 16, 24).mean(axis=(1, 3))
    y, x = np.unravel_index(tiles.argmax(), tiles.shape)
    def stats(rgb):
        luma = rgb @ np.array([.2126, .7152, .0722], dtype=np.float32)
        contrast = np.percentile(luma, 95) - np.percentile(luma, 5)
        edges = sum(np.abs(np.diff(luma, axis=i)).mean() for i in (0, 1))
        return float(luma.mean()), float(contrast), float(edges)
    old, new = stats(a), stats(b)
    alerts = []
    if min(old[1], new[1]) < 12:
        alerts.append('flat frame, check capture and exposure')
    if abs(new[0] - old[0]) > 16:
        alerts.append('brightness shift, check lighting and weather')
    if new[2] < .72 * old[2]:
        alerts.append('lost edges, check LOD and texture loading')
    return dict(changed_pct=round(float((diff > 20).mean()*100), 2),
                focus_pct=[round((int(x)+.5)*100/16), round((int(y)+.5)*100/9)] if tiles.max()>2 else None,
                alerts=alerts)


def metrics(row):
    return {'calls': row.get('calls', row.get('draws')),
            'triangles': row.get('triangles', row.get('tris')),
            'submit_ms': row.get('submitMs', {}).get('median'),
            'gpu_ms': row.get('gpuBatchMsPerFrame'),
            'dedicated_MiB': row.get('processMiB', {}).get('dedicated')}


def assess(samples):
    result, alerts = {}, []
    for metric, (absolute, ratio) in LIMITS.items():
        old, *new = (metrics(row)[metric] for row in samples)
        if old is None or None in new:
            continue
        value = median(new)
        result[metric] = [old, value]
        if value-old > max(absolute, old*ratio):
            alerts.append(f'{metric} +{(value-old)/max(1,old):.1%}')
    return result, alerts


def compare(kind, runs):
    match(kind, runs)
    rows = []
    for key, raw in runs[0][2].items():
        scores, alerts = assess([r[2][key] for r in runs])
        base = frame(runs[0], key)
        visual = pixels(base, frame(runs[1], key))
        if len(runs) > 2:
            variations = [pixels(frame(runs[1], key), frame(r, key)) for r in runs[2:]]
            jitter = max(v['changed_pct'] for v in variations)
            if jitter > 8:
                alerts.append(f'repeat changed {jitter:g}%, check actors or capture timing')
            if any(v['alerts'] for v in variations):
                alerts.append('unstable repeat, inspect exposure and texture loading')
        rows.append(dict(key=key, camera={k: raw[k] for k in (WALK if kind=='walk' else CAMERA[:-1])},
                         metrics=scores, **visual))
        rows[-1]['alerts'].extend(alerts)
    return sorted(rows, key=lambda r: (bool(r['alerts']), r['changed_pct']), reverse=True)


def sheet(runs, rows, out):
    width, height = (512, 288) if 'scenes' in runs[0][1] else (400, 282)
    pitch = height + 36
    page = Image.new('RGB', (width*2+24, pitch*len(rows)+32), '#12191c')
    draw = ImageDraw.Draw(page)
    for side, (path, _, _) in enumerate(runs[:2]):
        x = 8 + (width+8)*side
        draw.text((x, 7), ('BASE    ' if not side else 'CANDIDATE    ')+path.name,
                  fill='#ffeece', font_size=15)
        for i, row in enumerate(rows):
            y = 33 + i*pitch
            view = frame(runs[side], row['key']).resize((width,height), Image.Resampling.LANCZOS)
            page.paste(view, (x,y))
            msg = (f"{row['key']}    {row['changed_pct']}% changed" if not side
                   else ('  /  '.join(row['alerts']) or 'Review at full size'))
            draw.text((x,y+height+5), msg[:52], fill='#ffae79' if row['alerts'] else '#c9dcd5', font_size=14)
    page.save(out, quality=86, optimize=True)


def write_report(kind, runs, rows):
    a, b = [r[0].name for r in runs[:2]]
    folder = REPORTS / f'{kind}-{a}-to-{b}'
    folder.mkdir(parents=True, exist_ok=True)
    pages = []
    for i in range(0, len(rows), 6):
        name = f'pairs-{i//6+1:02}.jpg'
        sheet(runs, rows[i:i+6], folder/name)
        pages.append(name)
    count = sum(bool(row['alerts']) for row in rows)
    data = dict(mode=kind, baseline=a, candidate=b, repeats=len(runs)-1,
                review_count=count, sheets=pages, comparisons=rows)
    lines = [f'# {a} → {b}', '',
             f'{count} of {len(rows)} matched views flagged. {len(runs)-1} candidate capture(s).',
             'Images use the first candidate. Counters use the median of all candidates.', '',
             ' · '.join(f'[Sheet {i+1}]({page})' for i,page in enumerate(pages)), '']
    for path, meta, _ in runs[:2]:
        rev = meta.get('revision', 'revision unavailable')
        if meta.get('modified'):
            rev += ' + local edits'
        hour = f" at {meta['hour']:g}h" if 'hour' in meta else ''
        lines.append(f"- {path.name} — {rev}{hour}")
    if kind == 'walk' and 'timing' in runs[0][1]:
        timing = runs[0][1]['timing']
        lines += ['', f"Timed walk · {timing['quality']} · 1280 × 720 · {timing['samples']} samples · {timing['adapter']}"]
        data['timing'] = timing
    if kind == 'walk':
        lines += ['', 'Walk poses are rounded. Confirm the same hour and quality manually for older runs.']
    lines += ['', 'Focus gives x and y percentages from the upper left. Changes can be intentional.',
              'Check the original frames before attributing a difference to detail or a performance cost.',
              '', '| View | Changed | Focus | Calls | Triangles | GPU ms | CPU submit ms | Dedicated MiB | Check |',
              '|---|---:|---|---|---|---|---|---|---|']
    for row in rows:
        def pair(k):
            return ' → '.join(f'{n:,}' for n in row['metrics'].get(k, [])) or '—'
        focus = ', '.join(map(str,row['focus_pct'])) if row['focus_pct'] else '—'
        cells = [row['key'], str(row['changed_pct'])+'%', focus, pair('calls'), pair('triangles'),
                 pair('gpu_ms'), pair('submit_ms'), pair('dedicated_MiB'), ', '.join(row['alerts']) or '—']
        lines.append('| ' + ' | '.join(cells) + ' |')
    (folder/'report.json').write_text(json.dumps(data, indent=1, allow_nan=False), encoding='utf8')
    (folder/'report.md').write_text('\n'.join(lines)+'\n', encoding='utf8')
    print(f'{folder / "report.md"}  |  {count}/{len(rows)} flagged')
    for r in rows:
        if r['alerts']:
            print(r['key'], ' / '.join(r['alerts']))
    return count


def capture(kind, name, args, like=None):
    path = source(ROOT, kind, name)
    require(not path.exists() and not path.with_suffix('.json').exists() and
            not list(path.parent.glob(name+'-*.jpg')), f'Capture already exists: {path}')
    if kind == 'fixed':
        command = ['tools/test-visual-baseline.mjs', name]
        if args.details:
            command.append('--details')
    else:
        command = ['tools/walk-city.mjs', name, str(args.step), str(args.hour)]
        if like:
            command.append(like)
        if args.time:
            command.append('--time='+args.time)
    subprocess.run(['node', 'tools/gpu.mjs', *command], check=True, cwd=ROOT)
    if kind == 'walk':
        # Retain the invocation with this newly generated set. The original probe
        # only records route length, rounded poses, draws and triangles.
        file = path.with_suffix('.json')
        data = json.loads(file.read_text('utf8'))
        data.update(hour=args.hour, step=args.step)
        file.write_text(json.dumps(data, indent=1), encoding='utf8')
    return load(ROOT, kind, name)


def discard_repeat(kind, name):
    # Only names minted by this invocation. Never remove a user-labelled capture.
    require(re.fullmatch('repeat-[a-f0-9]{32}', name), 'Unexpected temporary label')
    path = source(ROOT, kind, name)
    if kind == 'fixed' and path.is_dir() and not path.is_symlink():
        for item in path.iterdir():
            if item.name == 'stats.json' or item.suffix == '.png':
                item.unlink()
        path.rmdir()
    elif kind == 'walk':
        path.with_suffix('.json').unlink(missing_ok=True)
        for jpg in path.parent.glob(name+'-*.jpg'):
            if re.fullmatch(name+r'-\d+\.jpg', jpg.name):
                jpg.unlink()


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('kind', choices=('fixed','walk'))
    p.add_argument('baseline')
    p.add_argument('candidate', nargs='?')
    p.add_argument('--shots-root', type=Path, default=ROOT, help='Read existing shots from another repo root')
    p.add_argument('--capture', action='store_true', help='Queue a fresh baseline or candidate in this checkout')
    p.add_argument('--runs', type=int, default=1, choices=range(1,6))
    p.add_argument('--step', type=float, default=36)
    p.add_argument('--hour', type=float, default=13)
    p.add_argument('--time', help='Walk baseline view IDs, e.g. 27,31-35')
    p.add_argument('--details', action='store_true')
    p.add_argument('--strict', action='store_true', help='Exit 1 when review flags are raised')
    args = p.parse_args(argv)
    kind, root = args.kind, args.shots_root.resolve()
    require(args.capture or args.candidate, 'Pass a candidate or use --capture for a fresh baseline')
    require(args.time is None or (args.time and kind == 'walk' and args.capture and not args.candidate),
            '--time is for a fresh walk baseline. Candidates inherit timing settings.')
    require(not args.details or (kind == 'fixed' and args.capture), '--details requires fixed --capture')
    require(args.runs == 1 or (args.capture and args.candidate), '--runs requires a candidate and --capture')
    require(not args.capture or root == ROOT, '--shots-root is read only')
    require(10 <= args.step <= 500 and 0 <= args.hour < 24, 'Invalid walk spacing or hour')
    if not args.candidate:
        capture(kind, args.baseline, args)
        return 0
    require(args.baseline.casefold() != args.candidate.casefold(), 'Use two different labels')
    first = load(root, kind, args.baseline)
    temporary = []
    try:
        if args.capture:
            require(not args.details or first[1].get('details'), 'Use a reference captured with --details')
            args.details = first[1].get('details')
            if kind == 'walk':
                if 'timing' in first[1]:
                    args.time = ','.join(map(str, first[1]['timing']['views']))
                args.hour = first[1].get('hour', args.hour)
                args.step = first[1].get('step', args.step)
                require(10 <= args.step <= 500 and 0 <= args.hour < 24, 'Invalid saved spacing or hour')
            runs = [first, capture(kind, args.candidate, args, args.baseline)]
            for _ in range(1, args.runs):
                name = 'repeat-' + uuid.uuid4().hex
                temporary.append(name)
                runs.append(capture(kind, name, args, args.baseline))
        else:
            runs = [first, load(root, kind, args.candidate)]
        count = write_report(kind, runs, compare(kind, runs))
        return int(args.strict and count > 0)
    finally:
        for name in temporary:
            discard_repeat(kind, name)


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (ValueError, KeyError, TypeError, OSError, subprocess.CalledProcessError) as error:
        print(f'Cannot compare captures - {error}', file=sys.stderr)
        sys.exit(2)
