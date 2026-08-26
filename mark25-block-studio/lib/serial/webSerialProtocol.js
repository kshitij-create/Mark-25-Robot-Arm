/**
 * Web Serial protocol framing and port management for Mark-25 Block Studio.
 *
 * Section 7: Drives the real arm over Web Serial at 115200 baud.
 * Features 6-second timeout with fallback, logs outgoing/incoming traffic,
 * and handles EE:<id> notifications via the unified effector controller.
 */

import { handleHardwareEffectorFrame } from '../effector/effectorController.js';

let port = null;
let reader = null;
let keepReading = false;
let pendingResolver = null;
let onLineCallbacks = new Set();
let logListeners = new Set();
let logs = [];
let connectionStatusListeners = new Set();

export function isSupported() {
  return typeof window !== 'undefined' && typeof navigator !== 'undefined' && 'serial' in navigator;
}

export function isConnected() {
  return port !== null;
}

export function addLogListener(listener) {
  logListeners.add(listener);
  listener(logs);
  return () => {
    logListeners.delete(listener);
  };
}

export function addConnectionStatusListener(listener) {
  connectionStatusListeners.add(listener);
  listener(isConnected());
  return () => {
    connectionStatusListeners.delete(listener);
  };
}

function notifyConnectionStatus() {
  const connected = isConnected();
  connectionStatusListeners.forEach(listener => listener(connected));
}

export function logEvent(text, type = 'info') {
  const log = {
    timestamp: new Date().toLocaleTimeString(),
    text,
    type, // 'info' | 'out' | 'in' | 'warn' | 'error'
  };
  logs = [...logs, log].slice(-100);
  logListeners.forEach(listener => listener(logs));
}

export function onLine(callback) {
  onLineCallbacks.add(callback);
  return () => {
    onLineCallbacks.delete(callback);
  };
}

async function handleIncomingLine(line) {
  const trimmed = line.trim();
  if (!trimmed) return;

  logEvent(trimmed, 'in');
  
  // Trigger line callbacks
  onLineCallbacks.forEach(cb => {
    try { cb(trimmed); } catch (e) { console.error(e); }
  });

  // Protocol Handling
  if (trimmed === 'OK') {
    if (pendingResolver) {
      pendingResolver(true);
      pendingResolver = null;
    }
  } else if (trimmed.startsWith('EE:')) {
    const idStr = trimmed.slice(3).trim();
    const id = parseInt(idStr, 10);
    if (!isNaN(id)) {
      try {
        await handleHardwareEffectorFrame(id);
      } catch (err) {
        logEvent(`Failed to update effector to ${id}: ${err.message}`, 'error');
      }
    }
  }
}

async function startReadLoop() {
  keepReading = true;
  const decoder = new TextDecoder();
  let buffer = '';

  while (port && port.readable && keepReading) {
    try {
      reader = port.readable.getReader();
      while (keepReading) {
        const { value, done } = await reader.read();
        if (done) {
          break;
        }
        if (value) {
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || ''; // Keep trailing incomplete line
          for (const line of lines) {
            await handleIncomingLine(line);
          }
        }
      }
    } catch (err) {
      if (keepReading) {
        logEvent(`Read error: ${err.message}`, 'error');
        console.error(err);
      }
      break;
    } finally {
      if (reader) {
        try { reader.releaseLock(); } catch (_) {}
        reader = null;
      }
    }
  }
}

export async function connect() {
  if (!isSupported()) {
    throw new Error('Web Serial API is not supported in this browser.');
  }

  if (port) {
    return;
  }

  try {
    port = await navigator.serial.requestPort();
    await port.open({ baudRate: 115200 });
    logEvent('Hardware connected at 115200 baud', 'info');
    notifyConnectionStatus();
    startReadLoop();
  } catch (err) {
    port = null;
    logEvent(`Connection failed: ${err.message}`, 'error');
    notifyConnectionStatus();
    throw err;
  }
}

export async function disconnect() {
  keepReading = false;
  
  if (pendingResolver) {
    pendingResolver(false);
    pendingResolver = null;
  }

  if (reader) {
    try { await reader.cancel(); } catch (_) {}
    try { reader.releaseLock(); } catch (_) {}
    reader = null;
  }

  if (port) {
    try {
      await port.close();
      logEvent('Hardware disconnected', 'info');
    } catch (err) {
      logEvent(`Disconnect error: ${err.message}`, 'error');
    }
    port = null;
  }
  
  notifyConnectionStatus();
}

export async function sendCommand(line) {
  if (!port || !port.writable) {
    throw new Error('Serial port is not connected or writable.');
  }

  // Cancel any prior command wait cleanly
  if (pendingResolver) {
    pendingResolver(false);
    pendingResolver = null;
  }

  const encoder = new TextEncoder();
  const writer = port.writable.getWriter();
  
  const payload = line + '\n';
  logEvent(line, 'out');
  
  try {
    await writer.write(encoder.encode(payload));
  } catch (err) {
    logEvent(`Write failed: ${err.message}`, 'error');
    throw err;
  } finally {
    writer.releaseLock();
  }

  return new Promise((resolve) => {
    pendingResolver = resolve;

    // 6-second physical complete timeout
    const timeoutId = setTimeout(() => {
      if (pendingResolver === resolve) {
        logEvent('Warning: command timeout (6s) - continuing', 'warn');
        pendingResolver(true);
        pendingResolver = null;
      }
    }, 6000);

    // Override resolve to clear timeout
    const originalResolve = resolve;
    resolve = (val) => {
      clearTimeout(timeoutId);
      originalResolve(val);
    };
  });
}
