import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { simMetrics, useSimulationStore } from '../store';
import { Boid } from './Boid';

const _dummy = new THREE.Object3D();

function TelemetryPoints() {
  const crashRef = useRef<THREE.InstancedMesh>(null);

  useFrame(() => {
    if (crashRef.current) {
        crashRef.current.count = simMetrics.crashPoints.length;
        for(let i=0; i < simMetrics.crashPoints.length; i++) {
            const p = simMetrics.crashPoints[i];
            _dummy.position.set(p.x, p.y + 0.1, p.z);
            _dummy.updateMatrix();
            crashRef.current.setMatrixAt(i, _dummy.matrix);
        }
        crashRef.current.instanceMatrix.needsUpdate = true;
    }

  });

  return (
    <group>
        <instancedMesh ref={crashRef} args={[null as any, null as any, 20000]} frustumCulled={false}>
            <sphereGeometry args={[2.5, 8, 8]} />
            <meshBasicMaterial color="#ff0000" depthTest={false} transparent opacity={0.9} />
        </instancedMesh>

    </group>
  );
}

export function BoidSwarm() {
  const boids = useSimulationStore(state => state.boids);

  return (
    <group>
      <TelemetryPoints />
      {boids.map((id, index) => (
        <Boid key={id} id={id} index={index} />
      ))}
    </group>
  );
}
