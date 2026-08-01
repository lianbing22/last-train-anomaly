# 原创声明 / Original Work Statement

## 中文

《末班地铁:异常处置队》是一款**原创游戏作品**。本游戏的世界观、故事、角色形象、
叙事文本、程序化美术与音效均为原创，与任何第三方作品无关联，也未获得或使用任何第三方的授权资源。

**本仓库不包含任何第三方作品的美术、音频、代码或角色形象资源。**

- 所有图形都是运行时用 Canvas 2D API 现场绘制的（见 `js/art.js`）
- 所有音效都是运行时用 WebAudio API 现场合成的（见 `js/util.js`）
- 世界观中的临海市、轨道异常处置局、夜班处置员、末班幽灵列车等设定均为原创

游戏所采用的**通用技术机制**（俯视角地牢生成、随机房间布局、四向射击、肉鸽构筑循环等）
属于玩法品类层面的公开知识，参考的是公开技术资料：
[Boris the Brave 对俯视角地牢生成算法的逆向分析](https://www.boristhebrave.com/2020/09/12/dungeon-generation-in-binding-of-isaac/)
等。这些是机制实现层面的参考，不涉及任何具体作品的素材。

本项目代码以 [MIT](LICENSE) 许可开放。

## English

*Last Metro: Anomaly Handling Squad* is an **original game**. Its worldbuilding,
story, characters, narrative, procedurally-generated art and audio are all original
creations. It is not affiliated with any third-party work, and no third-party
assets are used.

**No art, audio, code, or character assets from any third-party work are included
in this repository.** All graphics are drawn procedurally at runtime with the
Canvas 2D API (`js/art.js`); all sound effects are synthesized at runtime with the
WebAudio API (`js/util.js`). The setting — Linhai City, the Rail Anomaly Disposal
Bureau, the night-shift disposal officers, the ghostly last train — is original.

The **generic technical mechanics** (top-down dungeon generation, randomized room
layout, four-direction shooting, roguelike build loops) are common knowledge at the
genre level, implemented with reference to public technical resources such as
Boris the Brave's
[reverse-engineering of a top-down dungeon generation algorithm](https://www.boristhebrave.com/2020/09/12/dungeon-generation-in-binding-of-isaac/).
These are mechanical references only and do not involve any assets from any
specific work.

The code in this repository is released under the [MIT](LICENSE) license.
