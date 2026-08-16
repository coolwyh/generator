import { Vec2 } from 'cc';
import { AnimalFeelConfig, AnimalType, GravityDir } from './GameTypes';

/** 设计分辨率与物理常数。改手感只改这里。 */
export const DESIGN_WIDTH = 750;
export const DESIGN_HEIGHT = 1334;

/** Box2D 像素/米，Cocos 3.8 固定 32 */
export const PTM = 32;

/** 世界重力大小（米/秒²）。默认引擎是 10，这里略加强，手感更干脆 */
export const GRAVITY_MPS2 = 18;

export const GRAVITY_VEC: Record<GravityDir, Vec2> = {
    [GravityDir.Up]: new Vec2(0, GRAVITY_MPS2 * PTM),
    [GravityDir.Down]: new Vec2(0, -GRAVITY_MPS2 * PTM),
    [GravityDir.Left]: new Vec2(-GRAVITY_MPS2 * PTM, 0),
    [GravityDir.Right]: new Vec2(GRAVITY_MPS2 * PTM, 0),
};

export const DEFAULT_TILE_SIZE = 40;
export const PLAYFIELD_COLS = 16;
export const PLAYFIELD_ROWS = 22;

/** 2 秒几乎无位移则施加松动力 */
export const STUCK_SECONDS = 2;
export const STUCK_MOVE_EPSILON = 2;
export const STUCK_NUDGE_IMPULSE = 4;

export const ANIMAL_FEEL: Record<AnimalType, AnimalFeelConfig> = {
    [AnimalType.Frog]: {
        type: AnimalType.Frog,
        displayName: '小青蛙',
        density: 0.35,
        gravityScale: 0.42,
        linearDamping: 1.6,
        angularDamping: 0.8,
        friction: 0.18,
        restitution: 0.38,
        radius: 18,
    },
    [AnimalType.Chick]: {
        type: AnimalType.Chick,
        displayName: '小鸡',
        density: 0.55,
        gravityScale: 0.62,
        linearDamping: 1.25,
        angularDamping: 0.7,
        friction: 0.22,
        restitution: 0.3,
        radius: 18,
    },
    [AnimalType.Fox]: {
        type: AnimalType.Fox,
        displayName: '小狐狸',
        density: 1.0,
        gravityScale: 1.0,
        linearDamping: 0.75,
        angularDamping: 0.55,
        friction: 0.32,
        restitution: 0.2,
        radius: 20,
    },
    [AnimalType.Lion]: {
        type: AnimalType.Lion,
        displayName: '小狮子',
        density: 2.1,
        gravityScale: 1.38,
        linearDamping: 0.4,
        angularDamping: 0.45,
        friction: 0.4,
        restitution: 0.14,
        radius: 22,
    },
    [AnimalType.Dolphin]: {
        type: AnimalType.Dolphin,
        displayName: '小海豚',
        density: 3.6,
        gravityScale: 1.72,
        linearDamping: 0.22,
        angularDamping: 0.35,
        friction: 0.46,
        restitution: 0.08,
        radius: 22,
    },
};

export const WALL_FRICTION = 0.4;
export const WALL_RESTITUTION = 0.22;
export const SNOW_FRICTION = 0.02;
export const SNOW_RESTITUTION = 0.0;
export const RAMP_FRICTION = 0.12;
export const RAMP_RESTITUTION = 0.05;

export const HOME_TRIGGER_RADIUS = 28;
export const WRONG_HOME_KNOCKBACK = 6;
export const MAX_ANIMALS = 5;
export const TOTAL_LEVELS_V1 = 100;
export const UNLOCK_CUSTOM_LEVEL = 100;

export const SAVE_KEY = 'gulu-home-save-v1';
