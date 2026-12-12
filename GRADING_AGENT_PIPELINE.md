# Canvas Automation Pipeline - Roopik MCP Browser Tools

## Current Case-Study Workflow (takes precedence over legacy examples below)

Read the current `AGENTS.md` and the user's assignment prompt before grading. Verify the live course and assignment IDs; never reuse IDs or rubrics from a previous exercise. The sections below include historical tools and conflicting save patterns. This section is authoritative for case-study discussions.

### Score internally, comment briefly
- Read the whole initial post and all peer replies. Use the assignment-specific rubric in `AGENTS.md` for points.
- For current case studies, genuine, individual peer engagement earns credit even when short or basic. Do not deduct solely for fewer than five sentences. Deduct only for missing replies or absent meaningful effort; reserve partial credit for limited engagement, not brevity.
- **Never paste the student name, component breakdown, total, or rubric report into Canvas comments.** A report format in a rubric is not a Canvas comment template unless the user expressly requests it.
- Full-credit comment: only short praise, such as `Good job!`, `Good work!`, or `Excellent analysis!`. Vary naturally based on the work.
- With deductions: one `[-X] short factual reason` per deduction, then a blank line and short praise. The reasons should identify what is missing or wrong. Their amounts must match the points lost.

Example, full credit:
```
Excellent analysis!
```
Example, one missing peer response (when each reply is worth 1 point):
```
[-1] Missing a second peer response.

Good work!
```

### Verify identity, submit comment, then save score
1. Verify the displayed student name, URL student ID, and submission author agree before writing. The iframe can retain the previous student's post even after the header changes. Never score stale content. If needed, open the observed submission URL directly and confirm its student ID and author before returning to the matching grading panel.
2. Record the existing posted-comment count. Fill the editor through the supported browser interface, submit, and verify the exact new comment and increased count. Do not treat the grader's name or an old comment as proof. If confirmation lags, inspect again before submitting a duplicate.
3. Only after the comment is confirmed, enter the total in the labeled grade field, trigger its save, and verify its value. Field IDs can change, and an attempt-picker can be the first text input.
4. Advance only after saving. When the user requests two opposing tabs, alternate sequentially: left uses Next, right uses Previous. Track IDs and stop at the center or assigned roster limit. Do not grade in parallel or overlap.
5. Use DOM text for reading. Follow the current browser tool documentation for interactions instead of obsolete page-script mutation or synthetic-click examples below. Wait for verified identity/content, not a fixed timer, unless the user requests a gap.
6. Keep the tracker unchanged unless requested. For an explicit Canvas "No submission" record, leave ungraded and log it in `grading_reports/EXAM_ISSUES.md`. Investigate a blank/loading preview before calling it missing.

---

## PDF Direct Reading Capability

The Read tool can now read student PDF submissions directly with the `pages` parameter:
- `pages: "1-5"` reads pages 1-5, `pages: "8"` reads page 8 only
- Max 20 pages per request
- Renders PDF pages as images, so tables, graphs, and text are all visible
- Requires the poppler CLI (`pdftoppm`). macOS: `brew install poppler`. Windows: install poppler
  and add its `bin\` to PATH. NOTE: the Read tool checks for poppler at session start, so if you
  install it mid-session, render manually instead: `pdftoppm -png -r 150 file.pdf /tmp/out` then
  read the resulting `/tmp/out-N.png` files.
- Use this to verify extracted markdown against the original PDF, especially for tables and graphs
  (the markdown extraction can merge/lose layout - always spot-check the rubric PDF this way)

## Canvas SpeedGrader - Locked Patterns (NEVER explore, just use these)

These are verified, tested patterns. Do NOT waste tokens rediscovering them.

### Key Element IDs/Selectors (stable across students)
- **Submission iframe:** `id="submission-preview-iframe"` (read via contentDocument)
- **Grade input:** `document.querySelector('input[type="text"]')` (first text input)
- **RCE comment iframe:** `document.querySelector('iframe[id$="_ifr"]')` (TinyMCE pattern)
- **Submit button:** `id="comment_submit_button"`
- **Next student:** `data-testid="next-student-button"`
- **Previous student:** `data-testid="previous-student-button"`

### Navigation
```
browser_action_input action=click selector="data-testid=next-student-button"
browser_action_input action=click selector="data-testid=previous-student-button"
```

### Find Student by Name (dropdown search)
```
browser_find_element selector="text=Student Name"
// Then: browser_execute_script to scrollIntoView + click by element ID
```

### Read Student Submission (single call)
```javascript
var iframe = document.getElementById('submission-preview-iframe');
iframe.contentDocument.body.innerText.substring(0, 5000);
```

### Grade + Comment + Submit (single call, replace SCORE and COMMENT)
> SUPERSEDED - see "Corrections from the Final Exam run" below. The single-call form does not
> post (setContent and Submit must be separate calls) and the selector hits the wrong field for
> multi-attempt students. Use the 3-call loop in Corrections item 5.
```javascript
var input = document.querySelector('input[id^="TextInput"]');
var s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
s.call(input, 'SCORE');
input.dispatchEvent(new Event('input', { bubbles: true }));
input.dispatchEvent(new Event('change', { bubbles: true }));
input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, bubbles: true }));
var rce = document.querySelector('iframe[id$="_ifr"]').contentDocument;
rce.querySelector('body').innerHTML = 'COMMENT';
rce.querySelector('body').dispatchEvent(new Event('input', { bubbles: true }));
var btn = document.getElementById('comment_submit_button');
btn.scrollIntoView({block: 'center'});
btn.focus();
btn.click();
'Done';
```

### Verify Comment Posted
```javascript
var m = document.body.innerText.match(/Assignment Comments[\s\S]{0,300}/);
m[0].includes('Dinesh Yadav') ? 'Posted' : 'Draft';
```
> Weak check - the grader name is already present if the student was commented on before.
> Prefer the before/after `Delete comment` count in Corrections item 2.

### Rules
- **No sleeps.** Just verify DOM state.
- **No screenshots** for reading content. Use iframe contentDocument.
- **No element searching** for known elements. Use the exact selectors above.
- **One execute_script call** per student for grade+comment+submit.
- Only use `browser_find_element` for one-off tasks like finding a student by name.

---

## CORRECTIONS FROM THE FINAL EXAM RUN (Aug 2026) - READ BEFORE GRADING

Verified live across 45 PDF-report submissions. Three items below **override** the patterns
above, which are subtly wrong on the current Canvas build and will silently corrupt grades.

### 1. The grade box is NOT always the first text input

`document.querySelector('input[type="text"]')` is **WRONG**. Students with more than one
submission attempt get an attempt-picker `<Select>` rendered ahead of the grade box, so the
first text input returns something like `"Aug 1 at 5:23 PM"` and the score goes nowhere.
This happened silently on a real student.

```javascript
// CORRECT - the grade box always carries an id beginning "TextInput"
var gradeBox = document.querySelector('input[id^="TextInput"]');
```

Always read the value back after writing. If it is not the number you wrote, you hit the
wrong field.

### 2. The comment editor does NOT clear after a successful post

The doc above says to verify by checking `tinymce.editors[0].getContent() === ''`. On this
build the editor **keeps its text after posting**, so that check reports a false failure and
tempts you into re-clicking Submit. Verify by counting posted comments instead:

```javascript
window.nDel = function () {
  return Array.from(document.querySelectorAll('button,a'))
    .filter(b => /Delete comment/i.test(b.getAttribute('aria-label') || b.textContent || '')).length;
};
// capture nDel() BEFORE submitting, require it to increase AFTER, and require no "Draft"
```

A student's own pre-existing comment makes the starting count non-zero, so compare
before/after per student, never against zero. Clear the editor yourself with
`setContent('')` after confirming, or Canvas throws the save-as-draft modal on navigation.

### 3. setContent and the Submit click must be in SEPARATE execute_script calls

Putting them in one call posts nothing. Verified repeatedly. Also, `browser_action_input`
click on `#comment_submit_button` intermittently hangs with "actionability check timed out"
even though the button is enabled and in-viewport. The reliable submit is a dispatched
mouse-event sequence:

