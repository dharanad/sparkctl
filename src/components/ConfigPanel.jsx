import { useMemo } from 'react';
import { CATEGORIES, CATEGORY_COLORS } from '../data';

/* ── Toggle ── */
function Toggle({ checked, onChange }) {
  return (
    <label className="toggle" onClick={e => e.stopPropagation()}>
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
      <span className="toggle-track" />
      <span className="toggle-thumb" />
    </label>
  );
}

/* ── Category badge ── */
function CatBadge({ category }) {
  const color = CATEGORY_COLORS[category] || '#8b949e';
  return <span className="cat-badge" style={{ color }}>{category}</span>;
}

/* ── Config row ── */
function ConfigRow({ conf, onToggle, onChangeKey, onChangeValue, onDelete, showCat, isDup }) {
  return (
    <div className={`config-row${conf.enabled ? '' : ' disabled'}`}>
      <Toggle checked={conf.enabled} onChange={onToggle} />
      <input
        className="config-key"
        value={conf.key}
        onChange={e => onChangeKey(e.target.value)}
        spellCheck={false}
        title={conf.key}
      />
      <span className="config-eq">=</span>
      <input
        className="config-value"
        value={conf.value}
        onChange={e => onChangeValue(e.target.value)}
        spellCheck={false}
        title={conf.value}
      />
      {showCat && <CatBadge category={conf.category} />}
      {isDup && (
        <span className="dup-warn" title={`Duplicate key — last value wins: ${conf.key}`}>⚠</span>
      )}
      <div className="row-actions">
        <button className="btn btn-ghost btn-danger" title="Delete" onClick={onDelete}>✕</button>
      </div>
    </div>
  );
}

/* ── Category section ── */
function CategorySection({
  category, configs, collapsed,
  onToggleCollapse, onBulkEnable, onBulkDisable,
  onToggleConf, onChangeKey, onChangeValue, onDeleteConf,
  search, dups,
}) {
  const color = CATEGORY_COLORS[category] || '#8b949e';
  const enabledCount = configs.filter(c => c.enabled).length;

  return (
    <div className="category-section">
      <div className="category-header" onClick={onToggleCollapse}>
        <span className={`cat-chevron${collapsed ? '' : ' open'}`} style={{ color }}>▶</span>
        <span className="category-dot" style={{ background: color }} />
        <span className="category-name" style={{ color }}>{category}</span>
        <span className="category-count">({enabledCount}/{configs.length})</span>
        <span className="category-spacer" />
        <div className="category-bulk" onClick={e => e.stopPropagation()}>
          <button className="btn btn-success-sm" onClick={() => onBulkEnable(category)}>All on</button>
          <button className="btn btn-dim-sm"     onClick={() => onBulkDisable(category)}>All off</button>
        </div>
      </div>

      {!collapsed && configs.map(conf => (
        <ConfigRow
          key={conf.id}
          conf={conf}
          isDup={dups.has(conf.key) && conf.enabled}
          showCat={!!search}
          onToggle={v => onToggleConf(conf.id, v)}
          onChangeKey={v => onChangeKey(conf.id, v)}
          onChangeValue={v => onChangeValue(conf.id, v)}
          onDelete={() => onDeleteConf(conf.id)}
        />
      ))}
    </div>
  );
}

/* ── Config panel ── */
export default function ConfigPanel({
  configs, search, collapsed, activeProfile, dups,
  onToggleConf, onChangeKey, onChangeValue, onDeleteConf,
  onBulkEnable, onBulkDisable, onToggleCollapse,
}) {
  const filtered = useMemo(() => {
    if (!search.trim()) return configs;
    const q = search.toLowerCase();
    return configs.filter(c => c.key.toLowerCase().includes(q) || c.value.toLowerCase().includes(q));
  }, [configs, search]);

  const grouped = useMemo(() => {
    const g = {};
    filtered.forEach(c => { (g[c.category] ??= []).push(c); });
    return g;
  }, [filtered]);

  const order = [
    ...CATEGORIES.filter(c => grouped[c]),
    ...Object.keys(grouped).filter(c => !CATEGORIES.includes(c)),
  ];

  if (!order.length) {
    return (
      <div className="config-panel">
        <div className="config-list">
          <div className="empty-state">
            <div className="icon">🔧</div>
            <p>No configs found. Add one or import a command.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="config-panel">
      <div className="config-list">
        {order.map(cat => (
          <CategorySection
            key={cat}
            category={cat}
            configs={grouped[cat]}
            collapsed={!!collapsed[`${activeProfile}:${cat}`]}
            onToggleCollapse={() => onToggleCollapse(cat)}
            onBulkEnable={onBulkEnable}
            onBulkDisable={onBulkDisable}
            onToggleConf={onToggleConf}
            onChangeKey={onChangeKey}
            onChangeValue={onChangeValue}
            onDeleteConf={onDeleteConf}
            search={search}
            dups={dups}
          />
        ))}
      </div>
    </div>
  );
}
