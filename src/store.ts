import { create } from 'zustand';

type Vec3 = { x: number; y: number; z: number };

interface SimulationMetrics {
  activeBoids: number;
  crashes: number;
  crashPoints: Vec3[];
  boidSpeeds: Map<string, number>;
  boidVelocities: Map<string, { x: number, y: number, z: number }>;
  boidPositions: Map<string, { x: number, y: number, z: number }>;
  boidStates: Map<string, string>;
  maxSpeed: number;
}

// Reactive object for high-frequency metrics to prevent component re-renders
export const simMetrics: SimulationMetrics = {
  activeBoids: 0,
  crashes: 0,
  crashPoints: [],
  boidSpeeds: new Map(),
  boidVelocities: new Map(),
  boidPositions: new Map(),
  boidStates: new Map(),
  maxSpeed: 0,
};

function generateDefaultSpawns(count: number, arenaPos: Vec3, arenaScale: number): Vec3[] {
  const spawns: Vec3[] = [];
  for (let i = 0; i < count; i++) {
    spawns.push({
      x: arenaPos.x,
      y: arenaPos.y + 10 * arenaScale,
      z: arenaPos.z,
    });
  }
  return spawns;
}

interface SimulationStore {
  boids: string[]; // List of unique Boid IDs
  isRunning: boolean;
  agentCount: number;
  spawnPoints: Vec3[];

  arenaScale: number;
  arenaBaseScale: number;
  arenaPosition: { x: number; y: number; z: number };
  crashTolerance: number;
  fallCrashTolerance: number;
  maxSpeedCap: number;
  boidMass: number;
  turnPenalty: number;
  evasionTurnAngle: number;
  lookAheadDist: number;
  whiskerBase: number;
  whiskerScale: number;
  centripetalGrip: number;
  baseFriction: number;
  turnPenaltyMinSpeed: number;
  turnPenaltyMaxSpeed: number;

  motorPower: number;
  maxTurnRateDeg: number;

  initialSpeed: number;

  setAgentCount: (count: number) => void;
  setSpawnPoint: (index: number, pos: Vec3) => void;
  regenerateSpawns: () => void;
  setArenaScale: (scale: number) => void;
  setArenaBaseScale: (base: number) => void;
  tareArenaScale: () => void;
  setArenaPosition: (pos: { x: number; y: number; z: number }) => void;
  setCrashTolerance: (tolerance: number) => void;
  setFallCrashTolerance: (v: number) => void;
  setBoidMass: (v: number) => void;
  wallEvasionTolerance: number;
  setWallEvasionTolerance: (v: number) => void;

  setMaxSpeedCap: (v: number) => void;
  setTurnPenalty: (v: number) => void;
  setEvasionTurnAngle: (v: number) => void;
  setLookAheadDist: (v: number) => void;
  setWhiskerBase: (v: number) => void;
  setWhiskerScale: (v: number) => void;
  setCentripetalGrip: (v: number) => void;
  setBaseFriction: (v: number) => void;
  setTurnPenaltyMinSpeed: (v: number) => void;
  setTurnPenaltyMaxSpeed: (v: number) => void;

  setMotorPower: (v: number) => void;
  setMaxTurnRateDeg: (v: number) => void;

  setInitialSpeed: (v: number) => void;

  startSimulation: () => void;
  resetSimulation: () => void;
}

export const useSimulationStore = create<SimulationStore>((set) => ({
  boids: [],
  isRunning: false,
  agentCount: 10,
  spawnPoints: generateDefaultSpawns(10, { x: 0, y: 0, z: 0 }, 1.0),
  showCurvature: false,
  arenaScale: 1.0,
  arenaBaseScale: 1.0,
  arenaPosition: { x: 0, y: 0, z: 0 },
  crashTolerance: 0.45,
  fallCrashTolerance: 46.0,
  boidMass: 2.0,
  wallEvasionTolerance: 70.0,

  maxSpeedCap: 500.0,
  turnPenalty: 1.5,
  evasionTurnAngle: 0.5,
  lookAheadDist: 0.5,
  whiskerBase: 45.0,
  whiskerScale: 1.0,
  centripetalGrip: 1.0,
  baseFriction: 2.0,
  turnPenaltyMinSpeed: 20.0,
  turnPenaltyMaxSpeed: 70.0,

  motorPower: 25.0,
  maxTurnRateDeg: 120.0,

  initialSpeed: 50.0,

  setAgentCount: (count) => set((state) => ({
    agentCount: count,
    spawnPoints: generateDefaultSpawns(count, state.arenaPosition, state.arenaScale),
  })),
  setSpawnPoint: (index, pos) => set((state) => {
    const newSpawns = [...state.spawnPoints];
    newSpawns[index] = pos;
    return { spawnPoints: newSpawns };
  }),
  regenerateSpawns: () => set((state) => ({
    spawnPoints: generateDefaultSpawns(state.agentCount, state.arenaPosition, state.arenaScale),
  })),
  setArenaScale: (scale) => set({ arenaScale: scale }),
  setArenaBaseScale: (base) => set({ arenaBaseScale: base }),
  tareArenaScale: () => set((state) => ({ arenaBaseScale: state.arenaScale })),
  setArenaPosition: (pos) => set({ arenaPosition: pos }),
  setCrashTolerance: (tolerance) => set({ crashTolerance: tolerance }),
  setFallCrashTolerance: (v) => set({ fallCrashTolerance: v }),
  setBoidMass: (v) => set({ boidMass: v }),
  setWallEvasionTolerance: (v) => set({ wallEvasionTolerance: v }),

  setMaxSpeedCap: (v) => set({ maxSpeedCap: v }),
  setTurnPenalty: (v) => set({ turnPenalty: v }),
  setEvasionTurnAngle: (v) => set({ evasionTurnAngle: v }),
  setLookAheadDist: (v: number) => set({ lookAheadDist: v }),
  setWhiskerBase: (v: number) => set({ whiskerBase: v }),
  setWhiskerScale: (v: number) => set({ whiskerScale: v }),
  setCentripetalGrip: (v: number) => set({ centripetalGrip: v }),
  setBaseFriction: (v: number) => set({ baseFriction: v }),
  setTurnPenaltyMinSpeed: (v: number) => set({ turnPenaltyMinSpeed: v }),
  setTurnPenaltyMaxSpeed: (v: number) => set({ turnPenaltyMaxSpeed: v }),

  setMotorPower: (v) => set({ motorPower: v }),
  setMaxTurnRateDeg: (v) => set({ maxTurnRateDeg: v }),
  setInitialSpeed: (v) => set({ initialSpeed: v }),


  startSimulation: () => {
    simMetrics.activeBoids = 0;
    simMetrics.crashes = 0;
    simMetrics.crashPoints = [];
    simMetrics.boidSpeeds.clear();
    simMetrics.boidVelocities.clear();
    simMetrics.boidPositions.clear();
    simMetrics.boidStates.clear();
    simMetrics.maxSpeed = 0;

    set((state) => {
      const boids = Array.from({ length: state.agentCount }).map((_, i) => `boid-${Date.now()}-${i}`);
      simMetrics.activeBoids = boids.length;
      return { isRunning: true, boids };
    });
  },

  resetSimulation: () => {
    set({ isRunning: false, boids: [] });
    simMetrics.activeBoids = 0;
    simMetrics.crashes = 0;
    simMetrics.crashPoints = [];
    simMetrics.boidSpeeds.clear();
    simMetrics.boidVelocities.clear();
    simMetrics.boidPositions.clear();
    simMetrics.boidStates.clear();
    simMetrics.maxSpeed = 0;
  }
}));
