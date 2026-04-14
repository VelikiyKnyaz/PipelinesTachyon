# Tachyon AI Simulator

Tachyon AI Simulator is a web-based agent physics dev-tool built for the Unreal project "Tachyon". The simulation utilizes **React**, **Three.js** (`@react-three/fiber`), and the **Rapier Physics Engine** to map physical interactions into a top-down 2D orthographic perspective.

## Features

- **2D Viewport:** `OrthographicCamera` ensures absolute 2D rendering. You can infinitely pan horizontally to track vectors.
- **Massive Physics Scaling:** Render hundreds of agents in real-time calculated with rigid-body simulation via the Rapier engine.
- **Drag-And-Drop Arenas:** While the simulation runs on a flat procedural plane by default, you can instantly inject custom 3D concave environments by dropping `.glb`, `.obj`, or `.fbx` files directly into the window.
- **Static Telemetry Extraction:** Fatal impacts and crashes are logged organically natively into the renderer.

## Controls
- **W, A, S, D / Arrow Keys**: Pan the camera natively across the simulation space.
- **Sidebar Parameters**: Expand agent density, adjust environmental gravity/scale, configure sensor parameters, or alter locomotor thresholds in real time.

## Setup & Execution

You will need [Node.js](https://nodejs.org/) installed on your machine.

**1. Install dependencies:**
\`\`\`bash
npm install
\`\`\`

**2. Start the development server:**
\`\`\`bash
npm run dev
\`\`\`
*(This will launch the simulator on `http://localhost:5173` or similar via Vite)*

**3. Build for Production:**
\`\`\`bash
npm run build
\`\`\`

## Technology Stack
- [React](https://react.dev/) / [Vite](https://vitejs.dev/)
- [Three.js](https://threejs.org/)
- [@react-three/fiber](https://docs.pmnd.rs/react-three-fiber/) & [@react-three/drei](https://github.com/pmndrs/drei)
- [@react-three/rapier](https://github.com/pmndrs/react-three-rapier)
