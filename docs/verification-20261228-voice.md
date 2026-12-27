# 语音陪练与错词串题验收 · 2026 年 12 月 28 日

[使用手册](GUIDE.md) · [离线单文件](../preview.html) · [上一版验收](verification-20261227-vocabulary.md) · [本次需求](https://github.com/Ainnnnnn-ain/Ain-IELTS/commit/958ba3c2956e63ec9fd36ef7f651ad9b8eaa88f3)

**3,080 词保持原样。101 项单测和 14 个 Chromium 脚本通过。** 构建包含 38 项缓存资源，版本 `63491d87b55623be7b7a`。沿用 v3 学习备份。未接入用户统计或新增联网依赖，应用和单文件不包含面试材料。

## 从一次答错开始

1. 首页选「开始背词」，翻开词卡，选「不认识」。回首页进[今日错词练习](voice/word-entry.jpg)。上方两个按钮按今天全部错词自动分组。下方的勾选只影响拼写、听写和看懂。
2. 点[短阅读](voice/word-reading.jpg)，先读再核对。词卡与文章的高亮词可交叉检查，展开左侧能看到原句和编号。本机准备了六篇原创主题短文和按词卡生成的混合片段题。混合组使用编辑选段、填空和定位等练习。导入词缺例句时会保留原注释。今天没有错词时，可在「AI 陪练 → 智能出题」试用示例组。
3. 选「口语串题」，点[练这一题](voice/word-session.jpg)，直接打开对应 Part。可先做准备倒计时，开始作答时另点录音。录音可[暂停与继续](voice/speech-part2-paused.png)。重录收到新文字后才覆盖旧文字，支持还原。切换 Part 保留本次页面内未提交完的回答。离开页面后不会从本地存储恢复口语稿。
4. 点「结束并复盘」，先看用了哪些提示词，再看[原句与建议](voice/line-review.jpg)。有模型修订、本地规则和补充例子的延展练习三种标记。核对只按原词匹配，未命中不等同于用错。可再答原题，不改背词进度。

## 测到了什么

| 检查 | 实测结果 |
| --- | --- |
| 词条和内容 | [逐词断言](../tests/voiceLanguage.test.mjs)遍历全部词条，检查例句与来源。按每组 8 个词覆盖 385 组，阅读和串题各跑一遍。单词独立出题时，至少一条口语参考回答出现原词。保留 13 个错义反例和多段同时命中用例。 |
| 语音状态 | [识别事件测试](../tests/speech.py)涵盖标准和带前缀的接口、英文、暂停、重录、撤回、晚到结果、隐私、失联及文本回退。一次延迟触发跨过准备和作答时限，仍能停录并等待人工核对。 |
| 直接入口 | [浏览器实测](../tests/wordLab.py)分别跑本地网站和断网单文件。从首个错词、跨日隔离、9 词分两组，到 Part 2 切换后草稿保留、追问、逐句复盘、原题再答。离线单文件无 HTTP 请求。 |
| 模型契约 | 在浏览器拦截 OpenAI 和 DeepSeek 两组请求，核验模型和地址。出题的学习数据仅含本组英文词。返回缺词、HTML 或回显合成密钥时回退。另用[兼容接口测试](../tests/coachRag.py)核查四维出处、引用错位、伪造分数、假称听到发音、取消和网络不可用。 |
| 进度和离线 | [同源升级](../tests/upgrade.py)逐个装入 df9490a、c8bfad7、4fe7434 和 20c8698，更新后停止服务再重开。复习日、历史、续学位置、已存在的闯关现场和离线资源通过相应断言。单文件换位置或换设备仍请先导出备份。 |
| 界面与回归 | [颜色与宽度](../tests/palette.py)在 320、390、1440 像素抽查，浅色最小对比度 5.392∶1，深色 4.717∶1，未发现横向溢出。另复跑卡片、拼写、周报、错词回测、日程、提醒、写作、换机与语料检索。 |

**验证边界**　识别状态由脚本注入，模型由浏览器拦截并返回固定样本，没有启用实体麦克风、真实密钥或外部推理。根据 [Web Speech 接口说明](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition)，浏览器支持和联网要求因实现而异。应用不保存录音。按 [IELTS 口语标准](https://ielts.org/cdn/ielts-guides/ielts-speaking-band-descriptors.pdf)组织练习建议，文字稿无法测量发音、真实语速与停顿。手机截图为模拟视口。

## 产品决策资料

[案例台账](strategy/BAD_CASES.md) · [两组模拟](strategy/AB_TEST_REPORT.md) · [14 道面试追问](strategy/INTERVIEW_PREP.md) · [真人体验](strategy/HUMAN_TODO.md) · [四份文档下载包](feedback.zip)

仓库的需求目录保持只读。下载包按 `feedback/` 目录组织四份 Markdown，仓库中可直接浏览的版本放在 `docs/strategy/`。离线实验有[单独的运行说明](../experiments/README.md)，原始状态为合成数据。两组结果都不能推出真实留存或提分。

## 复跑

在完整 Git 历史下用 Node.js 18 及以上版本构建。浏览器脚本使用 Python Playwright 与 Chromium。以下命令在仓库根目录运行。

```sh
npm run build
node offline.mjs
npm test
node experiments/run.mjs --check
python3 tests/upgrade.py
python3 tests/offlineVocabulary.py
python3 tests/reminders.py
npm start
```

开发服务器保持运行，另开终端执行其余 11 个脚本。

```sh
for name in browser calendarFlow coachRag context continuity fullflow journey mistakes palette speech wordLab
do
  python3 "tests/$name.py" http://127.0.0.1:4173/ || exit 1
done
```

单文件 SHA-256 为 `eb7eae424bf9cd3962986c96bf69303750f588b70ce7bb954ec112bac2819e50`。
