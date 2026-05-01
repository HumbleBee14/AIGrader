// =============================================================
// GRADING SCRIPTS - Canvas SpeedGrader DOM Interaction
// Used by AI grading agent via browser_execute_script
// =============================================================

// Grade map: maps DOM question index to question number
// Discovered from exam structure - spacers cause index gaps
var GRADE_MAP = [
  {idx: 2, q: 'Q2', max: 3}, {idx: 3, q: 'Q3', max: 3},
  {idx: 4, q: 'Q4', max: 3}, {idx: 5, q: 'Q5', max: 3},
  {idx: 6, q: 'Q6', max: 3}, {idx: 7, q: 'Q7', max: 3},
  {idx: 8, q: 'Q8', max: 3}, {idx: 10, q: 'Q10', max: 5},
  {idx: 15, q: 'Q13', max: 3}, {idx: 16, q: 'Q14', max: 3},
  {idx: 22, q: 'Q19', max: 2}, {idx: 23, q: 'Q20', max: 6},
  {idx: 24, q: 'Q21', max: 6}, {idx: 26, q: 'Q22', max: 3},
  {idx: 27, q: 'Q23', max: 4}
];


// =============================================================
// SCRIPT 1: EXTRACT ALL ANSWERS (1 tool call)
// Run after navigating to submission page (iframe bypass)
// Returns all 15 student answers for manual grading
// =============================================================
function extractAnswers() {
  var questions = document.querySelectorAll('.question');
  var r = '';
  for (var j = 0; j < GRADE_MAP.length; j++) {
    var g = GRADE_MAP[j];
    var q = questions[g.idx];
    var answer = q.querySelector('.quiz_response_text');
    var text = answer ? answer.textContent.trim() : 'NO ANSWER';
    r += '=== ' + g.q + ' ===\n' + text + '\n\n';
  }
  return r;
}


