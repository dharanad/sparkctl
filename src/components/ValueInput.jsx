import { ENUM_OPTIONS, getValueType, inferTypeFromKey } from '../utils';

export default function ValueInput({ configKey, value, onChange, className, placeholder }) {
  const type = getValueType(configKey, value) || inferTypeFromKey(configKey);

  if (type === 'boolean') {
    return (
      <div className={`bool-seg${className ? ` ${className}` : ''}`}>
        <button
          type="button"
          className={value === 'true' ? 'active-true' : ''}
          onClick={() => onChange('true')}
        >
          true
        </button>
        <button
          type="button"
          className={value === 'false' ? 'active-false' : ''}
          onClick={() => onChange('false')}
        >
          false
        </button>
      </div>
    );
  }

  if (type === 'enum') {
    return (
      <select
        className={`config-value-select ${className ?? ''}`}
        value={value}
        onChange={e => onChange(e.target.value)}
      >
        {ENUM_OPTIONS[configKey].map(o => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    );
  }

  return (
    <input
      className={className ?? 'config-value'}
      type="text"
      value={value}
      onChange={e => onChange(e.target.value)}
      spellCheck={false}
      placeholder={placeholder}
      title={value}
    />
  );
}
