import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Header from './components/Header';
import Toolbar from './components/Toolbar';
import ConfigPanel from './components/ConfigPanel';
import CommandPanel from './components/CommandPanel';
import AddConfigForm from './components/AddConfigForm';
import { ImportModal, ProfileModal } from './components/Modals';
import DiffPage from './pages/DiffPage';
import { DEFAULT_PROFILES, nextId } from './data';
import { dupKeys, loadState, saveState } from './utils';

function useResize(initial = 420) {
  const [width, setWidth] = useState(initial);
  const widthRef = useRef(width);
  const [dragging, setDragging] = useState(false);
  useEffect(() => { widthRef.current = width; }, [width]);

  const onMouseDown = useCallback((e) => {
    e.preventDefault();
    setDragging(true);
    const startX = e.clientX;
    const startW = widthRef.current;

    const onMove = (e) => {
      const delta = startX - e.clientX;
      setWidth(Math.max(280, Math.min(780, startW + delta)));
    };
    const onUp = () => {
      setDragging(false);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, []);

  return [width, onMouseDown, dragging];
}

function initState() {
  const saved = loadState();
  if (saved) return saved;
  return { profiles: DEFAULT_PROFILES, activeProfile: 'default', collapsed: {} };
}

export default function App() {
  const [page, setPage] = useState('config');
  const [state, setState] = useState(initState);
  const [showImport, setShowImport] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [search, setSearch] = useState('');
  const [cmdPanelWidth, onResizerMouseDown, resizerDragging] = useResize(420);

  useEffect(() => { saveState(state); }, [state]);

  const profile = state.profiles[state.activeProfile] ?? state.profiles[Object.keys(state.profiles)[0]];
  const { commandType, configs } = profile;

  /* ── Profile state updater ── */
  const updateProfile = useCallback((fn) => {
    setState(s => {
      const p = { ...s.profiles[s.activeProfile], configs: [...s.profiles[s.activeProfile].configs] };
      fn(p);
      return { ...s, profiles: { ...s.profiles, [s.activeProfile]: p } };
    });
  }, []);

  /* ── Config operations ── */
  const setCommandType = (v) => updateProfile(p => { p.commandType = v; });
  const toggleConf   = (id, val) => updateProfile(p => { p.configs = p.configs.map(c => c.id === id ? { ...c, enabled: val } : c); });
  const changeKey    = (id, val) => updateProfile(p => { p.configs = p.configs.map(c => c.id === id ? { ...c, key: val } : c); });
  const changeValue  = (id, val) => updateProfile(p => { p.configs = p.configs.map(c => c.id === id ? { ...c, value: val } : c); });
  const deleteConf   = (id)      => updateProfile(p => { p.configs = p.configs.filter(c => c.id !== id); });
  const addConf      = (conf)    => updateProfile(p => { p.configs = [...p.configs, conf]; });
  const bulkEnable   = (cat)     => updateProfile(p => { p.configs = p.configs.map(c => c.category === cat ? { ...c, enabled: true }  : c); });
  const bulkDisable  = (cat)     => updateProfile(p => { p.configs = p.configs.map(c => c.category === cat ? { ...c, enabled: false } : c); });
  const enableAll    = ()        => updateProfile(p => { p.configs = p.configs.map(c => ({ ...c, enabled: true  })); });
  const disableAll   = ()        => updateProfile(p => { p.configs = p.configs.map(c => ({ ...c, enabled: false })); });

  const toggleCollapse = (category) => {
    setState(s => ({
      ...s,
      collapsed: { ...s.collapsed, [`${s.activeProfile}:${category}`]: !s.collapsed[`${s.activeProfile}:${category}`] },
    }));
  };

  /* ── Import ── */
  const handleImport = ({ commandType: ct, configs: incoming }, mode) => {
    updateProfile(p => {
      p.commandType = ct;
      if (mode === 'replace') {
        p.configs = incoming;
      } else {
        const existingKeys = new Set(p.configs.map(c => `${c.key}||${c.value}`));
        p.configs = [...p.configs, ...incoming.filter(c => !existingKeys.has(`${c.key}||${c.value}`))];
      }
    });
    setShowImport(false);
  };

  /* ── Profile operations ── */
  const createProfile = (name) => {
    if (state.profiles[name]) return;
    setState(s => ({
      ...s,
      profiles: { ...s.profiles, [name]: { commandType: 'spark-sql', configs: [] } },
      activeProfile: name,
    }));
  };

  const renameProfile = (oldName, newName) => {
    if (!newName.trim() || state.profiles[newName]) return;
    setState(s => {
      const profiles = { ...s.profiles };
      profiles[newName] = profiles[oldName];
      delete profiles[oldName];
      return { ...s, profiles, activeProfile: s.activeProfile === oldName ? newName : s.activeProfile };
    });
  };

  const deleteProfile = (name) => {
    if (Object.keys(state.profiles).length <= 1) return;
    setState(s => {
      const profiles = { ...s.profiles };
      delete profiles[name];
      const activeProfile = s.activeProfile === name ? Object.keys(profiles)[0] : s.activeProfile;
      return { ...s, profiles, activeProfile };
    });
  };

  const cloneProfile = () => {
    const base = state.activeProfile;
    let name = `${base}_copy`;
    let n = 2;
    while (state.profiles[name]) name = `${base}_copy${n++}`;
    setState(s => ({
      ...s,
      profiles: { ...s.profiles, [name]: JSON.parse(JSON.stringify(s.profiles[s.activeProfile])) },
      activeProfile: name,
    }));
  };

  const switchProfile = (name) => setState(s => ({ ...s, activeProfile: name }));

  /* ── Derived data ── */
  const dups = useMemo(() => dupKeys(configs), [configs]);

  return (
    <div className="app">
      <Header
        page={page}
        onPageChange={setPage}
        commandType={commandType}
        onCommandTypeChange={setCommandType}
        profiles={state.profiles}
        activeProfile={state.activeProfile}
        onSwitchProfile={switchProfile}
        onCloneProfile={cloneProfile}
        onManageProfiles={() => setShowProfileModal(true)}
      />

      {page === 'diff' && <DiffPage />}

      {page === 'config' && (
        <>
          <Toolbar
            search={search}
            onSearchChange={setSearch}
            onEnableAll={enableAll}
            onDisableAll={disableAll}
            onImport={() => setShowImport(true)}
            onAdd={() => setShowAddForm(v => !v)}
            addActive={showAddForm}
          />
          {showAddForm && <AddConfigForm onAdd={addConf} onCancel={() => setShowAddForm(false)} />}

          <div className="main">
            <ConfigPanel
              configs={configs}
              search={search}
              collapsed={state.collapsed}
              activeProfile={state.activeProfile}
              dups={dups}
              onToggleConf={toggleConf}
              onChangeKey={changeKey}
              onChangeValue={changeValue}
              onDeleteConf={deleteConf}
              onBulkEnable={bulkEnable}
              onBulkDisable={bulkDisable}
              onToggleCollapse={toggleCollapse}
            />
            <div
              className={`resizer${resizerDragging ? ' dragging' : ''}`}
              onMouseDown={onResizerMouseDown}
            />
            <CommandPanel
              commandType={commandType}
              configs={configs}
              dups={dups}
              style={{ width: cmdPanelWidth }}
            />
          </div>

          {showImport && <ImportModal onClose={() => setShowImport(false)} onImport={handleImport} />}
          {showProfileModal && (
            <ProfileModal
              profiles={state.profiles}
              activeProfile={state.activeProfile}
              onClose={() => setShowProfileModal(false)}
              onCreate={createProfile}
              onRename={renameProfile}
              onDelete={deleteProfile}
              onSwitch={(name) => { switchProfile(name); setShowProfileModal(false); }}
            />
          )}
        </>
      )}
    </div>
  );
}
