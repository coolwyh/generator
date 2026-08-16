# 用 Cocos Creator 3.8.8 打开本目录

1. 安装 [Cocos Creator 3.8.8](https://www.cocos.com/creator-download)
2. Dashboard 选择 3.8.8 → 打开此 `project` 文件夹
3. 若提示不是完整工程：先新建空 2D 工程，再把本目录 `assets` `settings` `build-templates` 合并进去
4. 项目设置 → 功能裁剪 → 2D 物理选 **Box2D**
5. 按 `../docs/08-Cocos-MCP工作流.md` 搭建场景与预制体
6. 构建：WeChat Mini Game，竖屏

脚本、关卡 JSON、贴图、音效已经放在 `assets/` 下。场景和 prefab 需要在编辑器或 Cocos MCP 里创建（`.scene` / `.prefab` 二进制不宜手写）。
