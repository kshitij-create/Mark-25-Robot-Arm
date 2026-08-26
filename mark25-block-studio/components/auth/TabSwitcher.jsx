'use client';

import styles from './TabSwitcher.module.css';

/**
 * Pill-shaped tab switcher for login role selection
 *
 * @param {Object} props
 * @param {string} props.activeTab - Currently active tab ('super-admin' | 'school-admin' | 'student')
 * @param {Function} props.onTabChange - Callback when tab changes
 */
export default function TabSwitcher({ activeTab, onTabChange }) {
  const tabs = [
    { id: 'super-admin', label: 'Super Admin' },
    { id: 'school-admin', label: 'School Admin' },
    { id: 'student', label: 'Student' },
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
