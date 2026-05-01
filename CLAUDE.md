# CS 6603: AI, Ethics, and Society – Final Project Grading Guide

## Project Overview

**Goal:** Students explore bias mitigation techniques by training models on original and bias-mitigated datasets, computing fairness metrics to assess effectiveness.

**Group Requirements:**
- Teams of 1-4 members
- Team of 1: Step 5 (Analysis) **NOT required**
- Teams 2-4: Step 5 **REQUIRED** (deduct 10 pts if missing for group grade; deduct 9 pts per team member with "No Response")


**Regulated Domains (Required):** Credit, Education, Employment, Housing/Public Accommodation

---

## RUBRIC (100 pts total)

### Step 1: Dataset Selection (14 pts)

**Scoring Breakdown:**
- Dataset selection (1 pt)
- Regulated domain specified (1 pt)
- Observations ≥ 500 (2 pts)
- Number of variables listed (2 pts)
- Dependent variables ≥ 2 (2 pts)
- Protected class variables ≥ 2 (2 pts)
- Protected class variables explicitly identified in text (2 pts)
- Legal precedence/law for each protected class (2 pts)

**Common Deductions (from last year):**
- [-14]: Reused a prohibited dataset (see blacklist below)
- [-1]: Did not specify the regulated domain
- [-2]: Fewer than 500 observations
- [-2]: Did not list total variable count
- [-2]: Fewer than 2 dependent variables
- [-2]: Fewer than 2 protected class variables
- [-2]: Did not identify which variables map to protected classes
- [-2]: Did not include legal precedence/laws (Civil Rights Act, FCRA, EEOC, Fair Housing Act, etc.)

**Blacklist (NOT ALLOWED):**
- Mental Health in Tech Survey
- Hospital Inpatient Discharges (SPARCS)
- California Custody Deaths
- Toxicity-per-attribute (unintended-ml-bias-analysis)
- Google News (Word2Vec)
- German Credit Data
- Taiwan Credit Card
- Portuguese Bank Marketing
- Compas (ProPublica)
- Adult Census Income
- UCI Census Income
- IBM HR Analytics (Attrition)

**Derived Dependent Variables:** Allowed if created directly from dataset variables (e.g., `approved = credit_score > 600 AND good_payment_history`). Must be noted in report.

---

### Step 2: Dataset Exploration (22 pts)

**2.1 Protected Class Subgroups Table (6 pts)**
- Document relationship between protected class members and membership categories
- Must include at least 2 protected class variables in table
- **Common Deduction:** [-6] if missing or incomplete

**2.2 Discretization Table (4 pts)**
- Map subgroup values to discrete numerical categories
- Must include at least 2 independent variables
- Example:
  ```
  | Variable | Subgroup | Value |
  |---|---|---|
  | Gender | Male | 0 |
  | Gender | Female | 1 |
  | Age | Young | 0 |
  | Age | Old | 1 |
  ```
- **Common Deduction:** [-4] if missing; [-2] if incomplete discretization

**2.3-2.4 Frequency Tables + Histograms (6 pts + 6 pts)**
- Frequency tables for each protected class × dependent variable combination
- At least 4 histograms derived from frequency tables
- Tables must show counts (not proportions, unless also showing counts)
- **Common Deductions:**
  - [-6]: Frequency tables missing
  - [-6]: Fewer than 4 histograms
  - [-3]: Using stacked bar graphs instead of histograms (incorrect visualization)

**Data Handling:** Up to team discretion (drop NaN vs. impute); must be noted in report.

---

### Step 3: Fairness Metric Selection & Pre-Processing (31 pts)

**3.0 Code (7 pts)**
- All Step 3 code must be included in `.ipynb` file
- **Deduction:** [-7] if code missing

**3.1 Protected Class & Privileged/Unprivileged Groups Table (6 pts)**
```
a. Protected class variable selected (2 pts)
b. Privileged/unprivileged groups/values for each (2 pts)
c. Pre-processing bias mitigation function selected (2 pts)
```
- Examples of mitigation algorithms: Reweighting, Disparate Impact Remover, threshold optimization
- **Common Deductions:**
  - [-2]: No protected class specified
  - [-2]: Privileged/unprivileged groups not defined for both protected classes

