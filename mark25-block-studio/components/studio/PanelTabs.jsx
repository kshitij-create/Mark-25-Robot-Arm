'use client';

import styles from './PanelTabs.module.css';

export default function PanelTabs({ activeTab, onTabChange }) {
  const tabs = [
    { id: 'blocks', label: 'Blocks' },
    { id: '3d', label: '3D View' },
    { id: 'effector', label: 'End Effector' },
    { id: 'hardware', label: 'Hardware' },
  ];

  return (
    <div className={styles.container}>
      <div className={styles.tabGroup}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`${styles.tab} ${activeTab === tab.id ? styles.active : ''}`}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </div>
  );
}
