export const JOINT_DEFINITIONS = [
  { id: 1, label: 'J1 Base', min: -180, max: 180, axis: 'y', length: 0.8, color: '#d7df63' },
  { id: 2, label: 'J2 Shoulder', min: -90, max: 90, axis: 'z', length: 1.7, color: '#222222' },
  { id: 3, label: 'J3 Elbow', min: -135, max: 135, axis: 'z', length: 1.45, color: '#333333' },
  { id: 4, label: 'J4 Wrist Pitch', min: -180, max: 180, axis: 'z', length: 0.75, color: '#444444' },
  { id: 5, label: 'J5 Wrist Yaw', min: -180, max: 180, axis: 'y', length: 0.45, color: '#555555' },
  { id: 6, label: 'J6 Wrist Roll', min: -180, max: 180, axis: 'y', length: 0.3, color: '#6a6a6a' },
];

export const HOME_ANGLES = Object.fromEntries(
  JOINT_DEFINITIONS.map(({ id }) => [`j${id}`, 0]),
);

export function getJointDefinition(id) {
  return JOINT_DEFINITIONS.find((joint) => joint.id === Number(id));
}

export function createArmModel(THREE) {
  const root = new THREE.Group();
  root.name = 'mark25-arm';
  const joints = new Map();

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.72, 0.35, 32),
    new THREE.MeshStandardMaterial({ color: '#121212', roughness: 0.65, metalness: 0.2 }),
  );
  base.position.y = 0.175;
  root.add(base);

  let parent = root;
  JOINT_DEFINITIONS.forEach((definition, index) => {
    const pivot = new THREE.Group();
    pivot.name = `joint-${definition.id}-pivot`;
    pivot.userData.definition = definition;
    pivot.position.y = index === 0 ? 0.35 : JOINT_DEFINITIONS[index - 1].length;
    parent.add(pivot);

    const segment = new THREE.Mesh(
      new THREE.BoxGeometry(0.32 - index * 0.018, definition.length, 0.32 - index * 0.018),
      new THREE.MeshStandardMaterial({
        color: definition.color,
        roughness: 0.5,
        metalness: 0.3,
      }),
    );
    segment.position.y = definition.length / 2;
    segment.castShadow = true;
    segment.receiveShadow = true;
    pivot.add(segment);

    const jointCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.22 - index * 0.012, 20, 14),
      new THREE.MeshStandardMaterial({ color: '#f0f1e8', roughness: 0.35, metalness: 0.25 }),
    );
    jointCap.position.y = definition.length;
    jointCap.castShadow = true;
    pivot.add(jointCap);

    joints.set(definition.id, pivot);
    parent = pivot;
  });

  const effectorMount = new THREE.Group();
  effectorMount.name = 'effector-mount';
  effectorMount.position.y = JOINT_DEFINITIONS.at(-1).length;
  parent.add(effectorMount);

  return { root, joints, effectorMount };
}
