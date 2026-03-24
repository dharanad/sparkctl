export default function Toolbar({ search, onSearchChange, onEnableAll, onDisableAll, onImport, onAdd, addActive }) {
  return (
    <div className="toolbar">
      <div className="search-box">
        <span className="search-icon">⌕</span>
        <input
          type="text"
          placeholder="Search configs…"
          value={search}
          onChange={e => onSearchChange(e.target.value)}
        />
      </div>

      <div className="toolbar-sep" />

      <button className="btn btn-success-sm" onClick={onEnableAll} title="Enable all configs">
        ✓ Enable All
      </button>
      <button className="btn btn-dim-sm" onClick={onDisableAll} title="Disable all configs">
        ✕ Disable All
      </button>

      <div className="toolbar-spacer" />

      <button className="btn btn-secondary" onClick={onImport}>↓ Import</button>
      <button
        className={`btn ${addActive ? 'btn-secondary' : 'btn-primary'}`}
        onClick={onAdd}
      >
        {addActive ? '✕ Cancel' : '+ Add Config'}
      </button>
    </div>
  );
}
