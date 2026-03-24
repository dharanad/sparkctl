import { useState, useMemo } from 'react';
import { tokenizeCommand, generateCommand } from '../utils';

export default function CommandPanel({ commandType, configs, dups, style }) {
  const [copied, setCopied] = useState(false);
  const tokens  = useMemo(() => tokenizeCommand(commandType, configs), [commandType, configs]);
  const cmdText = useMemo(() => generateCommand(commandType, configs), [commandType, configs]);
  const enabledCount = configs.filter(c => c.enabled).length;

  const copy = () => {
    navigator.clipboard.writeText(cmdText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div className="command-panel" style={style}>
      <div className="command-panel-header">
        <h3>Generated Command</h3>
        <span className="command-stats">{enabledCount} flag{enabledCount !== 1 ? 's' : ''}</span>
      </div>

      {dups.size > 0 && (
        <div className="warn-bar">
          ⚠ Duplicate keys (last wins): {[...dups].join(', ')}
        </div>
      )}

      <div className="command-output-wrap">
        <div className="command-output">
          {tokens.map((t, i) => {
            const cls = { cmd: 'tok-cmd', flag: 'tok-flag', key: 'tok-key', eq: 'tok-eq', val: 'tok-val', valq: 'tok-valq' }[t.type];
            return cls
              ? <span key={i} className={cls}>{t.text}</span>
              : <span key={i}>{t.text}</span>;
          })}
        </div>
      </div>

      <div className="command-panel-footer">
        <button className={`btn btn-secondary btn-copy${copied ? ' copied' : ''}`} onClick={copy}>
          {copied ? '✓ Copied!' : '⎘ Copy Command'}
        </button>
      </div>
    </div>
  );
}
