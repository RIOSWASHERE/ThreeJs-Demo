
import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ShapeType } from '../types';
import { PARTICLE_COUNT } from '../constants';

interface ParticleSystemProps {
  shape: ShapeType;
  color: string;
  tension: number;
  handX: number;
  handY: number;
}

const ParticleSystem: React.FC<ParticleSystemProps> = ({ shape, color, tension, handX, handY }) => {
  const pointsRef = useRef<THREE.Points>(null);
  
  // Create geometry based on shape
  const { positions, randoms } = useMemo(() => {
    const pos = new Float32Array(PARTICLE_COUNT * 3);
    const rnd = new Float32Array(PARTICLE_COUNT * 3);
    
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      // Base sphere distribution
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos((Math.random() * 2) - 1);
      const r = 2 + Math.random();

      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      pos[i * 3 + 2] = r * Math.cos(phi);

      rnd[i * 3] = Math.random(); 
      rnd[i * 3 + 1] = Math.random(); 
      rnd[i * 3 + 2] = Math.random(); 
    }
    return { positions: pos, randoms: rnd };
  }, []);

  const tempPos = new THREE.Vector3();

  useFrame((state) => {
    if (!pointsRef.current) return;
    
    const time = state.clock.getElapsedTime();
    const geometry = pointsRef.current.geometry;
    const positionAttribute = geometry.attributes.position;
    
    // Smoothly interpolate the visual tension
    const smoothedTension = THREE.MathUtils.lerp(
      (pointsRef.current.userData.tension || 0), 
      tension, 
      0.1
    );
    pointsRef.current.userData.tension = smoothedTension;

    // Smoothly rotate entire system based on hand position
    // handX/handY are -1 to 1. Map to rotation angles.
    const targetRotX = -handY * 1.5; 
    const targetRotY = handX * 1.5;
    
    pointsRef.current.rotation.x = THREE.MathUtils.lerp(pointsRef.current.rotation.x, targetRotX, 0.05);
    pointsRef.current.rotation.y = THREE.MathUtils.lerp(pointsRef.current.rotation.y, targetRotY, 0.05);


    // Expansion Factor: Open hand (high tension) = big expansion
    // Closed fist (low tension) = 0 expansion (base shape)
    const expansion = 1 + smoothedTension * 3.0; 

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const idx = i * 3;
      const rndX = randoms[idx];
      const rndY = randoms[idx + 1];
      const rndZ = randoms[idx + 2];

      let tx = 0, ty = 0, tz = 0;

      if (shape === ShapeType.HEART) {
        const t = (rndX * Math.PI * 2) + time * 0.1;
        const hScale = 0.25;
        tx = 16 * Math.pow(Math.sin(t), 3);
        ty = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        tz = (rndY - 0.5) * 10;
        tx *= hScale; ty *= hScale; tz *= hScale;
      } 
      else if (shape === ShapeType.FLOWER) {
        const k = 5; 
        const angle = rndX * Math.PI * 2;
        const radius = Math.cos(k * angle) * 3 + 1;
        tx = radius * Math.cos(angle);
        ty = radius * Math.sin(angle);
        tz = (rndY - 0.5) * 2;
      } 
      else if (shape === ShapeType.SATURN) {
        if (i < PARTICLE_COUNT * 0.7) {
            const theta = rndX * Math.PI * 2;
            const phi = Math.acos((rndY * 2) - 1);
            const r = 2;
            tx = r * Math.sin(phi) * Math.cos(theta);
            ty = r * Math.sin(phi) * Math.sin(theta);
            tz = r * Math.cos(phi);
        } else {
            const angle = rndX * Math.PI * 2;
            const dist = 3.5 + rndY * 2;
            tx = dist * Math.cos(angle);
            tz = dist * Math.sin(angle);
            ty = (rndZ - 0.5) * 0.2;
        }
      } 
      else if (shape === ShapeType.GRID) {
        // "Camera View" - A flat grid
        // Map i to x, y grid
        const side = Math.sqrt(PARTICLE_COUNT);
        const col = i % Math.floor(side);
        const row = Math.floor(i / side);
        
        // Normalize to -5 to 5
        tx = (col / side - 0.5) * 10;
        ty = (row / side - 0.5) * 10;
        tz = 0;
        
        // Add wave effect based on time
        tz = Math.sin(tx * 2 + time) * Math.cos(ty * 2 + time) * 0.5;
      }
      else if (shape === ShapeType.SPIRAL) {
        const t = i * 0.01;
        tx = t * 0.1 * Math.cos(t * 5 + time);
        ty = t * 0.1 * Math.sin(t * 5 + time);
        tz = (rndZ - 0.5) * 5;
      }
      else if (shape === ShapeType.MEDITATE) {
        if (i < PARTICLE_COUNT * 0.15) {
            const r = 0.8;
            const theta = rndX * Math.PI * 2;
            const phi = Math.acos((rndY * 2) - 1);
            tx = r * Math.sin(phi) * Math.cos(theta);
            ty = r * Math.sin(phi) * Math.sin(theta) + 1.8;
            tz = r * Math.cos(phi);
        } else if (i < PARTICLE_COUNT * 0.6) {
            const r = 1.2;
            const theta = rndX * Math.PI * 2;
            const phi = Math.acos((rndY * 2) - 1);
            tx = r * Math.sin(phi) * Math.cos(theta) * 1.2;
            ty = r * Math.sin(phi) * Math.sin(theta) * 1.5; 
            tz = r * Math.cos(phi) * 0.8;
        } else {
            const r = 2.0;
            const theta = rndX * Math.PI * 2;
            const phi = Math.acos(rndY); 
            tx = r * Math.sin(phi) * Math.cos(theta);
            ty = -r * Math.sin(phi) * Math.sin(theta) * 0.5 - 1.0; 
            tz = r * Math.cos(phi);
        }
      }
      else if (shape === ShapeType.FIREWORKS) {
        const speed = (1 + rndY) * 2;
        const t = (time + rndX * 2) % 3; 
        const dirX = (rndX - 0.5);
        const dirY = (rndY - 0.5);
        const dirZ = (rndZ - 0.5);
        const len = Math.sqrt(dirX*dirX + dirY*dirY + dirZ*dirZ);
        tx = (dirX/len) * speed * t * 3;
        ty = (dirY/len) * speed * t * 3;
        tz = (dirZ/len) * speed * t * 3;
      }
      else if (shape === ShapeType.FLOCK) {
        // Simulating a flocking/flow motion
        // We use sine waves based on index to create a ribbon/flock effect
        
        const flockSpeed = time * 0.5;
        // Spread the birds out along a path
        const pathProgress = (i / PARTICLE_COUNT) * Math.PI * 4 + flockSpeed;
        
        // Main path logic (Infinity loop shape)
        const baseX = Math.sin(pathProgress) * 4;
        const baseZ = Math.sin(pathProgress * 2) * 2;
        const baseY = Math.cos(pathProgress * 0.5) * 1.5;

        // Add individual bird noise/flutter
        const flutter = Math.sin(time * 5 + i) * 0.2;
        
        // Cluster offset
        const clusterX = (rndX - 0.5) * 2;
        const clusterY = (rndY - 0.5) * 2;
        const clusterZ = (rndZ - 0.5) * 2;

        tx = baseX + clusterX + flutter;
        ty = baseY + clusterY + flutter;
        tz = baseZ + clusterZ;
      }

      // Apply Tension/Expansion
      const noiseAmp = smoothedTension * 0.2;
      
      // Calculate final position
      // For GRID and FLOCK, we treat expansion differently
      let effectiveExpansion = expansion;
      
      if (shape === ShapeType.GRID) {
        effectiveExpansion = 1 + smoothedTension * 0.5;
      } else if (shape === ShapeType.FLOCK) {
         // For FLOCK, tension scatters them (Open Hand) vs tight formation (Fist)
         effectiveExpansion = 1 + smoothedTension * 2.0;
      }

      tempPos.set(tx, ty, tz).multiplyScalar(effectiveExpansion);
      
      // Jitter
      tempPos.x += (Math.random() - 0.5) * noiseAmp;
      tempPos.y += (Math.random() - 0.5) * noiseAmp;
      tempPos.z += (Math.random() - 0.5) * noiseAmp;
      
      positionAttribute.setXYZ(i, tempPos.x, tempPos.y, tempPos.z);
    }
    
    positionAttribute.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={PARTICLE_COUNT}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.06}
        color={color}
        transparent
        opacity={0.8}
        blending={THREE.AdditiveBlending}
        sizeAttenuation={true}
        depthWrite={false}
      />
    </points>
  );
};

export default ParticleSystem;
