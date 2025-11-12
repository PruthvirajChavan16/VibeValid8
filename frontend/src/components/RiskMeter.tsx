import { useEffect, useRef, useState } from 'react';

type RiskMeterProps = {
  score: number; // 0-1
  label?: string;
};

export function RiskMeter({ score, label = 'Risk Level' }: RiskMeterProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [animatedScore, setAnimatedScore] = useState(0);

  // Animate score changes
  useEffect(() => {
    const step = (score - animatedScore) * 0.15;
    if (Math.abs(step) > 0.001) {
      const timer = setTimeout(() => {
        setAnimatedScore(prev => prev + step);
      }, 16);
      return () => clearTimeout(timer);
    }
  }, [score, animatedScore]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frameCount = 0;

    const animate = () => {
      const width = canvas.width;
      const height = canvas.height;
      const centerX = width / 2;
      const centerY = height / 2 + 20;
      const radius = Math.min(width, height) / 2 - 30;

      // Clear canvas
      ctx.clearRect(0, 0, width, height);

      // Draw background arc
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, Math.PI, 2 * Math.PI);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 20;
      ctx.stroke();

      // Calculate color based on score
      const hue = (1 - animatedScore) * 120; // 120 (green) to 0 (red)
      const color = `hsl(${hue}, 70%, 55%)`;

      // Draw score arc with glow
      const endAngle = Math.PI + (animatedScore * Math.PI);
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, Math.PI, endAngle);
      ctx.strokeStyle = color;
      ctx.lineWidth = 20;
      ctx.lineCap = 'round';
      ctx.shadowBlur = 20;
      ctx.shadowColor = color;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Draw needle
      const needleAngle = Math.PI + (animatedScore * Math.PI);
      const needleLength = radius - 10;
      const needleX = centerX + Math.cos(needleAngle) * needleLength;
      const needleY = centerY + Math.sin(needleAngle) * needleLength;

      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.lineTo(needleX, needleY);
      ctx.strokeStyle = '#f1f5f9';
      ctx.lineWidth = 3;
      ctx.shadowBlur = 10;
      ctx.shadowColor = color;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Draw center circle
      ctx.beginPath();
      ctx.arc(centerX, centerY, 8, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#f1f5f9';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Draw score text
      ctx.fillStyle = '#f1f5f9';
      ctx.font = 'bold 32px Inter';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowBlur = 5;
      ctx.shadowColor = color;
      ctx.fillText(`${(animatedScore * 100).toFixed(0)}%`, centerX, centerY - 40);
      ctx.shadowBlur = 0;

      // Draw label
      ctx.font = '14px Inter';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(label, centerX, centerY + 50);

      // Draw status labels
      ctx.font = '12px Inter';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#10b981';
      ctx.fillText('Safe', centerX - radius + 10, centerY + 15);
      
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ef4444';
      ctx.fillText('Danger', centerX + radius - 10, centerY + 15);

      // Pulse effect for high risk
      if (animatedScore > 0.5) {
        const pulse = Math.sin(frameCount * 0.1) * 0.3 + 0.7;
        ctx.globalAlpha = pulse;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius + 15, 0, Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      frameCount++;
      requestAnimationFrame(animate);
    };

    const animationId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationId);
  }, [animatedScore, label]);

  return (
    <div className="risk-meter">
      <canvas ref={canvasRef} width={300} height={200} />
    </div>
  );
}
