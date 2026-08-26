import * as Blockly from 'blockly';
import { getJointDefinition } from '../kinematics/armModel.js';

export function compileProgram(workspace) {
  const dom = Blockly.Xml.workspaceToDom(workspace);
  const root = [...dom.children].find(
    (node) => node.nodeName === 'block' && node.getAttribute('type') === 'mark25_start',
  );

  if (!root) {
    throw new Error('Add a "When Program Starts" block before running your program.');
  }

  return compileStack(getInputBlock(root, 'DO'));
}

function compileStack(firstBlock) {
  const steps = [];
  let block = firstBlock;

  while (block) {
    switch (block.getAttribute('type')) {
      case 'mark25_move_joint': {
        const joint = Number(fieldValue(block, 'JOINT'));
        const degrees = Number(fieldValue(block, 'DEGREES'));
        const definition = getJointDefinition(joint);
        if (!definition || !Number.isFinite(degrees)) {
          throw new Error(`Joint ${joint} has an invalid angle.`);
        }
        if (degrees < definition.min || degrees > definition.max) {
          throw new Error(
            `${definition.label} must be between ${definition.min}° and ${definition.max}°.`,
          );
        }
        steps.push({ type: 'move', joint, degrees });
        break;
      }
      case 'mark25_home':
        steps.push({ type: 'home' });
        break;
      case 'mark25_set_effector':
        {
          const id = Number(fieldValue(block, 'ID'));
          if (!Number.isInteger(id) || id < 0 || id > 4) {
            throw new Error('End effector ID must be one of 0, 1, 2, 3, or 4.');
          }
          steps.push({ type: 'effector', id });
        }
        break;
      case 'mark25_gripper':
        steps.push({ type: 'grip', state: fieldValue(block, 'STATE') });
        break;
      case 'mark25_wait':
        steps.push({ type: 'wait', ms: Number(fieldValue(block, 'MS')) });
        break;
      case 'mark25_repeat': {
        const times = Number(fieldValue(block, 'TIMES'));
        const nested = compileStack(getInputBlock(block, 'DO'));
        for (let index = 0; index < times; index += 1) steps.push(...nested);
        break;
      }
      default:
        break;
    }
    block = getNextBlock(block);
  }

  return steps;
}

function getInputBlock(block, inputName) {
  const input = [...block.children].find(
    (node) => node.nodeName === 'statement' && node.getAttribute('name') === inputName,
  );
  return input ? [...input.children].find((node) => node.nodeName === 'block') : null;
}

function getNextBlock(block) {
  const next = [...block.children].find((node) => node.nodeName === 'next');
  return next ? [...next.children].find((node) => node.nodeName === 'block') : null;
}

function fieldValue(block, name) {
  const field = [...block.children].find(
    (node) => node.nodeName === 'field' && node.getAttribute('name') === name,
  );
  return field?.textContent ?? '';
}
