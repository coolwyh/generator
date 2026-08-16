import { _decorator, Component, Node, Vec3, RigidBody2D, Vec2 } from 'cc';
import { GravityController } from './GravityController';
import { AnimalController, AnimalState } from '../animal/AnimalController';
import { HomeController } from '../home/HomeController';

const { ccclass, property } = _decorator;

interface Snapshot {
    gravity: string;
    animals: { name: string; x: number; y: number; vx: number; vy: number; active: boolean; state: string }[];
    homes: { name: string; occupied: boolean }[];
}

@ccclass('UndoManager')
export class UndoManager extends Component {
    @property(GravityController)
    gravity: GravityController | null = null;

    @property(Node)
    playfield: Node | null = null;

    private _stack: Snapshot[] = [];

    push() {
        if (!this.playfield || !this.gravity) return;
        const animals: Snapshot['animals'] = [];
        const homes: Snapshot['homes'] = [];
        for (const child of this.playfield.children) {
            const animal = child.getComponent(AnimalController);
            if (animal) {
                const v = animal.body?.linearVelocity ?? new Vec2();
                animals.push({
                    name: child.name,
                    x: child.position.x,
                    y: child.position.y,
                    vx: v.x,
                    vy: v.y,
                    active: child.active,
                    state: animal.state,
                });
            }
            const home = child.getComponent(HomeController);
            if (home) {
                homes.push({ name: child.name, occupied: home.occupied });
            }
        }
        this._stack.push({ gravity: this.gravity.dir, animals, homes });
        if (this._stack.length > 30) this._stack.shift();
    }

    undo() {
        const snap = this._stack.pop();
        if (!snap || !this.playfield || !this.gravity) return;
        this.gravity.setDir(snap.gravity as any, true);
        for (const a of snap.animals) {
            const node = this.playfield.getChildByName(a.name);
            const animal = node?.getComponent(AnimalController);
            if (!node || !animal) continue;
            node.active = a.active;
            node.setPosition(new Vec3(a.x, a.y, 0));
            animal.state = a.state as AnimalState;
            if (animal.body) {
                animal.body.linearVelocity = new Vec2(a.vx, a.vy);
            }
        }
        for (const h of snap.homes) {
            const node = this.playfield.getChildByName(h.name);
            const home = node?.getComponent(HomeController);
            if (home) home.occupied = h.occupied;
        }
    }
}
