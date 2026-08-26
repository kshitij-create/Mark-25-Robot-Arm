'use client';

import { useEffect, useState, useRef } from 'react';

export default function SerialConsole() {
  const [connected, setConnected] = useState(false);
  const [logs, setLogs] = useState([]);
  const [inputCommand, setInputCommand] = useState('');
  const [error, setError] = useState('');
  
  const terminalEndRef = useRef(null);

  useEffect(() => {
    let unsubStatus = () => {};
    let unsubLogs = () => {};

    import('../../lib/serial/webSerialProtocol.js').then((serial) => {
      unsubStatus = serial.addConnectionStatusListener((status) => {
        setConnected(status);
      });
      unsubLogs = serial.addLogListener((logList) => {
        setLogs(logList);
      });
    }).catch((err) => {
      console.error('Failed to subscribe to Serial protocol', err);
    });

    return () => {
      unsubStatus();
      unsubLogs();
    };
  }, []);

  // Auto-scroll terminal to bottom
  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const handleSendCommand = async (e) => {
    e.preventDefault();
    if (!inputCommand.trim()) return;
    setError('');

    try {
      const serial = await import('../../lib/serial/webSerialProtocol.js');
      if (!serial.isConnected()) {
        setError('Serial port is not connected.');
        return;
      }
      await serial.sendCommand(inputCommand.trim());
      setInputCommand('');
    } catch (err) {
      setError(err.message || 'Failed to send command');
    }
  };

  const handleClearLogs = async () => {
    try {
      const serial = await import('../../lib/serial/webSerialProtocol.js');
      // If we want a clear logs helper or just clean it locally
      // Currently logEvent has no direct clear, but we can set local state to empty
      setLogs([]);
    } catch (_) {}
  };

  const tagColors = {
    out: '#fcd34d', // yellow
    in: '#22d3ee',  // cyan
    warn: '#fb923c', // orange/amber
    error: '#f87171', // red
    info: '#4ade80'  // green
  };

  return (
    <div style={{
      width: '100%',
      height: '100%',
      backgroundColor: connected ? 'var(--accent-lime)' : 'var(--card-bg)',
      border: connected ? 'none' : '1px solid #E5E5E5',
      borderRadius: 'var(--card-radius)',
      display: 'flex',
      flexDirection: 'column',
      padding: '24px',
      boxSizing: 'border-box',
      fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
      transition: 'background-color 0.3s, border 0.3s',
      color: 'var(--text-primary)'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
        <div>
          <h3 style={{ fontSize: '18px', fontWeight: '700', margin: 0, letterSpacing: '-0.02em' }}>Hardware Console</h3>
          <span style={{ fontSize: '12px', opacity: 0.8 }}>
            {connected ? '🟢 Connected — 115200 baud' : '⚪ Not connected — running in simulation'}
          </span>
        </div>
        <button 
          onClick={handleClearLogs}
          style={{
            background: 'transparent',
            border: '1px solid rgba(0,0,0,0.1)',
            padding: '4px 10px',
            borderRadius: '999px',
            fontSize: '11px',
            fontWeight: '600',
            cursor: 'pointer'
          }}
        >
          Clear Logs
        </button>
      </div>

      {/* Terminal Viewport */}
      <div style={{
        flex: 1,
        backgroundColor: '#121212',
        borderRadius: '16px',
        padding: '16px',
        overflowY: 'auto',
        maxHeight: '320px',
        minHeight: '200px',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        boxShadow: 'inset 0 4px 12px rgba(0,0,0,0.15)',
        fontFamily: 'Consolas, Monaco, "Andale Mono", "Ubuntu Mono", monospace',
        fontSize: '12px',
        lineHeight: '1.5'
      }}>
        {logs.length === 0 ? (
          <div style={{ color: '#666', textAlign: 'center', marginTop: 'auto', marginBottom: 'auto', fontStyle: 'italic' }}>
            No serial traffic logged yet.
          </div>
        ) : (
          logs.map((log, index) => {
            const tag = log.type.toUpperCase();
            const color = tagColors[log.type] || '#fff';
            return (
              <div key={index} style={{ color: '#e5e7eb', wordBreak: 'break-all' }}>
                <span style={{ color: '#6b7280', marginRight: '6px' }}>[{log.timestamp}]</span>
                <span style={{ color, fontWeight: 'bold', marginRight: '8px' }}>[{tag}]</span>
                <span>{log.text}</span>
              </div>
            );
          })
        )}
        <div ref={terminalEndRef} />
      </div>

      {/* Manual Command input */}
      <form onSubmit={handleSendCommand} style={{ marginTop: '16px', display: 'flex', gap: '8px' }}>
        <input
          type="text"
          placeholder={connected ? "Send manual command (e.g. HOME)..." : "Connect hardware to send commands"}
          value={inputCommand}
          onChange={(e) => setInputCommand(e.target.value)}
          disabled={!connected}
          style={{
            flex: 1,
            padding: '10px 14px',
            borderRadius: '999px',
            border: '1px solid rgba(0,0,0,0.15)',
            fontSize: '13px',
            backgroundColor: connected ? 'rgba(255,255,255,0.7)' : '#f5f5f5',
            outline: 'none',
            fontFamily: 'inherit'
          }}
        />
        <button
          type="submit"
          disabled={!connected}
          style={{
            padding: '10px 18px',
            borderRadius: '999px',
            border: 'none',
            backgroundColor: '#000',
            color: '#fff',
            fontSize: '13px',
            fontWeight: '600',
            cursor: connected ? 'pointer' : 'not-allowed',
            opacity: connected ? 1 : 0.4
          }}
        >
          Send
        </button>
      </form>

      {error && (
        <div style={{ color: 'var(--error-red)', fontSize: '12px', marginTop: '8px', fontWeight: '500' }}>
          ⚠️ {error}
        </div>
      )}
    </div>
  );
}
