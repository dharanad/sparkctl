import { useState } from 'react';

/* ================================================================
   DIFF ALGORITHM  (LCS-based, line-level)
================================================================ */

function diffLines(aText, bText) {
  const a = aText.split('\n');
  const b = bText.split('\n');
  const m = a.length, n = b.length;

  if (m + n > 6000) {
    // Fallback for very large inputs: simple equality check per line
    const ops = [];
    const len = Math.max(m, n);
    for (let i = 0; i < len; i++) {
      if (i < m && i < n) {
        if (a[i] === b[i]) ops.push({ type: 'eq',  val: a[i] });
        else               { ops.push({ type: 'del', val: a[i] }); ops.push({ type: 'ins', val: b[i] }); }
      } else if (i < m) ops.push({ type: 'del', val: a[i] });
      else               ops.push({ type: 'ins', val: b[i] });
    }
    return ops;
  }

  // LCS DP
  const dp = Array.from({ length: m + 1 }, () => new Int32Array(n + 1));
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = a[i-1] === b[j-1]
        ? dp[i-1][j-1] + 1
        : Math.max(dp[i-1][j], dp[i][j-1]);

  // Backtrack
  const ops = [];
  let i = m, j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && a[i-1] === b[j-1]) {
      ops.unshift({ type: 'eq',  val: a[i-1] }); i--; j--;
    } else if (j > 0 && (i === 0 || dp[i][j-1] >= dp[i-1][j])) {
      ops.unshift({ type: 'ins', val: b[j-1] }); j--;
    } else {
      ops.unshift({ type: 'del', val: a[i-1] }); i--;
    }
  }
  return ops;
}

// Pair up deletes/inserts for side-by-side view
function buildSplitPairs(ops) {
  const pairs = [];
  let i = 0;
  while (i < ops.length) {
    if (ops[i].type === 'eq') {
      pairs.push({ l: ops[i].val, r: ops[i].val, type: 'eq' }); i++;
    } else {
      const dels = [], ins = [];
      while (i < ops.length && ops[i].type === 'del') dels.push(ops[i++].val);
      while (i < ops.length && ops[i].type === 'ins') ins.push(ops[i++].val);
      const len = Math.max(dels.length, ins.length);
      for (let j = 0; j < len; j++)
        pairs.push({ l: dels[j] ?? null, r: ins[j] ?? null, type: 'chg' });
    }
  }
  return pairs;
}

function tryFormatJSON(text) {
  try { return JSON.stringify(JSON.parse(text), null, 2); } catch { return null; }
}

/* ================================================================
   EDITOR PANEL
================================================================ */

function Editor({ label, value, onChange }) {
  const handleFormat = () => {
    const formatted = tryFormatJSON(value);
    if (formatted) onChange(formatted);
  };

  return (
    <div className="diff-editor">
      <div className="diff-editor-header">
        <span className="diff-editor-label">{label}</span>
        <button
          className="btn btn-ghost"
          onClick={handleFormat}
          disabled={!value.trim()}
          title="Pretty-print as JSON"
        >
          { } JSON
        </button>
        <button className="btn btn-ghost" onClick={() => onChange('')} disabled={!value}>
          Clear
        </button>
      </div>
      <textarea
        className="diff-textarea"
        value={value}
        onChange={e => onChange(e.target.value)}
        spellCheck={false}
        placeholder="Paste text, JSON, CSV or any line-based data…"
      />
    </div>
  );
}

/* ================================================================
   DIFF VIEWS
================================================================ */

