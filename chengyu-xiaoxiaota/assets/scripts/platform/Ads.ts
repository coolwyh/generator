/**
 * 激励视频适配口。
 * 微信 / 抖音在正式包里替换实现；编辑器和 Web 预览用倒计时模拟。
 */
export type RewardKind = 'revive' | 'doubleScore' | 'item' | 'daily';

export interface AdBridge {
  showRewarded(kind: RewardKind): Promise<boolean>;
}

export class MockAdBridge implements AdBridge {
  async showRewarded(_kind: RewardKind): Promise<boolean> {
    return true;
  }
}