```javascript
var b = document.getElementById('comment_submit_button');
b.scrollIntoView({block: 'center'});
['pointerdown','mousedown','pointerup','mouseup','click']
  .forEach(t => b.dispatchEvent(new MouseEvent(t, {bubbles:true, cancelable:true, view:window})));
```

Canvas also lags a beat behind the click, so a verify in the very next call can still read
"not posted" - re-verify once more before concluding it failed and re-clicking.

### 4. Match students by attachment_id, never by name

Canvas exports submissions as `<lastfirst>_<canvasId>_<attachmentId>_<gtUser>_<Assignment>.pdf`.
The **third field is the attachment_id**, and it appears verbatim in the submission iframe URL.
This gives an exact numeric identity check so you can never post one student's grade to another:

```javascript
var f = document.getElementById('submission-preview-iframe');
var attachmentId = f.src.match(/attachment_id%22:(\d+)/)[1];   // e.g. "75603993"
```

Rosters contain near-duplicate names (this run had both a *Daniel Mark Grigsby* and a
*Christopher William Grigsby*) - names are not a safe key. The second filename field is the
Canvas `student_id` and matches the `student_id` URL param, as a secondary check.

### 5. Verified per-student loop (3 tool calls, PDF-report assignments)

Load the full grade table onto `window` once at the start (keyed by attachment_id), so each
student's score and comment are looked up from Canvas's own ID rather than retyped per student.
The table survives student navigation because SpeedGrader does not do a full page reload.

```
Call 1  step1()  -> read attachment_id, look up score+comment, guard against
                    already-graded / not-in-table, snapshot nDel(), setContent()
Call 2  click()  -> dispatched mouse-event Submit (MUST be its own call)
Call 3  step2()  -> confirm nDel() increased and no Draft, clear editor,
                    write score to input[id^="TextInput"], read it back,
                    mark done, click next-student
```

Guard `step1` with a `window.DONE` map keyed by attachment_id. After `step2` clicks next, the
iframe may still hold the previous student for a moment - the guard makes a stale read return
`ALREADY DONE` and write nothing, instead of double-posting.

Students with **no submission** return no iframe at all (`step1` returns `no iframe yet`).
Confirm against the roster and skip them rather than retrying.

---

## Overview

This document describes how an AI agent can navigate, read, and write within Canvas LMS
using Roopik MCP browser tools. It covers SpeedGrader structure, DOM traversal, iframe bypass,
score/comment input, student navigation, and batch content extraction.

The techniques apply to any Canvas grading workflow: exams, case studies, manual reviews,
comment-based feedback, or any submission type accessible through SpeedGrader.

**Tested and verified** on Georgia Tech Canvas (gatech.instructure.com) with 46 students graded,
comments posted, and all 46 scores independently verified. The exam grading example below is the
most complex case (quiz with spacers, score inputs, batch extraction, comment posting) but the
navigation and DOM patterns apply to all Canvas grading.

---

## Tool Selection Guide

| Tool | Purpose | Use Frequency |
|------|---------|---------------|
| `browser_execute_script` | Read DOM, write scores, click buttons, navigate | 95% of all operations |
| `browser_navigate` | Load SpeedGrader URL, load submission page (iframe bypass) | Setup + per student |
| `browser_screenshot` | Visual debugging only | Rarely - prefer DOM reads |
| `browser_action_input` | Fallback for click/scroll when JS fails | Almost never needed |

**Rule of thumb:** If you can do it with `browser_execute_script`, do it that way. It's faster,
more reliable, and verifiable without screenshots.

---

## Accessing the Submission iframe (Two Approaches)

### Approach A - Direct contentDocument Access (PREFERRED - Discovered in Practice)

When SpeedGrader and the submission iframe share the same domain (e.g., both on gatech.instructure.com),
you can access the iframe's DOM **directly from the SpeedGrader page** without any navigation:

```javascript
var iframeDoc = document.getElementById('submission-preview-iframe').contentDocument;
var questions = iframeDoc.querySelectorAll('.question');
// Full DOM access: score inputs, question text, images, everything
```

**Why this works:** Canvas serves both SpeedGrader and the submission iframe from the same origin,
so Same-Origin Policy does NOT block contentDocument access. This was verified across 46 students.

**Advantages:**
- No page navigation required - stay on SpeedGrader the entire session
- "Next student" button works normally after saving
- Assignment Comments panel stays visible for posting feedback
- Much simpler workflow: one page, everything accessible

**When it might NOT work:** If Canvas is configured to load submissions from a different subdomain.
In that case, use Approach B below.

---

### Approach B - iframe Bypass Navigation (Fallback)

If direct contentDocument access fails (cross-origin error), extract the iframe's `src` URL and navigate directly to it.

### The Problem (Approach B)
Canvas SpeedGrader loads student submissions inside an `<iframe id="submission-preview-iframe">`.
Browser Same-Origin Policy blocks `iframe.contentDocument` access from the parent page.

### The Solution (Approach B)
Extract the iframe's `src` URL and navigate directly to it.

```javascript
// On SpeedGrader page:
var iframe = document.getElementById('submission-preview-iframe');
var submissionUrl = iframe.src;
// Returns: https://[school].instructure.com/courses/[ID]/assignments/[ID]/submissions/[ID]?preview=1&version=1
```

Then call `browser_navigate(submissionUrl)`.

### Why It Works
- The iframe URL is a regular webpage served by Canvas
- Your browser session cookies carry over (stays authenticated)
- Once on the page directly, the full DOM is accessible
- Score inputs, comment textareas, and the "Update Scores" button are all available

### URL Pattern (after save, URL changes to):
```
https://[school].instructure.com/courses/[COURSE_ID]/quizzes/[QUIZ_ID]/history?headless=1&hide_student_name=0&score_updated=1&user_id=[STUDENT_ID]&version=1
```
The `user_id` parameter identifies the student.

---

## SpeedGrader Navigation (DOM-Based)

### Canvas SpeedGrader HTML Structure (Top Bar)

```html
<!-- Student selector dropdown trigger -->
<button data-testid="student-select-trigger" id="Drilldown-Trigger___0">
  KA - Kacy J Adams
</button>

<!-- Navigation arrows -->
<button id="previous-student-button" data-testid="previous-student-button">
  Previous student
</button>
<button id="next-student-button" data-testid="next-student-button">
  Next student
</button>

<!-- Student dropdown list (when open) -->
<a data-testid="student-option-0" id="student-option-SiiL2">Madiha Arsheen Abdul Maajid</a>
<a data-testid="student-option-1" id="student-option-62mAv">Jenna Abdullah</a>
<a data-testid="student-option-2" id="student-option-gzQNr">Roshen Abraham</a>
<!-- ... 752 total -->
```

### Navigation Commands

