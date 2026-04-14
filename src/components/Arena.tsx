import { useMemo, useRef, useState } from 'react';
import { useLoader } from '@react-three/fiber';
import { RigidBody } from '@react-three/rapier';
import { PivotControls } from '@react-three/drei';
import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useSimulationStore } from '../store';



const NormalMaterial = new THREE.MeshNormalMaterial({ 
  flatShading: true,
});

function ArenaScene({ scene }: { scene: THREE.Object3D }) {

  const arenaScale = useSimulationStore(state => state.arenaScale);
  const arenaPosition = useSimulationStore(state => state.arenaPosition);
  const setArenaPosition = useSimulationStore(state => state.setArenaPosition);
  const isRunning = useSimulationStore(state => state.isRunning);

  const lastWorldPos = useRef<{ x: number; y: number; z: number } | null>(null);
  const [resetKey, setResetKey] = useState(0);

  // Traverse the scene and configure materials/shadows (scale only — position handled by PivotControls)
  const processedScene = useMemo(() => {
    const s = scene.clone();
    s.scale.set(arenaScale, arenaScale, arenaScale);

    s.traverse((child) => {
      // @ts-ignore
      if (child.isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        
        // Ensure geometry has normals
        if (!mesh.geometry.attributes.normal) {
          mesh.geometry.computeVertexNormals();
        }

        mesh.material = NormalMaterial;
      }
    });
    return s;
  }, [scene, arenaScale]);

  const arenaKey = `arena-${arenaScale}-${arenaPosition.x}-${arenaPosition.y}-${arenaPosition.z}`;

  if (isRunning) {
    return (
      <RigidBody type="fixed" colliders="trimesh" key={arenaKey}>
        <group position={[arenaPosition.x, arenaPosition.y, arenaPosition.z]}>
          <primitive object={processedScene} />
        </group>
      </RigidBody>
    );
  }

  return (
    <PivotControls
      key={`arena-pivot-${resetKey}`}
      anchor={[0, 0, 0]}
      depthTest={false}
      scale={10}
      lineWidth={3}
      activeAxes={[true, true, true]}
      disableScaling
      disableRotations
      onDrag={(l, _dl, _w, _dw) => {
        const delta = new THREE.Vector3();
        delta.setFromMatrixPosition(l);
        lastWorldPos.current = {
          x: arenaPosition.x + delta.x,
          y: arenaPosition.y + delta.y,
          z: arenaPosition.z + delta.z,
        };
      }}
      onDragEnd={() => {
        if (lastWorldPos.current) {
          setArenaPosition(lastWorldPos.current);
          lastWorldPos.current = null;
          setResetKey(k => k + 1);
        }
      }}
    >
      <group position={[arenaPosition.x, arenaPosition.y, arenaPosition.z]}>
        <RigidBody type="fixed" colliders="trimesh" key={arenaKey}>
          <primitive object={processedScene} />
        </RigidBody>
      </group>
    </PivotControls>
  );
}

function ArenaOBJ({ url }: { url: string }) {
  const obj = useLoader(OBJLoader, url);
  return <ArenaScene scene={obj} />;
}

function ArenaFBX({ url }: { url: string }) {
  const fbx = useLoader(FBXLoader, url);
  return <ArenaScene scene={fbx} />;
}

function ArenaGLTF({ url }: { url: string }) {
  const gltf = useLoader(GLTFLoader, url);
  return <ArenaScene scene={gltf.scene} />;
}

export function Arena({ url, fileType }: { url: string, fileType: string }) {
  if (fileType === 'obj') return <ArenaOBJ url={url} />;
  if (fileType === 'fbx') return <ArenaFBX url={url} />;
  return <ArenaGLTF url={url} />;
}
