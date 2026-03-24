export default function Header({
  page, onPageChange,
  commandType, onCommandTypeChange,
  profiles, activeProfile,
  onSwitchProfile, onCloneProfile, onManageProfiles,
}) {
  return (
    <div className="header">
      <div className="header-logo">
        <span className="logo-spark">⚡</span>
        <span>sparkctl</span>
      </div>

      <nav className="page-nav">
        <button
          className={`page-tab${page === 'config' ? ' active' : ''}`}
          onClick={() => onPageChange('config')}
        >Config</button>
        <button
          className={`page-tab${page === 'diff' ? ' active' : ''}`}
          onClick={() => onPageChange('diff')}
        >Diff</button>
      </nav>

      {page === 'config' && (
        <>
          <select value={commandType} onChange={e => onCommandTypeChange(e.target.value)} title="Spark command type">
            <option value="spark-sql">spark-sql</option>
            <option value="spark-shell">spark-shell</option>
            <option value="spark-submit">spark-submit</option>
          </select>

          <div className="header-spacer" />

          <div className="profile-bar">
            <span className="profile-label">Profile:</span>
            <select value={activeProfile} onChange={e => onSwitchProfile(e.target.value)}>
              {Object.keys(profiles).map(n => <option key={n} value={n}>{n}</option>)}
            </select>
            <button className="btn btn-secondary" onClick={onCloneProfile} title="Clone current profile">⎘</button>
            <button className="btn btn-secondary" onClick={onManageProfiles}>Manage</button>
          </div>
        </>
      )}

      {page === 'diff' && <div className="header-spacer" />}
    </div>
  );
}
