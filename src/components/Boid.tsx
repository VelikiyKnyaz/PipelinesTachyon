import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';

import { RigidBody, RapierRigidBody, useRapier, BallCollider, interactionGroups } from '@react-three/rapier';
import * as THREE from 'three';
import { simMetrics, useSimulationStore } from '../store';

const BOID_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#ef4444'];

const _rayOrigin = new THREE.Vector3();
const _lidarOrigin = new THREE.Vector3();
const _surfaceNormal = new THREE.Vector3(0, 1, 0);

type BoidState = 'CRUISE';

export function Boid({ id, index }: { id: string, index: number }) {
  const bodyRef = useRef<RapierRigidBody>(null);

  const { rapier, world } = useRapier();
  const prevNormal = useRef(new THREE.Vector3(0, 1, 0));
  const aiState = useRef<BoidState>('CRUISE');
  const prevSpeed = useRef(0);
  const wasGrounded = useRef(false);
  const hasLanded = useRef(false);       
  const groundGraceTimer = useRef(0);    
  const isStalling = useRef(false);      
  const stallCheckPos = useRef(new THREE.Vector3());    
  const stallCheckTimer = useRef(0);     
  const respawning = useRef(false);
  const evadeTargetDir = useRef(new THREE.Vector3()); 
  const evadeTimer = useRef(0);

  const targetDir = useRef(new THREE.Vector3(Math.random()-0.5, 0, Math.random()-0.5).normalize());
  const idealDir = useRef(new THREE.Vector3());
  const boidMass = useSimulationStore(state => state.boidMass);
  const prevVel = useRef(new THREE.Vector3());
  const aiStats = useMemo(() => {
    return {
      color: BOID_COLORS[index % BOID_COLORS.length]
    };
  }, [index]);

  const initialPosition = useMemo(() => {
    const store = useSimulationStore.getState();
    // Revert to global spawn logic since individual ones are gone
    const ap = store.arenaPosition;
    return new THREE.Vector3(ap.x, ap.y + 10, ap.z);
  }, [index]);



  useFrame((_state, delta) => {
    if (!bodyRef.current) return;
    const body = bodyRef.current;
    
    const _targetDir = targetDir.current;
    const _idealDir = idealDir.current;

    if (respawning.current) {
       const store = useSimulationStore.getState();
       const ap = store.arenaPosition;
       const scale = store.arenaScale;
       const jitter = 5.0;
       body.setTranslation({ x: ap.x + (Math.random() - 0.5) * jitter, y: ap.y + 10 * scale, z: ap.z + (Math.random() - 0.5) * jitter}, true);
       body.setLinvel({ x: 0, y: 0, z: 0 }, true);
       body.setAngvel({ x: 0, y: 0, z: 0 }, true);
       respawning.current = false;
       wasGrounded.current = false;
       hasLanded.current = false;        
       groundGraceTimer.current = 0;
       isStalling.current = false;
       prevNormal.current.set(0, 1, 0); 
       prevSpeed.current = 0;
       evadeTimer.current = 0;
       return;
    }

    const settings = useSimulationStore.getState();

    const pos = body.translation();
    const vel = body.linvel();
    
    const die = () => {
        simMetrics.crashPoints.push({ x: pos.x, y: pos.y, z: pos.z });
        simMetrics.crashes++;
        respawning.current = true;
    };

    const terminalVelocity = -80;
    if (!wasGrounded.current && vel.y < terminalVelocity) {
        body.setLinvel({ x: vel.x, y: terminalVelocity, z: vel.z }, true);
        vel.y = terminalVelocity;
    }
    
    const rawVel = new THREE.Vector3(vel.x, vel.y, vel.z);
    let speed = rawVel.length();

    _rayOrigin.set(pos.x, pos.y, pos.z);
    const gravityDir = new THREE.Vector3(0, -1, 0);
    
    let isGrounded = false;
    let groundToi = 0;
    _surfaceNormal.set(0, 1, 0);
    let bestHit: any = null;
    let bestRay: any = null;
    
    if (wasGrounded.current) {
        const normalDir = prevNormal.current.clone().negate();
        const ray1 = new rapier.Ray(_rayOrigin, normalDir);
        const hit1 = world.castRay(ray1, 100, true, undefined, interactionGroups(0, [0]), undefined, body as any);
        let toi1 = Infinity;
        if (hit1 && hit1.collider && hit1.collider.parent() !== body) {
            const t = (hit1 as any).toi !== undefined ? (hit1 as any).toi : (hit1 as any).timeOfImpact;
            if (typeof t === 'number' && !isNaN(t)) toi1 = t;
        }
        
        const ray2 = new rapier.Ray(_rayOrigin, gravityDir);
        const hit2 = world.castRay(ray2, 100, true, undefined, interactionGroups(0, [0]), undefined, body as any);
        let toi2 = Infinity;
        if (hit2 && hit2.collider && hit2.collider.parent() !== body) {
            const t = (hit2 as any).toi !== undefined ? (hit2 as any).toi : (hit2 as any).timeOfImpact;
            if (typeof t === 'number' && !isNaN(t)) toi2 = t;
        }
        
        if (toi1 <= toi2 && toi1 < Infinity) {
            bestHit = hit1; bestRay = ray1; groundToi = toi1;
        } else if (toi2 < Infinity) {
            bestHit = hit2; bestRay = ray2; groundToi = toi2;
        }
    } else {
        const ray = new rapier.Ray(_rayOrigin, gravityDir);
        const hit = world.castRay(ray, 100, true, undefined, interactionGroups(0, [0]), undefined, body as any);
        if (hit && hit.collider && hit.collider.parent() !== body) {
            const t = (hit as any).toi !== undefined ? (hit as any).toi : (hit as any).timeOfImpact;
            if (typeof t === 'number' && !isNaN(t)) { bestHit = hit; bestRay = ray; groundToi = t; }
        }
    }
    
    if (bestHit && groundToi < 0.8) {
        isGrounded = true;
        const nHit = bestHit.collider.castRayAndGetNormal(bestRay, 100, true);
        if (nHit !== null) {
            const hitNx = nHit.normal.x, hitNy = nHit.normal.y, hitNz = nHit.normal.z;
            if (hitNy > 0.3) {
                _surfaceNormal.set(hitNx, hitNy, hitNz).normalize();
            }
        }
    }

    let effectivelyGrounded = isGrounded;
    let hasValidGroundHit = isGrounded; 
    
    if (isGrounded) {
        groundGraceTimer.current = 0;
    } else if (wasGrounded.current) {
        groundGraceTimer.current += delta;
        if (groundGraceTimer.current <= 0.15) {
            effectivelyGrounded = true;
            _surfaceNormal.copy(prevNormal.current);
        } else {
            wasGrounded.current = false;
            groundGraceTimer.current = 0;
        }
    }


    if (effectivelyGrounded && !wasGrounded.current && hasLanded.current && !respawning.current) {
        if (Math.abs(prevVel.current.y) > settings.fallCrashTolerance) {
            die();
            return;
        }
    }

    if (isGrounded && !hasLanded.current && !respawning.current) {
        hasLanded.current = true;
        if (settings.initialSpeed > 0) {
            const randAngle = Math.random() * Math.PI * 2;
            let launchDir = new THREE.Vector3(Math.cos(randAngle), 0, Math.sin(randAngle));
            launchDir.sub(_surfaceNormal.clone().multiplyScalar(launchDir.dot(_surfaceNormal))).normalize();
            if (launchDir.lengthSq() > 0.1) {
                targetDir.current.copy(launchDir);
                idealDir.current.copy(launchDir);
                rawVel.set(
                    launchDir.x * settings.initialSpeed,
                    launchDir.y * settings.initialSpeed,
                    launchDir.z * settings.initialSpeed
                );
            }
        }
    }

    if (effectivelyGrounded) {
        const normalVelocity = rawVel.dot(_surfaceNormal);
        const cleanVel = rawVel.clone().sub(_surfaceNormal.clone().multiplyScalar(normalVelocity));
        speed = cleanVel.dot(_targetDir);
    }
    
    const fallThreshold = (settings.arenaPosition?.y ?? 0) - Math.max(100, 30 * settings.arenaScale);
    if (pos.y < fallThreshold) {
        die();
        return;
    }

    const combatReferenceSpeed = Math.max(50.0, settings.turnPenaltyMaxSpeed * 1.25);
    const speedRatio = Math.min(1.0, speed / combatReferenceSpeed); 
    let activeDirection = targetDir.current.clone().normalize();
    if (speedRatio > 0.03) {
        if (isGrounded) {
             const tanVel = rawVel.clone().sub(_surfaceNormal.clone().multiplyScalar(rawVel.dot(_surfaceNormal)));
             if (tanVel.lengthSq() > 0.0001) activeDirection = tanVel.normalize();
        } else {
             if (rawVel.lengthSq() > 0.0001) activeDirection = rawVel.clone().normalize();
        }
    }
    const direction = activeDirection;

    simMetrics.boidSpeeds.set(id, speed);
    simMetrics.boidVelocities.set(id, { x: rawVel.x, y: rawVel.y, z: rawVel.z });
    simMetrics.boidPositions.set(id, {x: pos.x, y: pos.y, z: pos.z});
    simMetrics.boidStates.set(id, aiState.current);
    if (speed > simMetrics.maxSpeed) simMetrics.maxSpeed = speed;


    if (effectivelyGrounded) {
       if (wasGrounded.current && !respawning.current) {
          const angleDiff = _surfaceNormal.angleTo(prevNormal.current);
          if (!isNaN(angleDiff) && angleDiff > settings.crashTolerance && speedRatio > 0.7) {
              die();
              return;
          }
       }
       if (wasGrounded.current) {
           const maxNormalChangePerFrame = 0.4; 
           const normalAngle = prevNormal.current.angleTo(_surfaceNormal);
           if (normalAngle > 0.001 && normalAngle <= maxNormalChangePerFrame) {
               prevNormal.current.copy(_surfaceNormal);
           } else if (normalAngle > maxNormalChangePerFrame) {
               const slerpT = maxNormalChangePerFrame / normalAngle;
               const q = new THREE.Quaternion().setFromUnitVectors(prevNormal.current, _surfaceNormal);
               const partialQ = new THREE.Quaternion().identity().slerp(q, slerpT);
               prevNormal.current.applyQuaternion(partialQ).normalize();
           }
       } else {
           prevNormal.current.copy(_surfaceNormal);
       }
       wasGrounded.current = true;

        const maxTurnRateRad = settings.maxTurnRateDeg * (Math.PI / 180);
        const physicalTurnRadius = Math.max(speed, 5.0) / Math.max(0.1, maxTurnRateRad); 
        const rawLookAhead = (physicalTurnRadius * settings.whiskerScale + settings.whiskerBase) * settings.lookAheadDist;
        const arenaRadius = 100.0 * settings.arenaScale;
        const lookAheadDist = Math.min(rawLookAhead, arenaRadius * 0.55);
        const lidarElevation = Math.max(10.0, lookAheadDist * 1.5);
       
       const numScanRays = 12;
       const scanStep = (2 * Math.PI) / numScanRays;
       let forwardMissCount = 0;     
       let closestDangerAngle = Infinity;
       const safeDirAccum = new THREE.Vector3(0, 0, 0);
       let safeRayCount = 0;
       
       for (let s = 0; s < numScanRays; s++) {
           const angle = s * scanStep; 
           const absAngle = angle <= Math.PI ? angle : (2 * Math.PI - angle);
           const cosVal = Math.cos(absAngle);
           const angleFactor = 0.3 + 0.7 * Math.max(0.0, cosVal);
           const rayDistance = lookAheadDist * angleFactor;

           const scanDir = direction.clone().applyAxisAngle(_surfaceNormal, angle);
           const scanOffset = scanDir.clone().multiplyScalar(rayDistance);
           _lidarOrigin.set(
               pos.x + scanOffset.x,
               pos.y + lidarElevation,
               pos.z + scanOffset.z
           );
           const scanRay = new rapier.Ray(_lidarOrigin, { x: 0, y: -1, z: 0 });
           const scanMaxDist = lidarElevation * 3.0 + rayDistance * 2.0;
           const castResult = world.castRayAndGetNormal(scanRay, scanMaxDist, true, undefined, interactionGroups(0, [0]), undefined, body as any);
           
           let scanHit = false;
           if (castResult && castResult.collider) {
               const hitNormal = new THREE.Vector3(castResult.normal.x, castResult.normal.y, castResult.normal.z);
               const normalDiff = hitNormal.angleTo(_surfaceNormal);
               const thresholdRad = settings.wallEvasionTolerance * (Math.PI / 180);
               const distScale = 1.0 + 1.5 * (rayDistance / Math.max(1.0, lookAheadDist));
               if (normalDiff <= thresholdRad * distScale || hitNormal.y > 0.2) {
                   scanHit = true;
               }
           }
           
           if (!scanHit) {
               if (absAngle < Math.PI / 3) {
                   forwardMissCount++;
                   if (absAngle < closestDangerAngle) {
                       closestDangerAngle = absAngle;
                   }
               }
            } else {
                safeDirAccum.add(scanDir);
                safeRayCount++;
            }
        }
       
       const projectedGravity = gravityDir.clone().sub(
         _surfaceNormal.clone().multiplyScalar(gravityDir.dot(_surfaceNormal))
       );
       const hasSlope = projectedGravity.lengthSq() > 0.01;
       if (!hasSlope) projectedGravity.copy(_targetDir);

        let isTrajSafe = true;
        if (evadeTimer.current > 0) {
            const checkOffset = evadeTargetDir.current.clone().multiplyScalar(lookAheadDist * 1.2);
            _lidarOrigin.set(pos.x + checkOffset.x, pos.y + lidarElevation, pos.z + checkOffset.z);
            const checkRay = new rapier.Ray(_lidarOrigin, { x: 0, y: -1, z: 0 });
            const checkCast = world.castRayAndGetNormal(checkRay, lidarElevation * 3.0 + lookAheadDist * 2.0, true, undefined, interactionGroups(0, [0]), undefined, body as any);
            
            if (!checkCast || !checkCast.collider) {
                isTrajSafe = false;
            } else {
                const hitNormal = new THREE.Vector3(checkCast.normal.x, checkCast.normal.y, checkCast.normal.z);
                const normalDiff = hitNormal.angleTo(_surfaceNormal);
                const thresholdRad = settings.wallEvasionTolerance * (Math.PI / 180);
                if (normalDiff > thresholdRad * 2.0 && hitNormal.y < 0.2) {
                    isTrajSafe = false;
                }
            }
        }

        const edgeDanger = forwardMissCount > 1;

        if (!isTrajSafe) {
            evadeTimer.current = 0; 
        }

        if (edgeDanger && evadeTimer.current <= 0) {
            evadeTimer.current = 0.5; // Short burst of evasion, if danger persists it will pick another random angle
            
           const minAngle = 5 * (Math.PI / 180);
           const maxAngle = 180 * (Math.PI / 180);
           const sign = Math.random() < 0.5 ? 1 : -1;
           const randomAngle = sign * (minAngle + Math.random() * (maxAngle - minAngle));
           
           evadeTargetDir.current.copy(direction).applyAxisAngle(_surfaceNormal, randomAngle);
           evadeTargetDir.current.sub(_surfaceNormal.clone().multiplyScalar(
               evadeTargetDir.current.dot(_surfaceNormal)
           ));
           if (evadeTargetDir.current.lengthSq() > 0.001) {
               evadeTargetDir.current.normalize();
           }
       } else if (edgeDanger) {
           // Keep timer alive just enough to complete the current short evasion maneuver
           evadeTimer.current = Math.max(evadeTimer.current, 0.1);
       }
       
       let targetWeight = 1.0;
       let evadeTurnBoost = 1.0;
       
       if (evadeTimer.current > 0) {
           evadeTimer.current -= delta;
           _idealDir.copy(evadeTargetDir.current);
           evadeTurnBoost = 3.5; 
           targetWeight *= 0.15; 
       } else {
           const stallCheckInterval = 0.3;
           const stallDisplacementThreshold = 1.5; 
           const stallExitSpeed = 20.0;
           
           stallCheckTimer.current += delta;
           if (stallCheckTimer.current >= stallCheckInterval) {
               const dx = pos.x - stallCheckPos.current.x;
               const dy = pos.y - stallCheckPos.current.y;
               const dz = pos.z - stallCheckPos.current.z;
               const displacement = Math.sqrt(dx * dx + dy * dy + dz * dz);
               
               if (displacement < stallDisplacementThreshold) {
                   isStalling.current = true;
               }
               
               stallCheckPos.current.set(pos.x, pos.y, pos.z);
               stallCheckTimer.current = 0;
           }
           
           if (isStalling.current && speed > stallExitSpeed) {
               isStalling.current = false;
           }
           
           if (isStalling.current) {
               if (hasSlope) {
                   _idealDir.copy(projectedGravity).normalize();
               } else {
                   _idealDir.copy(_targetDir); 
               }
           } else {
               _idealDir.copy(_targetDir);
           }
       }

        _idealDir.sub(_surfaceNormal.clone().multiplyScalar(_idealDir.dot(_surfaceNormal))).normalize();
        _targetDir.sub(_surfaceNormal.clone().multiplyScalar(_targetDir.dot(_surfaceNormal))).normalize();

        let newVel = new THREE.Vector3(rawVel.x, rawVel.y, rawVel.z);
        let hasVelChange = false;

        const turnStress = 1.0 - Math.max(0, _targetDir.dot(_idealDir)); 

        let penaltySpeedScalar = 0.0;
        const speedRange = settings.turnPenaltyMaxSpeed - settings.turnPenaltyMinSpeed;
        if (speedRange > 0.001) {
            penaltySpeedScalar = Math.max(0.0, Math.min(1.0, (speed - settings.turnPenaltyMinSpeed) / speedRange));
        } else {
            penaltySpeedScalar = speed >= settings.turnPenaltyMaxSpeed ? 1.0 : 0.0;
        }

        if (turnStress > 0.01 && penaltySpeedScalar > 0.001) {
            const penaltyStrength = settings.turnPenalty * 0.8 * penaltySpeedScalar; 
            const velocityBleed = Math.max(0.7, 1.0 - (turnStress * delta * penaltyStrength));
            newVel.multiplyScalar(velocityBleed);
            hasVelChange = true;
            targetWeight *= Math.max(0.85, 1.0 - (turnStress * penaltyStrength * 0.3));
        }

        const normalComponent = newVel.dot(_surfaceNormal);
        newVel.sub(_surfaceNormal.clone().multiplyScalar(normalComponent));
        hasVelChange = true;

        if (hasVelChange) {
            body.setLinvel(newVel, true);
        }

        const maxAngleToTurn = settings.maxTurnRateDeg * (Math.PI / 180) * delta * evadeTurnBoost;
        const angleToIdeal = _targetDir.angleTo(_idealDir);

        if (angleToIdeal > 0.001) {
            if (angleToIdeal <= maxAngleToTurn) {
                _targetDir.copy(_idealDir);
            } else {
                const crossAxis = new THREE.Vector3().crossVectors(_targetDir, _idealDir).normalize();
                if (crossAxis.lengthSq() < 0.001) {
                     crossAxis.set(0, 1, 0).applyAxisAngle(_targetDir, Math.random() * Math.PI);
                }
                _targetDir.applyAxisAngle(crossAxis, maxAngleToTurn);
            }
        }
        
        _targetDir.normalize();


        if (targetWeight > 0.1 && !isNaN(_targetDir.x)) {
            const motorImpulse = (settings.motorPower * 2.0 * targetWeight) * delta;
            body.applyImpulse({ x: _targetDir.x * motorImpulse, y: _targetDir.y * motorImpulse, z: _targetDir.z * motorImpulse }, true);
        }

        if (hasValidGroundHit && wasGrounded.current) {
            const idealHeight = 0.5;
            const heightError = groundToi - idealHeight;
            if (Math.abs(heightError) > 0.01) {
                const snapDir = _surfaceNormal.clone().negate();
                body.setTranslation({
                    x: pos.x + snapDir.x * heightError,
                    y: pos.y + snapDir.y * heightError,
                    z: pos.z + snapDir.z * heightError
                }, true);
            }
        }
        
        const postMotorVel = body.linvel();
        const currentSpeedSq = postMotorVel.x * postMotorVel.x + postMotorVel.y * postMotorVel.y + postMotorVel.z * postMotorVel.z;
        const finalSpeed = Math.sqrt(currentSpeedSq);
        
        if (currentSpeedSq > 0.1) {
            const motorForce = settings.motorPower * 2.0; 
            const kDrag = motorForce / (settings.maxSpeedCap * settings.maxSpeedCap);
            let dragImpulse = kDrag * currentSpeedSq * delta;
            
            const maxMomentum = finalSpeed * 2.0;
            if (dragImpulse > maxMomentum * 0.9) dragImpulse = maxMomentum * 0.9;
            
            body.applyImpulse({
                x: -(postMotorVel.x / finalSpeed) * dragImpulse,
                y: -(postMotorVel.y / finalSpeed) * dragImpulse,
                z: -(postMotorVel.z / finalSpeed) * dragImpulse
            }, true);
        }

        const smoothNormal = prevNormal.current;
        const steerVel = body.linvel();
        const steerSpeed = Math.sqrt(steerVel.x * steerVel.x + steerVel.y * steerVel.y + steerVel.z * steerVel.z);
        if (steerSpeed > 1.0) {
            const velDir = new THREE.Vector3(steerVel.x, steerVel.y, steerVel.z).normalize();
            const angleVelToNose = velDir.angleTo(_targetDir);
            
            if (angleVelToNose > 0.05) {
                const maxVelSteer = maxAngleToTurn * 2.0;
                const steerAngle = Math.min(angleVelToNose, maxVelSteer);
                const steerAxis = new THREE.Vector3().crossVectors(velDir, _targetDir).normalize();
                
                if (steerAxis.lengthSq() > 0.001) {
                    velDir.applyAxisAngle(steerAxis, steerAngle);
                    velDir.sub(smoothNormal.clone().multiplyScalar(velDir.dot(smoothNormal))).normalize();
                    
                    body.setLinvel({
                        x: velDir.x * steerSpeed,
                        y: velDir.y * steerSpeed,
                        z: velDir.z * steerSpeed
                    }, true);
                }
            }
        }
     } else {
        wasGrounded.current = false;
        
        const airVel = body.linvel();
        const horizSpeedSq = airVel.x * airVel.x + airVel.z * airVel.z;
        if (horizSpeedSq > 1.0) {
            const horizSpeed = Math.sqrt(horizSpeedSq);
            const currentMass = boidMass || 2.0;
            const airDragCoeff = 0.3 / currentMass;
            const airDragImpulse = Math.min(airDragCoeff * horizSpeed * delta, horizSpeed * 0.2);
            body.applyImpulse({
                x: -(airVel.x / horizSpeed) * airDragImpulse,
                y: 0, 
                z: -(airVel.z / horizSpeed) * airDragImpulse
            }, true);
        }
     }

     prevVel.current.copy(rawVel);
     prevSpeed.current = speed;
   });

  return (
    <group>
      <RigidBody
        ref={bodyRef}
        name={`boid-${id}`}
        position={[initialPosition.x, initialPosition.y, initialPosition.z]}
        mass={boidMass || 2.0}
        gravityScale={15.0} 
        colliders={false}
        restitution={0.0}
        friction={0.0}
        linearDamping={0.0} 
        angularDamping={2.0}
        ccd={true}
        collisionGroups={interactionGroups(1, [0, 1, 2])}
        solverGroups={interactionGroups(1, [0])} 
      >
        <BallCollider args={[0.5]} friction={0.0} solverGroups={interactionGroups(1, [0])} />
        <mesh>
          <sphereGeometry args={[1.5, 16, 16]} />
          <meshBasicMaterial color={aiStats.color} />
        </mesh>
      </RigidBody>
    </group>
  );
}
