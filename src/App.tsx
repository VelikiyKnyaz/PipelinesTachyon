import React, { Suspense, useState, useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrthographicCamera } from '@react-three/drei';
import { Physics, RigidBody } from '@react-three/rapier';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { Arena } from './components/Arena';
import { BoidSwarm } from './components/BoidSwarm';

import { useSimulationStore } from './store';

function ManualCameraController() {
  const keys = useRef({ up: false, down: false, left: false, right: false });
  useEffect(() => {
    const downHandler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w') keys.current.up = true;
      if (e.key === 'ArrowDown' || e.key === 's') keys.current.down = true;
      if (e.key === 'ArrowLeft' || e.key === 'a') keys.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd') keys.current.right = true;
    };
    const upHandler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w') keys.current.up = false;
      if (e.key === 'ArrowDown' || e.key === 's') keys.current.down = false;
      if (e.key === 'ArrowLeft' || e.key === 'a') keys.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd') keys.current.right = false;
    };
    window.addEventListener('keydown', downHandler);
    window.addEventListener('keyup', upHandler);
    return () => {
      window.removeEventListener('keydown', downHandler);
      window.removeEventListener('keyup', upHandler);
    };
  }, []);

  useFrame((state, delta) => {
    const speed = 150 * delta; 
    let changed = false;
    if (keys.current.up) { state.camera.position.z -= speed; changed = true; }
    if (keys.current.down) { state.camera.position.z += speed; changed = true; }
    if (keys.current.left) { state.camera.position.x -= speed; changed = true; }
    if (keys.current.right) { state.camera.position.x += speed; changed = true; }
    if (changed) state.camera.updateProjectionMatrix();
  });
  return null;
}

export default function App() {
  const [arenaModel, setArenaModel] = useState<{url: string, type: string} | null>(null);
  const isRunning = useSimulationStore(state => state.isRunning);
  const arenaScale = useSimulationStore(state => state.arenaScale);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      if (['glb', 'gltf', 'obj', 'fbx'].includes(ext)) {
        const url = URL.createObjectURL(file);
        setArenaModel({ url, type: ext });
      }
    }
  };

  return (
    <div 
      className="app-container"
      onDragOver={e => e.preventDefault()}
      onDrop={handleDrop}
      style={{ display: 'flex', width: '100%', height: '100%' }}
    >
      <Sidebar arenaLoaded={true} />
      
      <main className="simulation-view" style={{ flexGrow: 1, position: 'relative' }}>
        {!arenaModel && !isRunning && (
          <div className="empty-state glass-panel" style={{
            position: 'absolute', top: '50%', left: '50%', 
            transform: 'translate(-50%, -50%)', padding: '2.5rem',
            textAlign: 'center', zIndex: 10, maxWidth: '400px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
          }}>
            <h2 style={{ color: 'var(--accent-hover)', marginBottom: '1rem' }}>Arena Sandbox Ready</h2>
            <p style={{ lineHeight: '1.6', marginBottom: '1.5rem', color: 'var(--text-secondary)' }}>
              Press <strong>Start</strong> to run on the default plane, or drag and drop an <code>.obj</code>, <code>.fbx</code>, or <code>.glb</code> model to use a custom arena.
            </p>
          </div>
        )}

        <Canvas>
          <color attach="background" args={['#000000']} />
          <Suspense fallback={null}>
            <OrthographicCamera makeDefault position={[0, 200, 0]} rotation={[-Math.PI / 2, 0, 0]} zoom={8} />
            <ManualCameraController />
            <ambientLight intensity={1.0} />
            
            <Physics>
              {!arenaModel ? (
              <RigidBody type="fixed" colliders="trimesh" key={`plane-${arenaScale}`}>
                  <mesh receiveShadow position={[0, -0.5 * arenaScale, 0]}>
                    <cylinderGeometry args={[100 * arenaScale, 100 * arenaScale, 1 * arenaScale, 64]} />
                    <meshNormalMaterial flatShading={true} />
                  </mesh>
                </RigidBody>
              ) : (
                <Arena url={arenaModel.url} fileType={arenaModel.type} />
              )}
              
              <BoidSwarm />
            </Physics>
            

          </Suspense>
        </Canvas>

        {(arenaModel || isRunning) && <Dashboard />}

        <div style={{ position: 'absolute', bottom: '1rem', right: '1rem', color: '#00ff00', background: 'rgba(0,0,0,0.8)', padding: '0.5rem 1rem', border: '1px solid #00ff00', fontFamily: 'monospace', zIndex: 10 }}>
          [ PAN CAMERA: W A S D / ARROWS ]
        </div>

      </main>
    </div>
  );
}