```javascript
// Move to next student - PREFERRED: button index (more reliable in practice)
document.querySelectorAll('button')[4].click();

// Alternative using data-testid (may fail if Canvas re-renders)
document.querySelector('[data-testid="next-student-button"]').click();

// Move to previous student
document.querySelector('[data-testid="previous-student-button"]').click();

// Open student dropdown
document.querySelector('[data-testid="student-select-trigger"]').click();

// Jump to specific student by sequential index (0-based)
document.querySelector('[data-testid="student-option-42"]').click();

// Jump to specific student by Canvas anonymous ID
document.getElementById('student-option-SiiL2').click();

// Verify current student (no screenshot needed)
document.querySelector('[data-testid="student-select-trigger"]').textContent.trim();
// Returns: "KA - Kacy J Adams"
```

### Student Identification

Each student has two identifiers in the dropdown:
- `data-testid="student-option-{index}"` - sequential index (0, 1, 2, ... 751)
- `id="student-option-{anonymous_id}"` - Canvas anonymous ID (e.g., `SiiL2`)

The anonymous ID also appears in the SpeedGrader URL as `anonymous_id=SiiL2` and `student_id=1480894`.

### Extracting Full Student List

```javascript
// Open dropdown first
document.querySelector('[data-testid="student-select-trigger"]').click();

// Then extract all students
var items = document.querySelectorAll('[data-testid^="student-option-"]');
var students = [];
for (var i = 0; i < items.length; i++) {
  var el = items[i];
  students.push({
    index: el.getAttribute('data-testid').replace('student-option-', ''),
    anonId: el.id.replace('student-option-', ''),
    name: el.textContent.trim()
  });
}
JSON.stringify(students);
// Save this list for batch grading
```

---

## Submission Page Structure (After iframe Bypass)

### DOM Layout

```
document
  .question (repeated, includes spacers with 0 pts)
    .header .name                -> "Question 2", "Spacer", etc.
    .quiz_response_text          -> Student's written answer
    .question_input              -> Score input (id: question_score_[QID]_visible)
    #question_comment_[QID]      -> Comment textarea ("Additional Comments")
    img                          -> Question image (if present)

  button.update-scores           -> "Update Scores" button
  #update_history_form           -> Form that POSTs to Canvas
  .score_value                   -> Current total score display
```

### Question Index Mapping

The DOM includes spacer elements between question groups. Mapping must be discovered once per exam.

**Discovery script:**
```javascript
var questions = document.querySelectorAll('.question');
var r = '';
for (var i = 0; i < questions.length; i++) {
  var q = questions[i];
  var header = q.querySelector('.header .name');
  var qName = header ? header.textContent.trim() : 'unknown';
  var input = q.querySelector('.question_input');
  var score = input ? input.value : 'N/A';
  var max = q.querySelector('.points.question_points');
  var pts = max ? max.textContent.trim() : '?';
  r += 'index=' + i + ' | ' + qName + ' | score=' + score + ' | max=' + pts + '\n';
}
r;
```

**Discovered mapping for this exam (Mid-Term Spring 2026):**
```
index=0  | Question 1  | auto-graded  | / 3 pts
index=1  | Spacer      | skip         | / 0 pts
index=2  | Question 2  | GRADE        | / 3 pts
index=3  | Question 3  | GRADE        | / 3 pts
index=4  | Question 4  | GRADE        | / 3 pts
index=5  | Question 5  | GRADE        | / 3 pts
index=6  | Question 6  | GRADE        | / 3 pts
index=7  | Question 7  | GRADE        | / 3 pts
index=8  | Question 8  | GRADE        | / 3 pts
index=9  | Question 9  | auto-graded  | / 2 pts
index=10 | Question 10 | GRADE        | / 5 pts
index=11 | Spacer      | skip         | / 0 pts
index=12 | Spacer      | skip         | / 0 pts
index=13 | Question 11 | auto-graded  | / 2 pts
index=14 | Question 12 | auto-graded  | / 2 pts
index=15 | Question 13 | GRADE        | / 3 pts
index=16 | Question 14 | GRADE        | / 3 pts
index=17 | Question 15 | auto-graded  | / 2 pts
index=18 | Question 16 | auto-graded  | / 2 pts
index=19 | Question 17 | auto-graded  | / 2 pts
index=20 | Question 18 | auto-graded  | / 2 pts
index=21 | Spacer      | skip         | / 0 pts
index=22 | Question 19 | GRADE        | / 2 pts
index=23 | Question 20 | GRADE        | / 6 pts
index=24 | Question 21 | GRADE        | / 6 pts
index=25 | Spacer      | skip         | / 0 pts
index=26 | Question 22 | GRADE        | / 3 pts
index=27 | Question 23 | GRADE        | / 4 pts
index=28 | Question 24 | auto-graded  | / 2 pts
index=29 | Question 25 | auto-graded  | / 2 pts
index=30 | Question 26 | auto-graded  | / 2 pts
index=31 | Question 27 | auto-graded  | / 2 pts
```

**Grade map constant:**
```javascript
var gradeMap = [
  {idx: 2, q: 'Q2', max: 3}, {idx: 3, q: 'Q3', max: 3},
  {idx: 4, q: 'Q4', max: 3}, {idx: 5, q: 'Q5', max: 3},
  {idx: 6, q: 'Q6', max: 3}, {idx: 7, q: 'Q7', max: 3},
  {idx: 8, q: 'Q8', max: 3}, {idx: 10, q: 'Q10', max: 5},
  {idx: 15, q: 'Q13', max: 3}, {idx: 16, q: 'Q14', max: 3},
  {idx: 22, q: 'Q19', max: 2}, {idx: 23, q: 'Q20', max: 6},
  {idx: 24, q: 'Q21', max: 6}, {idx: 26, q: 'Q22', max: 3},
  {idx: 27, q: 'Q23', max: 4}
];
```

---

## Efficient Grading Pipeline

### Phase 1: Setup (once per exam)

1. Open SpeedGrader in browser (user must be logged into Canvas)
2. Extract iframe `src` URL via `browser_execute_script`
3. Navigate to iframe URL via `browser_navigate` (iframe bypass)
4. Run question index discovery script
5. Store the `gradeMap` constant

### Phase 2: Grade One Student

#### Step 1 - Extract Answers (1-4 tool calls)

**Option A: All at once** (1 tool call, more context)
```javascript
// See grading_scripts.js: extractAnswers()
// Returns all 15 answers in one call - full text, no truncation
```

**Option B: By batch** (4 tool calls, focused grading context)
```javascript
// See grading_scripts.js: extractBatch(BATCH_A) through extractBatch(BATCH_D)
// Batch A: Q2-Q8  (Misleading Graphs, 21 pts) - share same rubric pattern
// Batch B: Q10, Q13, Q14 (Stats & Data, 11 pts) - delivery times + mpox
// Batch C: Q19, Q20, Q21 (Simpson's Paradox, 14 pts) - share same table context
// Batch D: Q22, Q23 (Survey & MoE, 7 pts)
```

Batch extraction is preferred because:
- Related questions share context, leading to more consistent grading
- Less noise from unrelated answers
- Full answer text without truncation (some answers exceed 1000 chars)

**IMPORTANT:** Do NOT truncate answers. Some answers (especially Q10, Q21) can be 1000+ chars.
Grab full text to avoid missing key reasoning.

#### Step 2 - Grade Against Rubric (0 tool calls)

Agent compares each answer to the rubric in CLAUDE.md. Produces score + optional comment per question.

#### Step 3 - Write All Scores + Comments (1 tool call)