// =============================================================
// SCRIPT 2: WRITE SCORES + COMMENTS (1 tool call)
// Pass an array of {idx, score, comment} objects
// Sets score input values and comment textareas
// =============================================================
function writeScores(scores) {
  var questions = document.querySelectorAll('.question');
  for (var j = 0; j < scores.length; j++) {
    var s = scores[j];
    var q = questions[s.idx];

    // Set score
    var input = q.querySelector('.question_input');
    if (input) {
      input.focus();
      input.value = s.score;
      input.dispatchEvent(new Event('input', {bubbles: true}));
      input.dispatchEvent(new Event('change', {bubbles: true}));
    }

    // Set comment (only if provided)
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
  return 'All scores written';
}


// =============================================================
// SCRIPT 3: VERIFY SCORES (1 tool call, no screenshot)
// Reads back all score input values to confirm they were set
// =============================================================
function verifyScores() {
  var questions = document.querySelectorAll('.question');
  var r = '';
  for (var j = 0; j < GRADE_MAP.length; j++) {
    var g = GRADE_MAP[j];
    var input = questions[g.idx].querySelector('.question_input');
    r += g.q + ': ' + (input ? input.value : 'ERR') + '/' + g.max + '\n';
  }
  var total = document.querySelector('.score_value');
  r += 'Total: ' + (total ? total.textContent.trim() : 'unknown') + '/78';
  return r;
}


// =============================================================
// SCRIPT 4: SAVE (1 tool call)
// Clicks "Update Scores" button to POST form to Canvas
// =============================================================
function saveScores() {
  document.querySelector('button.update-scores').click();
  return 'Saved';
}


// =============================================================
// SCRIPT 5: DISCOVER QUESTION MAPPING (setup, run once)
// Maps DOM indices to question names, scores, and max points
// =============================================================
function discoverMapping() {
  var questions = document.querySelectorAll('.question');
  var r = 'Total questions in DOM: ' + questions.length + '\n';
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
  return r;
}


// =============================================================
// SCRIPT 6: NAVIGATE TO NEXT STUDENT (from SpeedGrader page)
// =============================================================
function nextStudent() {
  document.querySelector('[data-testid="next-student-button"]').click();
  return 'Next student clicked';
}


// =============================================================
// SCRIPT 7: GET CURRENT STUDENT INFO (from SpeedGrader page)
// =============================================================
function getCurrentStudent() {
  var name = document.querySelector('[data-testid="student-select-trigger"]').textContent.trim();
  var iframe = document.getElementById('submission-preview-iframe');
  return 'Student: ' + name + '\niframe: ' + (iframe ? iframe.src : 'none');
}


// =============================================================
// SCRIPT 8: BATCH EXTRACT - by question group
// Grab related questions together for focused grading
// =============================================================

// Batch A: Misleading Graphs (Q2-Q8) - 21 pts total
// All share same context and rubric pattern: 1.5 pts yes/no + 1.5 pts reasoning
var BATCH_A = [{idx:2,q:'Q2'},{idx:3,q:'Q3'},{idx:4,q:'Q4'},{idx:5,q:'Q5'},{idx:6,q:'Q6'},{idx:7,q:'Q7'},{idx:8,q:'Q8'}];

// Batch B: Stats & Data (Q10, Q13, Q14) - 11 pts total
// Delivery times + Mpox analysis
var BATCH_B = [{idx:10,q:'Q10'},{idx:15,q:'Q13'},{idx:16,q:'Q14'}];

// Batch C: Simpson's Paradox (Q19, Q20, Q21) - 14 pts total
// Hiring data - all share same table context
var BATCH_C = [{idx:22,q:'Q19'},{idx:23,q:'Q20'},{idx:24,q:'Q21'}];

// Batch D: Survey & MoE (Q22, Q23) - 7 pts total
var BATCH_D = [{idx:26,q:'Q22'},{idx:27,q:'Q23'}];

function extractBatch(batch) {
  var questions = document.querySelectorAll('.question');
  var r = '';
  for (var j = 0; j < batch.length; j++) {
    var g = batch[j];
    var q = questions[g.idx];
    var answer = q.querySelector('.quiz_response_text');
    var text = answer ? answer.textContent.trim() : 'NO ANSWER';
    r += '=== ' + g.q + ' ===\n' + text + '\n\n';
  }
  return r;
}

// Usage:
// extractBatch(BATCH_A)  // returns Q2-Q8 answers
// extractBatch(BATCH_B)  // returns Q10, Q13, Q14 answers
// extractBatch(BATCH_C)  // returns Q19, Q20, Q21 answers
// extractBatch(BATCH_D)  // returns Q22, Q23 answers

// =============================================================
// NOTES
// - extractAnswers() grabs all 15 at once (fast but more context)
// - extractBatch() grabs by group (focused grading, less context noise)
// - If a single answer is too large, grab individually:
//   var q = document.querySelectorAll('.question')[idx];
//   q.querySelector('.quiz_response_text').textContent.trim();
// =============================================================

// =============================================================
// SCRIPT 9: GET CURRENT SPEEDGRADER SUBMISSION DOWNLOAD
// Returns the direct Canvas file download URL for the active student
// =============================================================
function getCurrentSubmissionDownload() {
  var links = Array.prototype.slice.call(document.querySelectorAll('a'));
  var studentButton = document.querySelector('[data-testid="student-select-trigger"]');
  var downloadLink = links.find(function (a) {
    var text = (a.innerText || a.textContent || '').trim();
    return /download/i.test(text) && /\/files\/\d+\/download/i.test(a.href || '');
  });
  var fileLink = links.find(function (a) {
    var text = (a.innerText || a.textContent || '').trim();
    return /\.pdf$/i.test(text) && !/comments\.pdf/i.test(a.href || '');
  });
  var params = new URLSearchParams(window.location.search);

  return {
    speedGraderUrl: window.location.href,
    assignmentId: params.get('assignment_id'),
    studentId: params.get('student_id'),
    anonymousId: params.get('anonymous_id'),
    studentName: studentButton ? studentButton.textContent.trim() : '',
    fileName: fileLink ? (fileLink.innerText || fileLink.textContent || '').trim() : '',
    downloadUrl: downloadLink ? downloadLink.href : '',
    fileId: downloadLink && downloadLink.href.match(/\/files\/(\d+)\/download/i)
      ? downloadLink.href.match(/\/files\/(\d+)\/download/i)[1]
      : ''
  };
}

// =============================================================
// SCRIPT 10: GET ALL SUBMISSION FILE DOWNLOADS ON THE PAGE
// Useful if an assignment allows multiple uploaded files
// =============================================================
function getSubmissionDownloads() {
  var links = Array.prototype.slice.call(document.querySelectorAll('a'));
  return links
    .filter(function (a) {
      return /\/files\/\d+\/download/i.test(a.href || '');
    })
    .map(function (a) {
      return {
        text: (a.innerText || a.textContent || '').trim(),
        href: a.href
      };
    });
}
