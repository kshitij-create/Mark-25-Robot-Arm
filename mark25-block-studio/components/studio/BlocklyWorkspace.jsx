'use client';

import { useEffect, useRef } from 'react';
import * as Blockly from 'blockly';
import { registerMark25Blocks } from '../../lib/blockly/mark25-blocks';
import styles from './BlocklyWorkspace.module.css';

export default function BlocklyWorkspace({ onWorkspaceReady }) {
  const blocklyRef = useRef(null);
  const workspaceRef = useRef(null);

  useEffect(() => {
    if (!blocklyRef.current) return;

    registerMark25Blocks(Blockly);

    // Create workspace
    const workspace = Blockly.inject(blocklyRef.current, {
      toolbox: `
        <xml xmlns="https://developers.google.com/blockly/xml">
          <category name="Start" colour="#B9C851">
            <block type="mark25_start"></block>
          </category>
          <category name="Movement" colour="#ff7c1f">
            <block type="mark25_move_joint"></block>
            <block type="mark25_home"></block>
          </category>
          <category name="End Effector" colour="#8D65B5">
            <block type="mark25_set_effector"></block>
            <block type="mark25_gripper"></block>
          </category>
          <category name="Timing" colour="#3D9BC2">
            <block type="mark25_wait"></block>
          </category>
          <category name="Loops" colour="#3D9BC2">
            <block type="mark25_repeat"></block>
          </category>
        </xml>
      `,
      grid: {
        spacing: 20,
        length: 3,
        colour: '#ccc',
        snap: true,
      },
      zoom: {
        controls: true,
        wheel: true,
        startScale: 1.0,
        maxScale: 3,
        minScale: 0.3,
        scaleSpeed: 1.2,
        pinch: true,
      },
      trashcan: true,
      sounds: false,
    });

    workspaceRef.current = workspace;

    const loadProgram = async () => {
      try {
        const token = localStorage.getItem('authToken');
        const res = await fetch('/api/programs', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        if (res.ok) {
          const data = await res.json();
          if (data && data.xml) {
            const dom = Blockly.Xml.textToDom(data.xml);
            Blockly.Xml.domToWorkspace(dom, workspace);
          } else {
            // Seed new program with start block
            const startBlock = workspace.newBlock('mark25_start');
            startBlock.initSvg();
            startBlock.render();
            startBlock.moveBy(72, 48);
          }
        } else {
          // Fallback to start block on error
          const startBlock = workspace.newBlock('mark25_start');
          startBlock.initSvg();
          startBlock.render();
          startBlock.moveBy(72, 48);
        }
      } catch (e) {
        console.error('Failed to load program', e);
        const startBlock = workspace.newBlock('mark25_start');
        startBlock.initSvg();
        startBlock.render();
        startBlock.moveBy(72, 48);
      }

      // Notify parent that workspace is ready
      if (onWorkspaceReady) {
        onWorkspaceReady(workspace);
      }
    };

    loadProgram();

    // Cleanup
    return () => {
      workspace.dispose();
    };
  }, [onWorkspaceReady]);

  return (
    <div className={styles.container}>
      <div className={styles.workspace} ref={blocklyRef}></div>
    </div>
  );
}
