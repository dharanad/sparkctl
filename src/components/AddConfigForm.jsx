import { useState, useRef, useEffect } from 'react';
import { CATEGORIES, nextId } from '../data';
import { guessCategory, inferTypeFromKey, ENUM_OPTIONS } from '../utils';
import ValueInput from './ValueInput';

export default function AddConfigForm({ onAdd, onCancel }) {
  const [key, setKey]         = useState('');
  const [value, setValue]     = useState('');
  const [category, setCategory] = useState('Core');
  const keyRef = useRef();

  useEffect(() => { keyRef.current?.focus(); }, []);

  const handleKeyChange = (v) => {
    setKey(v);
    setCategory(guessCategory(v));
    // Auto-set a sensible default value when the field is still empty
    if (!value) {
      const type = inferTypeFromKey(v);
      if (type === 'boolean') setValue('true');
      else if (type === 'enum') setValue(ENUM_OPTIONS[v]?.[0] ?? '');
    }
  };

  const submit = (e) => {
    e.preventDefault();
    if (!key.trim()) return;
    onAdd({ id: nextId(), key: key.trim(), value, category, enabled: true });
    setKey('');
    setValue('');
    keyRef.current?.focus();
  };

  return (
    <form className="add-form" onSubmit={submit}>
      <input
        ref={keyRef}
        className="add-form-key"
        type="text"
        placeholder="spark.conf.key"
        value={key}
        onChange={e => handleKeyChange(e.target.value)}
        spellCheck={false}
      />
      <span style={{ color: 'var(--text-dim)', fontFamily: 'monospace' }}>=</span>
      <ValueInput
        configKey={key}
        value={value}
        onChange={setValue}
        className="add-form-val"
        placeholder="value"
      />
      <select value={category} onChange={e => setCategory(e.target.value)}>
        {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
      </select>
      <button className="btn btn-primary" type="submit" disabled={!key.trim()}>Add</button>
      <button className="btn btn-secondary" type="button" onClick={onCancel}>Cancel</button>
    </form>
  );
}