```javascript
var scores = [
  {idx: 2, score: '3', comment: ''},
  {idx: 3, score: '1.5', comment: 'Says misleading but reasoning is vague.'},
  {idx: 4, score: '0', comment: 'Said not misleading - wrong.'},
  // ... all 15 questions
];
var questions = document.querySelectorAll('.question');
for (var j = 0; j < scores.length; j++) {
  var s = scores[j];
  var q = questions[s.idx];
  var input = q.querySelector('.question_input');
  if (input) {
    input.focus();
    input.value = s.score;
    input.dispatchEvent(new Event('input', {bubbles: true}));
    input.dispatchEvent(new Event('change', {bubbles: true}));
  }
  if (s.comment) {
    var inputId = input ? input.id.replace('_visible', '').replace('question_score_', '') : '';
    var commentEl = document.getElementById('question_comment_' + inputId);
    if (commentEl) {
      commentEl.value = s.comment;
      commentEl.dispatchEvent(new Event('input', {bubbles: true}));
      commentEl.dispatchEvent(new Event('change', {bubbles: true}));
    }
  }
}
'All scores written';
```

**Key details:**
- `input.focus()` is needed before setting value
- `dispatchEvent` with `input` and `change` events triggers Canvas's internal handlers
- Score inputs accept decimals (e.g., "1.5")
- Comments only needed for deductions

#### Step 4 - Verify Scores (1 tool call, no screenshot)

```javascript
var gradeMap = [
  {idx: 2, q: 'Q2'}, {idx: 3, q: 'Q3'}, {idx: 4, q: 'Q4'},
  {idx: 5, q: 'Q5'}, {idx: 6, q: 'Q6'}, {idx: 7, q: 'Q7'},
  {idx: 8, q: 'Q8'}, {idx: 10, q: 'Q10'}, {idx: 15, q: 'Q13'},
  {idx: 16, q: 'Q14'}, {idx: 22, q: 'Q19'}, {idx: 23, q: 'Q20'},
  {idx: 24, q: 'Q21'}, {idx: 26, q: 'Q22'}, {idx: 27, q: 'Q23'}
];
var questions = document.querySelectorAll('.question');
var r = '';
for (var j = 0; j < gradeMap.length; j++) {
  var g = gradeMap[j];
  var input = questions[g.idx].querySelector('.question_input');
  r += g.q + ': ' + (input ? input.value : 'ERR') + '\n';
}
// Also check total
var total = document.querySelector('.score_value');
r += 'Total: ' + (total ? total.textContent.trim() : 'unknown');
r;
```

#### Step 5 - Save (1 tool call)

```javascript
document.querySelector('button.update-scores').click();
'Saved';
```

Canvas POSTs the form and reloads the page. After reload:
- Total score updates automatically (auto-graded + manual scores summed)
- Graded questions are removed from the "needs review" list
- Scores persist and are visible in SpeedGrader

### Phase 3: Move to Next Student

#### CRITICAL: Preserving Student Context When Navigating Back

When you navigate from the submission iframe page back to SpeedGrader, you MUST include
the `student_id` parameter in the URL. Without it, SpeedGrader resets to the first student
in the roster.

```
WRONG:  https://[school].instructure.com/courses/505012/gradebook/speed_grader?assignment_id=2276066
RIGHT:  https://[school].instructure.com/courses/505012/gradebook/speed_grader?assignment_id=2276066&student_id=1502042
```

The `student_id` can be extracted from the submission iframe URL:
```
iframe src: .../submissions/1502042?preview=1&version=1
                              ^^^^^^^ this is the student_id
```

#### Option A - Sequential Navigation (recommended for batch grading)

After saving on the submission page, navigate back to SpeedGrader with the current student_id,
then click next:

```javascript
// Step 1: browser_navigate back to SpeedGrader WITH student_id
// https://[school].instructure.com/.../speed_grader?assignment_id=XXX&student_id=CURRENT_ID

// Step 2: Click next student
document.querySelector('[data-testid="next-student-button"]').click();

// Step 3: Extract new iframe src
var iframe = document.getElementById('submission-preview-iframe');
iframe.src;

// Step 4: browser_navigate to that iframe URL (iframe bypass)
```

#### Option B - Direct Jump via Dropdown

```javascript
// From SpeedGrader, open dropdown and click student
document.querySelector('[data-testid="student-select-trigger"]').click();
document.querySelector('[data-testid="student-option-42"]').click();
// Then extract iframe src and navigate
```

**WARNING:** The dropdown uses React virtualized rendering - even if there are 1503 items, only
a few are actually rendered in the DOM at any time. Scrolling through the list to find a student
by name is NOT reliable. Use the Canvas REST API instead (see "Finding a Student by Name" below).

You must also open the dropdown first, then read/click items in a separate `browser_execute_script`
call. If you try to open and click in the same script, the items may not have rendered yet.

#### Option C - Construct URL Directly

If you know the student_id:
```
https://[school].instructure.com/courses/[COURSE_ID]/assignments/[ASSIGN_ID]/submissions/[STUDENT_ID]?preview=1&version=1
```

#### Full Navigation Flow (per student)

```
1. On SpeedGrader (student X)
   -> browser_execute_script: get iframe.src (contains student_id)
2. browser_navigate to iframe URL (iframe bypass)
3. On submission page: extract answers, grade, write scores, save
4. browser_navigate back to SpeedGrader WITH student_id param
5. browser_execute_script: click next-student-button
6. browser_execute_script: get new iframe.src
7. browser_navigate to new iframe URL
8. Repeat from step 3
```

---

## Efficiency Summary

| Operation | Tool Calls |
|-----------|-----------|
| Extract all 15 answers | 1 (`browser_execute_script`) |
| Grade against rubric | 0 (agent reasoning) |
| Write all 15 scores + comments | 1 (`browser_execute_script`) |
| Verify all scores | 1 (`browser_execute_script`) |
| Save | 1 (`browser_execute_script`) |
| Navigate to next student | 2-3 (`browser_navigate` + `browser_execute_script`) |
| **Total per student** | **~6 tool calls** |

For 752 students: ~4,500 tool calls total.

---

## Handling Images in Questions

### Image Locations

Questions 2-8 and 10 each contain one graph image. Questions 13-23 are text-only.

Images are embedded as Canvas-hosted URLs:
```html
<img src="https://[school].instructure.com/courses/[COURSE_ID]/files/[FILE_ID]/preview" alt="graph9.png">
```

### Access Methods (ranked by efficiency)

**1. Pre-described in rubric (best for grading)**
Images are part of the question, identical for all students.
Describe them once in CLAUDE.md and never re-analyze during grading.

**2. Extract image URLs from DOM**
```javascript
var q = document.querySelectorAll('.question')[2];
var imgs = q.querySelectorAll('img');
for (var i = 0; i < imgs.length; i++) {
  console.log(imgs[i].src);                                    // Canvas URL
  console.log(imgs[i].alt);                                    // filename
  console.log(imgs[i].naturalWidth + 'x' + imgs[i].naturalHeight); // dimensions
}
```

**3. Convert to base64 in-browser**
```javascript
var img = document.querySelector('#question_17543343 img');
var c = document.createElement('canvas');
c.width = img.naturalWidth;
c.height = img.naturalHeight;
c.getContext('2d').drawImage(img, 0, 0);
var base64 = c.toDataURL('image/png');
```

**4. Screenshot fallback (slowest)**
Scroll to question via `element.scrollIntoView()`, then call `browser_screenshot`.
Only use if DOM extraction fails or for visual debugging.

### Key Insight

