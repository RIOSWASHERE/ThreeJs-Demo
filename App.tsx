
import React, { useState, useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import ParticleSystem from './components/ParticleSystem';
import Controls from './components/Controls';
import { HandTrackingService } from './services/handTracking';
import { ShapeType, ColorTheme } from './types';
import { SHAPES, THEMES } from './constants';
import clsx from 'clsx';

const App: React.FC = () => {
  const [shape, setShape] = useState<ShapeType>(SHAPES[0].id);
  const [theme, setTheme] = useState<ColorTheme>(THEMES[0]);
  
  // Tracking State
  const [tension, setTension] = useState(0);
  const [handX, setHandX] = useState(0);
  const [handY, setHandY] = useState(0);
  
  const [isStreaming, setIsStreaming] = useState(false);
  
  // PiP Dragging State
  const [pipPosition, setPipPosition] = useState<{x: number, y: number} | null>(null);
  const isDraggingRef = useRef(false);
  const dragOffsetRef = useRef({ x: 0, y: 0 });
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackingServiceRef = useRef<HandTrackingService | null>(null);

  useEffect(() => {
    // Initialize service with full callback
    trackingServiceRef.current = new HandTrackingService(
      (newTension, x, y) => {
          setTension(newTension);
          setHandX(x);
          setHandY(y);
      },
      (connected) => setIsStreaming(connected)
    );

    return () => {
      trackingServiceRef.current?.stop();
    };
  }, []);

  const handleStartStream = async () => {
    if (!videoRef.current) return;
    try {
       if (trackingServiceRef.current) {
         trackingServiceRef.current.start(videoRef.current);
       }
    } catch (err) {
      console.error("Error starting hand tracking:", err);
      alert("Could not start camera.");
    }
  };

  // --- Dragging Logic ---
  const handlePointerDown = (e: React.PointerEvent) => {
    if (!isStreaming) return; // Only draggable when active
    isDraggingRef.current = true;
    const target = e.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    
    // Calculate offset from the top-left of the element
    dragOffsetRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
    
    // If this is the first interaction, we need to lock the current computed position
    // so it doesn't jump when switching from CSS positioning to absolute
    if (!pipPosition) {
        setPipPosition({ x: rect.left, y: rect.top });
    }
    
    target.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    e.preventDefault();
    
    const x = e.clientX - dragOffsetRef.current.x;
    const y = e.clientY - dragOffsetRef.current.y;
    
    // Simple boundary checking could go here, but free movement is often smoother
    setPipPosition({ x, y });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    isDraggingRef.current = false;
    (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
  };

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden touch-none">
      
      {/* Draggable Video Container */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        style={{
            position: 'absolute',
            left: pipPosition ? pipPosition.x : undefined,
            top: pipPosition ? pipPosition.y : undefined,
            touchAction: 'none' // Prevent scrolling on touch devices
        }}
        className={clsx(
            "z-50 transition-opacity duration-500",
            // If we haven't dragged yet, use default CSS positioning
            !pipPosition && "bottom-6 right-6", 
            isStreaming ? "opacity-100 cursor-move hover:scale-105 active:scale-95 transition-transform" : "opacity-0 pointer-events-none"
        )}
      >
          <video 
            ref={videoRef} 
            className="w-48 rounded-2xl border-2 border-white/20 shadow-[0_0_30px_rgba(0,0,0,0.8)] object-cover bg-black"
            muted 
            playsInline 
            style={{ transform: 'scaleX(-1)' }} 
          />
          {isStreaming && (
            <div className="absolute inset-0 rounded-2xl ring-2 ring-white/10 pointer-events-none" />
          )}
      </div>

      {/* 3D Scene */}
      <div className="absolute inset-0 z-0">
        <Canvas camera={{ position: [0, 0, 10], fov: 60 }} dpr={[1, 2]}>
          <color attach="background" args={['#000000']} />
          <Stars radius={100} depth={50} count={3000} factor={4} saturation={0} fade speed={1} />
          
          <ParticleSystem 
            shape={shape} 
            color={theme.primary} 
            tension={tension} 
            handX={handX}
            handY={handY}
          />
          
          <OrbitControls 
            enableZoom={false} 
            enablePan={false} 
            enableRotate={false} // Disable mouse rotation to let hand control it
          />
          
          <ambientLight intensity={0.5} />
        </Canvas>
      </div>

      {/* UI Overlay */}
      <Controls 
        currentShape={shape} 
        setShape={setShape}
        currentTheme={theme}
        setTheme={setTheme}
        isStreaming={isStreaming}
        onStartStream={handleStartStream}
      />
      
    </div>
  );
};

export default App;
