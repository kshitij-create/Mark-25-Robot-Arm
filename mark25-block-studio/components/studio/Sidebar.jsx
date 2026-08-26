'use client';

import { useState } from 'react';
import styles from './Sidebar.module.css';

const icons = {
  home: <><path d="m4 10 8-6 8 6v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z" /><path d="M9 20v-6h6v6" /></>,
  blocks: <><path d="M8 4h8v5H8zM4 11h8v5H4zM12 11h8v5h-8zM8 18h8v2H8z" /></>,
  view: <><circle cx="12" cy="12" r="8" /><path d="m12 4 2.5 8-2.5 4-2.5-4Z" /><path d="M12 16v4" /></>,
  hardware: <><rect x="5" y="5" width="14" height="14" rx="2" /><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3M9 9h6v6H9z" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.4 1.4-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-2v-.2a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L9 17l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.6-1H7v-2h.2a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L8.4 9 9.8 7.6l.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.6v-.2h2v.2a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.2 9l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v2h-.2a1.7 1.7 0 0 0-1 1Z" /></>,
};

function NavIcon({ name }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true">{icons[name]}</svg>;
}

export default function Sidebar() {
  const [activeNav, setActiveNav] = useState('blocks');

  const navItems = [
    { id: 'home', tooltip: 'Home' },
    { id: 'blocks', tooltip: 'Blocks' },
    { id: 'view', tooltip: '3D View' },
    { id: 'hardware', tooltip: 'Hardware' },
    { id: 'settings', tooltip: 'Settings' },
  ];

  return (
    <div className={styles.sidebar}>
      {/* Logo */}
      <div className={styles.logo} aria-label="Mark-25 Block Studio">
        <div className={styles.logoMark}>M<span>25</span></div>
      </div>

      {/* Nav buttons */}
      <nav className={styles.nav}>
        {navItems.map((item) => (
          <button
            key={item.id}
            className={`${styles.navButton} ${activeNav === item.id ? styles.active : ''}`}
            onClick={() => setActiveNav(item.id)}
            title={item.tooltip}
          >
            <span className={styles.icon}><NavIcon name={item.id} /></span>
          </button>
        ))}
      </nav>

      {/* User avatar at bottom */}
      <div className={styles.user}>
        <div className={styles.avatar} aria-label="Student profile">S</div>
      </div>
    </div>
  );
}
