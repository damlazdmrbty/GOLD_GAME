/**
 * GameCanvas - Ana oyun canvas'ı ve oyun döngüsünü yönetir.
 * Canvas çizimi, dokunmatik/mouse girişleri ve requestAnimationFrame döngüsü burada.
 */

import { useRef, useEffect, useCallback } from 'react';
import { GameEngine } from '../game/GameEngine';
import { renderGame } from '../game/renderer';
import { GameState } from '../game/types';

interface GameCanvasProps {
  engineRef: React.MutableRefObject<GameEngine>;
  onUIUpdate: () => void;
}

export default function GameCanvas({ engineRef, onUIUpdate }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  /** Canvas'ı container boyutuna göre boyutlandır */
  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const container = canvas.parentElement;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    // CSS boyutu
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;

    // Gerçek canvas boyutu (DPR ile çarpılmış)
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    // Engine'e yeni boyutları bildir
    engineRef.current.resize(rect.width, rect.height);
  }, [engineRef]);

  /** Oyun döngüsü */
  const gameLoop = useCallback(
    (timestamp: number) => {
      const engine = engineRef.current;

      if (lastTimeRef.current === 0) {
        lastTimeRef.current = timestamp;
      }

      // Delta time hesapla (saniye), büyük sıçramaları sınırla
      let dt = (timestamp - lastTimeRef.current) / 1000;
      if (dt > 0.1) dt = 0.016; // Uzun duraklamalarda 60fps varsay
      lastTimeRef.current = timestamp;

      // Oyun mantığını güncelle
      engine.update(dt);

      // Canvas'ı çiz
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = window.devicePixelRatio || 1;
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          renderGame(ctx, engine);
        }
      }

      // React UI'ı güncelle (skor, süre vs.)
      onUIUpdate();

      rafRef.current = requestAnimationFrame(gameLoop);
    },
    [engineRef, onUIUpdate]
  );

  // Canvas kurulumu ve döngü başlatma
  useEffect(() => {
    resizeCanvas();
    lastTimeRef.current = 0;
    rafRef.current = requestAnimationFrame(gameLoop);

    const handleResize = () => resizeCanvas();
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', () => {
      // Oryantasyon değişiminde küçük gecikmeyle resize
      setTimeout(resizeCanvas, 100);
    });

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', resizeCanvas);
    };
  }, [gameLoop, resizeCanvas]);

  /** Dokunma / tıklama işleyicisi */
  const handleInteraction = useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      e.preventDefault();
      const engine = engineRef.current;

      if (engine.gameState === GameState.Idle) {
        engine.startGame();
      } else {
        engine.onTap();
      }
    },
    [engineRef]
  );

  return (
    <canvas
      ref={canvasRef}
      className="game-canvas"
      onMouseDown={handleInteraction}
      onTouchStart={handleInteraction}
    />
  );
}
