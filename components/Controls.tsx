
import React from 'react';
import { SHAPES, THEMES } from '../constants';
import { ShapeType, ColorTheme } from '../types';
import { Camera } from 'lucide-react';
import clsx from 'clsx';

interface ControlsProps {
  currentShape: ShapeType;
  setShape: (s: ShapeType) => void;
  currentTheme: ColorTheme;
  setTheme: (c: ColorTheme) => void;
  isStreaming: boolean;
  onStartStream: () => void;
}

const Controls: React.FC<ControlsProps> = ({
  currentShape,
  setShape,
  currentTheme,
  setTheme,
  isStreaming,
  onStartStream,
}) => {
  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-end p-6 z-10">
      
      {!isStreaming && (
         <div className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-sm pointer-events-auto">
            <button 
                onClick={onStartStream}
                className="flex items-center gap-3 px-8 py-4 bg-white text-black rounded-full hover:scale-105 transition-all font-bold text-lg shadow-[0_0_30px_rgba(255,255,255,0.3)]"
            >
                <Camera size={24} />
                Start Experience
            </button>
         </div>
      )}

      {/* Minimal Bottom Bar */}
      <div className={clsx("flex flex-col md:flex-row gap-4 pointer-events-auto items-center justify-center transition-opacity duration-500", !isStreaming && "opacity-0")}>
        
        {/* Shape Selector */}
        <div className="bg-black/40 backdrop-blur-md p-2 rounded-full border border-white/10 flex gap-1 overflow-x-auto max-w-[90vw]">
            {SHAPES.map((shape) => (
                <button
                    key={shape.id}
                    onClick={() => setShape(shape.id)}
                    className={clsx(
                        "w-10 h-10 flex items-center justify-center rounded-full text-lg transition-all",
                        currentShape === shape.id 
                            ? "bg-white text-black scale-110 shadow-lg" 
                            : "text-white/70 hover:bg-white/10 hover:text-white"
                    )}
                    title={shape.label}
                >
                    {shape.icon}
                </button>
            ))}
        </div>

        {/* Color Theme Selector */}
        <div className="bg-black/40 backdrop-blur-md p-2 rounded-full border border-white/10 flex gap-2">
            {THEMES.map((theme) => (
                <button
                    key={theme.name}
                    onClick={() => setTheme(theme)}
                    className={clsx(
                        "w-6 h-6 rounded-full border-2 transition-transform hover:scale-125",
                        currentTheme.name === theme.name ? "border-white scale-125 shadow-[0_0_10px_rgba(255,255,255,0.8)]" : "border-transparent opacity-80"
                    )}
                    style={{ background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})` }}
                    title={theme.name}
                />
            ))}
        </div>

      </div>
    </div>
  );
};

export default Controls;