**3.2 Fairness Metrics on Original Dataset (8 pts)**
- Select 2 fairness metric algorithms (e.g., Statistical Parity Difference, Disparate Impact, Equal Opportunity, Demographic Parity)
- Compute for: 2 fairness metrics × 2 protected classes × 2 dependent variables = **8 values total**
- Must include all 8 in a table
- **Common Deductions:**
  - [-4]: Metrics for Algorithm 1 missing
  - [-4]: Metrics for Algorithm 2 missing

**3.3 Pre-Processing Transformation (stated implicitly in 3.1)**
- Apply selected bias mitigation algorithm to create transformed dataset

**3.4 Fairness Metrics on Transformed Dataset (8 pts)**
- Compute same 2 fairness metrics on transformed dataset
- Same format: 2 fairness metrics × 2 protected classes × 2 dependent variables = **8 values total**
- **Common Deductions:**
  - [-4]: Fairness metrics for Algorithm 1 on transformed dataset missing
  - [-4]: Fairness metrics for Algorithm 2 on transformed dataset missing
  - [-4]: Table incomplete; should contain 8 values

---

### Step 4: Bias Mitigation & Classification (33 pts)

**4.0 Code (7 pts)**
- All Step 4 code must be included in `.ipynb` file
- **Deduction:** [-7] if code missing

**4.1-4.3 Original Dataset Processing (6 pts)**
```
a. Privileged/unprivileged groups stated (2 pts)
b. Dependent variable selected for training (2 pts)
c. Fairness output for original dataset after classification (2 pts)
```
- Train/test split: 70-30%, 80-20%, or 50-50% (team choice)
- Compute same 2 fairness metrics on **testing** data
- **Common Deductions:**
  - [-2]: Privileged/unprivileged groups not specified
  - [-2]: Dependent variable not selected for training
  - [-4]: Fairness outputs missing (should have 2 values minimum)

**4.4-4.6 Transformed Dataset Processing (6 pts)**
```
d. Fairness output for transformed dataset after classification (2 pts)
e. Table showing fairness metric changes (2 pts)
f. Change assessment (2 pts)
```
- Split transformed dataset into train/test
- Train classifier on transformed training data
- Compute same 2 fairness metrics on **transformed testing** data
- **Common Deductions:**
  - [-4]: Fairness outputs for transformed dataset missing (should have 2 values)
  - [-2]: Table showing changes missing
  - [-4]: Did not specify positive/negative/no change for metrics

**4.7 Three-Way Comparison Table (8 pts)**
Must include **all three** datasets with positive/negative/no change indicators:

```
| Fairness Metric | Original Dataset | Transformed Dataset | Original Testing (Post-Classifier) | Transformed Testing (Post-Classifier) |
|---|---|---|---|---|
| Metric 1 | value | value | pos/neg/none | pos/neg/none |
| Metric 2 | value | value | pos/neg/none | pos/neg/none |
```

**Common Deductions:**
- [-4]: Missing positive/negative/no change for transformed dataset (2 values)
- [-4]: Missing positive/negative/no change for original testing dataset (2 values)
- [-4]: Missing positive/negative/no change for transformed testing dataset (2 values)
- [-6]: Table does not separate original testing from transformed testing results
- [-8]: Missing metrics for transformed testing dataset entirely
- [-5]: Code not run; can't validate values against report

**Additional Deductions:**
- [-10]: Missing metrics for the **second protected class** (e.g., only Gender, not Age/Religion)
- [-2]: Did not indicate which privileged/unprivileged group showed change

---

### Step 5: Analysis (No Extra Points; Conditional Penalties)

**Required for teams of 2-4 only. Team of 1: mark "I am a team of one"**

**Content Required:**
1. List all team members
2. Graph fairness metrics from Steps 3.2, 3.4, and 4.5-4.6
3. Which fairness metric is best? (with justification)
4. Individual member responses (separate paragraphs, minimum 4-5 sentences each):
   - Did bias mitigation approaches work? Reasoning?
   - Did any group receive positive advantage?
   - Were any groups disadvantaged?
   - What issues arise from these methods?

**Deductions:**
- [-10]: Team > 1 did not provide group analysis or skipped Step 5
- [-9]: Team member response missing (mark as "No Response" with author name)

---

## Key Deductions Summary