Question images are identical for all 752 students - they are part of the exam.
Analyze once during setup. If a future exam has student-uploaded images as answers,
use methods 2-4 per student.

---

## What the Agent Needs

1. **CLAUDE.md** - Grading rubric with answer keys and scoring criteria
2. **Roopik MCP browser tools** - `browser_execute_script` + `browser_navigate`
3. **Canvas session** - User must be logged in to Canvas in the browser
4. **Question index mapping** - Discovered once per exam, stored as `gradeMap`

---

## React-Managed Input Fields (nativeInputValueSetter Pattern)

Canvas score inputs are managed by React. Setting `input.value = score` directly does NOT always
trigger Canvas's internal state update, causing the value to be ignored on save.

**Use the nativeInputValueSetter pattern for reliable score writes:**

```javascript
var iframeDoc = document.getElementById('submission-preview-iframe').contentDocument;
var nativeInputValueSetter = Object.getOwnPropertyDescriptor(
  window.HTMLInputElement.prototype, 'value'
).set;

var scores = {
  'question_score_17543343_visible': 3,  // Q2: /3
  'question_score_17543345_visible': 3,  // Q3: /3
  // ... all manual questions
};

for (var name in scores) {
  var input = iframeDoc.querySelector('input[name="' + name + '"]');
  if (input) {
    nativeInputValueSetter.call(input, scores[name]);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
}
iframeDoc.querySelector('button.update-scores').click();
```

**Why this works:** React intercepts the native `value` setter and tracks changes. Bypassing it
with `Object.getOwnPropertyDescriptor` writes to the underlying DOM property, then the dispatched
events notify React's synthetic event system to pick up the new value.

---

## Posting Assignment Comments (Deduction Feedback)

SpeedGrader has an "Assignment Comments" panel in the right sidebar, separate from per-question
comments. This panel uses a Rich Content Editor (RCE) with its own nested iframe.

### Finding the RCE iframe

```javascript
// The RCE is inside an iframe whose id ends in "_ifr" (TinyMCE pattern)
var rceIframe = document.querySelector('iframe[id$="_ifr"]');
var rceDoc = rceIframe.contentDocument;
```

### Writing a Comment

```javascript
// Write HTML content to the RCE body
rceDoc.querySelector('body').innerHTML = 'Q4: [-3]<br>Q10: [-2]<br><br>- Dinesh';
// Notify the RCE that content changed
rceDoc.querySelector('body').dispatchEvent(new Event('input', { bubbles: true }));
```

### Submitting the Comment

```javascript
var buttons = document.querySelectorAll('button');
for (var i = 0; i < buttons.length; i++) {
  if (buttons[i].textContent.trim() === 'Submit') {
    buttons[i].click();
    break;
  }
}
```

### Complete Deduction Comment Workflow

This script reads all question scores from the submission iframe, calculates deductions,
and writes the comment - all in one call:

```javascript
var iframeDoc = document.getElementById('submission-preview-iframe').contentDocument;
var questions = iframeDoc.querySelectorAll('.question');
var deductions = [];

for (var i = 0; i < questions.length; i++) {
  var header = questions[i].querySelector('.question_name, .header');
  var headerText = header ? header.innerText : questions[i].innerText.substring(0, 50);
  var qMatch = headerText.match(/Question\s+(\d+)/);
  var qNum = qMatch ? parseInt(qMatch[1]) : (i + 1);
  var maxMatch = questions[i].innerText.match(/\/\s*(\d+\.?\d*)\s*pts/);
  var scoreInput = questions[i].querySelector('input[name*="visible"]');
  var score = scoreInput ? parseFloat(scoreInput.value) : NaN;
  var max = maxMatch ? parseFloat(maxMatch[1]) : NaN;

  if (!isNaN(score) && !isNaN(max) && score < max) {
    var diff = Math.round((max - score) * 10) / 10;
    deductions.push('Q' + qNum + ': [-' + diff + ']');
  }
}

var comment = deductions.length > 0
  ? deductions.join('\n') + '\n\n- Dinesh'
  : 'No deductions\n\n- Dinesh';

var rceIframe = document.querySelector('iframe[id$="_ifr"]');
var rceDoc = rceIframe.contentDocument;
rceDoc.querySelector('body').innerHTML = comment.replace(/\n/g, '<br>');
rceDoc.querySelector('body').dispatchEvent(new Event('input', { bubbles: true }));

// Shows deductions for review before submitting
'Deductions: ' + JSON.stringify(deductions);
```

**Key points:**
- This picks up BOTH manually graded and auto-graded question deductions automatically
- Deductions are only listed for questions where `score < max` - full-credit questions are omitted
- The format `Q#: [-X]` is compact and readable for students
- Always review the deductions output before calling Submit

---

## Score Verification Method

After posting comments, verify each student's score is consistent with their deductions:

```
Expected score = Total points - sum(all deductions in comment)
```

**Automated verification script (run from SpeedGrader page):**

```javascript
var iframeDoc = document.getElementById('submission-preview-iframe').contentDocument;
var scoreText = iframeDoc.body.innerText.match(/Score for this quiz:\s*(\d+\.?\d*)\s*out of\s*(\d+)/);
var displayedScore = scoreText ? parseFloat(scoreText[1]) : 'not found';
var total = scoreText ? parseFloat(scoreText[2]) : 78;

// Read deductions from the posted comment
var allText = document.body.innerText.substring(0, 3000);
var commentMatch = allText.match(/Assignment Comments([\s\S]*?)- Dinesh/);
var commentText = commentMatch ? commentMatch[1] : '';
var deductionMatches = commentText.match(/\[-(\d+\.?\d*)\]/g);
var totalDeductions = 0;
if (deductionMatches) {
  for (var i = 0; i < deductionMatches.length; i++) {
    totalDeductions += parseFloat(deductionMatches[i].replace(/[\[\]-]/g, ''));
  }
}

var expected = total - totalDeductions;
var pass = Math.abs(expected - displayedScore) < 0.01;
'Ded=' + totalDeductions + ', Expected=' + expected + ', Displayed=' + displayedScore + ', ' + (pass ? 'PASS' : 'FAIL');
```

Verified across all 46 students - every score matched perfectly.

---

## Finding a Student by Name (Canvas REST API)

When SpeedGrader's navigation skips a student or you need to jump directly to someone,
use the Canvas REST API. The dropdown is virtualized and unreliable for search.

```javascript
// Search by last name - returns student ID needed for direct URL navigation
fetch('/api/v1/courses/COURSE_ID/search_users?search_term=Buchanan&enrollment_type=student')
  .then(r => r.json())
  .then(d => JSON.stringify(d.map(s => ({id: s.id, name: s.name}))));
// Returns: [{"id": 31756, "name": "Emily Ann Buchanan"}]
```

Then navigate directly to their SpeedGrader URL:
```
https://[school].instructure.com/courses/COURSE_ID/gradebook/speed_grader?assignment_id=ASSIGN_ID&student_id=31756
```

Or directly to their submission:
```
https://[school].instructure.com/courses/COURSE_ID/assignments/ASSIGN_ID/submissions/31756?preview=1&version=1
```

---

## Practical Workflow Used in Production (Stay on SpeedGrader)

This is the workflow verified across 46 students - simpler than the iframe bypass approach:

