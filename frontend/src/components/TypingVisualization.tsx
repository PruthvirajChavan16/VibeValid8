import { useEffect, useRef, useState } from 'react';
import { FieldFeatures } from '../libs/features';

type TypingVisualizationProps = {
  features: FieldFeatures;
  validation?: { score: number };
  fieldName: string;
  isActive: boolean;
};

export function TypingVisualization({ features, validation, fieldName, isActive }: TypingVisualizationProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const [animatedScore, setAnimatedScore] = useState(0);
  const score = validation?.score || 0;

  // Animate score changes
  useEffect(() => {
    const step = (score - animatedScore) * 0.1;
    if (Math.abs(step) > 0.001) {
      setAnimatedScore(prev => prev + step);
    }
  }, [score, animatedScore]);

  useEffect(() => {
    if (!canvasRef.current || !isActive) return;

    let frameCount = 0;
    
    const animate = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const width = canvas.width;
      const height = canvas.height;
      frameCount++;

      // Clear canvas with animated gradient background
      const bgGradient = ctx.createLinearGradient(0, 0, width, height);
      bgGradient.addColorStop(0, 'rgba(15, 23, 42, 0.98)');
      bgGradient.addColorStop(1, 'rgba(30, 41, 59, 0.98)');
      ctx.fillStyle = bgGradient;
      ctx.fillRect(0, 0, width, height);

      // Draw animated grid lines
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.2)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const y = (height / 4) * i;
        const offset = Math.sin(frameCount * 0.02 + i) * 2;
        ctx.beginPath();
        ctx.moveTo(0, y + offset);
        ctx.lineTo(width, y + offset);
        ctx.stroke();
      }

      // Draw vertical sections with glow
      const sections = 3;
      ctx.shadowBlur = 10;
      ctx.shadowColor = 'rgba(99, 102, 241, 0.3)';
      for (let i = 0; i <= sections; i++) {
        const x = (width / sections) * i;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;

      // Section 1: Typing Speed Bar with animation (left third)
      const section1Width = width / 3;
      const maxSpeed = 20;
      const speedPercent = Math.min(features.typingSpeed / maxSpeed, 1);
      const speedBarHeight = (height - 40) * speedPercent;

      // Animated gradient
      const speedGradient = ctx.createLinearGradient(0, height - speedBarHeight, 0, height);
      speedGradient.addColorStop(0, '#6366f1');
      speedGradient.addColorStop(0.5, '#8b5cf6');
      speedGradient.addColorStop(1, '#a78bfa');
      
      // Draw bar with glow effect
      ctx.shadowBlur = 20;
      ctx.shadowColor = '#6366f1';
      ctx.fillStyle = speedGradient;
      ctx.fillRect(20, height - 20 - speedBarHeight, section1Width - 40, speedBarHeight);
      ctx.shadowBlur = 0;

      // Draw wave pattern on bar
      if (speedBarHeight > 10) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = 20; x < section1Width - 40; x += 5) {
          const y = height - 20 - speedBarHeight / 2 + Math.sin(x * 0.1 + frameCount * 0.1) * 5;
          if (x === 20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Speed label with glow
      ctx.shadowBlur = 5;
      ctx.shadowColor = '#6366f1';
      ctx.fillStyle = '#f1f5f9';
      ctx.font = 'bold 14px Inter';
      ctx.textAlign = 'center';
      ctx.fillText('Speed', section1Width / 2, 20);
      ctx.font = '12px Inter';
      ctx.fillText(`${features.typingSpeed.toFixed(1)} c/s`, section1Width / 2, height - 5);
      ctx.shadowBlur = 0;

      // Section 2: Time Spent with pulse animation (middle third)
      const section2Start = section1Width;
      const section2Width = width / 3;
      const maxTime = 30000; // 30 seconds
      const timePercent = Math.min(features.timeSpent / maxTime, 1);
      const timeBarHeight = (height - 40) * timePercent;

      const timeGradient = ctx.createLinearGradient(0, height - timeBarHeight, 0, height);
      timeGradient.addColorStop(0, '#10b981');
      timeGradient.addColorStop(0.5, '#059669');
      timeGradient.addColorStop(1, '#047857');
      
      // Pulsing effect
      const pulse = Math.sin(frameCount * 0.05) * 0.2 + 0.8;
      ctx.globalAlpha = pulse;
      ctx.shadowBlur = 20;
      ctx.shadowColor = '#10b981';
      ctx.fillStyle = timeGradient;
      ctx.fillRect(section2Start + 20, height - 20 - timeBarHeight, section2Width - 40, timeBarHeight);
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;

      // Time label
      ctx.shadowBlur = 5;
      ctx.shadowColor = '#10b981';
      ctx.fillStyle = '#f1f5f9';
      ctx.font = 'bold 14px Inter';
      ctx.textAlign = 'center';
      ctx.fillText('Time', section2Start + section2Width / 2, 20);
      ctx.font = '12px Inter';
      ctx.fillText(`${(features.timeSpent / 1000).toFixed(1)}s`, section2Start + section2Width / 2, height - 5);
      ctx.shadowBlur = 0;

      // Section 3: Risk Score with danger animation (right third)
      const section3Start = section1Width + section2Width;
      const section3Width = width / 3;
      const scoreBarHeight = (height - 40) * animatedScore;

      const scoreColor = animatedScore > 0.5 ? '#ef4444' : animatedScore > 0.3 ? '#f59e0b' : '#10b981';
      const scoreGradient = ctx.createLinearGradient(0, height - scoreBarHeight, 0, height);
      scoreGradient.addColorStop(0, scoreColor);
      scoreGradient.addColorStop(1, scoreColor + 'cc');
      
      // Danger pulse for high scores
      if (animatedScore > 0.5) {
        const dangerPulse = Math.sin(frameCount * 0.15) * 0.3 + 0.7;
        ctx.globalAlpha = dangerPulse;
      }
      
      ctx.shadowBlur = 25;
      ctx.shadowColor = scoreColor;
      ctx.fillStyle = scoreGradient;
      ctx.fillRect(section3Start + 20, height - 20 - scoreBarHeight, section3Width - 40, scoreBarHeight);
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;

      // Draw danger particles for high risk
      if (animatedScore > 0.5 && scoreBarHeight > 20) {
        for (let i = 0; i < 5; i++) {
          const particleX = section3Start + 30 + Math.random() * (section3Width - 60);
          const particleY = height - 20 - Math.random() * scoreBarHeight;
          const particleSize = 2 + Math.random() * 3;
          const particleAlpha = Math.random() * 0.5 + 0.3;
          
          ctx.fillStyle = `rgba(239, 68, 68, ${particleAlpha})`;
          ctx.beginPath();
          ctx.arc(particleX, particleY, particleSize, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Score label with appropriate color
      ctx.shadowBlur = 8;
      ctx.shadowColor = scoreColor;
      ctx.fillStyle = '#f1f5f9';
      ctx.font = 'bold 14px Inter';
      ctx.textAlign = 'center';
      ctx.fillText('Risk', section3Start + section3Width / 2, 20);
      ctx.font = '12px Inter';
      ctx.fillText(`${(animatedScore * 100).toFixed(0)}%`, section3Start + section3Width / 2, height - 5);
      ctx.shadowBlur = 0;

      // Draw animated paste indicator if present
      if (features.pasteCount > 0) {
        const pasteScale = 1 + Math.sin(frameCount * 0.1) * 0.1;
        ctx.save();
        ctx.translate(width - 25, 25);
        ctx.scale(pasteScale, pasteScale);
        
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#f59e0b';
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px Inter';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(features.pasteCount.toString(), 0, 0);
        ctx.restore();
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [features, isActive, animatedScore]);

  if (!isActive) return null;

  return (
    <div className="typing-visualization">
      <div className="viz-header">
        <span className="viz-icon">📊</span>
        <span>Live Analysis: {fieldName}</span>
      </div>
      <canvas
        ref={canvasRef}
        width={600}
        height={150}
        className="viz-canvas"
      />
      <div className="viz-stats">
        <div className="stat-item">
          <span className="stat-label">Speed</span>
          <span className="stat-value">{features.typingSpeed.toFixed(1)} c/s</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Time</span>
          <span className="stat-value">{(features.timeSpent / 1000).toFixed(1)}s</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Pastes</span>
          <span className="stat-value">{features.pasteCount}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Score</span>
          <span className={`stat-value ${score > 0.5 ? 'high' : score > 0.3 ? 'medium' : 'low'}`}>
            {(score * 100).toFixed(0)}%
          </span>
        </div>
      </div>
    </div>
  );
}

