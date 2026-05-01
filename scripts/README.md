# Grading Helper Scripts

Reusable tooling for Canvas-based grading workflows. Meant for humans **and** future LLM agents.

---

## Contents

| Script | Runs in | Purpose |
|---|---|---|
| `canvas_grab.js` | Browser console | Fetch all submissions for an assignment + download PDFs in one shot |
| `download_submission_pdfs.ps1` | PowerShell | Re-download PDFs from an existing manifest.txt |
| `pdf_extractor.py` | Python | Convert PDFs to markdown + images for LLM grading |
| `grading_scripts.js` | Browser console | Snippets for SpeedGrader (read, grade, comment, navigate) |

See also `../GRADING_AGENT_PIPELINE.md` for the full Canvas DOM automation reference.

---

## canvas_grab.js

One-shot, fully automated Canvas submission grabber. No token, no PowerShell, no Python. Works from any Canvas tab you're logged into.

### What it does, in plain English

Your browser is logged into Canvas, so it has your session cookies. Any `fetch()` you run from the console will automatically attach those cookies, and Canvas will treat each call exactly like you clicked a link. `canvas_grab.js` takes advantage of that to:

1. Call Canvas's REST API to list every submission for a given assignment
2. Sort submissions alphabetically by `sortable_name` (same order as SpeedGrader's dropdown)
3. Slice out the chunk of students you care about (by index range or name prefixes)
4. For each submission, `fetch()` the PDF bytes (still with your cookies attached) and use the **blob-download trick** (see below) to save it as a file to your browser's Downloads folder
5. Also save a `manifest.txt` with `<StudentName> <TAB> <FileName> <TAB> <DownloadURL>` per line, for re-use with the PowerShell script

### The blob-download trick (why this works without any server-side permission)

Browsers intentionally don't let JavaScript write directly to disk. But they **do** let JS click a hidden link that points to in-memory data with a `download` attribute. Chrome then saves that data exactly like a normal download.

```js
const blob = await (await fetch(url, {credentials: 'include'})).blob();  // auth'd fetch
const a = document.createElement('a');
a.href = URL.createObjectURL(blob);
a.download = 'desired-filename.pdf';
a.click();                                                                 // browser saves it
```

Chrome shows one popup per tab: *"site wants to download multiple files - Allow?"* — click Allow once and the rest go through.

### How to use

**Option A: edit CONFIG in the file, then paste into console**

1. Open Canvas in your browser and log in (any page works).
2. Open `scripts/canvas_grab.js` and edit the `DEFAULT_CONFIG` block at the top (see [Configuration](#configuration)).
3. Open DevTools console (F12 → Console tab).
4. Paste the whole file, press Enter.
5. Click "Allow" on Chrome's batch-download popup.
6. Find `manifest.txt` and `<Last, First>__<file>.pdf` in your Downloads folder.

**Option B: override config without editing the file**

Paste this into the console *before* canvas_grab.js, then paste canvas_grab.js:

```js
window.CANVAS_GRAB_CONFIG = {
  courseId: 505012,
  assignmentId: 2276118,
  filterMode: 'range',
  rangeStart: 234,
  rangeEnd: 279,
};
```

This lets you keep canvas_grab.js untouched in version control while running with per-run settings.

### Configuration

| Field | Meaning |
|---|---|
| `courseId` | Integer from any SpeedGrader URL: `/courses/XXXXX/gradebook/speed_grader` |
| `assignmentId` | Integer from the same URL: `?assignment_id=YYYYY` |
| `filterMode` | `'range'` or `'name'` |
| `rangeStart` | 0-indexed position in the sorted roster. **Inclusive.** |
| `rangeEnd` | 0-indexed position. **Exclusive** (i.e., stop before this index). |
| `namePrefixes` | Array like `['Ilchenko', 'Ilejay', ...]`. Matches `startsWith` on `"LastName, FirstName"`. |
| `downloadManifest` | `true`/`false` - saves manifest.txt |
| `downloadPdfs` | `true`/`false` - saves each PDF |
| `delayBetweenPdfs` | ms between fetches; raise if Canvas rate-limits |

### Understanding the range

The Canvas API returns all students enrolled in the course. `canvas_grab.js` sorts them alphabetically by `sortable_name` — exactly the same order you see when you open SpeedGrader's student dropdown. Then it takes `arr.slice(rangeStart, rangeEnd)`, which follows standard JavaScript slice semantics: include `start`, exclude `end`.

```
Index 0   Abdi, Hassan
Index 1   Abrams, Joshua
...
Index 234 Ilchenko, Krystyna          ← rangeStart = 234  (this student IS included)
Index 235 Ilejay, Brent Ryan
...
Index 278 Karnati, Srivardhan         ← last student actually graded
Index 279 Kassim, Tarek James         ← rangeEnd = 279  (NOT included)
...
Index 744 Zhou, Wei
```

Count: `279 - 234 = 45` students.

**Don't know the indices yet?** Two options:
1. Run once with `rangeStart: 0, rangeEnd: 10000, downloadPdfs: false, downloadManifest: false` → check `window._canvasGrab.selected` in the console for the full sorted roster with indices.
2. Or switch to `filterMode: 'name'` with explicit `namePrefixes`. No indices needed.

### Why this is durable (not a hack)

- **Uses Canvas's official REST API.** Documented at `/doc/api`. Versioned and stable.
- **No API token.** Uses your existing login session. No secrets to rotate.
- **No dependencies.** Runs entirely in-browser. No npm, pip, or CLI setup.
- **Idempotent.** Re-run safely. If the PDF URL's `verifier` token expires (Canvas signs them with a short TTL), re-running produces fresh URLs.
- **Configurable.** All parameters live in a single `CONFIG` block or a `window.CANVAS_GRAB_CONFIG` override.

### Troubleshooting

| Problem | Fix |
|---|---|
| "Failed to fetch" / 401 / 403 | Canvas session expired. Re-log in, re-run. |
| Chrome blocks downloads after the first | Click Allow on the address-bar popup, re-run (or refresh + re-run; settings remembers). |
| Some PDFs 404 later | Canvas verifier tokens expired. Re-run `canvas_grab.js` to refresh them. |
| Canvas API shape changed | Update the 2-3 `fetch()` field names near the top of the script. |
| Rate-limited (slow / intermittent errors) | Increase `delayBetweenPdfs` from 300 → 1000. |
| Running via `browser_execute_script` from an LLM agent | The IIFE starts, but the bridge returns immediately. Poll `window._cgStatus` to watch progress; check `window._canvasGrab` when `_cgStatus` starts with `'DONE'`. |

### For future LLM agents

This script was designed to be drivable via `browser_execute_script` from inside an agent. Key points:

1. The script is wrapped in an async IIFE. When you inject it via the MCP bridge, the bridge's synchronous return doesn't wait for completion — you see `"started"` or similar immediately.
2. Progress is written to `window._cgStatus` (plain string). Poll it every few seconds with tiny scripts like `window._cgStatus;` until it starts with `'DONE'` or `'ERROR'`.
3. Final result is on `window._canvasGrab` — `{ manifestText, manifestCount, noSub, selected }`.
4. If you need to drive it programmatically without editing the file, set `window.CANVAS_GRAB_CONFIG` **before** injecting the script.
5. All PDFs land in the user's default Chrome Downloads folder, named `<Last, First>__<original>.pdf`. After downloads complete, ask the user (or `Bash mv`) to relocate them into `<project>/submissions/` before running `pdf_extractor.py`.

---

## download_submission_pdfs.ps1

PowerShell downloader that reads a tab-separated manifest and downloads each URL to a chosen directory. Useful when you already have a manifest (e.g., from `canvas_grab.js`'s saved `manifest.txt`) and want to re-download or download from a non-browser context.

```powershell
# batch via manifest
./scripts/download_submission_pdfs.ps1 -ManifestPath .\manifest.txt -OutputDir .\submissions

# single file
./scripts/download_submission_pdfs.ps1 -Url "https://..." -StudentName "Ilchenko, Krystyna" -FileName "critique.pdf" -OutputDir .\submissions
```

Manifest format (tab-separated, 3 columns, UTF-8):
```
Ilchenko, Krystyna	Kilchenko3_WrittenCritique_2.pdf	https://gatech.instructure.com/files/.../download?verifier=...
```

Notes:
- Canvas download URLs include a `verifier` query param that expires after some hours. If downloads start failing, re-generate the manifest with `canvas_grab.js` to get fresh tokens.
- PowerShell's `Invoke-WebRequest` does NOT carry your browser's Canvas session cookies, but it doesn't need to - the `verifier` token authenticates the URL directly.

---

## pdf_extractor.py

Python tool that converts a student PDF (or an entire folder of PDFs) into markdown text + an `images/` folder. Used so LLM graders can read text, tables, and embedded figures.

```bash
# single
python scripts/pdf_extractor.py path/to/student.pdf

# batch (recommended)
python scripts/pdf_extractor.py --batch path/to/submissions/
```

Output (in `submissions/extracted/<student_name>/`):
- `<student_name>.md` - pymupdf4llm output (text + tables as markdown)
- `<student_name>_tables.md` - pdfplumber fallback for tables
- `images/` - all embedded figures as PNG

Requires:
```bash
pip install pymupdf pymupdf4llm pdfplumber
```

---

## grading_scripts.js

Browser-console snippets for Canvas SpeedGrader — read submission iframe, enter grade, post comment, navigate next/previous. Same snippets are mirrored in `CLAUDE.md` and `GRADING_AGENT_PIPELINE.md` so agents have them locked in without rediscovering the DOM.

---

## Typical workflow

For a new assignment:

1. **Get submissions** — edit `scripts/canvas_grab.js` CONFIG (courseId, assignmentId, range), paste into Canvas tab console → manifest + PDFs land in Downloads.
2. **Move to project** — `mv ~/Downloads/*WrittenCritique*.pdf ./written-critique/submissions/`.
3. **Extract for LLM reading** — `python scripts/pdf_extractor.py --batch ./written-critique/submissions/`.
4. **Grade** — drive SpeedGrader with patterns from `grading_scripts.js`. Log anomalies/deductions to `results.txt`. Batch-update `GRADING_TRACKER.md` every 6-8 students.
