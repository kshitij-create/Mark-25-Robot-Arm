'use client';

import { useCallback, useRef, useState, useEffect } from 'react';
import * as Blockly from 'blockly';
import Sidebar from '../../components/studio/Sidebar';
import BlocklyWorkspace from '../../components/studio/BlocklyWorkspace';
import RunControls from '../../components/studio/RunControls';
import PanelTabs from '../../components/studio/PanelTabs';
import ArmViewer3D from '../../components/studio/ArmViewer3D';
import EffectorPanel from '../../components/studio/EffectorPanel';
import SerialConsole from '../../components/studio/SerialConsole';
import styles from './studio.module.css';

export default function StudioPage() {
  const [activePanel, setActivePanel] = useState('blocks');
  const [workspace, setWorkspace] = useState(null);
  const armViewerRef = useRef(null);
  const [currentEffector, setCurrentEffector] = useState(0);
  const [toasts, setToasts] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const [hardwareConnected, setHardwareConnected] = useState(false);

  const handleWorkspaceReady = useCallback((readyWorkspace) => {
    setWorkspace(readyWorkspace);
  }, []);

  // Toast helper
  const showToast = useCallback((text) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text }]);
    // auto-dismiss ~3s
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3000);
  }, []);

  // Track hardware connection status
  useEffect(() => {
    let unsub = () => {};
    import('../../lib/serial/webSerialProtocol.js').then((serial) => {
      unsub = serial.addConnectionStatusListener((connected) => {
        setHardwareConnected(connected);
      });
    }).catch(() => {});
    return () => unsub();
  }, []);

  // Initialize central effector controller (lazy import to avoid SSR issues)
  useEffect(() => {
    // dynamic import so module can be tree-shaken on server
    import('../../lib/effector/effectorController.js').then((mod) => {
      mod.initEffectorController({
        armViewerRef,
        onBadgeChange: (name, id) => setCurrentEffector(id),
        showToast,
      });
    }).catch(() => {});
  }, [armViewerRef, showToast]);

  const handleConnectHardware = async () => {
    const serial = await import('../../lib/serial/webSerialProtocol.js');
    if (!serial.isSupported()) {
      showToast('Web Serial API is not supported in this browser.');
      return;
    }
    try {
      if (serial.isConnected()) {
        await serial.disconnect();
        showToast('Hardware disconnected');
      } else {
        await serial.connect();
        showToast('Hardware connected');
      }
    } catch (err) {
      showToast(`Connection failed: ${err.message}`);
    }
  };

  const handleSave = async () => {
    if (!workspace) return;
    setIsSaving(true);
    setSaveError('');
    try {
      const xmlDom = Blockly.Xml.workspaceToDom(workspace);
      const xmlText = Blockly.Xml.domToText(xmlDom);
      const token = localStorage.getItem('authToken');
      const res = await fetch('/api/programs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ xml: xmlText })
      });
      
      if (!res.ok) {
        throw new Error('Failed to save program');
      }
      showToast('Saved');
    } catch (err) {
      setSaveError('Error saving program');
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className={styles.layout}>
      {/* Left Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <div className={styles.content}>
        {/* Top Header Section */}
        <div className={styles.header}>
          <div className={styles.titleContainer}>
            <h1 className={styles.title}>
              Let's Build Your Program
              <span className={styles.titleIcon}>🤖</span>
              <span style={{ marginLeft: 12, fontSize: 13, padding: '6px 10px', borderRadius: 999, border: '1px solid #E5E5E5' }}>
                Effector: {['None','Suction Cup','2-Finger Gripper','Screwdriver Bit','Vacuum Nozzle'][currentEffector]}
              </span>
            </h1>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {saveError && <span style={{ color: '#ef4444', fontSize: '13px', marginRight: '4px' }}>{saveError}</span>}
            <button 
              onClick={handleConnectHardware}
              style={{
                padding: '10px 20px',
                border: '1px solid #E5E5E5',
                backgroundColor: hardwareConnected ? '#e4f26c' : 'transparent',
                color: 'var(--text-primary)',
                borderRadius: '999px',
                fontSize: '14px',
                fontWeight: '500',
                cursor: 'pointer',
                fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
                transition: 'all 0.2s',
                whiteSpace: 'nowrap'
              }}
              onMouseOver={(e) => { if (!hardwareConnected) { e.target.style.backgroundColor = '#f9f9f9'; e.target.style.borderColor = 'var(--text-secondary)'; } }}
              onMouseOut={(e) => { if (!hardwareConnected) { e.target.style.backgroundColor = 'transparent'; e.target.style.borderColor = '#E5E5E5'; } }}
            >
              {hardwareConnected ? '🔌 Connected' : '📡 Connect Hardware'}
            </button>
            <button 
              onClick={handleSave}
              disabled={isSaving || !workspace}
              style={{
                padding: '10px 20px',
                border: '1px solid #E5E5E5',
                backgroundColor: 'transparent',
                color: 'var(--text-primary)',
                borderRadius: '999px',
                fontSize: '14px',
                fontWeight: '500',
                cursor: (isSaving || !workspace) ? 'not-allowed' : 'pointer',
                opacity: (isSaving || !workspace) ? 0.5 : 1,
                fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
                transition: 'all 0.2s',
                whiteSpace: 'nowrap'
              }}
              onMouseOver={(e) => { if (!isSaving && workspace) { e.target.style.backgroundColor = '#f9f9f9'; e.target.style.borderColor = 'var(--text-secondary)'; } }}
              onMouseOut={(e) => { if (!isSaving && workspace) { e.target.style.backgroundColor = 'transparent'; e.target.style.borderColor = '#E5E5E5'; } }}
            >
              💾 Save
            </button>
            <RunControls workspace={workspace} armViewerRef={armViewerRef} />
          </div>
        </div>

        {/* Toasts (top-right) */}
        <div style={{ position: 'absolute', right: 26, top: 22, zIndex: 1200 }}>
          {toasts.map((t) => (
            <div key={t.id} style={{ marginBottom: 8 }}>
              <div style={{ background: '#000', color: '#fff', padding: '8px 12px', borderRadius: 999, boxShadow: '0 6px 18px rgba(0,0,0,0.12)' }}>
                {t.text}
              </div>
            </div>
          ))}
        </div>

        {/* Panel Tabs */}
        <PanelTabs activeTab={activePanel} onTabChange={setActivePanel} />

        {/* Main Content Area */}
        <div className={styles.mainArea}>
          {/* Left: Blockly Workspace (~65%) */}
          <div className={`${styles.blocklySection} ${activePanel !== 'blocks' ? styles.panelHidden : ''}`}>
              <BlocklyWorkspace onWorkspaceReady={handleWorkspaceReady} />
          </div>
          <div className={`${styles.blocklySection} ${activePanel !== '3d' ? styles.panelHidden : ''}`}>
            <ArmViewer3D ref={armViewerRef} />
          </div>
          <div className={`${styles.blocklySection} ${activePanel !== 'effector' ? styles.panelHidden : ''}`}>
            <EffectorPanel activeId={currentEffector} />
          </div>
          <div className={`${styles.blocklySection} ${activePanel !== 'hardware' ? styles.panelHidden : ''}`}>
            <SerialConsole />
          </div>

          {/* Right Rail: Stacked Cards (~35%) */}
          <div className={styles.rightRail}>
            {/* End Effector Card */}
            <button className={styles.card} onClick={() => setActivePanel('effector')}>
              <div className={styles.cardIcon}>🔧</div>
              <div className={styles.cardContent}>
                <h3 className={styles.cardTitle}>End Effector</h3>
                <p className={styles.cardDescription}>Gripper control</p>
              </div>
              <div className={styles.cardArrow}>›</div>
            </button>

            {/* Serial Console Card - with lime accent */}
            <button className={`${styles.card} ${styles.cardActive}`} onClick={() => setActivePanel('hardware')}>
              <div className={styles.cardIcon}>📡</div>
              <div className={styles.cardContent}>
                <h3 className={styles.cardTitle}>Hardware</h3>
                <p className={styles.cardDescription}>Not connected</p>
              </div>
              <div className={styles.cardArrow}>›</div>
            </button>

            {/* 3D Viewer Card */}
            <button className={styles.card} onClick={() => setActivePanel('3d')}>
              <div className={styles.cardIcon}>📦</div>
              <div className={styles.cardContent}>
                <h3 className={styles.cardTitle}>3D Arm View</h3>
                <p className={styles.cardDescription}>Live visualization</p>
              </div>
              <div className={styles.cardArrow}>›</div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
