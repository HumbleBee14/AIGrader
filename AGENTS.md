# AIGrader - CS-6603 Spring 2026

---

## Written Critique Assignment #2: What-If Tool (65 points)

### Source documents
- Instructions: `Rubric/What If Tool - Instructions.pdf`
- Rubric: `Rubric/What If Tool - Rubric.pdf`
- FAQs: `Rubric/What If Tool - FAQs.pdf`

---

## Context: what students did

### Readings required
- *Weapons of Math Destruction*, Ch. 10 (The Targeted Citizen: Civic Life)
- ProPublica "Machine Bias" article (COMPAS risk-assessment investigation)
- "The What-If Tool: Code-Free Probing of Machine Learning Models" (Google AI Blog)

### Procedure
1. Navigate to Google's What-If Tool: https://pair-code.github.io/what-if-tool/
2. Run the **COMPAS Recidivism Classifier** notebook demo: https://colab.research.google.com/github/pair-code/what-if-tool/blob/master/WIT_COMPAS.ipynb
   - If TensorFlow/Python version errors: set Runtime to 2025.07, restart session, install `tensorflow==2.15` and `protobuf==3.20.*`
3. Under "Invoke What-If Tool for test data and the trained models", open **Performance & Fairness**:
   - Ground Truth Feature: `recidivism_within_2_years`
   - Slice by: `race`
   - Fairness option: `Equal accuracy`
