export default function Header({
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
    </div>
  );
}