function SplitDiff({ pairs }) {
  let ln = 0, rn = 0;
  return (
    <div className="diff-split">
      <div className="diff-split-side">
        {pairs.map((p, i) => {
          if (p.l !== null) ln++;
          const cls = p.l === null ? 'diff-empty' : p.type === 'chg' ? 'diff-del' : '';
          return (
            <div key={i} className={`diff-line ${cls}`}>
              <span className="diff-lineno">{p.l !== null ? ln : ''}</span>
              <span className="diff-content">{p.l ?? ''}</span>
            </div>
          );
        })}
      </div>
      <div className="diff-split-sep" />
      <div className="diff-split-side">
        {pairs.map((p, i) => {
          if (p.r !== null) rn++;
          const cls = p.r === null ? 'diff-empty' : p.type === 'chg' ? 'diff-ins' : '';
          return (
            <div key={i} className={`diff-line ${cls}`}>
              <span className="diff-lineno">{p.r !== null ? rn : ''}</span>
              <span className="diff-content">{p.r ?? ''}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function UnifiedDiff({ ops }) {
  let ln = 0, rn = 0;
  return (
    <div className="diff-unified">
      {ops.map((op, i) => {
        let cls = '', prefix = ' ', lineNo = '';
        if (op.type === 'eq')  { ln++; rn++; lineNo = `${ln}`;  }
        if (op.type === 'del') { ln++;       lineNo = `${ln}`;  cls = 'diff-del'; prefix = '−'; }
        if (op.type === 'ins') {       rn++; lineNo = `${rn}`;  cls = 'diff-ins'; prefix = '+'; }
        return (
          <div key={i} className={`diff-line ${cls}`}>
            <span className="diff-prefix">{prefix}</span>
            <span className="diff-lineno">{lineNo}</span>
            <span className="diff-content">{op.val}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ================================================================
   DIFF PAGE
================================================================ */

export default function DiffPage() {
  const [left,  setLeft]  = useState('');
  const [right, setRight] = useState('');
  const [ops,   setOps]   = useState(null);
  const [mode,  setMode]  = useState('split');

  const compare = () => setOps(diffLines(left, right));

  const stats = ops ? {
    del: ops.filter(o => o.type === 'del').length,
    ins: ops.filter(o => o.type === 'ins').length,
    eq:  ops.filter(o => o.type === 'eq').length,
  } : null;

  const pairs = ops && mode === 'split' ? buildSplitPairs(ops) : null;
  const hasChanges = stats && (stats.del > 0 || stats.ins > 0);

  return (
    <div className="diff-page">
      {/* ── Editors ── */}
      <div className="diff-editors">
        <Editor label="Original" value={left}  onChange={v => { setLeft(v);  setOps(null); }} />
        <div className="diff-editor-sep" />
        <Editor label="Modified" value={right} onChange={v => { setRight(v); setOps(null); }} />
      </div>

      {/* ── Toolbar ── */}
      <div className="diff-toolbar">
        <button
          className="btn btn-primary"
          onClick={compare}
          disabled={!left.trim() && !right.trim()}
        >
          ⟷ Compare
        </button>

        {ops && (
          <>
            <div className="diff-view-toggle">
              <button
                className={`btn ${mode === 'split' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setMode('split')}
              >Split</button>
              <button
                className={`btn ${mode === 'unified' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setMode('unified')}
              >Unified</button>
            </div>

            <div className="diff-stats">
              {hasChanges ? (
                <>
                  <span className="stat-del">−{stats.del} removed</span>
                  <span className="stat-ins">+{stats.ins} added</span>
                  <span className="stat-eq">{stats.eq} unchanged</span>
                </>
              ) : (
                <span className="stat-eq" style={{ color: 'var(--green)' }}>✓ Identical</span>
              )}
            </div>
          </>
        )}

        <div style={{ flex: 1 }} />
        {ops && (
          <button className="btn btn-secondary" onClick={() => setOps(null)}>Clear diff</button>
        )}
      </div>

      {/* ── Diff output ── */}
      {ops ? (
        <div className="diff-output">
          {mode === 'split'
            ? <SplitDiff pairs={pairs} />
            : <UnifiedDiff ops={ops} />
          }
        </div>
      ) : (
        <div className="diff-placeholder">
          <div className="diff-placeholder-icon">⟷</div>
          <p>Paste data in both editors and click <strong>Compare</strong></p>
          <p className="diff-placeholder-hint">Supports plain text, JSON, CSV — any line-based format</p>
        </div>
      )}
    </div>
  );
}
