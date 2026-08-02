# 原创声明 / Original Work Statement

## 中文

《末班地铁:异常处置队》是一款**原创游戏作品**。本游戏的世界观、故事、角色形象、
叙事文本、程序化美术与音效均为原创，与任何第三方作品无关联，也未获得或使用任何第三方的授权资源。

**本仓库不包含任何第三方作品的美术、音频或角色形象资源；代码基础继承自一个 MIT 许可的开源克隆骨架
（详见 [LICENSE](LICENSE)），其版权与许可声明予以保留，在此基础上重写的全部内容为本项目新增的原创作品。**

- 所有图形都是运行时用 Canvas 2D API 现场绘制的（见 `js/art.js`）
- 所有音效都是运行时用 WebAudio API 现场合成的（见 `js/util.js`）
- 世界观中的临海市、轨道异常处置局、夜班处置员、末班幽灵列车等设定均为原创

游戏所采用的**通用技术机制**（俯视角站点生成、随机房间布局、四向射击、Roguelite 构筑循环等）
属于玩法品类层面的公开知识，参考的是公开技术资料：
[Boris the Brave 对俯视角地牢生成算法的逆向分析](https://www.boristhebrave.com/2020/09/12/dungeon-generation-in-binding-of-isaac/)
等。这些是机制实现层面的参考，不涉及任何具体作品的素材。

**透明性说明**：
- 本项目早期（case6 阶段）的部分角色与 Boss 程序化绘图在轮廓上与同类作品近似，
  目前正在分批去近似化重构（主角与终点守卫者外观工单进行中），所有玩家可见资产的目标是
  完全独立的工业化机械 / 异常实体造型（详见 [README.md](README.md) 美术风格章节）。
- 仓库内的 [REPORT.md](REPORT.md) 是 case6 时期的开发档案，其中 §2"按原作机制 1:1 实现"
  等措辞是当时早期定位的描述，**不代表当前项目立场**；项目当前的原创性声明以本文件为准。

本项目代码以 [MIT](LICENSE) 许可开放。

## English

*Last Metro: Anomaly Handling Squad* is an **original game**. Its worldbuilding,
story, characters, narrative, procedurally-generated art and audio are all original
creations. It is not affiliated with any third-party work, and no third-party
assets are used.

**No art, audio, or character assets from any third-party work are included in
this repository.** The code base inherits from an MIT-licensed open-source clone
skeleton (see [LICENSE](LICENSE)); the upstream copyright and permission notice
are retained, and everything rewritten on top of it is original work added by
this project. All graphics are drawn procedurally at runtime with the Canvas 2D
API (`js/art.js`); all sound effects are synthesized at runtime with the
WebAudio API (`js/util.js`). The setting — Linhai City, the Rail Anomaly Disposal
Bureau, the night-shift disposal officers, the ghostly last train — is original.

The **generic technical mechanics** (top-down station generation, randomized room
layout, four-direction shooting, roguelite build loops) are common knowledge at the
genre level, implemented with reference to public technical resources such as
Boris the Brave's
[reverse-engineering of a top-down dungeon generation algorithm](https://www.boristhebrave.com/2020/09/12/dungeon-generation-in-binding-of-isaac/).
These are mechanical references only and do not involve any assets from any
specific work.

**Transparency note**:
- Some character and boss procedural drawings from the project's early (case6) phase
  are silhouette-adjacent to similar works in the genre; they are being iteratively
  redesigned toward fully independent industrial / anomaly-entity visuals (player and
  final-boss visual rework in progress). See the Art Style section of [README.md](README.md).
- [REPORT.md](REPORT.md) is a development archive from the case6 phase; the §2 phrasing
  "1:1 reimplementation of the original" reflects that early positioning and **does not
  represent the current project stance**. This file is the authoritative originality
  statement.

The code in this repository is released under the [MIT](LICENSE) license.
