
import { Play, RotateCcw, Box, Settings } from 'lucide-react';
import { useSimulationStore } from '../store';

export function Sidebar({ arenaLoaded }: { arenaLoaded: boolean }) {
  const {
    isRunning, startSimulation, resetSimulation, agentCount, setAgentCount, arenaScale, setArenaScale, arenaBaseScale,
    lookAheadDist, setLookAheadDist,
    whiskerBase, setWhiskerBase,
    whiskerScale, setWhiskerScale,
    turnPenalty, setTurnPenalty,
    motorPower, setMotorPower,
    maxTurnRateDeg, setMaxTurnRateDeg,
    initialSpeed, setInitialSpeed
  } = useSimulationStore();

  return (
    <aside className="glass-panel" style={{
      width: '320px',
      height: 'calc(100vh - 2rem)',
      margin: '1rem',
      padding: '1.5rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '2rem',
      overflowY: 'auto',
      zIndex: 10
    }}>
      <div className="header" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <Box color="var(--accent-hover)" size={32} />
        <div>
          <h1 style={{ color: 'var(--text-primary)', margin: 0, fontSize: '1.5rem' }}>Tachyon</h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--accent-hover)', margin: 0, fontWeight: 500 }}>Arena AI Simulator</p>
        </div>
      </div>

      <div className="controls">
        <h3 style={{ fontSize: '0.875rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '1rem' }}>Simulation</h3>
        <button onClick={startSimulation} disabled={isRunning} style={{ width: '100%', marginBottom: '0.75rem' }}>
          <Play size={18} /> Start
        </button>
        <button onClick={resetSimulation} className="secondary-btn" style={{ width: '100%', marginBottom: '0.5rem' }}>
          <RotateCcw size={18} /> Reset
        </button>
      </div>

      <div className="settings">
        <h3 style={{ fontSize: '0.875rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Settings size={16} /> Parameters
        </h3>

        <div style={{ background: 'var(--bg-secondary)', padding: '1rem', borderRadius: '8px' }}>
          <div className="parameters-section">
            <label className="label" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
              <span>Agent Count</span>
              <span style={{ fontWeight: 'bold' }}>{agentCount}</span>
            </label>
            <input
              type="range"
              className="slider"
              min="1"
              max="50"
              value={agentCount}
              disabled={isRunning}
              onChange={(e) => setAgentCount(parseInt(e.target.value))}
              style={{ width: '100%', marginBottom: '0.75rem' }}
            />


            <label className="label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
              <span>Arena Scale</span>
              <span style={{ fontWeight: 'bold' }}>{(arenaScale / arenaBaseScale).toFixed(2)}x{arenaBaseScale !== 1.0 && <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginLeft: '0.3rem' }}>(base: {arenaBaseScale.toFixed(3)})</span>}</span>
            </label>
            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', marginBottom: '0.75rem' }}>
              <input
                type="range"
                className="slider"
                min="0.01"
                max="5.0"
                step="0.01"
                value={arenaScale / arenaBaseScale}
                disabled={!arenaLoaded || isRunning}
                onChange={(e) => setArenaScale(parseFloat(e.target.value) * arenaBaseScale)}
                style={{ flex: 1 }}
              />

            </div>





            {/* --- AI ACCORDION MENUS --- */}
            <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>

              {/* CATEGORY 1: Physics */}
              <div style={{ padding: '0.5rem', background: 'var(--bg-secondary)', border: '1px solid var(--accent-hover)' }}>
                <h4 style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--accent)', margin: '0 0 0.75rem 0' }}>Locomotion & Physics</h4>
                <div>
                  <label className="label" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem', fontSize: '0.75rem' }}>
                    <span>Acceleration (m/s²)</span><span style={{ fontWeight: 'bold' }}>{motorPower.toFixed(0)}</span>
                  </label>
                  <input type="range" className="slider" min="5" max="100" step="1" value={motorPower} onChange={(e) => setMotorPower(parseFloat(e.target.value))} style={{ width: '100%', marginBottom: '0.75rem' }} />

                  <label className="label" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem', fontSize: '0.75rem' }}>
                    <span>Turn Penalty (Drag)</span><span style={{ fontWeight: 'bold' }}>{turnPenalty.toFixed(2)}x</span>
                  </label>
                  <input type="range" className="slider" min="0.0" max="5.0" step="0.1" value={turnPenalty} onChange={(e) => setTurnPenalty(parseFloat(e.target.value))} style={{ width: '100%', marginBottom: '0.75rem' }} />

                  <label className="label" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem', fontSize: '0.75rem' }}>
                    <span>Launch Speed (m/s)</span><span style={{ fontWeight: 'bold' }}>{initialSpeed.toFixed(0)}</span>
                  </label>
                  <input type="range" className="slider" min="0" max="500" step="10" value={initialSpeed} onChange={(e) => setInitialSpeed(parseFloat(e.target.value))} style={{ width: '100%', marginBottom: '0.75rem' }} />
                </div>
              </div>

              {/* CATEGORY 2: Sensors */}
              <div style={{ padding: '0.5rem', background: 'var(--bg-secondary)', border: '1px solid var(--success)' }}>
                <h4 style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--success)', margin: '0 0 0.75rem 0' }}>Sensors & AI</h4>
                <div>
                  <label className="label" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem', fontSize: '0.75rem' }}>
                    <span>Edge Caution</span><span style={{ fontWeight: 'bold', color: lookAheadDist < 0.8 ? 'var(--danger)' : lookAheadDist > 1.5 ? 'var(--success)' : 'var(--warning)' }}>{lookAheadDist.toFixed(1)}x</span>
                  </label>
                  <input type="range" className="slider" min="0.3" max="2.5" step="0.1" value={lookAheadDist} onChange={(e) => setLookAheadDist(parseFloat(e.target.value))} style={{ width: '100%', marginBottom: '0.75rem' }} />

                  <label className="label" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem', fontSize: '0.75rem' }}>
                    <span>Whisker Min Base (m)</span><span style={{ fontWeight: 'bold' }}>{whiskerBase.toFixed(0)}</span>
                  </label>
                  <input type="range" className="slider" min="5" max="200" step="5" value={whiskerBase} onChange={(e) => setWhiskerBase(parseFloat(e.target.value))} style={{ width: '100%', marginBottom: '0.75rem' }} />

                  <label className="label" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem', fontSize: '0.75rem' }}>
                    <span>Whisker Speed Scale</span><span style={{ fontWeight: 'bold' }}>{whiskerScale.toFixed(2)}x</span>
                  </label>
                  <input type="range" className="slider" min="0.0" max="5.0" step="0.1" value={whiskerScale} onChange={(e) => setWhiskerScale(parseFloat(e.target.value))} style={{ width: '100%', marginBottom: '0.75rem' }} />

                  <label className="label" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem', fontSize: '0.75rem' }}>
                    <span>Max Turn Rate (deg/s)</span><span style={{ fontWeight: 'bold', color: 'var(--warning)' }}>{maxTurnRateDeg.toFixed(0)}°</span>
                  </label>
                  <input type="range" className="slider" min="30" max="720" step="10" value={maxTurnRateDeg} onChange={(e) => setMaxTurnRateDeg(parseFloat(e.target.value))} style={{ width: '100%', marginBottom: '0.75rem' }} />
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>


    </aside>
  );
}
