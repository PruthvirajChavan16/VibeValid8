import { useState, useEffect } from 'react';
import { RiskMeter } from './RiskMeter';

export function LiveDemo() {
  const [activeDemo, setActiveDemo] = useState<'human' | 'bot'>('human');
  const [humanScore, setHumanScore] = useState(0.15);
  const [botScore, setBotScore] = useState(0.85);

  useEffect(() => {
    // Simulate live detection
    const interval = setInterval(() => {
      setHumanScore(0.1 + Math.random() * 0.15);
      setBotScore(0.75 + Math.random() * 0.2);
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="live-demo">
      <div className="demo-header">
        <h3>🎯 Live Detection Comparison</h3>
        <p>See how VibeValid8 distinguishes human behavior from bots</p>
      </div>

      <div className="demo-grid">
        {/* Human Behavior */}
        <div className={`demo-card ${activeDemo === 'human' ? 'active' : ''}`}
             onClick={() => setActiveDemo('human')}>
          <div className="demo-card-header">
            <span className="demo-icon">👤</span>
            <h4>Human Behavior</h4>
            <span className="demo-badge safe">Safe</span>
          </div>
          
          <RiskMeter score={humanScore} label="Risk Score" />
          
          <div className="demo-metrics">
            <div className="metric">
              <span className="metric-label">Typing Speed</span>
              <span className="metric-value">5.2 c/s</span>
            </div>
            <div className="metric">
              <span className="metric-label">Paste Count</span>
              <span className="metric-value">0</span>
            </div>
            <div className="metric">
              <span className="metric-label">Pattern</span>
              <span className="metric-value">Natural</span>
            </div>
          </div>

          <div className="demo-features">
            <div className="feature-item safe">
              <span>✓</span> Natural typing rhythm
            </div>
            <div className="feature-item safe">
              <span>✓</span> Consistent intervals
            </div>
            <div className="feature-item safe">
              <span>✓</span> No automation detected
            </div>
          </div>
        </div>

        {/* Bot Behavior */}
        <div className={`demo-card ${activeDemo === 'bot' ? 'active' : ''}`}
             onClick={() => setActiveDemo('bot')}>
          <div className="demo-card-header">
            <span className="demo-icon">🤖</span>
            <h4>Bot Behavior</h4>
            <span className="demo-badge danger">Flagged</span>
          </div>
          
          <RiskMeter score={botScore} label="Risk Score" />
          
          <div className="demo-metrics">
            <div className="metric">
              <span className="metric-label">Typing Speed</span>
              <span className="metric-value danger">35.8 c/s</span>
            </div>
            <div className="metric">
              <span className="metric-label">Paste Count</span>
              <span className="metric-value danger">5</span>
            </div>
            <div className="metric">
              <span className="metric-label">Pattern</span>
              <span className="metric-value danger">Irregular</span>
            </div>
          </div>

          <div className="demo-features">
            <div className="feature-item danger">
              <span>✗</span> Rapid typing detected
            </div>
            <div className="feature-item danger">
              <span>✗</span> Multiple paste events
            </div>
            <div className="feature-item danger">
              <span>✗</span> Automation patterns
            </div>
          </div>
        </div>
      </div>

      <div className="demo-stats">
        <div className="stat-box">
          <div className="stat-number">99.2%</div>
          <div className="stat-label">Detection Accuracy</div>
        </div>
        <div className="stat-box">
          <div className="stat-number">&lt;50ms</div>
          <div className="stat-label">Response Time</div>
        </div>
        <div className="stat-box">
          <div className="stat-number">0.1%</div>
          <div className="stat-label">False Positives</div>
        </div>
      </div>
    </div>
  );
}
