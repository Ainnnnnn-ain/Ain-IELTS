# Ain IELTS 开发指南

[返回产品介绍](../README.md)



环境要求：Node.js 20+（零第三方 npm 运行时依赖）。在仓库根目录执行以下命令，启动后访问 http://127.0.0.1:4173/ 。

```bash
# 启动本地开发服务
npm start

# 运行全量单元测试（词库完整性、SM-2 排期、场景关卡、离线 RAG、存档迁移等）
npm test

# 构建生产目录 dist/ 并生成单文件离线版 preview.html
npm run build
node offline.mjs
```

---

## 目录说明

下列路径均相对仓库根目录。浏览器按相对路径加载模块，调整目录时需要同步检查 [构建清单](../build.mjs)、[离线打包](../offline.mjs)、[缓存清单](../sw.js) 和 [浏览器测试](../tests/browser.py)。

- `app.js` / `style.css` / `focus.css`：C 端主界面、词卡学习流与全局悬浮预览交互
- `zhenjing.js` / `zhenjing.css`：《雅思词汇真经》22 大场景映射、同义替换词群图谱与独立「同义词训练」模块
- `study.js` / `continuity.js` / `calendar.js` / `plan.js`：SM-2 间隔重复算法、逾期积压分摊、备考计划与无损备份恢复
- `stages.js` / `stageQuestions.js` / `journey.js`：4 阶 20 章 100 关闯关系统
- `coach.js` / `rag.js` / `wordLab.js` / `speakingFeedback.js`：离线语料检索与口语 / 写作 AI 陪练
- `words.js` / `materials/`：3,080 雅思核心词库与同义替换、搭配、评分标准语料（词源许可详见 [`docs/SOURCES.md`](SOURCES.md)）
- `feedback/`：历史迭代需求记录、策略实验归档与暂缓储备企划（含 `IELTS-City-3D-Deferred.md` 暂不启用归档）