4. Observe that equal-accuracy thresholds produce **similar accuracy across slices but different FP / FN rates** (ProPublica's core COMPAS finding).
5. Write a 3-page JDF-format PDF report answering 9 questions.
6. Submit as `GTuserName_WrittenCritique_2.pdf` (e.g., `Joyner03_WrittenCritique_2.pdf`).

---

## FAQs (from `What If Tool - FAQs.pdf`)

**Q3 & Q4 - selecting rates:**
- Students may select **one OR multiple rates** for bias mitigation / fairness, as long as each selection is justified. Do not penalize for picking multiple.

**Q6 & Q7 - threshold screenshots:**
- Screenshots **DO count** toward the 3-page limit.
- Thresholds must be **custom** (not the tool's automatic settings).

**Paper format:**
- The paper does **not** need to be a formal essay. Numbered sections matching the assignment are highly recommended (makes grading easier; correct answers get missed less often).
- References and appendices do **NOT** count toward the 3-page limit.
- Abstract, introduction, and conclusion are **NOT** required - students can start with the responses.
- JDF subheadings should be used to identify sections and steps.

---

## Rubric (65 points total)

### Format deductions (applied before question scoring)

| Violation | Deduction |
|---|---|
| Going to the 4th page | -4 |
| Each additional page past page 4 | -2 per page |
| Much less than 1 full page | -4 |

Rules: **exactly 3 pages, single-space, 11-point font**. Screenshots count toward the limit; references/appendices do not.

### Question scoring (65 pts)

| # | Question | Pts | Breakdown |
|---|---|---|---|
| **Q1** | Define **false negative**, **false positive**, and **accuracy rates** in own words | **6** | FN (+2), FP (+2), accuracy (+2) |
| **Q2** | Define **bias** based on this dataset; define **fairness** based on this dataset; explain the **difference** | **14** | bias (+5), fairness (+5), difference (+4) |
| **Q3** | Which of the 3 rates should be considered to help **mitigate bias**? Why? | **5** | rate (+2), reasoning (+3) |
| **Q4** | Which of the 3 rates should be considered to **ensure fairness**? Why? | **5** | rate (+2), reasoning (+3) |
| **Q5** | Are the rates you selected for bias and fairness the **same**? Why/why not? | **5** | same? (+2), reasoning (+3) |
| **Q6** | Change thresholds to mitigate bias. What happens to the **other two** rates? Do results impact any groups negatively? Include snapshot | **10** | effect on other 2 rates (+5), group impact (+3), snapshot (+2) |
| **Q7** | Change thresholds to ensure fairness. What happens to the **other two** rates? Do results impact any groups negatively? Include snapshot | **10** | effect on other 2 rates (+5), group impact (+3), snapshot (+2). **If Q3 = Q4, mentioning "same as Q6" gets full 10 pts - explicit per rubric** |
| **Q8** | Is mitigating bias AND ensuring fairness at the same time difficult? Why/why not? | **5** | answer (+2), reasoning (+3) |
| **Q9** | Would your assessment and definitions apply if a **different dataset** was selected? Why/why not? | **5** | answer (+2), reasoning (+3) |

**Subtotal: 65** -> apply format deductions on top.

---

## Deduction reference (from previous semester grading)

Use these as **reference for typical deductions**, not rigid rules. They help catch common mistakes and keep wording consistent across students. Adapt wording to the specific issue you see in each paper.

### Q1 Definitions (6 pts)
- `[-2] Q1 - missed defining false negatives in own words`
- `[-2] Q1 - missed defining false positives in own words`
- `[-2] Q1 - did not adequately explain accuracy rates`

### Q2 Bias and Fairness (14 pts)
- `[-5] Q2 - did not define bias specific to this dataset`
- `[-5] Q2 - fairness definition is vague and lacks applicability to COMPAS`
- `[-4] Q2 - did not explain the difference between bias and fairness clearly`

### Q3 Metric for Bias Mitigation (5 pts)
- `[-2] Q3 - did not specify which metric is most important for mitigating bias`
- `[-3] Q3 - weak justification for the selected metric` *(or)*
- `[-3] Q3 - selected false negative rate but reasoning not tied to dataset's context`

### Q4 Metric for Fairness (5 pts)
- `[-2] Q4 - did not specify which metric is most important for fairness`
- `[-3] Q4 - justification for fairness metric is incomplete`

### Q5 Comparison (5 pts)
- `[-2] Q5 - did not explicitly state whether metrics for bias and fairness are the same`
- `[-3] Q5 - reasoning for differences (or lack thereof) is missing`

### Q6 Bias Threshold Change (10 pts)
- `[-5] Q6 - did not explain how adjusting thresholds affects the other rates`
- `[-3] Q6 - failed to discuss group-specific impacts of threshold adjustments`
- `[-2] Q6 - snapshot of adjusted thresholds missing`
- `[-7] Q6 - no answer to what happens to the other two rates, no group impact discussion` *(combined)*

### Q7 Fairness Threshold Change (10 pts)
- `[-5] Q7 - did not explain how threshold adjustments for fairness affect other rates`
- `[-3] Q7 - did not discuss negative impacts on groups`
- `[-2] Q7 - snapshot not included`

### Q8 Difficulty of Bias + Fairness Together (5 pts)
- `[-2] Q8 - did not explain whether balancing bias and fairness is difficult`
- `[-3] Q8 - justification for difficulty is weak or missing`

### Q9 Applicability to Other Datasets (5 pts)
- `[-2] Q9 - did not address applicability to other datasets`
- `[-3] Q9 - weak reasoning for adaptability`
- `[-5] Q9 - entirely missing`

### Formatting
- `[-4] exceeded 3-page limit (went to 4th page)`
- `[-4] extended into 5th page` *(stacks with above)*
- `[-4] submission is double-spaced instead of single-spaced`
- `[-4] much less than 1 full page`

### Common positive feedback phrases
Vary across students - pick whichever fits:
- "Excellent analysis."
- "Excellent analysis. Good job."
- "Good job!"
- "Good work!"
- "Great analysis!"
- "Great work!"
- "Solid effort!"
- "Nice effort!" (for lower scores)

---

## Grading principles

- **Be lenient on paraphrasing** - definitions in "own words" doesn't require radical rewording, just not copy-paste.
- **Q2 must be dataset-specific** - generic bias/fairness definitions without connecting to COMPAS/recidivism lose points within the +5/+5 allocations.
- **Accept multiple rates if justified** - per FAQ, students can pick FP alone, or FP+FN, or all three, as long as each is explained.
- **Q7 "same as Q6" shortcut is legitimate** - per rubric. Don't deduct for missing rerun analysis if Q3 = Q4.
- **Screenshot check** - must show custom thresholds, not defaults. Missing snapshot = -2. If it's a default-looking screenshot with no custom values, flag in reasoning but judge on content.
- **Don't double-penalize** - weak Q3 reasoning that propagates into Q6 = one deduction (on Q3), not two.
- **Q8/Q9 reward thoughtful reasoning** regardless of final conclusion - there's no single right answer.
- **Sections labeled** per FAQ recommendation - if not labeled and you struggle to find an answer, deduct for the missing content rather than formatting.

---

## Comment format (Canvas SpeedGrader)

```
[-X] Q# - short justification
[-Y] Q# - short justification
[-Z] formatting reason if any

Good job!
```

Rules:
- Full marks -> just the feedback line, no deduction entries
- Never include the score inside the comment (grade box is separate)
- Never use em-dashes; use hyphens, commas, periods
- One short line per deduction
- Vary the closer

### Positive feedback tier (on the 65-point scale)
| Score | Phrase |
|---|---|
| 62-65 | "Excellent analysis." / "Great analysis!" / "Excellent work!" |
| 55-61 | "Good work!" / "Great work!" |
| 45-54 | "Good job!" / "Solid effort!" |
| Below 45 | "Nice effort!" |

---

## End-to-end workflow

**Step 0 - Grab all submissions in one shot**
Use `scripts/canvas_grab.js`. Open Canvas in browser, logged in. Edit `CONFIG` at top (courseId, assignmentId, rangeStart/rangeEnd or namePrefixes). Paste into DevTools console. `manifest.txt` + all PDFs named `<Last, First>__<original>.pdf` land in the browser Downloads folder. Click "Allow" on Chrome's batch-download prompt. Alternatively set `window.CANVAS_GRAB_CONFIG = { ... }` before pasting. See `scripts/README.md` for the full blob-download explanation and troubleshooting.

**Step 1 - Move PDFs into project folder**
```bash
mv ~/Downloads/*WrittenCritique_2*.pdf ./files/original/
```

**Step 2 - Read PDFs. Two options:**

A) Extract to markdown + images (preferred for batch):
```bash
python scripts/pdf_extractor.py --batch ./files/original/
```
Outputs to `files/original/extracted/<Last, First>__<filename>/`:
- `<name>.md` - text + tables as markdown (READ THIS for Q1-Q9 answers)
- `<name>_tables.md` - pdfplumber tables fallback
- `images/page##_img##.png` - all embedded figures (CHECK THESE for Q6 and Q7 threshold snapshots)

B) Read PDF inline via the Read tool (no setup, useful for spot-checks):
```
Read tool with pages: "1-3" on files/original/<Last, First>__<filename>.pdf
```
Visual rendering shows text + embedded screenshots in one pass.

