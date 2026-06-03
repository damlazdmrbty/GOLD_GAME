/**
 * App.tsx - Altın Madencisi oyununun ana React bileşeni.
 * Oyun motorunu oluşturur, UI durumunu yönetir ve tüm alt bileşenleri birleştirir.
 *
 * Capacitor ile Android/iOS'a dönüştürmek için:
 * 1. npm install @capacitor/core @capacitor/cli
 * 2. npx cap init "Altin Madencisi" "com.goldminer.game"
 * 3. npx cap add android / npx cap add ios
 * 4. npm run build
 * 5. npx cap sync
 * 6. npx cap open android (veya ios)
 */

import { useRef, useState, useCallback } from 'react';
import { GameEngine } from './game/GameEngine';
import { GameState, UIState } from './game/types';
import GameCanvas from './components/GameCanvas';
import HUD from './components/HUD';
import {
  StartScreen,
  GameOverScreen,
  LevelCompleteScreen,
} from './components/OverlayScreen';

/**
 * Başlangıç UI durumu
 */
const initialUI: UIState = {
  score: 0,
  timeLeft: 60,
  level: 1,
  targetScore: 500,
  gameState: GameState.Idle,
  comboText: null,
};

export default function App() {
  // Oyun motoru tek bir kez oluşturulur (ref ile)
  const engineRef = useRef<GameEngine>(new GameEngine());

  // UI durumu React state ile yönetilir
  const [ui, setUI] = useState<UIState>(initialUI);

  /**
   * Her oyun karesinde çağrılır, React state'i günceller.
   * Sadece değişen değerler için state güncellemesi yapar.
   */
  const handleUIUpdate = useCallback(() => {
    const engine = engineRef.current;
    const newUI = engine.uiState;

    setUI((prev) => {
      // Sadece gerçekten değişen değerler varsa yeni state döndür
      if (
        prev.score === newUI.score &&
        prev.timeLeft === newUI.timeLeft &&
        prev.level === newUI.level &&
        prev.targetScore === newUI.targetScore &&
        prev.gameState === newUI.gameState &&
        prev.comboText === newUI.comboText
      ) {
        return prev;
      }
      return newUI;
    });
  }, []);

  /** Oyunu başlat */
  const handleStart = useCallback(() => {
    engineRef.current.startGame();
    handleUIUpdate();
  }, [handleUIUpdate]);

  /** Yeniden başlat */
  const handleRestart = useCallback(() => {
    engineRef.current.resetGame();
    // Reset sonrası idle durumuna dön
    setUI({ ...initialUI });
  }, []);

  /** Sonraki bölüm */
  const handleNextLevel = useCallback(() => {
    engineRef.current.nextLevel();
    handleUIUpdate();
  }, [handleUIUpdate]);

  // HUD'ın gösterileceği durumlar
  const showHUD =
    ui.gameState !== GameState.Idle &&
    ui.gameState !== GameState.GameOver &&
    ui.gameState !== GameState.LevelComplete;

  return (
    <div className="app-container">
      {/* HUD - Üst bilgi paneli */}
      {showHUD && <HUD ui={ui} />}

      {/* Oyun alanı */}
      <div className="game-area">
        <GameCanvas engineRef={engineRef} onUIUpdate={handleUIUpdate} />
      </div>

      {/* Başlangıç ekranı */}
      {ui.gameState === GameState.Idle && <StartScreen onStart={handleStart} />}

      {/* Oyun bitti ekranı */}
      {ui.gameState === GameState.GameOver && (
        <GameOverScreen
          score={ui.score}
          level={ui.level}
          onRestart={handleRestart}
        />
      )}

      {/* Bölüm tamamlandı ekranı */}
      {ui.gameState === GameState.LevelComplete && (
        <LevelCompleteScreen
          level={ui.level}
          score={ui.score}
          targetScore={ui.targetScore}
          onNext={handleNextLevel}
        />
      )}
    </div>
  );
}
