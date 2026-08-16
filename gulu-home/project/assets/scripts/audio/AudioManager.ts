import { _decorator, AudioClip, AudioSource, Component } from 'cc';

const { ccclass, property } = _decorator;

@ccclass('AudioManager')
export class AudioManager extends Component {
    @property(AudioSource)
    source: AudioSource | null = null;

    @property(AudioClip)
    gravitySwitch: AudioClip | null = null;

    @property(AudioClip)
    bump: AudioClip | null = null;

    @property(AudioClip)
    success: AudioClip | null = null;

    @property(AudioClip)
    fail: AudioClip | null = null;

    @property(AudioClip)
    win: AudioClip | null = null;

    play(clip: AudioClip | null) {
        if (!clip || !this.source) return;
        this.source.playOneShot(clip, 1);
    }
}
