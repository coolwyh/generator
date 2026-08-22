import { _decorator, Component } from 'cc';
import { flattenBank, buildLevel } from '../core/LevelFactory';
import { GameModel } from '../core/GameModel';
import { loadSave, writeSave } from '../core/Save';
import type { IdiomBank } from '../core/LevelFactory';

const { ccclass } = _decorator;

/**
 * Cocos 场景根节点。编辑器里把词库 JSON 拖到本组件后，
 * 用 GameModel 驱动卡片节点、槽位和弹层。Web 预览里是同一套规则。
 */
@ccclass('GameRoot')
export class GameRoot extends Component {
  start() {
    const save = loadSave();
    writeSave(save);
  }

  createModel(bank: IdiomBank, levelId: number): GameModel {
    flattenBank(bank);
    return new GameModel(buildLevel(levelId, bank));
  }
}