| Deduction | Amount | Trigger |
|-----------|--------|---------|
| Reused prohibited dataset | -14 | Step 1 |
| Missing dataset details (domain, count, vars, protected classes, legal precedence) | -1 to -2 each | Step 1 |
| Missing frequency tables | -6 | Step 2 |
| Missing discretization table | -4 | Step 2 |
| Fewer than 4 histograms | -6 | Step 2 |
| Wrong visualization type (stacked bar vs. histogram) | -3 | Step 2 |
| Missing Step 3 or Step 4 code | -7 each | Step 3/4 |
| Missing fairness metrics | -4 per metric | Step 3 / Step 4 |
| Incomplete three-way table in Step 4 | -6 to -8 | Step 4 |
| Missing second protected class metrics | -10 | Step 4 |
| Missing Step 5 (team > 1) | -10 | Step 5 |
| Team member response missing | -9 | Step 5 |
| Code not run / values unvalidated | -5 | Step 4 |
| Report disorganized / sloppy | up to -10 | Submission |

---

## Grading Checklist Per Student

- [ ] **Step 1:** 7 questions answered cleanly; no prohibited dataset
- [ ] **Step 2:** 2.1 table ✓ | 2.2 discretization table ✓ | 2.3 frequency tables ✓ | 2.4 histograms ✓
- [ ] **Step 3:** Code in .ipynb ✓ | 3.1 table (protected class + priv/unpriv + mitigation) ✓ | 3.2 table (8 values) ✓ | 3.4 table (8 values) ✓
- [ ] **Step 4:** Code in .ipynb ✓ | Original dataset fairness ✓ | Transformed dataset fairness ✓ | **Three-way comparison table with all change indicators** ✓
- [ ] **Step 5 (if team > 1):** Team list ✓ | Graph ✓ | Best metric justification ✓ | Individual responses ✓ (4-5 sentences each)
- [ ] **Format:** PDF named correctly ✓ | Organized and neat ✓

---

## Notes for Graders

1. **Fairness Metrics:** Students may choose any two fairness metrics (Statistical Parity Difference, Disparate Impact, Equal Opportunity, Demographic Parity, Predictive Parity, etc.). All are acceptable as long as both are applied consistently across Steps 3 and 4.

2. **Bias Mitigation Algorithms:** Students may code custom, use AI Fairness 360, What-If Tool, or any package (scikit-learn, etc.). As long as approach is documented in report, flexibility is allowed.

3. **Protected Classes:** Must select exactly 2 for the rest of the project (Step 2.3 specifies this choice).

4. **Dependent Variables:** Must use same 2 dependent variables throughout Steps 3 and 4.

5. **Table Validation:** If Step 4 code is not run, values cannot be validated. Deduct -5 and note in feedback.

6. **Derived Variables:** If a dependent variable is derived, it must be explicitly shown how it's constructed and why.

7. **Data Cleaning:** No points deducted for null handling approach; just must be documented.

---

## Templates from FAQ

**Step 4 Example Table (for reference when grading):**

| Fairness Metric | Original (Pre) | Transformed (Pre) | Original Testing (Post-Classifier) | Transformed Testing (Post-Classifier) | Change? |
|---|---|---|---|---|---|
| Statistical Parity Diff (Metric 1) | 0.15 | 0.08 | 0.12 | 0.05 | positive |
| Disparate Impact Ratio (Metric 2) | 0.72 | 0.85 | 0.80 | 0.92 | positive |
| ... (repeat for both protected classes) | | | | | |

(Students may combine or separate tables as long as all values are present and clearly labeled.)

---

## Last Year's Common Mistakes (Deduction Patterns to Watch)

```
Step 1:
  - Chose a blacklisted dataset (-14)
  - Did not list domain, observation count, or variable count (-1 to -2 each)
  - Protected class variables < 2 (-2)
  - No legal precedence cited (-2)

Step 2:
  - No frequency tables (-6)
  - Missing discretization table (-4)
  - Fewer than 4 histograms (-6)
  - Used stacked bar graphs instead of histograms (-3)

Step 3:
  - No code in .ipynb (-7)
  - Incomplete table structure (fewer than 8 values) (-4 to -8)
  - Metrics computed on original but not transformed dataset (-4 to -8)

Step 4:
  - Code not run; can't validate values (-5)
  - Missing one protected class entirely (-10)
  - Only has original OR transformed metrics, not both (-4 to -8)
  - Three-way table missing or incomplete (doesn't separate original/transformed testing) (-6 to -8)
  - Did not provide positive/negative/no change indicators (-4 per missing indicator)

Step 5:
  - Skipped entirely for team > 1 (-10)
  - Missing team member analysis (-9 per member)
  - Graph not included
```

