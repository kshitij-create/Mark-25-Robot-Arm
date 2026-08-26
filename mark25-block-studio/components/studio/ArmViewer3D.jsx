'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { createArmModel, getJointDefinition, HOME_ANGLES } from '../../lib/kinematics/armModel.js';
import styles from './ArmViewer3D.module.css';

const EFFECTOR_COLORS = ['#9a9a9a', '#e4f26c', '#ee7d54', '#77b9d8', '#b28be0'];
const ArmViewer3D = forwardRef(function ArmViewer3D(_, ref) {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const animationRef = useRef(null);
  const anglesRef = useRef({ ...HOME_ANGLES });
  const effectorRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#f7f8f3');
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(4.8, 3.9, 6.4);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    mount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 2.1, 0);
    controls.minDistance = 3;
    controls.maxDistance = 12;
    camera.lookAt(controls.target);

    scene.add(new THREE.HemisphereLight('#ffffff', '#c9c9bd', 2.2));
    const keyLight = new THREE.DirectionalLight('#ffffff', 3.2);
    keyLight.position.set(4, 7, 5);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(4.5, 64),
      new THREE.MeshStandardMaterial({ color: '#eceee5', roughness: 0.9 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const model = createArmModel(THREE);
    scene.add(model.root);
    const defaultEffector = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 16, 12),
      new THREE.MeshStandardMaterial({ color: EFFECTOR_COLORS[0], roughness: 0.45, metalness: 0.2 }),
    );
    defaultEffector.position.y = 0.18;
    model.effectorMount.add(defaultEffector);
    effectorRef.current = defaultEffector;
    sceneRef.current = { model };

    const resize = () => {
      const { clientWidth, clientHeight } = mount;
      camera.aspect = clientWidth / Math.max(clientHeight, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(clientWidth, clientHeight, false);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(mount);
    resize();

    let frame;
    const render = () => {
      frame = requestAnimationFrame(render);
      controls.update();
      renderer.render(scene, camera);
    };
    render();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      renderer.dispose();
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) object.material.dispose();
      });
      mount.removeChild(renderer.domElement);
      sceneRef.current = null;
    };
  }, []);

  const applyAngles = (angles) => {
    const model = sceneRef.current?.model;
    if (!model) return;
    Object.entries(angles).forEach(([key, degrees]) => {
      const id = Number(key.slice(1));
      const joint = model.joints.get(id);
      const definition = getJointDefinition(id);
      if (joint && definition) joint.rotation[definition.axis] = (degrees * Math.PI) / 180;
    });
    anglesRef.current = { ...anglesRef.current, ...angles };
  };

  useImperativeHandle(ref, () => ({
    getJointAngles: () => ({ ...anglesRef.current }),
    setJointAngles: (angles) => applyAngles(angles),
    animateToAngles: (angles, durationMs = 800, signal) => new Promise((resolve) => {
      const start = { ...anglesRef.current };
      const end = { ...start, ...angles };
      const startedAt = performance.now();
      const animation = { frame: null, resolve };
      animationRef.current = animation;

      const tick = (now) => {
        if (signal?.aborted || animationRef.current !== animation) {
          resolve(false);
          return;
        }
        const progress = Math.min((now - startedAt) / durationMs, 1);
        const eased = 1 - ((1 - progress) ** 3);
        applyAngles(Object.fromEntries(
          Object.keys(end).map((key) => [key, start[key] + ((end[key] - start[key]) * eased)]),
        ));
        if (progress < 1) animation.frame = requestAnimationFrame(tick);
        else {
          animationRef.current = null;
          resolve(true);
        }
      };
      animation.frame = requestAnimationFrame(tick);
    }),
    stopAnimation: () => {
      if (!animationRef.current) return;
      cancelAnimationFrame(animationRef.current.frame);
      const { resolve } = animationRef.current;
      animationRef.current = null;
      resolve(false);
    },
    setEffector: (id) => {
      const model = sceneRef.current?.model;
      if (!model) return;
      if (effectorRef.current) model.effectorMount.remove(effectorRef.current);
      const material = new THREE.MeshStandardMaterial({
        color: EFFECTOR_COLORS[id] || EFFECTOR_COLORS[0],
        roughness: 0.45,
        metalness: 0.2,
      });
      const geometry = [
        new THREE.SphereGeometry(0.13, 16, 12),
        new THREE.CylinderGeometry(0.2, 0.24, 0.22, 24),
        new THREE.BoxGeometry(0.46, 0.28, 0.18),
        new THREE.ConeGeometry(0.16, 0.48, 20),
        new THREE.TorusGeometry(0.17, 0.07, 12, 24),
      ][id] || new THREE.SphereGeometry(0.13, 16, 12);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.rotation.z = Math.PI / 2;
      mesh.position.y = 0.18;
      mesh.castShadow = true;
      model.effectorMount.add(mesh);
      effectorRef.current = mesh;
    },
    setGripperState: (state) => {
      if (!effectorRef.current) return;
      effectorRef.current.scale.setScalar(state === 'close' ? 0.78 : 1);
    },
  }), []);

  return (
    <div className={styles.container}>
      <div className={styles.scene} ref={mountRef} />
      <div className={styles.overlay}><span className={styles.liveDot} /> Preview mode</div>
      <div className={styles.caption}>Drag to orbit · Scroll to zoom</div>
    </div>
  );
});

export default ArmViewer3D;
