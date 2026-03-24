import { useState } from 'react';
import { parseCommand } from '../utils';
import { nextId } from '../data';

/* ── Import Modal ── */
export function ImportModal({ onClose, onImport }) {
  const [text, setText]       = useState('');
  const [preview, setPreview] = useState(null);

  const handleParse = () => setPreview(parseCommand(text));

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <h2>Import from command</h2>
        <p className="modal-hint">
          Paste a spark-sql / spark-shell / spark-submit command.
          All <code>-c</code> / <code>--conf</code> flags will be extracted.
        </p>
        <textarea
          value={text}
          onChange={e => { setText(e.target.value); setPreview(null); }}
          placeholder={'spark-sql \\\n  -c spark.plugins=org.apache.gluten.GlutenPlugin \\\n  ...'}
          spellCheck={false}
        />
        {preview && (
          <p className="modal-hint" style={{ color: 'var(--green)' }}>
            ✓ Found <strong>{preview.configs.length}</strong> config(s) — command type: <strong>{preview.commandType}</strong>
          </p>
        )}
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          {!preview
            ? <button className="btn btn-primary" onClick={handleParse} disabled={!text.trim()}>Parse</button>
            : <>
                <button className="btn btn-secondary" onClick={() => setPreview(null)}>Re-parse</button>
                <button className="btn btn-secondary" onClick={() => onImport(preview, 'merge')}>Merge</button>
                <button className="btn btn-primary"   onClick={() => onImport(preview, 'replace')}>Replace profile</button>
              </>
          }
        </div>
      </div>
    </div>
  );
}

/* ── Profile Modal ── */
export function ProfileModal({ profiles, activeProfile, onClose, onCreate, onRename, onDelete, onSwitch }) {
  const [newName, setNewName]   = useState('');
  const [renaming, setRenaming] = useState(null);
  const [renameTo, setRenameTo] = useState('');
  const profileList = Object.keys(profiles);

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ width: 430 }}>
        <h2>Manage Profiles</h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {profileList.map(name => (
            <div key={name} className={`modal-profile-item${name === activeProfile ? ' active' : ''}`}>
              {renaming === name ? (
                <input
                  type="text" value={renameTo}
                  onChange={e => setRenameTo(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter')  { onRename(name, renameTo); setRenaming(null); }
                    if (e.key === 'Escape') { setRenaming(null); }
                  }}
                  style={{ flex: 1 }} autoFocus
                />
              ) : (
                <span style={{ flex: 1, color: 'var(--text-bright)', fontWeight: name === activeProfile ? 600 : 400 }}>
                  {name}
                  {name === activeProfile && <span style={{ fontSize: 11, color: 'var(--accent)', marginLeft: 6 }}>(active)</span>}
                </span>
              )}

              {renaming !== name && (
                <>
                  {name !== activeProfile &&
                    <button className="btn btn-secondary" style={{ fontSize: 11, padding: '2px 8px' }}
                      onClick={() => onSwitch(name)}>Switch</button>}
                  <button className="btn btn-ghost" style={{ fontSize: 11 }}
                    onClick={() => { setRenaming(name); setRenameTo(name); }}>Rename</button>
                  {profileList.length > 1 &&
                    <button className="btn btn-danger" style={{ fontSize: 11, padding: '2px 8px' }}
                      onClick={() => onDelete(name)}>Delete</button>}
                </>
              )}
              {renaming === name && (
                <button className="btn btn-primary" style={{ fontSize: 11 }}
                  onClick={() => { onRename(name, renameTo); setRenaming(null); }}>Save</button>
              )}
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <input
            type="text" value={newName} placeholder="New profile name…"
            style={{ flex: 1 }}
            onChange={e => setNewName(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && newName.trim()) { onCreate(newName.trim()); setNewName(''); } }}
          />
          <button className="btn btn-primary" disabled={!newName.trim()}
            onClick={() => { onCreate(newName.trim()); setNewName(''); }}>
            + Create
          </button>
        </div>

        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
