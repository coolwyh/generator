import { _decorator, Component, JsonAsset, Node, Prefab, Vec3, instantiate, resources } from 'cc';
import { DEFAULT_TILE_SIZE } from '../core/GameConfig';
import { AnimalType, GravityDir, LevelData } from '../core/GameTypes';
import { AnimalController } from '../animal/AnimalController';
import { HomeController } from '../home/HomeController';
import { GravityController } from '../core/GravityController';

const { ccclass, property } = _decorator;

@ccclass('LevelManager')
export class LevelManager extends Component {
    @property(Node)
    playfield: Node | null = null;

    @property(GravityController)
    gravity: GravityController | null = null;

    @property([Prefab])
    animalPrefabs: Prefab[] = [];

    @property([Prefab])
    homePrefabs: Prefab[] = [];

    @property([Prefab])
    tilePrefabs: Prefab[] = [];

    current: LevelData | null = null;
    remaining = 0;

    async loadLevel(id: number): Promise<LevelData> {
        const path = `levels/level-${String(id).padStart(3, '0')}`;
        const json = await new Promise<JsonAsset>((resolve, reject) => {
            resources.load(path, JsonAsset, (err, asset) => {
                if (err || !asset) {
                    reject(err ?? new Error(`missing ${path}`));
                    return;
                }
                resolve(asset);
            });
        });
        const data = json.json as LevelData;
        this.build(data);
        return data;
    }

    build(data: LevelData) {
        if (!this.playfield) {
            throw new Error('playfield missing');
        }
        this.playfield.removeAllChildren();
        this.current = data;
        this.remaining = data.animals.length;
        const tile = data.tileSize || DEFAULT_TILE_SIZE;
        const originX = -((data.cols - 1) * tile) / 2;
        const originY = -((data.rows - 1) * tile) / 2;

        const toWorld = (gx: number, gy: number) => new Vec3(originX + gx * tile, originY + gy * tile, 0);

        for (const t of data.tiles) {
            const node = this.spawnByType(this.tilePrefabs, t.type);
            if (!node) continue;
            node.setPosition(toWorld(t.x, t.y));
            node.parent = this.playfield;
            if (t.w || t.h) {
                node.setScale(t.w ?? 1, t.h ?? 1, 1);
            }
        }

        data.homes.forEach((h, i) => {
            const node = this.spawnByType(this.homePrefabs, h.type);
            if (!node) return;
            node.name = `home-${h.type}-${i}`;
            node.setPosition(toWorld(h.x, h.y));
            node.parent = this.playfield;
            const home = node.getComponent(HomeController);
            if (home) {
                home.homeType = h.type;
                node.on('home-success', this.onHomeSuccess, this);
            }
        });

        data.animals.forEach((a, i) => {
            const node = this.spawnByType(this.animalPrefabs, a.type);
            if (!node) return;
            node.name = `${a.type}-${i}`;
            node.setPosition(toWorld(a.x, a.y));
            node.parent = this.playfield;
            const animal = node.getComponent(AnimalController);
            if (animal) {
                animal.animalType = a.type;
                animal.applyFeel();
                animal.spawnPos.set(node.position);
            }
        });

        this.gravity?.setDir(GravityDir.Down, true);
        this.node.emit('level-ready', data);
    }

    private spawnByType(prefabs: Prefab[], key: string): Node | null {
        const prefab = prefabs.find((p) => p?.name?.includes(key));
        if (!prefab) {
            console.warn('missing prefab', key);
            return null;
        }
        return instantiate(prefab);
    }

    private onHomeSuccess() {
        this.remaining -= 1;
        if (this.remaining <= 0) {
            this.node.emit('level-cleared', this.current?.id);
        }
    }
}
