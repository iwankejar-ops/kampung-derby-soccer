// Kampung Derby Soccer — shared constants.
// A 5v5 village-derby arcade game: Singo Merah (red, defends the left goal)
// against Garuda Biru (blue, defends the right goal). All sizes are logical
// pitch units; the renderer scales them onto the canvas.

export const STEP = 1 / 60;
export const MATCH_SECONDS = 120;

export const FIELD = {
  x: 110,
  y: 150,
  w: 1060,
  h: 470,
  goalDepth: 26,
  goalWidth: 150,
};

export const PLAYER_R = 14;
export const BALL_R = 8;

export const SPEEDS = {
  player: 235,
  sprint: 320,
  ai: 205,
  aiForward: 218,
  keeper: 245,
  shoot: 620,
  shootAi: 560,
  pass: 430,
};

export const TEAMS = {
  red: {
    name: 'SINGO MERAH',
    short: 'SINGO',
    shirt: '#d92626',
    trim: '#ffffff',
    skin: '#8d5524',
    attacksRight: true,
  },
  blue: {
    name: 'GARUDA BIRU',
    short: 'GARUDA',
    shirt: '#2456d8',
    trim: '#ffffff',
    skin: '#c68642',
    attacksRight: false,
  },
};

export const BEST_KEY = 'kampung-derby-soccer-best';

export const COLORS = {
  skyTop: '#2b3a67',
  skyMid: '#e07b39',
  skyLow: '#f2c14e',
  mountain: '#3d4a6b',
  mountainFar: '#55648a',
  grassA: '#3f9e4d',
  grassB: '#379147',
  line: 'rgba(255,255,255,0.92)',
  fence: '#8a6b46',
  crowd: ['#e74c3c', '#f1c40f', '#3498db', '#ecf0f1', '#9b59b6', '#1abc9c', '#e67e22'],
  board: '#101820',
  boardText: '#ffffff',
  accent: '#ffd23e',
};
