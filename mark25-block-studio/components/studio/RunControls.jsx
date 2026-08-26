'use client';

import { useRef, useState } from 'react';
import { compileProgram } from '../../lib/blockly/compileProgram.js';
import { setEndEffector } from '../../lib/effector/effectorController.js';
import { HOME_ANGLES } from '../../lib/kinematics/armModel.js';
import { isConnected, sendCommand } from '../../lib/serial/webSerialProtocol.js';
import styles from './RunControls.module.css';

const MOVE_DURATION_MS = 800;

function waitFor(ms, signal) {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve(false);
      return;
    }
    const timeout = window.setTimeout(() => resolve(true), ms);
    signal.addEventListener('abort', () => {
      window.clearTimeout(timeout);
      resolve(false);
    }, { once: true });
  });
}

export default function RunControls({ workspace, armViewerRef }) {
  const [playState, setPlayState] = useState('idle');
  const [error, setError] = useState('');
  const controllerRef = useRef(null);

  const handleRun = async () => {
    if (!workspace || !armViewerRef.current || playState === 'running') return;
    setError('');
    let steps;
    try {
      steps = compileProgram(workspace);
    } catch (compileError) {
      setError(compileError.message);
      return;
    }

    const controller = new AbortController();
    controllerRef.current = controller;
    setPlayState('running');

    const runStartTime = Date.now();
    const executedSteps = [];
    let completed = true;
    let stepsExecutedCount = 0;

    for (const step of steps) {
      if (controller.signal.aborted) {
        completed = false;
        break;
      }
      const viewer = armViewerRef.current;
      let success = true;
      const stepStartTime = Date.now();

      if (isConnected()) {
        let cmd = '';
        if (step.type === 'move') {
          cmd = `MOVE,${step.joint},${step.degrees}`;
          // Kick off 3D tween concurrently
          viewer.animateToAngles({ [`j${step.joint}`]: step.degrees }, MOVE_DURATION_MS, controller.signal);
        } else if (step.type === 'home') {
          cmd = `HOME`;
          // Kick off 3D tween concurrently
          viewer.animateToAngles(HOME_ANGLES, MOVE_DURATION_MS, controller.signal);
        } else if (step.type === 'effector') {
          cmd = `EFFECTOR,${step.id}`;
          try {
            await setEndEffector(step.id, 'block');
          } catch (err) {
            setError(err.message || 'Failed to set end effector');
          }
        } else if (step.type === 'grip') {
          cmd = `GRIP,${step.state}`;
          viewer.setGripperState(step.state);
        } else if (step.type === 'wait') {
          cmd = `WAIT,${step.ms}`;
        }

        if (cmd) {
          try {
            success = await sendCommand(cmd);
          } catch (err) {
            setError(`Serial write failed: ${err.message}`);
            success = false;
          }
        }
      } else {
        if (step.type === 'move') {
          success = await viewer.animateToAngles({ [`j${step.joint}`]: step.degrees }, MOVE_DURATION_MS, controller.signal);
        } else if (step.type === 'home') {
          success = await viewer.animateToAngles(HOME_ANGLES, MOVE_DURATION_MS, controller.signal);
        } else if (step.type === 'effector') {
          try {
            await setEndEffector(step.id, 'block');
          } catch (err) {
            setError(err.message || 'Failed to set end effector');
            controller.signal && controller.abort();
            success = false;
          }
        } else if (step.type === 'grip') {
          viewer.setGripperState(step.state);
        } else if (step.type === 'wait') {
          success = await waitFor(step.ms, controller.signal);
        }
      }

      if (success) {
        executedSteps.push({ ...step, elapsedMs: Date.now() - runStartTime });
        stepsExecutedCount++;
      } else {
        completed = false;
        break;
      }
    }

    if (controllerRef.current === controller) {
      controllerRef.current = null;
      setPlayState(controller.signal.aborted ? 'stopped' : 'idle');
    }

    // Fire and forget POST
    const token = localStorage.getItem('authToken');
    if (token) {
      fetch('/api/runs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          steps: executedSteps,
          completed: completed && !controller.signal.aborted,
          stepsExecuted: stepsExecutedCount,
          totalSteps: steps.length
        })
      }).catch(err => console.error('Failed to log run:', err));
    }
  };

  const handleStop = () => {
    controllerRef.current?.abort();
    armViewerRef.current?.stopAnimation();
    if (playState === 'running') setPlayState('stopped');
  };

  return (
    <div className={styles.container}>
      <button className={`${styles.button} ${styles.run}`} onClick={handleRun} disabled={playState === 'running'}>
        ▶ Run
      </button>
      <button className={`${styles.button} ${styles.stop}`} onClick={handleStop} disabled={playState !== 'running'}>
        ⏹ Stop
      </button>
      {error && <p className={styles.error} role="alert">{error}</p>}
    </div>
  );
}
