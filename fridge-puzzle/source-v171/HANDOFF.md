# 冰箱塞不下了 V1.7.1 · 换电脑接续

## 当前可运行版本

- 仓库：https://github.com/lannifu666-hash/NieNie
- 分支：main
- 在线游戏：https://lannifu666-hash.github.io/NieNie/fridge-puzzle/mobile170.html?v=171-1cc9c1c
- 正式发布文件：`fridge-puzzle/mobile170.html`。
- 完整开发目录：`fridge-puzzle/source-v171/`，本目录的 `mobile170.html` 与发布文件相同，可直接打开。
- 用户要求保留前10关、紫色冰箱、既有食材、UI、音乐、存档和拖动操作；第11～100关按9个主题章节渐进调整。

## 已完成的内容

- 100关；第11～100关均有独立数据、主解和第二套空间位置不同的合法解。
- 容器只出现在第21、25、30、51、56、60、62、70、77、82、96、100关，避免连续装篮。
- 冷冻区覆盖21类食品，新增6种独立SVG：速冻豌豆袋、冷冻莓果盒、冰淇淋夹心砖、鲜肉馄饨袋、整条鲭鱼包装、带盖制冰格。
- 相邻组合、分隔摆放、右侧取用通道是实际通关规则；第44、68、73、87、91、99关有验证过的完整双区互换解。
- 第16关开始两层吐司叠放教学，再逐步组合；删除原来固定第一格/固定行式评分要求。
- 第100关独立最终结算，显示总星星和完成章节数量。

第60关开局已有一个青椒，是当前关卡数据中的初始食品，用于先挪动小件再放大件。开局0次摆放而进度1/22属于当前设计，玩家可以拖动或装筐；用户已询问过原因，尚未要求删除。

## 构建入口与真实数据

`backup/mobile160.html` 是此前已存在的60关基础源文件，也是构建输入；保留它是为了可重建，不是本次重新创建备份。

- `data/new-levels.json`、`new-solutions.json`：原61～100关基础数据。
- `tools/rebalance.cjs`：第11～100关难度与玩法生成入口。
- `tools/challenge-briefs.cjs`：逐关挑战说明。
- `data/curve-levels/011.json`～`100.json`：本轮实际使用的关卡数据。
- `data/curve-solutions/`：主解；`reports/curve-alternatives.json`：第二套解。
- `tools/goals.js`：附加规则的实际通关判断。
- `tools/foods.cjs`：新增原创SVG素材；既有60关素材仍由基础源文件提供。
- `tools/build.cjs`：把原版本、素材、后40关与难度覆盖数据组装为独立HTML。

注意：直接改 `data/curve-levels/*.json` 后再运行 `rebalance.cjs` 会被重生成。永久设计修改请更新生成入口，并同时验证主解、第二套解及评分。构建器读取的是聚合文件 `data/curve-levels.json` 和 `data/curve-solutions.json`。

在本目录运行（本次验证环境为Windows、Node.js 24、Chrome 159）：

```powershell
node tools/foods.cjs
node tools/rebalance.cjs
node tools/build.cjs
node tools/validate.cjs
node tools/goal-tests.cjs
node tools/curve-check.cjs
node tools/browser-curve.mjs
```

测试脚本使用本机Chrome默认路径，其他系统请调整脚本中的可执行文件路径。无需安装第三方Node依赖。

修改通过验证后，把本目录的 `mobile170.html` 同步到上一层正式发布文件，再提交并推送main。不要只修改发布文件而遗漏可重建源码。

## 已完成测试与边界

- 100关主解、逐件碰撞回放、90关第二套解、四方向占格验证通过。
- 全部食品已放入但相邻/分隔/通道规则不满足时禁止通关，通过正反例验证。
- Chrome中100关实际放置函数回放、10组操作/存档测试、12种视口检查通过，0脚本异常。
- 原前10关数据、已有SVG和嵌入音乐对比保持一致。
- 双区互换、叠放撤销/重置、容器数量与撤销、旧布局失效后的记录保留均已测试。
- 浏览器测试使用独立临时配置和本机测试地址，不接触用户真实浏览器存档。

没有Android、iPhone、Safari或微信真机验证。真人连续90关的难度感受仍需试玩微调。托盘横向手势用于翻页，拖动时先向上提起可避免误翻页。

## 存档与换电脑

继续使用 `fridgePuzzleProgress`、兼容旧 `fridgePuzzleTrial160`，保留最高星级、通关记录、奖励及解锁。关卡更新后，如果旧的进行中摆放不合法，仅重置该关摆放并提示，不删除已获得成绩。

游戏存档保存在每台电脑、每个浏览器的网站LocalStorage中，不在GitHub里。源码上传不会自动把玩家存档同步到另一台电脑；需要旧浏览器导出的实际记录才可迁移，不要擅自伪造星级或清空LocalStorage。

## 换电脑对Codex说明

请先读取本文件与难度调整报告，从当前V1.7.1继续迭代，不要回退到60关或旧100关，不要重新生成项目。用户要求后90关各章有新花样、难度循序渐进，冷冻区也必须有食品与空间规划变化。
