/** 全局枚举与关卡数据结构。不要在业务脚本里散落字符串魔法值。 */

export enum AnimalType {
    Frog = 'frog',
    Chick = 'chick',
    Fox = 'fox',
    Lion = 'lion',
    Dolphin = 'dolphin',
}

export enum GravityDir {
    Up = 'up',
    Down = 'down',
    Left = 'left',
    Right = 'right',
}

export enum TileType {
    Wall = 'wall',
    Snow = 'snow',
    RampNE = 'ramp-ne',
    RampNW = 'ramp-nw',
    RampSE = 'ramp-se',
    RampSW = 'ramp-sw',
}

export enum ObstacleType {
    Portal = 'portal',
    OneWay = 'oneway',
    GravityField = 'gravity-field',
    Spring = 'spring',
}

export interface AnimalSpawnData {
    type: AnimalType;
    x: number;
    y: number;
}

export interface HomeSpawnData {
    type: AnimalType;
    x: number;
    y: number;
}

export interface TileData {
    type: TileType;
    x: number;
    y: number;
    w?: number;
    h?: number;
}

export interface PortalData {
    type: ObstacleType.Portal;
    ax: number;
    ay: number;
    bx: number;
    by: number;
}

export interface OneWayData {
    type: ObstacleType.OneWay;
    x: number;
    y: number;
    dir: GravityDir;
}

export interface GravityFieldData {
    type: ObstacleType.GravityField;
    x: number;
    y: number;
    w: number;
    h: number;
    dir: GravityDir;
}

export interface SpringData {
    type: ObstacleType.Spring;
    x: number;
    y: number;
    dir: GravityDir;
    impulse: number;
}

export type ObstacleData = PortalData | OneWayData | GravityFieldData | SpringData;

export interface LevelData {
    id: number;
    name: string;
    chapter: number;
    /** 格子边长（像素），默认 40 */
    tileSize: number;
    cols: number;
    rows: number;
    animals: AnimalSpawnData[];
    homes: HomeSpawnData[];
    tiles: TileData[];
    obstacles?: ObstacleData[];
    /** 教学关可选提示，不在 UI 展示，仅供测试 */
    solutionHint?: GravityDir[];
}

export interface AnimalFeelConfig {
    type: AnimalType;
    displayName: string;
    /** Box2D 质量，决定谁推得动谁 */
    density: number;
    /** 重力缩放：越大滚得越快（用它实现“重的更快”） */
    gravityScale: number;
    linearDamping: number;
    angularDamping: number;
    friction: number;
    restitution: number;
    radius: number;
}
