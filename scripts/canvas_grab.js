/**
 * canvas_grab.js - Reusable Canvas submission grabber
 *
 * WHAT IT DOES
 *   Given a course + assignment + a student filter, this script:
 *     1. Fetches ALL submissions via Canvas REST API (uses your logged-in session)
 *     2. Filters by either sort-index range OR name prefixes
 *     3. Builds a tab-separated manifest (StudentName<TAB>FileName<TAB>DownloadURL)
 *     4. Downloads the manifest.txt to your default Downloads folder
 *     5. Optionally triggers PDF downloads for each submission in-browser
 *
 * HOW IT WORKS (plain English)
 *   - Your browser is logged into Canvas. It has session cookies.
 *   - fetch('/api/v1/...', {credentials:'include'}) sends those cookies automatically,
 *     so Canvas treats each API call like any other click-through from you.
 *   - The script paginates /api/v1/.../submissions?per_page=100 until Canvas stops
 *     returning full pages. Each submission JSON includes user info + attachments.
 *   - Browsers don't let JS write directly to disk. But they DO let you click a link
 *     with a `download` attribute. So the script builds each PDF as a Blob, makes a
 *     hidden <a href=blob:... download="Name__file.pdf">, clicks it, and the browser
 *     saves it to your default Downloads folder. That's the "blob download" trick.
 *   - Chrome prompts once per tab: "site wants to download multiple files - Allow?"
 *     Click Allow. The remaining 43 go through.
 *
 * HOW TO USE
 *   Option A - edit CONFIG block below, paste into a Canvas tab's DevTools console.
 *   Option B - set window.CANVAS_GRAB_CONFIG = { ... } first, then paste this file.
 *
 *   Fields you care about:
 *     courseId      - from SpeedGrader URL: /courses/XXXXX/gradebook/speed_grader
 *     assignmentId  - from SpeedGrader URL: ?assignment_id=YYYYY
 *     filterMode    - 'range' or 'name'
 *     rangeStart/rangeEnd - 0-indexed, end exclusive. Sorted by sortable_name.
 *       To find indices: run this once with filterMode='range' rangeStart=0 rangeEnd=10000
 *       and check window._canvasGrab.selected for the full sorted list.
 *     namePrefixes  - array of strings, matches startsWith on "LastName, FirstName"
 *
 * DURABILITY
 *   - Uses Canvas's documented REST API (stable, versioned)
 *   - No API token needed (uses your session)
 *   - No dependencies (no npm, no pip)
 *   - Works in any modern browser console
 *   - Re-runnable: no state. Verifier tokens in the PDF URLs expire after some hours
 *     so if downloads 404 later, re-run this script to refresh them.
 */

(async function canvasGrab() {
  // =========================================================================
  // CONFIG - edit these per assignment, OR override with window.CANVAS_GRAB_CONFIG
  // =========================================================================
  const DEFAULT_CONFIG = {
    courseId: 505012,
    assignmentId: 2276118,

    // Filter mode: 'range' or 'name'
    filterMode: 'range',

    // For filterMode='range' - 0-indexed, end exclusive
    // Students sorted by sortable_name ("LastName, FirstName")
    rangeStart: 234,
    rangeEnd:   279,

    // For filterMode='name' - startsWith match on sortable_name
    namePrefixes: [],

    // Output
    downloadManifest: true,
    downloadPdfs:     true,
    delayBetweenPdfs: 300,   // ms - raise if Canvas rate-limits
  };

  const CONFIG = Object.assign({}, DEFAULT_CONFIG, window.CANVAS_GRAB_CONFIG || {});

  const log = (m) => { console.log('[canvas_grab] ' + m); window._cgStatus = m; };

  try {
    log('fetching submissions for course ' + CONFIG.courseId + ', assignment ' + CONFIG.assignmentId);
    const all = [];
    for (let page = 1; page <= 20; page++) {
      const url = `/api/v1/courses/${CONFIG.courseId}/assignments/${CONFIG.assignmentId}/submissions?per_page=100&include[]=user&page=${page}`;
      const res = await fetch(url, { credentials: 'include' });
      if (!res.ok) throw new Error('API error page ' + page + ': ' + res.status);
      const data = await res.json();
      if (!data || data.length === 0) break;
      all.push(...data);
      if (data.length < 100) break;
    }
    log('fetched ' + all.length + ' total submissions');

    const sorted = all.slice().sort((a, b) =>
      ((a.user && a.user.sortable_name) || '').localeCompare((b.user && b.user.sortable_name) || '')
    );

    let selected;
    if (CONFIG.filterMode === 'range') {
      selected = sorted.slice(CONFIG.rangeStart, CONFIG.rangeEnd);
      log('range ' + CONFIG.rangeStart + '..' + CONFIG.rangeEnd + ' -> ' + selected.length);
    } else if (CONFIG.filterMode === 'name') {
      selected = sorted.filter(s => {
        const n = (s.user && s.user.sortable_name) || '';
        return CONFIG.namePrefixes.some(p => n.startsWith(p));
      });
      log('name prefixes -> ' + selected.length);
    } else {
      throw new Error('Unknown filterMode: ' + CONFIG.filterMode);
    }
    if (selected.length > 0) {
      log('first: ' + selected[0].user.sortable_name + ' | last: ' + selected[selected.length-1].user.sortable_name);
    }

    const manifestLines = [], noSub = [];
    for (const s of selected) {
      const name = s.user.sortable_name;
      if (s.attachments && s.attachments.length > 0) {
        const a = s.attachments[0];
        manifestLines.push(name + '\t' + a.display_name + '\t' + a.url);
      } else {
        noSub.push(name);
      }
    }
    const manifestText = manifestLines.join('\n') + '\n';
    log('manifest: ' + manifestLines.length + ' with PDFs, ' + noSub.length + ' missing');
    if (noSub.length > 0) log('no submission: ' + noSub.join('; '));

    function triggerDownload(blob, filename) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click();
      setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1000);
    }

    if (CONFIG.downloadManifest) {
      triggerDownload(new Blob([manifestText], { type: 'text/plain' }), 'manifest.txt');
      log('manifest.txt triggered');
    }

    if (CONFIG.downloadPdfs) {
      log('starting ' + manifestLines.length + ' PDF downloads');
      let idx = 0;
      for (const line of manifestLines) {
        const [name, fname, furl] = line.split('\t');
        try {
          const res = await fetch(furl, { credentials: 'include' });
          const blob = await res.blob();
          triggerDownload(blob, name.replace(/[\/\\:*?"<>|]/g, '_') + '__' + fname);
          idx++;
          log('pdf ' + idx + '/' + manifestLines.length + ' ' + name);
        } catch (e) { console.error('failed ' + name, e); }
        await new Promise(r => setTimeout(r, CONFIG.delayBetweenPdfs));
      }
      log('all PDFs triggered');
    }

    window._canvasGrab = { manifestText, manifestCount: manifestLines.length, noSub, selected };
    window._cgStatus = 'DONE ' + manifestLines.length + ' manifest entries';
  } catch (e) {
    window._cgStatus = 'ERROR: ' + e.message;
    console.error(e);
  }
})();
