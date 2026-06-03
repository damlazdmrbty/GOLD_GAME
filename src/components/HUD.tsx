/**
 * HUD (Heads-Up Display) - Oyun bilgilerini gösteren üst panel.
 * Skor, kalan süre, bölüm ve hedef skoru gösterir.
 */

import { UIState } from '../game/types';

interface HUDProps {
  ui: UIState;
}

export default function HUD({ ui }: HUDProps) {
  const { score, timeLeft, level, targetScore } = ui;

  // Süre azalınca kırmızıya dönme efekti
  const timeWarning = timeLeft <= 10;
  const timeCritical = timeLeft <= 5;

  return (
    <div className="hud">
      <div className="hud-row">
        {/* Seviye */}
        <div className="hud-item">
          <span className="hud-label">Bölüm</span>
          <span className="hud-value">{level}</span>
        </div>

        {/* Hedef Skor */}
        <div className="hud-item">
          <span className="hud-label">Hedef</span>
          <span className="hud-value">{targetScore}</span>
        </div>
      </div>

      <div className="hud-row">
        {/* Skor */}
        <div className="hud-item">
          <span className="hud-label">Skor</span>
          <span className="hud-value hud-score">{score}</span>
        </div>

        {/* Süre */}
        <div className="hud-item">
          <span className="hud-label">Süre</span>
          <span
            className={`hud-value hud-time ${
              timeCritical ? 'time-critical' : timeWarning ? 'time-warning' : ''
            }`}
          >
            {timeLeft}s
          </span>
        </div>
      </div>
    </div>
  );
}
