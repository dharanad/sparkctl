import { useState, useRef, useEffect } from 'react';
import { CATEGORIES } from '../data';
import { nextId } from '../data';
import { guessCategory } from '../utils';

export default function AddConfigForm({ onAdd, onCancel }) {
  const [key, setKey]         = useState('');
  const [value, setValue]     = useState('');
  const [category, setCategory] = useState('Core');
  const keyRef = useRef();

  useEffect(() => { keyRef.current?.focus(); }, []);

  // Auto-guess category as user types key
  const handleKeyChange = (v) => {
    setKey(v);
    const guessed = guessCategory(v);
    if (guessed) setCategory(guessed);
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
      <input
        className="add-form-val"
        type="text"
        placeholder="value"
        value={value}
        onChange={e => setValue(e.target.value)}
        spellCheck={false}
      />
      <select value={category} onChange={e => setCategory(e.target.value)}>
        {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
      </select>
      <button className="btn btn-primary" type="submit" disabled={!key.trim()}>Add</button>
      <button className="btn btn-secondary" type="button" onClick={onCancel}>Cancel</button>
    </form>
  );
}
