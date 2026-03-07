# Canvas Automation Pipeline - Roopik MCP Browser Tools

## Overview

This document describes how an AI agent can navigate, read, and write within Canvas LMS
using Roopik MCP browser tools. It covers SpeedGrader structure, DOM traversal, iframe bypass,
score/comment input, student navigation, and batch content extraction.

The techniques apply to any Canvas grading workflow: exams, case studies, manual reviews,
comment-based feedback, or any submission type accessible through SpeedGrader.

**Tested and verified** on Georgia Tech Canvas (gatech.instructure.com) with 752 students.
The exam grading example below is the most complex case (quiz with spacers, score inputs,
batch extraction) but the navigation and DOM patterns apply to all Canvas grading.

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

## The iframe Bypass Technique

### The Problem
Canvas SpeedGrader loads student submissions inside an `<iframe id="submission-preview-iframe">`.
Browser Same-Origin Policy blocks `iframe.contentDocument` access from the parent page.

### The Solution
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
// Move to next student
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

**WARNING:** The dropdown uses React lazy rendering - student list items only exist in DOM
while the dropdown is open. You must open the dropdown first, then read/click items in a
separate `browser_execute_script` call. If you try to open and click in the same script,
the items may not have rendered yet.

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

## Important Notes

- **Always confirm with user before clicking "Update Scores"** - writes real grades
- The `preview=1` URL parameter enables grading mode with score inputs
- Score inputs accept decimals (e.g., "1.5")
- Comments can be written per-question via `question_comment_[QID]` textareas (see `writeScores()` in `grading_scripts.js`). Whether to use comments is determined by the grading rubric (CLAUDE.md), not this document.
- Auto-graded questions (MCQs) already have scores - do NOT overwrite them
- The `gradeMap` indices may differ if exam structure changes - always rediscover
- `data-testid` selectors are the most reliable way to interact with Canvas UI elements
- Always prefer DOM reads over screenshots for verification
- `dispatchEvent` with both `input` and `change` events is required for Canvas to register value changes

## Output & Tracking

The agent should maintain local records of grading progress. Recommended structure:
- **Grading reports** - one file per student with scores and deduction reasons (format defined in rubric/CLAUDE.md)
- **Progress tracker** - a checklist to track which students have been graded
- These are defined by the specific grading task, not this pipeline document
