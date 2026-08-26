import * as Blockly from 'blockly';

/**
 * Custom Mark-25 Blockly blocks — organized into categories.
 * Registers all block definitions and code generators.
 *
 * Categories:
 * - Start: When Program Starts (root block)
 * - Movement: Joint movement and homing
 * - End Effector: Gripper control and end effector selection
 * - Timing: Wait/delay blocks
 * - Loops: Repeat blocks
 */

/**
 * @param {typeof Blockly} Blockly
 */
export function registerMark25Blocks(Blockly) {
  const { Blocks, FieldDropdown, FieldNumber } = Blockly;

  // ===== START BLOCK =====
  Blocks['mark25_start'] = {
    init() {
      this.appendDummyInput()
        .appendField('When Program Starts');
      this.appendStatementInput('DO')
        .setCheck(null);
      this.setDeletable(false);
      this.setMovable(true);
      this.setTooltip('Entry point: all blocks must be nested under this');
      this.setColour('#7f5fa6');
    },
  };

  // ===== MOVEMENT BLOCKS =====
  Blocks['mark25_move_joint'] = {
    init() {
      this.appendDummyInput()
        .appendField('move joint')
        .appendField(
          new FieldDropdown([
            ['1', '1'],
            ['2', '2'],
            ['3', '3'],
            ['4', '4'],
            ['5', '5'],
            ['6', '6'],
          ]),
          'JOINT',
        )
        .appendField('to')
        .appendField(new FieldNumber(0, -180, 180), 'DEGREES')
        .appendField('°');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('motion_blocks');
      this.setColour('#ff7c1f');
      this.setTooltip('Move a specific joint to a target angle in degrees');
    },
  };

  Blocks['mark25_home'] = {
    init() {
      this.appendDummyInput()
        .appendField('return all joints home');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('motion_blocks');
      this.setColour('#ff7c1f');
      this.setTooltip('Reset all joints to their home (0°) position');
    },
  };

  // ===== END EFFECTOR BLOCKS =====
  Blocks['mark25_set_effector'] = {
    init() {
      this.appendDummyInput()
        .appendField('set end effector')
        .appendField(new FieldNumber(1, 0, 255), 'ID');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('procedure_blocks');
      this.setColour('#7f5fa6');
      this.setTooltip('Select the active end effector by ID');
    },
  };

  Blocks['mark25_gripper'] = {
    init() {
      this.appendDummyInput()
        .appendField('gripper')
        .appendField(
          new FieldDropdown([
            ['open', 'open'],
            ['close', 'close'],
          ]),
          'STATE',
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('procedure_blocks');
      this.setColour('#7f5fa6');
      this.setTooltip('Open or close the gripper');
    },
  };

  // ===== TIMING BLOCKS =====
  Blocks['mark25_wait'] = {
    init() {
      this.appendDummyInput()
        .appendField('wait')
        .appendField(new FieldNumber(1000, 0, 999999), 'MS')
        .appendField('ms');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('loop_blocks');
      this.setColour('#0088cc');
      this.setTooltip('Pause execution for the specified milliseconds');
    },
  };

  // ===== LOOP BLOCKS =====
  Blocks['mark25_repeat'] = {
    init() {
      this.appendDummyInput()
        .appendField('repeat')
        .appendField(new FieldNumber(10, 1, 999), 'TIMES')
        .appendField('times');
      this.appendStatementInput('DO')
        .setCheck(null);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('loop_blocks');
      this.setColour('#0088cc');
      this.setTooltip('Repeat the nested blocks N times');
    },
  };
}

/**
 * Compiles Blockly workspace to JSON step array.
 * Walks the block tree starting from the root "start" block.
 *
 * @param {typeof Blockly.Workspace} workspace
 * @returns {Array<Object>} Step array for execution
 */
export function compileBlocklyToSteps(workspace) {
  const dom = Blockly.Xml.workspaceToDom(workspace);
  const startBlock = [...dom.children].find(
    (node) => node.nodeName === 'block' && node.getAttribute('type') === 'mark25_start',
  );

  if (!startBlock) {
    console.warn('No "When Program Starts" block found');
    return [];
  }

  const nextBlock = getInputBlock(startBlock, 'DO');

  if (!nextBlock) {
    return [];
  }

  return blocksToSteps(nextBlock);
}

function blocksToSteps(firstBlock) {
  const steps = [];
  let currentBlock = firstBlock;

  while (currentBlock) {
    const step = blockToStep(currentBlock);
    if (step) steps.push(step);
    currentBlock = getNextBlock(currentBlock);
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

function getFieldValue(block, fieldName) {
  const field = [...block.children].find(
    (node) => node.nodeName === 'field' && node.getAttribute('name') === fieldName,
  );
  return field?.textContent ?? '';
}

function blockToStep(block) {
  switch (block.getAttribute('type')) {
    case 'mark25_move_joint':
      return {
        type: 'move_joint',
        joint: parseInt(getFieldValue(block, 'JOINT'), 10),
        degrees: parseInt(getFieldValue(block, 'DEGREES'), 10),
      };

    case 'mark25_home':
      return {
        type: 'home',
      };

    case 'mark25_set_effector':
      return {
        type: 'set_effector',
        id: parseInt(getFieldValue(block, 'ID'), 10),
      };

    case 'mark25_gripper':
      return {
        type: 'gripper',
        state: getFieldValue(block, 'STATE'),
      };

    case 'mark25_wait':
      return {
        type: 'wait',
        ms: parseInt(getFieldValue(block, 'MS'), 10),
      };

    case 'mark25_repeat': {
      const times = parseInt(getFieldValue(block, 'TIMES'), 10);
      return {
        type: 'repeat',
        times,
        steps: blocksToSteps(getInputBlock(block, 'DO')),
      };
    }

    default:
      return null;
  }
}
