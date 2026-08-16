import {
    _decorator,
    CircleCollider2D,
    Collider2D,
    Component,
    Contact2DType,
    ERigidBody2DType,
    IPhysics2DContact,
    RigidBody2D,
    Vec2,
    Vec3,
} from 'cc';
import { ANIMAL_FEEL, STUCK_MOVE_EPSILON, STUCK_NUDGE_IMPULSE, STUCK_SECONDS } from '../core/GameConfig';
import { AnimalType } from '../core/GameTypes';

const { ccclass, property } = _decorator;

export enum AnimalState {
    Idle = 'idle',
    Rolling = 'rolling',
    EnteringHome = 'entering',
    Rejected = 'rejected',
    Home = 'home',
}

@ccclass('AnimalController')
export class AnimalController extends Component {
    @property({ type: String })
    animalType: AnimalType = AnimalType.Frog;

    body: RigidBody2D | null = null;
    state: AnimalState = AnimalState.Idle;
    spawnPos = new Vec3();

    private _stuckTimer = 0;
    private _lastPos = new Vec3();

    onLoad() {
        this.body = this.getComponent(RigidBody2D);
        const collider = this.getComponent(CircleCollider2D);
        if (this.body) {
            this.body.type = ERigidBody2DType.Dynamic;
            this.body.awakeOnLoad = true;
            this.body.fixedRotation = false;
            this.body.enabledContactListener = true;
        }
        this.applyFeel();
        if (collider) {
            collider.on(Contact2DType.BEGIN_CONTACT, this.onBeginContact, this);
        }
        this.spawnPos.set(this.node.position);
        this._lastPos.set(this.node.position);
    }

    applyFeel() {
        const feel = ANIMAL_FEEL[this.animalType];
        if (!this.body) {
            this.body = this.getComponent(RigidBody2D);
        }
        const collider = this.getComponent(CircleCollider2D);
        if (this.body) {
            this.body.gravityScale = feel.gravityScale;
            this.body.linearDamping = feel.linearDamping;
            this.body.angularDamping = feel.angularDamping;
        }
        if (collider) {
            collider.density = feel.density;
            collider.friction = feel.friction;
            collider.restitution = feel.restitution;
            collider.radius = feel.radius;
        }
    }

    resetToSpawn() {
        this.state = AnimalState.Idle;
        this.node.setPosition(this.spawnPos);
        if (this.body) {
            this.body.linearVelocity = new Vec2(0, 0);
            this.body.angularVelocity = 0;
            this.body.wakeUp();
        }
        this._stuckTimer = 0;
        this.node.active = true;
    }

    markHome() {
        this.state = AnimalState.Home;
        if (this.body) {
            this.body.linearVelocity = new Vec2(0, 0);
            this.body.type = ERigidBody2DType.Static;
        }
        this.node.active = false;
    }

    update(dt: number) {
        if (this.state === AnimalState.Home || this.state === AnimalState.EnteringHome) {
            return;
        }
        const pos = this.node.position;
        const moved = Vec3.distance(pos, this._lastPos);
        if (moved < STUCK_MOVE_EPSILON) {
            this._stuckTimer += dt;
            if (this._stuckTimer >= STUCK_SECONDS) {
                this.nudge();
                this._stuckTimer = 0;
            }
        } else {
            this._stuckTimer = 0;
        }
        this._lastPos.set(pos);
    }

    private nudge() {
        if (!this.body) {
            return;
        }
        const jitter = new Vec2((Math.random() - 0.5) * STUCK_NUDGE_IMPULSE, (Math.random() - 0.5) * STUCK_NUDGE_IMPULSE);
        this.body.applyLinearImpulseToCenter(jitter, true);
    }

    private onBeginContact(_self: Collider2D, _other: Collider2D, _contact: IPhysics2DContact | null) {
        this.node.emit('animal-bump');
    }
}