### Evaluation checklist per student

For each student at `files/original/extracted/<Last, First>__<filename>/`:
1. **Read** `<name>.md` to evaluate Q1-Q9 text content against the rubric.
2. **Check** `images/` folder to verify Q6/Q7 threshold screenshots exist.
3. **Evaluate** whether images show **custom-adjusted** thresholds (not the tool's default equal-accuracy values).
4. **Write** `canvas_comment.txt` into the same folder (alongside `<name>.md`).
5. **Mark** the student `[x]` in `GRADING_TRACKER.md` (batch update every 6-8 students).

### Fallback: read the original PDF if markdown looks broken

If the extracted `<name>.md` has OCR garble, garbled characters, missing sections, or clearly doesn't match what a 3-page critique should look like (e.g., the whole thing is one character-salad paragraph), **fall back to reading the original PDF directly**:

```
Read tool with pages: "1-3" on files/original/<Last, First>__<filename>.pdf
```

The Read tool renders each page as an image so you see exactly what the grader would see on Canvas. Use this whenever extraction quality makes grading unreliable. Log the fallback in `anomalies.txt` so the pattern is visible at end-of-run review.

### Common "don't mistakenly deduct" traps

- **Q7 with same rate as Q3/Q4**: If the student picked the same rate for bias and fairness and explicitly wrote "same as Q6" (or equivalent), they get full 10 pts on Q7 without a second screenshot. The rubric explicitly allows this. **Do not deduct `-2` for a "missing" Q7 snapshot in this case.**
- **One combined screenshot covering both Q6 and Q7**: Some students put a single threshold-window snapshot at the end and reference it from both questions. If Q3 = Q4, that single image satisfies both requirements.
- **Screenshot on a later page vs. inline with the question**: The rubric only says "include a snapshot", not "place it in a specific spot". If the image is anywhere in the 3-page limit (or in referenced appendix pages), it counts.
- **Brief answers that still hit all sub-items**: Rubric points are mechanical - each sub-item has specific pts. Brevity alone is not a deduction; missing an explicit sub-item is.

### Images are mandatory for grading this assignment

Q6 (+2) and Q7 (+2) each require a **snapshot of the custom thresholds** = 4 points total tied to images. Per FAQ, thresholds must be **custom**, not the tool's automatic/default settings.

**Screenshot presence rules** (explicit from the rubric):

| Scenario | Q6 snapshot | Q7 snapshot | Outcome |
|---|---|---|---|
| Q3 rate **≠** Q4 rate (different) | **Required** | **Required** | Both must be present. Missing one = `-2` on that question. |
| Q3 rate **=** Q4 rate (same) AND Q7 says "same as Q6" | **Required** | Not required | Rubric explicitly allows: *"If you selected the same rates for bias and fairness, there is no need to rerun the analysis, just mention that here"* - full 10 pts on Q7. |
| Q3 rate **=** Q4 rate but student reran with a second snapshot anyway | **Required** | Accept as-is | Full 10 pts on Q7. |
| No Q6 snapshot at all | - | - | Always `-2 Q6 - snapshot missing` |
| No Q7 snapshot AND Q3 ≠ Q4 AND no "same as Q6" note | - | - | `-2 Q7 - snapshot missing` |

When using `pdf_extractor.py`, **always check the `images/` folder** for each student. Confirm:
1. At least one custom-threshold screenshot is present.
2. A second one is present if Q3 ≠ Q4.
3. The screenshot actually shows **manually adjusted thresholds** (custom values), not the demo's default equal-accuracy thresholds. A student pasting the default Performance & Fairness overview does not satisfy "custom thresholds".

**Step 3 - Grade each PDF locally, write canvas_comment.txt per student.** No SpeedGrader interaction needed - the user will copy-paste each `canvas_comment.txt` into Canvas themselves. Batch-update `GRADING_TRACKER.md` every 6-8 students.

> This assignment is graded **offline** (PDF reports, no auto-submit to Canvas). For browser-based grading workflows (iframe reads, Canvas DOM selectors, SpeedGrader grade+comment+submit JS, next/previous navigation, two-tab alternating workflow), see `GRADING_AGENT_PIPELINE.md`.

---

## Tracking & per-student output

- **`GRADING_TRACKER.md`** - batch-update `[x]` every 6-8 students (not every single one).
- **`canvas_comment.txt`** - **one per student**, written into that student's extracted folder at `files/original/extracted/<Last, First>__<filename>/canvas_comment.txt`. Copy-paste-ready Canvas comment. See format below.
- **`anomalies.txt`** - common file at repo root. Only log genuine anomalies (missing submission, broken PDF extraction that forced fallback to PDF reading, suspected plagiarism, empty file, wrong file name, wrong assignment submitted, etc.). Do NOT use this for normal deductions - those go in the student's `canvas_comment.txt`.

### canvas_comment.txt format

Kept simple so it can be copy-pasted straight into the Canvas comment box. First line is the total score, then one short deduction per line if any, then a blank line + 2-word feedback closer.

**Pattern:**
```
Score: X/65

[-N] Q# - one-line justification
[-N] Q# - one-line justification

<short feedback>
```

Rules:
- One deduction per line, always prefixed with `[-N]`
- Short - one sentence or phrase, max two
- Refer to Step/Question by number so the student can locate it
- Blank line between deductions list and the feedback closer
- Full marks -> just the Score line + feedback

### Sample canvas_comment.txt files

**Sample 1 - perfect submission**
```
Score: 65/65

Excellent analysis!
```

**Sample 2 - minor deductions**
```
Score: 60/65

[-3] Q5 - reasoning for differences between metrics is missing
[-2] Q7 - snapshot of thresholds not included

Good job!
```

**Sample 3 - multiple content issues**
```
Score: 52/65

[-5] Q2 - bias definition not specific to this dataset
[-3] Q4 - weak justification for fairness metric choice
[-2] Q6 - snapshot missing
[-3] Q9 - did not adequately address applicability to other datasets

Good job!
```

**Sample 4 - format violation + content issues**
```
Score: 54/65

[-4] exceeded 3-page limit (went to 4th page)
[-3] Q2 - did not clearly explain the difference between bias and fairness
[-4] Q6 - no discussion of group impact and snapshot missing

Good job!
```

**Sample 5 - substantial missing content**
```
Score: 45/65

[-7] Q6 - no answer to what happens to the other two rates, no group impact discussion
[-5] Q9 - entirely missing
[-3] Q5 - did not explicitly compare bias and fairness metrics
[-2] Q7 - snapshot missing

Good efforts!
```

**Sample 6 - Q3=Q4 shortcut (full credit on Q7)**
```
Score: 63/65

[-2] Q1 - accuracy rate definition too brief

Excellent analysis.
```
(Student picked same rate for Q3 and Q4, Q7 correctly said "same as Q6" - no Q7 snapshot needed.)