```
For each student:
1. Confirm student name from SpeedGrader header (screenshot or DOM read)
2. Access submission iframe via: document.getElementById('submission-preview-iframe').contentDocument
3. Extract answers for grading (batch by topic for best results)
4. Grade against rubric
5. Write scores using nativeInputValueSetter pattern
6. Click update-scores button (inside iframe): iframeDoc.querySelector('button.update-scores').click()
7. Post deduction comment to Assignment Comments RCE panel
8. Click Submit for the comment
9. Wait 10 seconds (Canvas processes the submission)
10. Click next student: document.querySelectorAll('button')[4].click()
11. Wait 8 seconds for page load
12. Repeat
```

**Important timing notes:**
- 10 second pause after submitting comment before navigating (Canvas needs time to save)
- 8 second pause after clicking next student before running scripts (page needs to load)
- Take a screenshot after each navigation to confirm the correct student loaded

---

## Important Notes

- **Always confirm with user before clicking "Update Scores"** - writes real grades
- The `preview=1` URL parameter enables grading mode with score inputs
- Score inputs accept decimals (e.g., "1.5")
- Comments can be written per-question via `question_comment_[QID]` textareas. Whether to use comments is determined by the grading rubric (CLAUDE.md), not this document.
- Auto-graded questions (MCQs) already have scores - do NOT overwrite them
- The `gradeMap` indices may differ if exam structure changes - always rediscover
- `data-testid` selectors exist but `document.querySelectorAll('button')[4]` is more reliable for "Next student" in practice
- Always prefer DOM reads over screenshots for verification - screenshots should only be used to confirm student name after navigation
- `dispatchEvent` with both `input` and `change` events is required for Canvas to register value changes
- **Use `nativeInputValueSetter` pattern** for React-managed score inputs - plain `input.value =` is not reliable
- The Assignment Comments RCE is a TinyMCE iframe - find it via `document.querySelector('iframe[id$="_ifr"]')`
- The student dropdown is virtualized - use Canvas REST API (`/api/v1/courses/ID/search_users`) to find students by name
- Verification formula: `total_points - sum(deductions_in_comment) = displayed_score` - run this for every student as a sanity check

---

## Discussion Board Assignment SpeedGrader

Discussion assignments look different from quiz assignments in the SpeedGrader UI, but the
underlying DOM mechanics are nearly identical. Key differences are noted below.

### Submission iframe - Same ID, Different Content

Discussion submissions also use `submission-preview-iframe` - the same ID as quiz assignments.
The iframe src includes `use_discussion_toggle_link=1` to signal it's a discussion:

```
https://[school].instructure.com/courses/505012/assignments/2276076/submissions/1502042?preview=1&version=0&use_discussion_toggle_link=1
```

Access it the same way:
```javascript
var iframeDoc = document.getElementById('submission-preview-iframe').contentDocument;
var fullText = iframeDoc.body.innerText;
```

### Post Structure Inside the iframe

The iframe renders the student's posts as plain text blocks, separated by headers:

```
from [Assignment Name]
[Date, e.g. Mar 8, 2026, 10:08 PM]
[Student Name]

[Post body text...]

from [Assignment Name]
[Date]
[Student Name]

[Peer response body text...]
```

- **First block** = student's initial post (graded as Part 1, e.g. /3)
- **Subsequent blocks** = peer responses (graded as Part 2, e.g. 1pt each)
- There are NO question score inputs in the iframe - just plain text content
- Identify blocks by splitting on `"from [Assignment Name]"` or by counting student name occurrences

### Extracting Full Submission Text

```javascript
var iframeDoc = document.getElementById('submission-preview-iframe').contentDocument;
var fullText = iframeDoc.body.innerText;
// fullText contains the initial post + all peer responses in sequence
// Typically 3000-8000 chars for a complete submission
// Use .substring(0, 6000) and .substring(6000) to read in two calls if long
fullText;
```

### Grade Input (Discussion Assignments)

Discussion SpeedGrader uses a **single total grade input** (not per-question inputs like quizzes):

```javascript
// Input ID: "TextInput___4" or "TextInput___6" etc. - DYNAMIC, changes per session
// Always use querySelector instead of getElementById for this input
var input = document.querySelector('input[type="text"]');  // grade input is always first text input

// Use nativeInputValueSetter pattern - same as quiz score inputs
var nativeInputValueSetter = Object.getOwnPropertyDescriptor(
  window.HTMLInputElement.prototype, 'value'
).set;
nativeInputValueSetter.call(input, '5');  // enter the total score as string
input.dispatchEvent(new Event('input', { bubbles: true }));
input.dispatchEvent(new Event('change', { bubbles: true }));

// Submit by pressing Enter on the input
input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, bubbles: true }));
input.dispatchEvent(new KeyboardEvent('keypress', { key: 'Enter', keyCode: 13, bubbles: true }));
input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', keyCode: 13, bubbles: true }));
```

When the grade saves successfully, a checkmark appears next to the student name in the header
and the Graded count increments.

### Assignment Comments for Discussion Grading

Use the **Current Case-Study Workflow** at the top of this file. Post only short praise for full credit. If points are deducted, put `[-X] short reason` lines first, then a blank line and brief praise. Never post component scores, student names, totals, or the internal rubric breakdown.

**Required order:** Comment -> Submit -> verify exact new published comment -> enter score -> verify saved score. Legacy snippets below are historical examples, not overrides of this order or the current browser tool's supported interaction rules.

**Comment-posting on the current Canvas (TinyMCE + React) - VERIFIED working method (Jul 4 2026):**

Pure element/API access works - NO coordinate clicks needed. `tinymce.editors[0].setContent()`
DOES commit correctly as long as you fire both `input` and `change`, then click Submit natively:

```javascript
var ed = window.tinymce.editors[0];
ed.focus();
ed.setContent('COMMENT');
ed.fire('input');
ed.fire('change');
var b = document.getElementById('comment_submit_button');
['pointerdown','mousedown','pointerup','mouseup','click'].forEach(function(type){
  b.dispatchEvent(new MouseEvent(type, {bubbles:true, cancelable:true, view:window}));
});
'done';
```

Note: the on-screen "0 words" counter under the input box does NOT update from `.fire()` events
and will still read "0 words" even after a successful post - this is a stale display artifact,
not a signal that the post failed. Verify with the check below instead of trusting the counter.

**Do NOT use a synthetic `b.click()` or manually-dispatched pointer/mouse events for Submit -
both are unreliable.** `b.click()` frequently no-ops right after `setContent()` even though
`disabled` reads false, and hand-built `dispatchEvent(new PointerEvent(...))` sequences are
*still* intermittent (verified repeatedly Jul 4 2026 - sometimes needs 2-3 retries, occasionally
never lands no matter how many synthetic events are layered on).

**The reliable method is `browser_action_input` with a CSS selector** (the MCP tool's own
selector-based click), which sends a real trusted input event rather than a page-script-dispatched
one:

```
browser_action_input(tabId, action: "click", selector: "#comment_submit_button")
```

This is still element-based (no x/y coordinates to compute or maintain), and worked on the first
try in every case where the `execute_script`-dispatched event sequence had failed 2+ times. Use
`execute_script` for `setContent()`/`.fire()` on the editor, then switch to `browser_action_input`
with the selector for the Submit click itself. Always verify with the check below.

**When grading two tabs at once, `browser_action_input` only works reliably on the currently
ACTIVE tab.** If you clicked in tab B last, tab A's `browser_action_input` click will hang with
"page JS may still be busy - actionability check timed out" even though the button is visible,
enabled, and in-viewport (verified Jul 4 2026) - it is waiting on OS-level focus/foreground state
that a background tab doesn't have. Symptom: `execute_script` on the same tab still works fine
(content, disabled state, etc. all read correctly) but the click never registers. Fix: nothing
wrong with the button - just switch/bring that tab to active before retrying the click (or accept
some serialization: finish tab A's Submit click before doing tab B's). `browser_navigate` on the
inactive tab also makes it active as a side effect - useful if there's no direct "activate tab"
call, but it reloads the page and wipes any unsaved comment/grade state, so only use it as a last
resort and redo the comment+grade from scratch after.

