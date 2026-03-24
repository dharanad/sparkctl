import { nextId, bumpId } from './data';

/* ── Value type system ── */

export const ENUM_OPTIONS = {
  'spark.log.level':                      ['INFO', 'DEBUG', 'WARN', 'ERROR', 'TRACE'],
  'spark.sql.timestampType':              ['TIMESTAMP_NTZ', 'TIMESTAMP_LTZ'],
  'spark.hadoop.google.cloud.auth.type':  ['APPLICATION_DEFAULT', 'SERVICE_ACCOUNT_JSON_KEYFILE', 'COMPUTE_ENGINE'],
};

/** Derive type from key + current value (used for existing config rows). */
export function getValueType(key, value) {
  if (ENUM_OPTIONS[key]) return 'enum';
  if (value === 'true' || value === 'false') return 'boolean';
  return 'string';
}

/** Derive type from key alone (used in the add form before a value is set). */
export function inferTypeFromKey(key) {
  if (ENUM_OPTIONS[key]) return 'enum';
  if (/\.enabled$|Enabled/.test(key)) return 'boolean';
  return 'string';
}

/* ── Quoting ── */
export function quoteValue(v) {
  if (!v) return '';
  if (!/\s/.test(v)) return v;
  if (!v.includes("'")) return `'${v}'`;
  if (!v.includes('"')) return `"${v}"`;
  return `'${v.replace(/'/g, "'\\''")}' `;
}

/* ── Command generation ── */
export function generateCommand(commandType, configs) {
  const enabled = configs.filter(c => c.enabled && c.key.trim());
  if (!enabled.length) return commandType;
  return [commandType, ...enabled.map(c => `-c ${c.key.trim()}=${quoteValue(c.value)}`)].join(' \\\n  ');
}

/* Syntax-highlighted token stream */
export function tokenizeCommand(commandType, configs) {
  const enabled = configs.filter(c => c.enabled && c.key.trim());
  const tokens = [{ type: 'cmd', text: commandType }];
  enabled.forEach((c) => {
    const qv = quoteValue(c.value);
    tokens.push(
      { type: 'sep',  text: ' \\\n  ' },
      { type: 'flag', text: '-c ' },
      { type: 'key',  text: c.key.trim() },
      { type: 'eq',   text: '=' },
      { type: qv !== c.value ? 'valq' : 'val', text: qv },
    );
  });
  return tokens;
}

/* ── Category guessing ── */
export function guessCategory(key) {
  if (key.startsWith('spark.gluten.dp')) return 'Gluten DP';
  if (key.startsWith('spark.gluten'))    return 'Gluten';
  if (key.startsWith('spark.sql.cbo'))   return 'SQL/CBO';
  if (key.startsWith('spark.sql'))       return 'SQL/CBO';
  if (key.startsWith('spark.hive'))      return 'Hive';
  if (key.startsWith('spark.hadoop'))    return 'GCS/Hadoop';
  if (key.includes('extraJavaOptions') || key.includes('extraClassPath')) return 'JVM';
  if (key.startsWith('spark.memory'))    return 'Memory';
  if (key === 'spark.log.level')         return 'Debug';
  return 'Core';
}

/* ── Duplicate key detection ── */
export function dupKeys(configs) {
  const seen = {}, dups = new Set();
  configs.filter(c => c.enabled).forEach(c => {
    if (seen[c.key]) dups.add(c.key);
    else seen[c.key] = true;
  });
  return dups;
}

/* ── Command parser ── */
export function parseCommand(text) {
  const normalized = text.replace(/\\\s*\n\s*/g, ' ').replace(/\s+/g, ' ').trim();
  const first = normalized.split(' ')[0];
  const commandType = ['spark-sql', 'spark-shell', 'spark-submit'].includes(first) ? first : 'spark-sql';
  const configs = [];
  let pos = 0;

  while (pos < normalized.length) {
    let fi = -1, fl = 0;
    for (const [pat, len] of [[' -c ', 4], [' --conf ', 8]]) {
      const idx = normalized.indexOf(pat, pos);
      if (idx !== -1 && (fi === -1 || idx < fi)) { fi = idx; fl = len; }
    }
    if (fi === -1) break;
    pos = fi + fl;

    const rest = normalized.slice(pos);
    const ei = rest.indexOf('=');
    if (ei === -1) continue;
    const key = rest.slice(0, ei).trim();
    pos += ei + 1;

    let value = '';
    const vr = normalized.slice(pos);
    if (vr[0] === "'") {
      let i = 1;
      while (i < vr.length && !(vr[i] === "'" && vr[i - 1] !== '\\')) i++;
      value = vr.slice(1, i); pos += i + 1;
    } else if (vr[0] === '"') {
      let i = 1;
      while (i < vr.length && !(vr[i] === '"' && vr[i - 1] !== '\\')) i++;
      value = vr.slice(1, i).replace(/\\"/g, '"'); pos += i + 1;
    } else {
      const si = vr.search(/\s/);
      if (si === -1) { value = vr; pos = normalized.length; }
      else { value = vr.slice(0, si); pos += si; }
    }

    if (key) configs.push({ id: nextId(), key, value, category: guessCategory(key), enabled: true });
  }
  return { commandType, configs };
}

/* ── LocalStorage ── */
const STORAGE_KEY = 'sparkctl_v1';

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      Object.values(parsed.profiles || {}).forEach(p =>
        (p.configs || []).forEach(c => bumpId(c.id))
      );
      return parsed;
    }
  } catch (_) {}
  return null;
}

export function saveState(s) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch (_) {}
}
