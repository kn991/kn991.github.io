/* Tuning constants. Units are "design pixels" at a 420-wide reference column. */
var CFG = {
  REF_W: 420,                 // world logic is authored for this width, then scaled

  // player
  FLY_SPEED: 560,             // base launch speed
  FLY_SPEED_MAX: 980,
  GRAVITY: 620,               // parabola in free flight
  ORBIT_MIN: 42,
  ORBIT_MAX: 108,
  ORBIT_BASE_SPEED: 495,      // tangential speed while orbiting -> omega = v/r
  OMEGA_MIN: 2.4,
  OMEGA_MAX: 9.5,
  PLAYER_R: 9,
  GRAB_PAD: 6,                // extra grab tolerance around node capture radius
  RELEASE_LOCK: 0.06,         // can't instantly re-grab the node you just left
  MAX_FLIGHT: 3.2,            // safety: too long in the air = you missed everything

  // perfect-grab window: how centred the flight line must pass through a node
  PERFECT_BAND: 0.34,

  // world generation
  GAP_MIN: 118,
  GAP_MAX: 208,
  X_SPREAD: 0.78,             // horizontal spread as fraction of width
  NODE_R_MIN: 12,
  NODE_R_MAX: 22,
  CAPTURE_R: 96,              // capture radius around a node
  AHEAD: 2600,                // generate this far above camera
  BEHIND: 900,                // cull this far below camera

  // void (rising death floor)
  VOID_START_DELAY: 3.4,
  VOID_SPEED0: 62,
  VOID_ACCEL: 1.18,           // px/s added per second survived
  VOID_SPEED_MAX: 560,
  VOID_CATCHUP: 0.24,         // how aggressively void closes distance when player is far ahead
  VOID_MAX_GAP: 1500,

  // scoring
  SCORE_PER_NODE: 10,
  SCORE_PER_ORB: 5,
  COMBO_STEP: 6,              // every N grabs -> +1 multiplier
  COMBO_MAX_MULT: 8,
  PERFECT_BONUS: 15,
  PERFECT_VOID_PUSH: 46,   // px the void is pushed back per perfect grab

  // overdrive
  OD_MAX: 100,
  OD_PER_ORB: 7,
  OD_PER_PERFECT: 3.5,
  OD_DURATION: 6.0,
  OD_TIMESCALE: 0.58,

  // camera
  CAM_ANCHOR: 0.62,           // player sits at this fraction from top
  CAM_LAMBDA: 7.5,

  // difficulty ramp (0..1) reached at this many nodes
  DIFF_NODES: 140,
  // beyond DIFF_NODES the run keeps tightening via speed creep
  SPEED_CREEP: 0.42,
  SPEED_CREEP_NODES: 520,

  COIN_PER_ORB: 1,
  COIN_SCORE_DIV: 260         // score/this = bonus coins at run end
};
