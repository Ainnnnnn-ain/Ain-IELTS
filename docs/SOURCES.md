# 词库与语音来源

Ain IELTS 收录 3,080 个不同的英文词条，分为 50 个主题、120 关。第一版的 80 张词卡保留在原有主题。第二版增加 3,000 张卡，每关共 19 至 37 词。

## 选词与加工

- 从 [ECDICT](https://github.com/skywind3000/ECDICT) 筛选有 IELTS 标签的词，结合词频参考、学术英语及听说读写场景补入常用词。按本次使用的数据，新增词中 2,493 个有 IELTS 标签。标签来自开源词典，整套书是备考选词，未按官方考试出现频次排名。
- 参考 [Princeton WordNet 3.0](https://wordnet.princeton.edu/license-and-commercial-use) 的词性、同义词集及派生关系，并使用 [Open Multilingual Wordnet](https://omwn.org/) 中的 Chinese Open Wordnet 核对中文义项。WordNet 及多语数据取自 [NLTK 数据包](https://github.com/nltk/nltk_data/tree/gh-pages/packages/corpora) 的 wordnet 和 omw-1.4。
- 根据词条、搭配和例句选择一个学习义项，分批编写与校订中文、同义表达和双语练习句。场景归类结合语义、搭配及主题规则。词卡分别展示发音参考、词根词缀和同族词等可用信息。词条并未逐一经过词典编辑审订。
- 原版词卡的练习句用于遮词回忆和语境拼写。近义项包含短语和解释性改写，换入其他句子前还需考虑词性、语体、句法和搭配。点击关联表达可以查看当前义项，若词库另有独立义项，也会单独提示。
- 测试检查拼写去重、目标词在例句中的出现次数、同义字段、词性、适用场景及关卡连续性。单词是学习记录的标识，关卡编号与音频索引分开保存。

## 授权和分发

- ECDICT 的 MIT 许可、Princeton WordNet 3.0 的许可和 Chinese Open Wordnet 的许可与版权声明完整保存在 [words.js](../words.js) 开头。静态构建保留这份文件，单文件打包也保留声明。再分发相关数据或改编版本时请保留这些声明。
- 口音音频由 [eSpeak NG](https://github.com/espeak-ng/espeak-ng) 合成。英美两种口音各有 3,080 个现用单词片段、5 个旧词条片段和 80 条原版例句片段，按词或句独立解码。项目只分发音频，未打包语音引擎。
- 设备提供合适的英语语音时，浏览器可直接朗读。设备缺少英语语音时，内置音频可用于全部内置单词和原版 80 条例句。新增例句、用户词书及陪练长文本的朗读取决于设备语音，部分系统需要另行下载语音包。

[返回使用手册](GUIDE.md)

### 读音和义项校订

本次修正了 28 处音标字符异常，按词卡所用的义项区分了名词与动词的重音。可查阅 Cambridge Dictionary 的 [survey](https://dictionary.cambridge.org/pronunciation/english/survey)、[protest](https://dictionary.cambridge.org/pronunciation/english/protest)、[meagre](https://dictionary.cambridge.org/dictionary/english/meagre) 和 [monologue](https://dictionary.cambridge.org/pronunciation/english/monologue) 发音条目。音频继续使用原版文件。例句提示、搭配译文及辨析由本站编写。

## 语境与自查依据

[语料目录](../materials/index.json)登记了下列文件。独立版内嵌相同的 JSON，网站初次安装缓存文件，首次使用相应功能时才构造索引。

- [语境库](../materials/synonyms_corpus.json)包含 3,080 组同义表达、例句和搭配提示。其中四个词含 IELTS 公开样题短摘，分别是 Academic Reading 的 [adapt 第 6 页](https://ielts.org/cdn/Sample-tests/ielts-academic-reading-sample-tasks-2023.pdf#page=6)、[material 第 32 页](https://ielts.org/cdn/Sample-tests/ielts-academic-reading-sample-tasks-2023.pdf#page=32)、[evidence 第 34 页](https://ielts.org/cdn/Sample-tests/ielts-academic-reading-sample-tasks-2023.pdf#page=34)，以及 Academic Writing 的 [wealthy 第 6 页](https://ielts.org/cdn/Sample-tests/ielts-academic-writing-sample-tasks-2023.pdf#page=6)。其余条目来自本站词卡练习句。练习分档用于检索排序，未按官方真题词频标定。
- [分项标准](../materials/band_descriptors.json)以 [IELTS Writing Band Descriptors](https://ielts.org/cdn/Guides/ielts-writing-band-descriptors.pdf) 和 [IELTS Speaking Band Descriptors](https://ielts.org/cdn/ielts-guides/ielts-speaking-band-descriptors.pdf) 为依据，按写作 Task 1、Task 2、口语三种任务，各取 5 至 9 档、每档四个维度，将要点改写为中文自查问题。改进建议为本站编写，正式评价以原文和考官判断为准。
- [表达库](../materials/collocations_templates.json)收录 32 组自编表达对照和例句。字段 `band75_expr` 表示可练习的表达，使用特定短语不保证达到某个分数。
- `user_weakness_index` 仅存本机，整理错词、遗忘次数和教练的分项提示次数。个人题干、作文和口语正文不写入该索引。用户选择的本地文本只在当前页面内匹配，刷新后清除。

阶段划分依据主题、词形难度与练习用途，每章 154 个归属词。通过条件、星级、保护卡与计时为本站练习规则，均不折算成考试成绩。
