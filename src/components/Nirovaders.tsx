import { useCallback, useEffect, useRef, useState } from 'react';

const COLS = 11;
const ROWS = 5;
const INVADER_W = 32;
const INVADER_H = 24;
const INVADER_GAP_X = 16;
const INVADER_GAP_Y = 12;
const PLAYER_W = 36;
const PLAYER_H = 20;
const BULLET_W = 2;
const BULLET_H = 10;
const BOMB_W = 3;
const BOMB_H = 10;
const PLAYER_SPEED = 5;
const BULLET_SPEED = 9;
const BOMB_SPEED = 4;
const INVADER_DROP = 16;

type Phase = 'idle' | 'playing' | 'dead' | 'win';

interface Invader {
  col: number;
  row: number;
  alive: boolean;
}

interface Bullet {
  x: number;
  y: number;
}

interface Bomb {
  x: number;
  y: number;
}

function makeInvaders(): Invader[] {
  const inv: Invader[] = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) inv.push({ col: c, row: r, alive: true });
  return inv;
}

function drawInvader(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  row: number,
  color: string,
  tick: number
) {
  ctx.fillStyle = color;
  const frame = tick % 2;
  if (row === 0) {
    // top row — skinny alien
    if (frame === 0) {
      ctx.fillRect(x + 10, y, 12, 4);
      ctx.fillRect(x + 6, y + 4, 20, 4);
      ctx.fillRect(x + 4, y + 8, 6, 4);
      ctx.fillRect(x + 22, y + 8, 6, 4);
      ctx.fillRect(x + 6, y + 12, 8, 4);
      ctx.fillRect(x + 18, y + 12, 8, 4);
      ctx.fillRect(x + 2, y + 16, 6, 4);
      ctx.fillRect(x + 24, y + 16, 6, 4);
    } else {
      ctx.fillRect(x + 10, y, 12, 4);
      ctx.fillRect(x + 6, y + 4, 20, 4);
      ctx.fillRect(x + 4, y + 8, 6, 4);
      ctx.fillRect(x + 22, y + 8, 6, 4);
      ctx.fillRect(x + 6, y + 12, 8, 4);
      ctx.fillRect(x + 18, y + 12, 8, 4);
      ctx.fillRect(x + 6, y + 16, 6, 4);
      ctx.fillRect(x + 20, y + 16, 6, 4);
    }
  } else if (row <= 2) {
    // middle rows — medium alien
    if (frame === 0) {
      ctx.fillRect(x + 2, y + 4, 4, 4);
      ctx.fillRect(x + 26, y + 4, 4, 4);
      ctx.fillRect(x + 6, y, 20, 8);
      ctx.fillRect(x + 4, y + 8, 24, 4);
      ctx.fillRect(x, y + 12, 32, 4);
      ctx.fillRect(x + 4, y + 16, 8, 4);
      ctx.fillRect(x + 20, y + 16, 8, 4);
    } else {
      ctx.fillRect(x, y + 4, 4, 4);
      ctx.fillRect(x + 28, y + 4, 4, 4);
      ctx.fillRect(x + 6, y, 20, 8);
      ctx.fillRect(x + 4, y + 8, 24, 4);
      ctx.fillRect(x, y + 12, 32, 4);
      ctx.fillRect(x + 4, y + 16, 8, 4);
      ctx.fillRect(x + 20, y + 16, 8, 4);
    }
  } else {
    // bottom rows — fat alien
    if (frame === 0) {
      ctx.fillRect(x + 4, y, 8, 4);
      ctx.fillRect(x + 20, y, 8, 4);
      ctx.fillRect(x + 2, y + 4, 28, 4);
      ctx.fillRect(x, y + 8, 32, 8);
      ctx.fillRect(x + 4, y + 16, 6, 4);
      ctx.fillRect(x + 22, y + 16, 6, 4);
      ctx.fillRect(x + 2, y + 20, 4, 4);
      ctx.fillRect(x + 26, y + 20, 4, 4);
    } else {
      ctx.fillRect(x + 4, y, 8, 4);
      ctx.fillRect(x + 20, y, 8, 4);
      ctx.fillRect(x + 2, y + 4, 28, 4);
      ctx.fillRect(x, y + 8, 32, 8);
      ctx.fillRect(x + 4, y + 16, 6, 4);
      ctx.fillRect(x + 22, y + 16, 6, 4);
      ctx.fillRect(x + 8, y + 20, 4, 4);
      ctx.fillRect(x + 20, y + 20, 4, 4);
    }
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  ctx.fillStyle = color;
  // cannon top
  ctx.fillRect(x + 16, y, 4, 6);
  // body
  ctx.fillRect(x + 8, y + 6, 20, 8);
  // base
  ctx.fillRect(x, y + 14, 36, 6);
}

export default function Nirovaders() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({
    phase: 'idle' as Phase,
    playerX: 0,
    invaders: makeInvaders(),
    bullet: null as Bullet | null,
    bombs: [] as Bomb[],
    invaderOffsetX: 0,
    invaderOffsetY: 0,
    invaderDir: 1,
    invaderSpeed: 0.6,
    tick: 0,
    stepTimer: 0,
    bombTimer: 0,
    score: 0,
    lives: 3,
    keys: { left: false, right: false, fire: false },
    fireReleased: true,
    lastPhase: 'idle' as Phase,
  });
  const rafRef = useRef<number>(0);
  const [display, setDisplay] = useState({ phase: 'idle' as Phase, score: 0, lives: 3 });

  const getPhosphor = useCallback(() => {
    const raw = getComputedStyle(document.documentElement)
      .getPropertyValue('--phosphor-raw')
      .trim();
    return raw || '#ff6eb4';
  }, []);

  const getDim = useCallback(() => {
    const raw = getComputedStyle(document.documentElement)
      .getPropertyValue('--phosphor-dim')
      .trim();
    return raw || 'color-mix(in srgb, #ff6eb4 70%, #1a1a1a)';
  }, []);

  const resetGame = useCallback(() => {
    const s = stateRef.current;
    const canvas = canvasRef.current!;
    s.playerX = canvas.width / 2 - PLAYER_W / 2;
    s.invaders = makeInvaders();
    s.bullet = null;
    s.bombs = [];
    s.invaderOffsetX = 0;
    s.invaderOffsetY = 0;
    s.invaderDir = 1;
    s.invaderSpeed = 0.6;
    s.tick = 0;
    s.stepTimer = 0;
    s.bombTimer = 0;
    s.score = 0;
    s.lives = 3;
    s.fireReleased = true;
  }, []);

  const startGame = useCallback(() => {
    resetGame();
    stateRef.current.phase = 'playing';
    setDisplay({ phase: 'playing', score: 0, lives: 3 });
  }, [resetGame]);

  const invaderX = useCallback((inv: Invader, offsetX: number, canvasW: number) => {
    const totalW = COLS * INVADER_W + (COLS - 1) * INVADER_GAP_X;
    const startX = (canvasW - totalW) / 2;
    return startX + inv.col * (INVADER_W + INVADER_GAP_X) + offsetX;
  }, []);

  const invaderY = useCallback((inv: Invader, offsetY: number) => {
    return 60 + inv.row * (INVADER_H + INVADER_GAP_Y) + offsetY;
  }, []);

  const loop = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const s = stateRef.current;
    const W = canvas.width;
    const H = canvas.height;
    const phosphor = getPhosphor();
    const dim = getDim();

    // Clear
    ctx.clearRect(0, 0, W, H);

    if (s.phase !== 'playing') {
      rafRef.current = requestAnimationFrame(loop);
      return;
    }

    // ── Input ──
    if (s.keys.left) s.playerX = Math.max(0, s.playerX - PLAYER_SPEED);
    if (s.keys.right) s.playerX = Math.min(W - PLAYER_W, s.playerX + PLAYER_SPEED);

    if (s.keys.fire && s.fireReleased && !s.bullet) {
      s.bullet = { x: s.playerX + PLAYER_W / 2 - BULLET_W / 2, y: H - PLAYER_H - 20 };
      s.fireReleased = false;
    }
    if (!s.keys.fire) s.fireReleased = true;

    // ── Bullet ──
    if (s.bullet) {
      s.bullet.y -= BULLET_SPEED;
      if (s.bullet.y < 0) s.bullet = null;
    }

    // ── Invader step ──
    s.stepTimer += s.invaderSpeed;
    if (s.stepTimer >= 60) {
      s.stepTimer = 0;
      s.tick++;

      const alive = s.invaders.filter((i) => i.alive);
      if (alive.length === 0) {
        s.phase = 'win';
        setDisplay({ phase: 'win', score: s.score, lives: s.lives });
        rafRef.current = requestAnimationFrame(loop);
        return;
      }

      const rightmost = Math.max(...alive.map((i) => i.col));
      const leftmost = Math.min(...alive.map((i) => i.col));
      const totalW = COLS * INVADER_W + (COLS - 1) * INVADER_GAP_X;
      const startX = (W - totalW) / 2;
      const rightEdge =
        startX + rightmost * (INVADER_W + INVADER_GAP_X) + INVADER_W + s.invaderOffsetX;
      const leftEdge = startX + leftmost * (INVADER_W + INVADER_GAP_X) + s.invaderOffsetX;

      if (s.invaderDir === 1 && rightEdge >= W - 4) {
        s.invaderDir = -1;
        s.invaderOffsetY += INVADER_DROP;
      } else if (s.invaderDir === -1 && leftEdge <= 4) {
        s.invaderDir = 1;
        s.invaderOffsetY += INVADER_DROP;
      } else {
        s.invaderOffsetX += s.invaderDir * 8;
      }

      // Speed up as fewer invaders remain
      const ratio = alive.length / (COLS * ROWS);
      s.invaderSpeed = 0.6 + (1 - ratio) * 2.4;
    }

    // ── Bombs ──
    s.bombTimer++;
    if (s.bombTimer > 90) {
      s.bombTimer = 0;
      const alive = s.invaders.filter((i) => i.alive);
      if (alive.length > 0) {
        const shooter = alive[Math.floor(Math.random() * alive.length)];
        const bx = invaderX(shooter, s.invaderOffsetX, W) + INVADER_W / 2 - BOMB_W / 2;
        const by = invaderY(shooter, s.invaderOffsetY) + INVADER_H;
        s.bombs.push({ x: bx, y: by });
      }
    }

    s.bombs = s.bombs.filter((b) => {
      b.y += BOMB_SPEED;
      return b.y < H;
    });

    // ── Collision: bullet vs invaders ──
    if (s.bullet) {
      for (const inv of s.invaders) {
        if (!inv.alive) continue;
        const ix = invaderX(inv, s.invaderOffsetX, W);
        const iy = invaderY(inv, s.invaderOffsetY);
        if (
          s.bullet.x < ix + INVADER_W &&
          s.bullet.x + BULLET_W > ix &&
          s.bullet.y < iy + INVADER_H &&
          s.bullet.y + BULLET_H > iy
        ) {
          inv.alive = false;
          s.bullet = null;
          s.score += (ROWS - inv.row) * 10;
          setDisplay((d) => ({ ...d, score: s.score }));
          break;
        }
      }
    }

    // ── Collision: bomb vs player ──
    const px = s.playerX;
    const py = H - PLAYER_H - 20;
    for (let bi = s.bombs.length - 1; bi >= 0; bi--) {
      const b = s.bombs[bi];
      if (b.x < px + PLAYER_W && b.x + BOMB_W > px && b.y < py + PLAYER_H && b.y + BOMB_H > py) {
        s.bombs.splice(bi, 1);
        s.lives--;
        setDisplay((d) => ({ ...d, lives: s.lives }));
        if (s.lives <= 0) {
          s.phase = 'dead';
          setDisplay({ phase: 'dead', score: s.score, lives: 0 });
          rafRef.current = requestAnimationFrame(loop);
          return;
        }
      }
    }

    // ── Invaders reach player row ──
    const dangerY = H - PLAYER_H - 20;
    for (const inv of s.invaders) {
      if (!inv.alive) continue;
      if (invaderY(inv, s.invaderOffsetY) + INVADER_H >= dangerY) {
        s.phase = 'dead';
        setDisplay({ phase: 'dead', score: s.score, lives: 0 });
        rafRef.current = requestAnimationFrame(loop);
        return;
      }
    }

    // ── Draw invaders ──
    for (const inv of s.invaders) {
      if (!inv.alive) continue;
      const ix = invaderX(inv, s.invaderOffsetX, W);
      const iy = invaderY(inv, s.invaderOffsetY);
      drawInvader(ctx, ix, iy, inv.row, phosphor, s.tick);
    }

    // ── Draw player ──
    drawPlayer(ctx, px, py, phosphor);

    // ── Draw bullet ──
    if (s.bullet) {
      ctx.fillStyle = phosphor;
      ctx.shadowColor = phosphor;
      ctx.shadowBlur = 6;
      ctx.fillRect(s.bullet.x, s.bullet.y, BULLET_W, BULLET_H);
      ctx.shadowBlur = 0;
    }

    // ── Draw bombs ──
    ctx.fillStyle = dim;
    for (const b of s.bombs) {
      ctx.fillRect(b.x, b.y, BOMB_W, BOMB_H);
    }

    // ── Ground line ──
    ctx.strokeStyle = phosphor;
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.moveTo(0, H - 8);
    ctx.lineTo(W, H - 8);
    ctx.stroke();
    ctx.globalAlpha = 1;

    rafRef.current = requestAnimationFrame(loop);
  }, [getPhosphor, getDim, invaderX, invaderY]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
      const s = stateRef.current;
      if (s.phase !== 'playing') {
        s.playerX = canvas.width / 2 - PLAYER_W / 2;
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const onKey = (e: KeyboardEvent) => {
      const s = stateRef.current;
      const down = e.type === 'keydown';
      if (e.key === 'ArrowLeft' || e.key === 'a') {
        e.stopPropagation();
        s.keys.left = down;
      }
      if (e.key === 'ArrowRight' || e.key === 'd') {
        e.stopPropagation();
        s.keys.right = down;
      }
      if (e.key === ' ' || e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        s.keys.fire = down;
      }
      if (s.phase === 'playing' && (e.key === 'Backspace' || e.key === 'Escape')) {
        e.stopPropagation();
      }
      if (down && (e.key === 'Enter' || e.key === ' ') && s.phase !== 'playing') {
        startGame();
      }
    };

    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    rafRef.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      ro.disconnect();
      cancelAnimationFrame(rafRef.current);
    };
  }, [loop, startGame]);

  const handleTouch = useCallback(
    (dir: 'left' | 'right' | 'fire', down: boolean) => {
      const s = stateRef.current;
      if (dir === 'left') s.keys.left = down;
      if (dir === 'right') s.keys.right = down;
      if (dir === 'fire') s.keys.fire = down;
      if (down && s.phase !== 'playing') startGame();
    },
    [startGame]
  );

  return (
    <div className="nirovaders-root">
      <canvas ref={canvasRef} className="game-canvas" aria-label="Nirovaders game" />

      {display.phase !== 'playing' && (
        <div className="overlay">
          {display.phase === 'idle' && (
            <>
              <pre className="splash-logo" aria-label="NIROVADERS">
                {` ███╗   ██╗██╗██████╗  ██████╗ ██╗   ██╗ █████╗ ██████╗ ███████╗██████╗ ███████╗
 ████╗  ██║██║██╔══██╗██╔═══██╗██║   ██║██╔══██╗██╔══██╗██╔════╝██╔══██╗██╔════╝
 ██╔██╗ ██║██║██████╔╝██║   ██║██║   ██║███████║██║  ██║█████╗  ██████╔╝███████╗
 ██║╚██╗██║██║██╔══██╗██║   ██║╚██╗ ██╔╝██╔══██║██║  ██║██╔══╝  ██╔══██╗╚════██║
 ██║ ╚████║██║██║  ██║╚██████╔╝ ╚████╔╝ ██║  ██║██████╔╝███████╗██║  ██║███████║
 ╚═╝  ╚═══╝╚═╝╚═╝  ╚═╝ ╚═════╝   ╚═══╝  ╚═╝  ╚═╝╚═════╝ ╚══════╝╚═╝  ╚═╝╚══════╝`}
              </pre>
              <p className="blink-text">[ PRESS ENTER OR SPACE TO START ]</p>
              <p className="hint-text">← → or A D to move · SPACE to shoot</p>
            </>
          )}
          {display.phase === 'dead' && (
            <>
              <p className="status-text game-over">GAME OVER</p>
              <p className="score-text">SCORE: {display.score}</p>
              <p className="blink-text">[ PRESS ENTER OR SPACE TO RETRY ]</p>
            </>
          )}
          {display.phase === 'win' && (
            <>
              <p className="status-text win">YOU WIN</p>
              <p className="score-text">SCORE: {display.score}</p>
              <p className="blink-text">[ PRESS ENTER OR SPACE TO PLAY AGAIN ]</p>
            </>
          )}
        </div>
      )}

      {display.phase === 'playing' && (
        <div className="hud">
          <span>SCORE: {display.score}</span>
          <span>{'♥ '.repeat(display.lives).trim()}</span>
        </div>
      )}

      {/* Mobile controls */}
      <div className="touch-controls" aria-label="Touch controls">
        <button
          className="touch-btn"
          onPointerDown={() => handleTouch('left', true)}
          onPointerUp={() => handleTouch('left', false)}
          onPointerLeave={() => handleTouch('left', false)}
        >
          ◀
        </button>
        <button
          className="touch-btn fire-btn"
          onPointerDown={() => handleTouch('fire', true)}
          onPointerUp={() => handleTouch('fire', false)}
          onPointerLeave={() => handleTouch('fire', false)}
        >
          FIRE
        </button>
        <button
          className="touch-btn"
          onPointerDown={() => handleTouch('right', true)}
          onPointerUp={() => handleTouch('right', false)}
          onPointerLeave={() => handleTouch('right', false)}
        >
          ▶
        </button>
      </div>

      <style>{`
        .nirovaders-root {
          position: relative;
          width: 100%;
          height: 100%;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          user-select: none;
        }
        .game-canvas {
          flex: 1;
          width: 100%;
          display: block;
          image-rendering: pixelated;
          background: var(--bg);
        }
        .overlay {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 1.5rem;
          background: color-mix(in srgb, var(--bg) 70%, transparent);
          pointer-events: none;
        }
        .splash-logo {
          font-size: 7px;
          line-height: 1.2;
          white-space: pre;
          color: var(--phosphor);
          text-shadow: 0 0 8px var(--phosphor), 0 0 20px color-mix(in srgb, var(--phosphor) 40%, transparent);
          animation: flicker 9s infinite;
          max-width: 100%;
          overflow-x: auto;
        }
        .blink-text {
          color: var(--amber);
          animation: blink 1.2s step-end infinite;
          font-size: 1rem;
        }
        .hint-text {
          color: var(--phosphor-dim);
          font-size: 0.8rem;
        }
        .status-text {
          font-size: 2.5rem;
          font-weight: bold;
          letter-spacing: 0.15em;
        }
        .status-text.game-over {
          color: var(--amber);
          text-shadow: 0 0 12px var(--amber);
        }
        .status-text.win {
          color: var(--phosphor);
          text-shadow: 0 0 12px var(--phosphor);
        }
        .score-text {
          font-size: 1.2rem;
          color: var(--phosphor);
        }
        .hud {
          position: absolute;
          top: 0.75rem;
          left: 0;
          right: 0;
          display: flex;
          justify-content: space-between;
          padding: 0 1.25rem;
          font-size: 0.875rem;
          color: var(--phosphor-dim);
          pointer-events: none;
        }
        .touch-controls {
          display: none;
          gap: 0.5rem;
          padding: 0.75rem;
          justify-content: center;
        }
        .touch-btn {
          flex: 1;
          max-width: 100px;
          padding: 0.75rem;
          background: transparent;
          border: 1px solid var(--dim);
          color: var(--phosphor);
          font-family: inherit;
          font-size: 1rem;
          cursor: pointer;
          border-radius: 4px;
          transition: background 0.1s;
          touch-action: none;
        }
        .touch-btn:active {
          background: color-mix(in srgb, var(--phosphor) 15%, transparent);
        }
        .fire-btn {
          flex: 2;
          max-width: 200px;
          color: var(--amber);
          border-color: color-mix(in srgb, var(--amber) 40%, transparent);
        }
        @media (pointer: coarse) {
          .touch-controls { display: flex; }
        }
        @media (max-width: 600px) {
          .splash-logo { font-size: 5px; }
          .status-text { font-size: 1.8rem; }
        }
      `}</style>
    </div>
  );
}
