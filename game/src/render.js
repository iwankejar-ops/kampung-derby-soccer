// Kampung Derby Soccer — the painter. Everything is drawn in code on a
// 1280x720 canvas: a dusk village backdrop, a striped pitch, two goals,
// ten players with numbers, the ball, and the scoreboard. No images, no
// network, so the game plays offline from static files.

import { BALL_R, COLORS, FIELD, PLAYER_R, TEAMS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const W = 1280;
const H = 720;
const CY = FIELD.y + FIELD.h / 2;

// The crowd is seeded once per page load: same faces every frame, bobbing.
const crowdTop = [];
const crowdColors = COLORS.crowd;
for (let i = 0; i < 96; i += 1) {
  crowdTop.push({
    x: 96 + i * 11.4 + ((i * 37) % 7),
    y: 128 + ((i * 53) % 14),
    c: crowdColors[i % crowdColors.length],
    ph: (i * 0.7) % 6.28,
    r: 5 + ((i * 29) % 3),
  });
}
const confetti = [];
for (let i = 0; i < 46; i += 1) {
  confetti.push({
    x: 640 + ((i * 173) % 560) - 280,
    y: 180 + ((i * 97) % 160),
    c: crowdColors[i % crowdColors.length],
    s: 5 + ((i * 13) % 6),
    v: 60 + ((i * 41) % 90),
    ph: (i * 1.3) % 6.28,
  });
}

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function backdrop(t) {
    // Dusk sky.
    const sky = ctx.createLinearGradient(0, 0, 0, 200);
    sky.addColorStop(0, COLORS.skyTop);
    sky.addColorStop(0.55, COLORS.skyMid);
    sky.addColorStop(1, COLORS.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 200);
    // Low sun.
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.arc(1050, 128, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,217,122,0.25)';
    ctx.beginPath();
    ctx.arc(1050, 128, 44, 0, Math.PI * 2);
    ctx.fill();
    // Far mountains, then near ones.
    ctx.fillStyle = COLORS.mountainFar;
    ctx.beginPath();
    ctx.moveTo(0, 168);
    ctx.lineTo(180, 96);
    ctx.lineTo(330, 150);
    ctx.lineTo(520, 84);
    ctx.lineTo(700, 152);
    ctx.lineTo(880, 100);
    ctx.lineTo(1080, 158);
    ctx.lineTo(1280, 108);
    ctx.lineTo(1280, 200);
    ctx.lineTo(0, 200);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.mountain;
    ctx.beginPath();
    ctx.moveTo(0, 186);
    ctx.lineTo(140, 132);
    ctx.lineTo(300, 176);
    ctx.lineTo(470, 128);
    ctx.lineTo(660, 180);
    ctx.lineTo(840, 138);
    ctx.lineTo(1020, 182);
    ctx.lineTo(1200, 140);
    ctx.lineTo(1280, 172);
    ctx.lineTo(1280, 200);
    ctx.lineTo(0, 200);
    ctx.closePath();
    ctx.fill();
    // Little houses with lit windows along the ridge.
    const houses = [[90, 168], [300, 162], [560, 170], [760, 164], [1150, 166]];
    for (const [hx, hy] of houses) {
      ctx.fillStyle = '#f4e3c2';
      ctx.fillRect(hx, hy, 34, 22);
      ctx.fillStyle = '#a34d2d';
      ctx.beginPath();
      ctx.moveTo(hx - 4, hy);
      ctx.lineTo(hx + 17, hy - 14);
      ctx.lineTo(hx + 38, hy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe08a';
      ctx.fillRect(hx + 7, hy + 7, 7, 8);
      ctx.fillRect(hx + 21, hy + 7, 7, 8);
    }
    // Bamboo fence and the crowd behind the top touchline.
    ctx.fillStyle = COLORS.fence;
    ctx.fillRect(0, 196, W, 5);
    for (let x = 8; x < W; x += 46) ctx.fillRect(x, 188, 5, 13);
    for (const c of crowdTop) {
      const bob = Math.sin(t * 2.6 + c.ph) * 2;
      ctx.fillStyle = c.c;
      ctx.beginPath();
      ctx.arc(c.x, c.y + bob, c.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(c.x - c.r, c.y + c.r * 0.6 + bob, c.r * 2, 5);
    }
    // Bottom strip: foreground grass and advertising boards.
    ctx.fillStyle = '#2c7a37';
    ctx.fillRect(0, FIELD.y + FIELD.h + 8, W, H - FIELD.y - FIELD.h - 8);
    const boards = ['KAMPUNG DERBY', 'SINGO MERAH', 'GARUDA BIRU', 'MAKE.FUN', 'SEPAK BOLA KAMPUNG'];
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    boards.forEach((text, i) => {
      const bx = 90 + i * 232;
      ctx.fillStyle = i % 2 === 0 ? '#f4f1e6' : '#ffd23e';
      roundRect(ctx, bx, FIELD.y + FIELD.h + 20, 200, 34, 5);
      ctx.fill();
      ctx.fillStyle = '#18242e';
      ctx.fillText(text, bx + 100, FIELD.y + FIELD.h + 38);
    });
  }

  function pitch() {
    // Mowing stripes.
    for (let i = 0; i < 10; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? COLORS.grassA : COLORS.grassB;
      ctx.fillRect(FIELD.x + (i * FIELD.w) / 10, FIELD.y, FIELD.w / 10, FIELD.h);
    }
    // Faint worn patches near the goals and the centre spot, for the village feel.
    ctx.fillStyle = 'rgba(160,120,70,0.16)';
    ctx.beginPath();
    ctx.ellipse(FIELD.x + 90, CY, 56, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(FIELD.x + FIELD.w - 90, CY, 56, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(FIELD.x + FIELD.w / 2, CY, 66, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    // Lines.
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 3;
    ctx.strokeRect(FIELD.x, FIELD.y, FIELD.w, FIELD.h);
    ctx.beginPath();
    ctx.moveTo(FIELD.x + FIELD.w / 2, FIELD.y);
    ctx.lineTo(FIELD.x + FIELD.w / 2, FIELD.y + FIELD.h);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(FIELD.x + FIELD.w / 2, CY, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLORS.line;
    ctx.beginPath();
    ctx.arc(FIELD.x + FIELD.w / 2, CY, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes.
    ctx.strokeRect(FIELD.x, CY - 110, 120, 220);
    ctx.strokeRect(FIELD.x + FIELD.w - 120, CY - 110, 120, 220);
    ctx.strokeRect(FIELD.x, CY - 62, 52, 124);
    ctx.strokeRect(FIELD.x + FIELD.w - 52, CY - 62, 52, 124);
    // Corner arcs.
    for (const [cx, cy, a0] of [
      [FIELD.x, FIELD.y, 0],
      [FIELD.x + FIELD.w, FIELD.y, Math.PI / 2],
      [FIELD.x + FIELD.w, FIELD.y + FIELD.h, Math.PI],
      [FIELD.x, FIELD.y + FIELD.h, -Math.PI / 2],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 16, a0, a0 + Math.PI / 2);
      ctx.stroke();
    }
  }

  function goal(netLeft) {
    const gx = netLeft ? FIELD.x - FIELD.goalDepth : FIELD.x + FIELD.w;
    const gy = CY - FIELD.goalWidth / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(gx, gy, FIELD.goalDepth, FIELD.goalWidth);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 6; i += 1) {
      ctx.beginPath();
      ctx.moveTo(gx, gy + (i * FIELD.goalWidth) / 6);
      ctx.lineTo(gx + FIELD.goalDepth, gy + (i * FIELD.goalWidth) / 6);
      ctx.stroke();
    }
    for (let i = 1; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(gx + (i * FIELD.goalDepth) / 3, gy);
      ctx.lineTo(gx + (i * FIELD.goalDepth) / 3, gy + FIELD.goalWidth);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(netLeft ? FIELD.x : FIELD.x + FIELD.w, gy);
    ctx.lineTo(gx, gy);
    ctx.lineTo(gx, gy + FIELD.goalWidth);
    ctx.lineTo(netLeft ? FIELD.x : FIELD.x + FIELD.w, gy + FIELD.goalWidth);
    ctx.stroke();
    ctx.lineCap = 'butt';
  }

  function drawPlayer(p, t) {
    const team = TEAMS[p.team];
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + PLAYER_R * 0.85, PLAYER_R * 0.95, PLAYER_R * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    // Controlled ring + arrow.
    if (p.controlled) {
      const pulse = 1 + Math.sin(t * 5) * 0.08;
      ctx.strokeStyle = COLORS.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, (PLAYER_R + 6) * pulse, 0, Math.PI * 2);
      ctx.stroke();
      const ay = p.y - PLAYER_R - 16 + Math.sin(t * 5) * 3;
      ctx.fillStyle = COLORS.accent;
      ctx.beginPath();
      ctx.moveTo(p.x, ay + 10);
      ctx.lineTo(p.x - 7, ay - 2);
      ctx.lineTo(p.x + 7, ay - 2);
      ctx.closePath();
      ctx.fill();
    }
    // Body.
    ctx.fillStyle = p.role === 'GK' ? '#f5c518' : team.shirt;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Facing tick.
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(p.face) * (PLAYER_R - 2), p.y + Math.sin(p.face) * (PLAYER_R - 2));
    ctx.lineTo(p.x + Math.cos(p.face) * (PLAYER_R + 5), p.y + Math.sin(p.face) * (PLAYER_R + 5));
    ctx.stroke();
    // Number.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), p.x, p.y + 0.5);
    // Sprint puff.
    if (p.stamina < 96) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(p.x - 16, p.y + PLAYER_R + 2, 32 * (p.stamina / 100), 3);
    }
  }

  function drawBall(ball) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(ball.x, ball.y + BALL_R + 3, BALL_R, BALL_R * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#222222';
    ctx.beginPath();
    ctx.arc(ball.x - 2, ball.y - 1, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ball.x + 4, ball.y + 3, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  function scoreboard(state) {
    ctx.fillStyle = COLORS.board;
    ctx.fillRect(0, 0, W, 56);
    ctx.fillStyle = TEAMS.red.shirt;
    roundRect(ctx, 24, 10, 170, 36, 6);
    ctx.fill();
    ctx.fillStyle = TEAMS.blue.shirt;
    roundRect(ctx, W - 194, 10, 170, 36, 6);
    ctx.fill();
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('SINGO', 109, 29);
    ctx.fillText('GARUDA', W - 109, 29);
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(`${state.score.red} — ${state.score.blue}`, W / 2, 24);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = COLORS.accent;
    ctx.fillText(`DERBY KAMPUNG  •  5 v 5  •  ${fmtClock(state.clock)}`, W / 2, 46);
  }

  function overlay(title, lines, accent) {
    ctx.fillStyle = 'rgba(10,16,24,0.62)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = accent || '#ffffff';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText(title, W / 2, 250);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px system-ui, sans-serif';
    lines.forEach((line, i) => ctx.fillText(line, W / 2, 310 + i * 32));
  }

  function draw(state, screen, best) {
    const t = state.time;
    ctx.clearRect(0, 0, W, H);
    backdrop(t);
    pitch();
    goal(true);
    goal(false);
    for (const p of state.players) drawPlayer(p, t);
    drawBall(state.ball);
    // Goal confetti while the banner is up.
    if (state.phase === 'goal') {
      const k = 1 - state.goalTimer / 2.2;
      for (const c of confetti) {
        const y = c.y + k * c.v * 2.2 + Math.sin(t * 3 + c.ph) * 6;
        ctx.fillStyle = c.c;
        ctx.fillRect(c.x, y, c.s, c.s * 0.6);
      }
      ctx.textAlign = 'center';
      ctx.font = 'bold 64px system-ui, sans-serif';
      ctx.fillStyle = state.goalTeam === 'red' ? '#ff5a5a' : '#6ea8ff';
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 8;
      const scale = 1 + Math.max(0, 0.35 - k) * 0.6;
      ctx.save();
      ctx.translate(W / 2, 330);
      ctx.scale(scale, scale);
      ctx.strokeText(state.goalText, 0, 0);
      ctx.fillText(state.goalText, 0, 0);
      ctx.restore();
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${state.score.red} — ${state.score.blue}`, W / 2, 385);
    }
    scoreboard(state);
    if (screen === SCREEN_TITLE) {
      overlay('KAMPUNG DERBY SOCCER', [
        'Singo Merah vs Garuda Biru — 5 lawan 5 di lapangan kampung',
        'Gerak: WASD / panah atau klik mouse  •  Spasi: tendang  •  X: oper  •  Shift: lari  •  Tab: ganti pemain',
        'Dua menit, gol terbanyak menang. Tekan SPASI atau KLIK untuk kick-off!',
        best > 0 ? `Skor terbaikmu: ${best}` : 'Derby pertama malam ini — bikin gol sebanyak-banyaknya!',
      ], COLORS.accent);
    } else if (screen === SCREEN_PAUSED) {
      overlay('JEDA', ['Tekan P atau Spasi untuk lanjut main.'], '#ffffff');
    } else if (screen === SCREEN_OVER) {
      // The winner is set when the clock runs out; fall back to the score
      // so the panel still renders if it is ever drawn a beat early.
      const winner = state.winner || (state.score.red === state.score.blue ? 'draw' : state.score.red > state.score.blue ? 'red' : 'blue');
      const win = winner === 'draw'
        ? 'SERI!'
        : `${TEAMS[winner].name} MENANG!`;
      overlay(win, [
        `Skor akhir  ${state.score.red} — ${state.score.blue}`,
        winner === 'red' ? 'Singo Merah juara derby kampung malam ini!' : winner === 'blue' ? 'Garuda Biru membungkam kandang Singo!' : 'Tidak ada yang kalah — derby berakhir imbang.',
        'Tekan SPASI untuk main lagi.',
      ], winner === 'red' ? '#ff5a5a' : winner === 'blue' ? '#6ea8ff' : COLORS.accent);
    }
  }

  return { draw };
}
