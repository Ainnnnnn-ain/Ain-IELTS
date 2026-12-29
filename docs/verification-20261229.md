# 词卡续学、同义词练习与离线升级验收

[使用手册](GUIDE.md) · [单文件版](../preview.html) · [开发指南](DEVELOPMENT.md) · [前版验收](verification-20261228-voice.md)

以 `f133521` 为基线，在隔离的 Chromium 环境使用合成学习记录。以下截图均来自断网打开的单文件版。

| 场景 | 复现与结果 |
| --- | --- |
| [390 像素，切换续学进度](screens/study-resume.jpg) | 第一张选「认识」，暂停经典词卡，开始速刷后再暂停。首页主按钮续刷，点「继续经典词卡」能回到第 2 张 habitat。计时结束后经典词卡仍可继续。 |
| [320 像素，交通旅行场景](screens/study-gap.jpg) | 在「同义词」选择交通旅行，进入写作练习。题干给出 easy to reach，例句保留空格。选 accessible 后显示完整例句。在模拟存储空间不足时提示本题未保存。 |
| [1440 像素，背词键盘操作](screens/study-desktop.jpg) | 鼠标依次点英音、美音和慢速，按空格翻面。默认空格、A、D 和数字 1、2、3 可评分。自定义 J、K、L 后刷新，仍可按新键复习。 |
| 旧档升级 | 分别在启动和导入时读入含 fiber 的旧记录。经典词卡恢复到 fibre，挑战保留上一题的错词和当前输入。取消导入不写入，确认后可撤销。损坏的关卡编号、重复原始 ID 和非法位置仍拒绝导入。 |
| 双口音与缓存 | 关闭系统朗读，在网站和断网文件中各播放 photosynthesis、garment、botany、empathy、consensus 的英美音。两份音频索引均覆盖 3,080 个现用词、5 个旧词和 80 条例句。PWA 从四个历史构建升级后检查离线重载与进度。 |

## 验证结果

- 111 项 Node 测试、16 个浏览器脚本通过。缓存版本 `b6ae238244966f6a070f`，共 40 个资源。单文件版 SHA-256 为 `21eebd0a417eda0e0b5f1e9ebc2032265cb3d4beeca09b8c59384ca8aac576b1`。
- 22 个场景合计 53 道写作题。43 道对应内置词卡，10 道仅作拓展练习。逐题检查选项、语境、判分和存档，阅读及配对另查错答和反馈。
- 明暗两种主题在 320、390、1440 像素宽度下均无横向越界。受检文字的最低对比度分别为 5.392∶1 和 5.463∶1。
- [离线实验](strategy/AB_TEST_REPORT.md)复跑与 8 份 CSV 一致。模拟数据只能反映设定条件下的结果。
- 未做手机真机录音、听感评测、付费接口调用或线上部署。离线文件和网站各自保存进度，跨来源切换请先导出备份。

## 复现

使用 Node.js 22、Python 3、Playwright 和 Chromium。在仓库根目录运行以下命令。历史升级测试需要本地完整 Git 历史。

```sh
npm run build
node offline.mjs
npm test
node experiments/run.mjs --check
npm start
```

在另一终端从仓库根目录运行浏览器检查。

```sh
for test in browser calendarFlow coachRag context continuity fullflow journey legacyUpgrade mistakes palette speech synonymHub wordLab
do
  python3 "tests/$test.py" http://127.0.0.1:4173/ || exit 1
done
for test in offlineVocabulary reminders upgrade
do
  python3 "tests/$test.py" || exit 1
done
```
