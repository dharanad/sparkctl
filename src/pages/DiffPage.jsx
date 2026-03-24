import { useState, useEffect } from 'react';

/* ================================================================
   HISTORY — localStorage persistence
================================================================ */

const HIST_KEY   = 'sparkctl_diff_history';
const MAX_HIST   = 20;

function loadHistory() {
  try { return JSON.parse(localStorage.getItem(HIST_KEY) || '[]'); } catch { return []; }
}
function persistHistory(entries) {
  try { localStorage.setItem(HIST_KEY, JSON.stringify(entries)); } catch {}
}

function detectType(text) {
  const t = text.trim();
  if (!t) return 'Text';
  try { JSON.parse(t); return 'JSON'; } catch {}
  if (t.split('\n')[0].includes('\t')) return 'TSV';
  return 'Text';
}

function makeEntry(content) {
  const lines   = content.split('\n');
  const first   = lines.find(l => l.trim()) || '';
  const preview = first.length > 100 ? first.slice(0, 100) + '…' : first;
  const bytes   = new TextEncoder().encode(content).length;
  return {
    id:        Date.now() + Math.random(),
    timestamp: Date.now(),
    content,
    preview,
    lineCount: lines.length,
    bytes,
    type:      detectType(content),
  };
}

function pushToHistory(existing, content) {
  if (!content.trim()) return existing;
  if (existing.length && existing[0].content === content) return existing;  // no duplicate
  return [makeEntry(content), ...existing].slice(0, MAX_HIST);
}

function timeAgo(ts) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s <    60) return 'just now';
  if (s <  3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function fmtBytes(b) {
  if (b < 1024)        return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(1)} MB`;
}

/* ================================================================
   DIFF ALGORITHM  (LCS-based, line-level)
================================================================ */

function diffLines(aText, bText) {
  const a = aText.split('\n');
  const b = bText.split('\n');
  const m = a.length, n = b.length;

  // Fallback for very large inputs
  if (m + n > 6000) {
    const ops = [];
    for (let i = 0; i < Math.max(m, n); i++) {
      if (i < m && i < n) {
        if (a[i] === b[i]) ops.push({ type: 'eq',  val: a[i] });
        else { ops.push({ type: 'del', val: a[i] }); ops.push({ type: 'ins', val: b[i] }); }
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
      for (let j = 0; j < Math.max(dels.length, ins.length); j++)
        pairs.push({ l: dels[j] ?? null, r: ins[j] ?? null, type: 'chg' });
    }
  }
  return pairs;
}

function tryFormatJSON(text) {
  try { return JSON.stringify(JSON.parse(text), null, 2); } catch { return null; }
}

/* ================================================================
   HISTORY PANEL
================================================================ */

const TYPE_COLORS = { JSON: '#58a6ff', TSV: '#e3b341', Text: '#8b949e' };

function HistoryPanel({ history, onLoad, onDelete, onClearAll }) {
  return (
    <div className="hist-panel">
      <div className="hist-panel-header">
        <span className="hist-panel-title">Recent ({history.length}/{MAX_HIST})</span>
        {history.length > 0 && (
          <button className="btn btn-ghost" style={{ fontSize: 11 }} onClick={onClearAll}>
            Clear all
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="hist-empty">
          <p>No history yet.</p>
          <p>Click <strong>Compare</strong> to save entries.</p>
        </div>
      ) : (
        <div className="hist-list">
          {history.map(entry => (
            <div key={entry.id} className="hist-item">
              <div className="hist-item-meta">
                <span
                  className="hist-type-badge"
                  style={{ color: TYPE_COLORS[entry.type] ?? '#8b949e' }}
                >
                  {entry.type}
                </span>
                <span className="hist-meta-detail">{entry.lineCount} lines</span>
                <span className="hist-meta-detail">{fmtBytes(entry.bytes)}</span>
                <span className="hist-meta-time">{timeAgo(entry.timestamp)}</span>
              </div>

              <div className="hist-preview" title={entry.preview}>{entry.preview}</div>

              <div className="hist-item-actions">
                <button
                  className="btn btn-secondary"
                  style={{ fontSize: 11, padding: '2px 8px' }}
                  onClick={() => onLoad('left', entry.content)}
                >← Left</button>
                <button
                  className="btn btn-secondary"
                  style={{ fontSize: 11, padding: '2px 8px' }}
                  onClick={() => onLoad('right', entry.content)}
                >Right →</button>
                <button
                  className="btn btn-ghost btn-danger"
                  style={{ fontSize: 11, padding: '2px 6px', marginLeft: 'auto' }}
                  onClick={() => onDelete(entry.id)}
                  title="Remove from history"
                >✕</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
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
        >{ } JSON</button>
        <button className="btn btn-ghost" onClick={() => onChange('')} disabled={!value}>
          Clear
        </button>
      </div>
      <textarea
        className="diff-textarea"
        value={value}
        onChange={e => onChange(e.target.value)}
        spellCheck={false}
        placeholder="Paste query output, Substrait plan JSON, or any line-based data…"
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
  const [left,     setLeft]     = useState('');
  const [right,    setRight]    = useState('');
  const [ops,      setOps]      = useState(null);
  const [mode,     setMode]     = useState('split');
  const [histOpen, setHistOpen] = useState(false);
  const [history,  setHistory]  = useState(loadHistory);

  // Persist history whenever it changes
  useEffect(() => { persistHistory(history); }, [history]);

  const compare = () => {
    setOps(diffLines(left, right));
    // Save both sides to history on each Compare
    setHistory(prev => {
      let h = prev;
      if (left.trim())  h = pushToHistory(h, left);
      if (right.trim()) h = pushToHistory(h, right);
      return h;
    });
  };

  const loadFromHistory = (side, content) => {
    if (side === 'left')  { setLeft(content);  setOps(null); }
    if (side === 'right') { setRight(content); setOps(null); }
  };

  const deleteHistEntry = (id) =>
    setHistory(prev => prev.filter(e => e.id !== id));

  const clearHistory = () => setHistory([]);

  const stats = ops ? {
    del: ops.filter(o => o.type === 'del').length,
    ins: ops.filter(o => o.type === 'ins').length,
    eq:  ops.filter(o => o.type === 'eq').length,
  } : null;

  const pairs      = ops && mode === 'split' ? buildSplitPairs(ops) : null;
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
        >⟷ Compare</button>

        {ops && (
          <>
            <div className="diff-view-toggle">
              <button
                className={`btn ${mode === 'split'   ? 'btn-primary' : 'btn-secondary'}`}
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
                <span style={{ color: 'var(--green)' }}>✓ Identical</span>
              )}
            </div>
          </>
        )}

        <div style={{ flex: 1 }} />

        {ops && (
          <button className="btn btn-secondary" onClick={() => setOps(null)}>Clear diff</button>
        )}

        <button
          className={`btn ${histOpen ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setHistOpen(v => !v)}
          title="Toggle history panel"
        >
          ⟳ Recent{history.length > 0 ? ` (${history.length})` : ''}
        </button>
      </div>

      {/* ── Body: diff output + optional history sidebar ── */}
      <div className="diff-body">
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
            <p className="diff-placeholder-hint">
              Supports query output, Substrait JSON, CSV — any line-based format
            </p>
          </div>
        )}

        {histOpen && (
          <HistoryPanel
            history={history}
            onLoad={loadFromHistory}
            onDelete={deleteHistEntry}
            onClearAll={clearHistory}
          />
        )}
      </div>

    </div>
  );
}
