/**
 * End-effector control panel — gripper open/close, tool selection, calibration UI.
 *
 * TODO: Phase 6
 * - Real-time gripper state display (open/closed/calibrating)
 * - Manual gripper control buttons for testing
 * - Tool/attachment selection dropdown
 * - Calibration wizard for new end-effectors
 * - Force/pressure feedback display (if sensor equipped)
 */

import { useCallback } from 'react';
import styles from './EffectorPanel.module.css';
import { setEndEffector } from '../../lib/effector/effectorController.js';

const NAMES = ['None', 'Suction Cup', '2-Finger Gripper', 'Screwdriver Bit', 'Vacuum Nozzle'];
const COLORS = ['#9a9a9a', '#e4f26c', '#ee7d54', '#77b9d8', '#b28be0'];

export default function EffectorPanel({ activeId = 0 }) {
  const handleClick = useCallback((id) => {
    try {
      void setEndEffector(id, 'manual');
    } catch (err) {
      // show nothing here; controller shows toast and logs
      // in future could surface inline errors
      // console.error(err);
    }
  }, []);

  return (
    <div className={styles.container}>
      <div className={styles.grid}>
        {NAMES.map((name, idx) => (
          <button
            key={idx}
            className={`${styles.tile} ${activeId === idx ? styles.active : ''}`}
            onClick={() => handleClick(idx)}
            aria-pressed={activeId === idx}
          >
            <div className={styles.iconWrap} style={{ background: COLORS[idx] }} />
            <div className={styles.label}>{name}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