**Combining comment + grade into a single `execute_script` call (saves one round trip) works, but
only if you dispatch the Submit click and set the grade in the same call - do not check "posted"
between them in the same call, since Canvas's comment-post confirmation can lag a beat behind the
synchronous script and a same-call check right after the click can read as `false` even though the
comment lands moments later** (verified Jul 4 2026 - the comment posted correctly even though an
in-call check immediately after the click still read "Draft"). Structure it as: dispatch the
Submit event sequence, then immediately set the grade input in the same script, then return
without checking - verify posted/graded in a SEPARATE follow-up call after the DOM has settled.

**Verify posted (before navigating):**
```javascript
// editor should be cleared, exactly one "Delete comment" with your phrase, and NO "Draft" label
var ed = window.tinymce.editors[0].getContent().replace(/<[^>]*>/g,'').trim();
var del = Array.from(document.querySelectorAll('button,a'))
  .filter(b => /Delete comment/i.test(b.getAttribute('aria-label')||b.textContent||'')).length;
JSON.stringify({ cleared: ed==='', deleteButtons: del, hasDraft: /Draft/i.test(document.body.innerText) });
// posted == cleared:true && deleteButtons increased by 1 && hasDraft:false
```

**WARNING - "Your comment is not posted" dialog:**
If you navigate to the next student while the editor still has unsubmitted text, Canvas shows a
blocking modal offering to save it as a draft. NEVER save as draft - it is not shown to the
student. Verify "posted" above (editor cleared) before navigating.

Suggested feedback phrases by score:
- **5/5** - "Excellent analysis!" or "Outstanding work!"
- **4/5** - "Great work!" or "Strong post!"
- **3/5** - "Good job!" or "Solid effort!"
- **2/5** - "Good start!" or "Nice effort!"
- **1/5** - "Keep working on it!"

### Navigation Between Students (Discussion)

Identical to quiz SpeedGrader - use button[4] for Next Student:

```javascript
document.querySelectorAll('button')[4].click();
```

**Wait 30 seconds after clicking Next Student** before running any scripts - discussion posts
take longer to load in the iframe than quiz submissions.

### Most Efficient Per-Student Script (Discussion) - VERIFIED

All steps condensed to 3 script calls + 2 sleeps per student:

**Call 1 - Fetch full submission:**
```javascript
var iframeDoc = document.getElementById('submission-preview-iframe').contentDocument;
var nameEl = document.body.innerText.match(/●\s*([^\n]+)\n/);
JSON.stringify({ name: nameEl ? nameEl[1] : 'unknown', text: iframeDoc.body.innerText.substring(0, 8000) });
// If text > 8000 chars, run a second call with .substring(8000)
```

**Agent grades** (no tool call needed - pure reasoning against rubric)

**Call 2 - Post the COMMENT FIRST (comment before grade):**
- Pure element/API, no coordinate clicks: `tinymce.editors[0].setContent()` + fire `input`/`change`
  events, then `document.getElementById('comment_submit_button').click()`. See the verified method
  above - the "0 words" counter staying at 0 after posting is a stale display, not a failure signal.

**Call 3 - Verify posted, THEN set the grade:**
```javascript
var ed = window.tinymce.editors[0].getContent().replace(/<[^>]*>/g,'').trim();
var del = Array.from(document.querySelectorAll('button,a'))
  .filter(b => /Delete comment/i.test(b.getAttribute('aria-label')||b.textContent||'')).length;
if (ed === '' && del > 0) {
  // comment posted -> now set grade (auto-saves)
  var input = document.querySelector('input[id^="TextInput"]'); // "Grade out of N" box (see Corrections item 1)
  var setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  setter.call(input, '5');  // replace with actual score
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, bubbles: true }));
  input.blur();
  JSON.stringify({ posted: true, grade: input.value });
} else { JSON.stringify({ posted: false, editorText: ed }); }  // re-try comment if not posted
```

**Then update tracker (only if the name exists on the tracker) and navigate to next student.**

Total tool calls per student: ~6 (fetch, click+type comment, submit, verify+grade, tracker, next)

### Complete Per-Student Workflow (Discussion)

```
1. Read iframe text: iframeDoc.body.innerText (two calls if >6000 chars)
2. Identify initial post (first block) and peer responses (subsequent blocks)
3. Grade against rubric
4. Post the COMMENT FIRST: click the comment iframe, type the phrase, click comment_submit_button
5. Verify posted (editor cleared, one new "Delete comment", no "Draft")
6. THEN set the total score via nativeInputValueSetter on the "Grade out of N" input (auto-saves)
7. Update tracker only if the name is on it (skip students not on the tracker - other TAs' work)
8. Navigate: document.getElementById('next-student-button').click() (or prev-student-button)
9. Wait for the iframe to load, confirm the correct student, repeat
```

---

## GENERIC CASE STUDY / ASSIGNMENT GRADING

Use this section for grading any assignment in SpeedGrader where the score is a single total
(not per-question), e.g. case studies, discussions, projects. The grade / comment / submit /
navigation mechanics below are the same regardless of submission type; only the READ step
depends on how the submission is rendered.

The current rubric and points live in **AGENTS.md** and the user's current assignment prompt. Re-read them each assignment. For Canvas comments and save order, follow the Current Case-Study Workflow at the top of this file; do not post an internal scoring report.

> NOTE: Submissions come in different shapes (webpage/discussion text rendered in the iframe,
> PDF previews, code-based, etc.). Only the **webpage/discussion text** shape has been
> characterized and verified live so far - see the READ method below. For other shapes, FIRST
> inspect the page (screenshot + the Step 0 probe) to learn how that type is actually rendered,
> then document the verified method here. Do NOT assume selectors for a shape you have not seen.

### Step 0 - Inspect an unfamiliar submission (run once per new assignment type)

```javascript
var f = document.getElementById('submission-preview-iframe');
JSON.stringify({
  hasIframe: !!f,
  iframeSrc: f ? f.src : null,                 // hints at type (preview=1, discussion_toggle, file/.pdf)
  bodyStart: f && f.contentDocument ? f.contentDocument.body.innerText.substring(0,200) : 'cross-origin',
  embeds: f && f.contentDocument ? f.contentDocument.querySelectorAll('embed,object,iframe,canvas,pre,code,img').length : 0
});
```
**Never use screenshots** - read DOM text only. Once you know how the type renders, add a verified
READ method for it here.

### READ method - Webpage / discussion-board text (VERIFIED)
The post (and any peer replies) render as plain text in the iframe. Read it all in one call;
there is no need to click "view the full discussion" - replies are already in the text as
repeated header blocks (`from [Assignment]` + timestamp + name) with later timestamps.

```javascript
var d = document.getElementById('submission-preview-iframe').contentDocument;
d.body.innerText;   // original post + all peer replies; read .substring(8000) for a 2nd page if long
```
- First/longest block = original post. Later blocks = peer responses (count them against the rubric).
- Identify replies by extra header blocks / later timestamps, NOT by name (same name repeats).
- If `contentDocument` is cross-origin (rare), grab `iframe.src` and `browser_navigate` to it (Approach B above), read, then navigate back to SpeedGrader WITH `&student_id=` to keep position.