---

## Grading Tools & Methods

### PDF Reading Strategy
Three methods available for referencing rubric PDFs:

1. **Direct PDF Reading (Preferred for Quick Reference)**
   ```bash
   python scripts/read_pdf_direct.py "Rubric/Final Project - Rubric.pdf" --pages 0-2
   ```
   - Fast, clean text extraction via PyMuPDF
   - Best for spot-checking specific pages
   - Use when: confirming rubric details, validating markdown output, checking image/table locations
   - Zero formatting quirks

2. **Markdown Extraction (Best for Full-Document Analysis)**
   - Already extracted: `Rubric/extracted/Final Project - */{*.md, *_tables.md}`
   - Best for: reading complete sections, building comprehensive context
   - Use when: analyzing full step requirements, building CLAUDE.md

3. **Fallback to Original PDFs**
   - Use direct reading when markdown seems incomplete or confusing
   - Check image/table locations if unsure where something appears
   - Validate extracted text accuracy

### How to Use This Document When Grading

1. Read submission PDF + .ipynb code side-by-side
2. Check each step's requirements against the **RUBRIC** section
3. Award full points for complete, correct work
4. Apply **Common Deductions** for missing/incomplete items
5. Record deduction reason in feedback for student transparency
6. Sum points: Step 1 (14) + Step 2 (22) + Step 3 (31) + Step 4 (33) + Step 5 (0 base, conditional penalties) = up to 100 pts
7. Cap total at 100 (no extra credit unless specified by instructor)

### When to Use Direct PDF Reading During Grading
- Student's report mentions something unclear → verify exact wording in rubric PDF
- Confused about image placement in a step → check original PDF page layout
- Need to confirm exact table format → read PDF directly instead of relying on extracted markdown
- Validating deductions → cross-reference student work against rubric PDF

---

## GRADING OUTPUT FORMAT

### Grade File Structure
For each submission graded, create a file: `Submissions/group_xyz_grade.txt`

**Format:**
```
Score: XX/100

[-2] In Step 1.2, did not specify the regulated domain.
[-4] In Step 2.4, only 3 histograms provided; minimum 4 required.
[-6] In Step 3.1, privileged/unprivileged groups for Age not defined.

Excellent Work
```

### Feedback Rules (MANDATORY)

1. **No Notes section** in grade files. Team size and Step 5 context stays in CLAUDE.md only.
2. **No semicolons** in feedback. Use a period or comma instead.
3. **No em-dashes** in feedback. These are AI writing tells.
4. **1 sentence per deduction preferred.** Use 2 only where truly needed for clarity.
5. **Always cite the step** where the issue occurs: `[-X] In Step N.M, ...`
6. **End every grade file with a 2-word closing** based on quality: "Excellent Work", "Excellent Analysis", "Great Work", "Good Job", "Good Work". Keep it natural and varied.
7. **Be lenient.** Only deduct when something is clearly wrong, clearly missing, or totally incorrect. If close or mostly right, give full credit.
8. **Always check images** in the submission's `images/` folder to verify graph types before scoring Step 2.5. Students sometimes use wrong chart types (stacked bar instead of grouped bar) or miss charts entirely.

### Grade File Format (EXACT)
```
Score: XX/100

[-X] In Step N.M, one short sentence.
[-X] In Step N.M, one short sentence.

Two Word Closing
```

### Scoring
- Start at 100, subtract each deduction, cap at 0.
- Step 5 is 0 pts base. Team of 1: not required. Team 2+: deduct -10 if skipped, -9 per missing member response.

### Sample Reference
`sample_Reference/` has correct submissions to calibrate against:
- `annotated-wli756_Final_Project_Report.pdf` — fully annotated reference
- `dyadav42_Final_Project_Report.pdf` — another clean example

NOTE: Think proeprly while grading and refer the orignal PDF if any issues or confusion in markdowns,