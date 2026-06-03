/**
 * OverlayScreen - Oyun üzerinde gösterilen tam ekran overlay.
 * Başlangıç, oyun bitti, bölüm tamamlandı ekranları için kullanılır.
 */

import { ReactNode } from 'react';

interface OverlayScreenProps {
  show: boolean;
  children: ReactNode;
}

export default function OverlayScreen({ show, children }: OverlayScreenProps) {
  if (!show) return null;

  return (
    <div className="overlay-screen">
      <div className="overlay-content">{children}</div>
    </div>
  );
}

/** Başlangıç ekranı */
export function StartScreen({ onStart }: { onStart: () => void }) {
  return (
    <OverlayScreen show>
      <div className="screen start-screen">
        <div className="game-icon">⛏️</div>
        <h1 className="game-title">Altın Madencisi</h1>
        <p className="game-subtitle">Altınları topla, hedef skora ulaş!</p>
        <button className="btn btn-start" onClick={onStart}>
          Oyuna Başla
        </button>
        <div className="game-instructions">
          <p>🎯 Ekrana dokunarak kancayı fırlat</p>
          <p>🪙 Altınları yakala, taşlardan kaçın</p>
          <p>⏱️ Süre bitmeden hedefe ulaş!</p>
        </div>
      </div>
    </OverlayScreen>
  );
}

/** Oyun Bitti ekranı */
export function GameOverScreen({
  score,
  level,
  onRestart,
}: {
  score: number;
  level: number;
  onRestart: () => void;
}) {
  return (
    <OverlayScreen show>
      <div className="screen gameover-screen">
        <div className="game-icon">😞</div>
        <h1 className="screen-title">Oyun Bitti</h1>
        <div className="screen-stats">
          <p>
            <span className="stat-label">Bölüm:</span> {level}
          </p>
          <p>
            <span className="stat-label">Toplam Skor:</span>{' '}
            <span className="stat-value">{score}</span>
          </p>
        </div>
        <button className="btn btn-restart" onClick={onRestart}>
          Yeniden Başla
        </button>
      </div>
    </OverlayScreen>
  );
}

/** Bölüm Tamamlandı ekranı */
export function LevelCompleteScreen({
  level,
  score,
  targetScore,
  onNext,
}: {
  level: number;
  score: number;
  targetScore: number;
  onNext: () => void;
}) {
  return (
    <OverlayScreen show>
      <div className="screen levelcomplete-screen">
        <div className="game-icon">🎉</div>
        <h1 className="screen-title">Bölüm {level} Tamamlandı!</h1>
        <div className="screen-stats">
          <p>
            <span className="stat-label">Hedef:</span> {targetScore}
          </p>
          <p>
            <span className="stat-label">Skorun:</span>{' '}
            <span className="stat-value">{score}</span>
          </p>
        </div>
        <button className="btn btn-next" onClick={onNext}>
          Sonraki Bölüm
        </button>
      </div>
    </OverlayScreen>
  );
}