### Step 1 - Get the student name
Name comes from the SpeedGrader header, not the submission body:
```javascript
document.querySelector('[data-testid="student-select-trigger"]').textContent.trim();
// Returns e.g. "ARAhsan Ijaz Rao"
```

### Step 2 - POST COMMENT FIRST (CRITICAL: comment before grade)
- Grade input id is DYNAMIC (e.g. `TextInput___4`) - use `querySelector('input[id^="TextInput"]')`.
  Do NOT use `input[type="text"]`: multi-attempt students render an attempt-picker first (Corrections item 1).
- Comment editor = **`window.tinymce.editors[0]`** - NOT `iframe[id$="_ifr"]` (that matches the wrong editor, verified Jun 29 2026).
- Submit button = stable id `comment_submit_button`.

```javascript
// --- COMMENT FIRST (replace COMMENT with plain text, no HTML needed) ---
var ed = window.tinymce.editors[0];
ed.focus();
ed.setContent('COMMENT');
ed.fire('input');
ed.fire('change');
var b = document.getElementById('comment_submit_button');
b.scrollIntoView({block:'center'}); b.focus(); b.click();
'done';
```

### Step 3 - Verify posted, resubmit once if still draft
```javascript
var m = document.body.innerText.match(/Assignment Comments[\s\S]{0,400}/);
var t = m ? m[0] : '';
t.includes('Dinesh Yadav') ? 'Posted' : 'Not posted - retry';
```
If not posted: `document.getElementById('comment_submit_button').click();`

### Step 3b - SET GRADE (only after comment confirmed posted)
> Use `input[id^="TextInput"]`, NOT the first text input - see Corrections item 1 above.
```javascript
var input = document.querySelector('input[id^="TextInput"]');
var setV = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;
setV.call(input, 'SCORE');
input.dispatchEvent(new Event('input',{bubbles:true}));
input.dispatchEvent(new Event('change',{bubbles:true}));
input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',keyCode:13,bubbles:true}));
input.blur();
input.value; // verify
```

### Step 4 - Next / previous student
```javascript
document.querySelector('[data-testid="next-student-button"]').click();      // next
document.querySelector('[data-testid="previous-student-button"]').click();  // previous
// Fallback if testid fails: document.querySelectorAll('button')[4].click();
```
After clicking Next, the submission reloads - give it a moment, then re-read (Step 0/Shape).
If a "comment not posted / save as draft" modal appears, click **Cancel**, finish submitting
(Step 2/3), then navigate. **Never click Proceed** - it saves a draft instead of posting.

### Per-student loop
```
1. Read submission (verified method above; inspect first if it is a new/unfamiliar type)
2. Get student name (Step 1) - for reference only
3. Grade against CLAUDE.md rubric (pure reasoning, no tool call)
4. POST COMMENT FIRST (Step 2)
5. Verify posted, resubmit if not (Step 3)
6. SET GRADE after comment confirmed (Step 3b)
7. Next/previous student (Step 4); repeat
```
Note: GRADING_TRACKER.md is only a roster reference if you get lost - no need to update it per student.

---

## OFFLINE PDF-REPORT GRADING (not Canvas SpeedGrader)

Use this workflow for downloaded PDF reports. This section supersedes older offline examples. Current `AGENTS.md`, the assignment instructions, FAQ, and rubric determine scoring. Browser discussion/exam examples elsewhere in this file do not define PDF-report feedback.

### Folder layout
```
submissions/original/<base>.pdf          # original report
submissions/original/<base>.txt          # grading feedback, same basename
submissions/processed/<base>/
  <base>.md                             # extracted report
  <base>_tables.md                       # table fallback
  images/                               # extracted figures
```

### Prepare once
1. Read the current `AGENTS.md` completely. Confirm it matches the current instructions, FAQ, and scoring rubric. Historical reference solutions and feedback do not add requirements.
2. Inventory the submitted PDFs and optional supporting files. Match exact basenames and student IDs, accounting for optional LATE filename tokens. Do not mix students or submission attempts.
3. Extract PDFs once using `python3 scripts/pdf_extractor.py --batch submissions/original/`. Check that every assigned PDF has usable output. Do not assume extraction was already done.
4. If parallel grading is requested, create non-overlapping batches of student PDFs before starting workers. Each worker reads AGENTS.md and owns only its assigned feedback files. Prepare extraction before workers begin; workers do not edit shared guides or the tracker.

### Grade each report
1. Read the complete extracted markdown. Use `_tables.md` when columns or tables appear broken.
2. Visually inspect every rubric-relevant graph, checking axes, legends, values, and required components. Extracted embedded images may omit vector graphs; render original PDF pages when needed.
3. Verify unclear text, missing tables, or corrupted numbers against the original PDF. Use a supported PDF reader or PyMuPDF/pdftoppm rendering plus image inspection. Never guess numbers or penalize extraction failures.
4. Missing markdown text does not prove a screenshot. Verify the original PDF text layer and rendered content before a screenshot deduction. Graph images are allowed when the assignment permits them.
5. Score against the exact rubric substeps. Allow documented alternative methods and minor rounding/random-sampling differences. Credit equivalent reasoning and avoid duplicate penalties for the same conceptual gap. Do not impose historical penalties absent from the current requirements.
6. Check arithmetic internally. For current AI/ML Part 1, content totals 92, award all 8 presentation points per instructor direction, and subtract applicable verified general penalties to produce a final /100 score. Do not apply an additional presentation deduction. Other assignments must use their own current point rules.
7. A LATE filename alone does not establish the late penalty or account for extensions. Flag missing PDFs and unresolved rubric/calculation ambiguities for coordinator review before finalizing affected scores.

### Write one concise feedback file
Write `submissions/original/<base>.txt`, beside the matching PDF. Do not write grading feedback into `processed/` or overwrite another student's file.

For this workflow the feedback file contains ONLY:
- `Score: NN/MAX`
- A blank line and one `[-X] Step N.M: short factual reason` per deduction, using the exact rubric substep when applicable.
- A blank line and brief natural praise.

Example:
```
Score: 97/100

[-1] Step 2.1: Missing an explanation of the encoding's limitations.
[-2] Step 6.5: Missing an explanation of how bias could be quantified.

Good work!
```

Full credit:
```
Score: 100/100

Excellent work!
```

No student-name heading, individual step scores, detailed internal report, evidence quotes, notes section, or separate Canvas-comment section. Keep scoring calculations internal. Describe what is missing or wrong rather than giving generic instructions to improve. Brief praise can vary naturally. Follow AGENTS.md if a future assignment explicitly changes this format.

### Verify and finish
- Confirm each feedback file matches its source PDF and assigned student.
- Confirm deduction amounts sum to `MAX - score` and each deduction is supported by the rubric and submission.
- Reconcile completed, missing, and flagged submissions; check for overlap or omitted students across parallel batches. Review ambiguous cases and consistency across similar answers before declaring completion.
- Keep `GRADING_TRACKER.md` unchanged unless the user explicitly asks for updates. Keep unresolved coordinator flags separate from student feedback files.
- This is offline grading. The instructor reviews the feedback files and enters Canvas scores unless Canvas posting is separately requested.

---

## Output & Tracking

The agent should maintain local records of grading progress. Recommended structure:
- **Grading reports** - one file per student with scores and deduction reasons (format defined in rubric/CLAUDE.md)
- **Progress tracker** - a checklist to track which students have been graded
- These are defined by the specific grading task, not this pipeline document
