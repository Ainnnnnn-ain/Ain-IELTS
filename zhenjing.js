import {words} from './words.js'
import {icon} from './art.js'

// 雅思词汇 经典 22 大核心场景体系
export const ZHENJING_SCENES = [
  {id:1, code:'Ch.01', title:'自然地理', focus:'听力 S4 · 阅读自然', cue:'大气地壳 · 地貌气候 · 自然灾变'},
  {id:2, code:'Ch.02', title:'植物研究', focus:'阅读高频 · 听力植物', cue:'光合繁衍 · 农林作物 · 植被演化'},
  {id:3, code:'Ch.03', title:'动物保护', focus:'听力 S4 · 阅读生态', cue:'栖息繁衍 · 濒危保育 · 物种习性'},
  {id:4, code:'Ch.04', title:'太空探索', focus:'阅读天文 · 科普写作', cue:'星系轨道 · 航天探测 · 宇宙物理'},
  {id:5, code:'Ch.05', title:'学校教育', focus:'听说读写全科高频', cue:'课程研讨 · 学术评估 · 教育公平'},
  {id:6, code:'Ch.06', title:'科技发明', focus:'写作 Task 2 · 阅读科技', cue:'科研实验 · 数字算法 · 技术革新'},
  {id:7, code:'Ch.07', title:'文化历史', focus:'阅读人文 · 口语 P2/P3', cue:'文化遗产 · 考古礼俗 · 艺术审美'},
  {id:8, code:'Ch.08', title:'语言演化', focus:'阅读语言学 · 口语交流', cue:'语用修辞 · 方言演化 · 观点交锋'},
  {id:9, code:'Ch.09', title:'娱乐运动', focus:'听力 S1/S2 · 口语 P1', cue:'赛事竞技 · 剧场影音 · 户外休闲'},
  {id:10, code:'Ch.10', title:'物品材料', focus:'听力生活 · 阅读工艺', cue:'材质属性 · 工业制造 · 器具损耗'},
  {id:11, code:'Ch.11', title:'时尚潮流', focus:'口语 P1/P2 · 阅读设计', cue:'纺织服饰 · 审美风尚 · 消费品味'},
  {id:12, code:'Ch.12', title:'饮食健康', focus:'听力 S1/S4 · 写作健康', cue:'膳食营养 · 消化代谢 · 餐饮文化'},
  {id:13, code:'Ch.13', title:'建筑场所', focus:'听力地图题 · 口语空间', cue:'城市场馆 · 居住空间 · 建筑结构'},
  {id:14, code:'Ch.14', title:'交通旅行', focus:'听力 S1/S2 · 写作城建', cue:'通勤路网 · 航运枢纽 · 旅途调度'},
  {id:15, code:'Ch.15', title:'国家政府', focus:'写作公共政策 · 阅读政经', cue:'公共治理 · 财政补贴 · 外交条约'},
  {id:16, code:'Ch.16', title:'社会经济', focus:'写作 Task 1/2 · 商业阅读', cue:'供需通胀 · 营收预算 · 图表趋势'},
  {id:17, code:'Ch.17', title:'法律法规', focus:'写作犯罪类 · 阅读法制', cue:'立法执法 · 权责合规 · 司法惩戒'},
  {id:18, code:'Ch.18', title:'沙场争锋', focus:'阅读历史冲突 · 观点博弈', cue:'冲突防卫 · 战略突围 · 危机救援'},
  {id:19, code:'Ch.19', title:'社会角色', focus:'口语人物题 · 听力职场', cue:'职业分工 · 家族世代 · 社群协作'},
  {id:20, code:'Ch.20', title:'行为动作', focus:'阅读完形 · 写作动词升级', cue:'推行运转 · 拆解整合 · 决策实践'},
  {id:21, code:'Ch.21', title:'身心健康', focus:'阅读心理医疗 · 口语感受', cue:'临床诊疗 · 感官机能 · 情绪认知'},
  {id:22, code:'Ch.22', title:'时间日期', focus:'听力细节 · 图表写作衔接', cue:'时序周期 · 频度演进 · 程度副词'}
]

// 覆盖22 大场景的高频逻辑词群与剑桥真题同义替换链
export const SYNONYM_CLUSTERS = [
  // Ch.01 自然地理
  {id:'c01-1', scene:1, tag:'逻辑词群', title:'灾难与浩劫', anchor:'disaster', items:[
    {w:'disaster', zh:'n. 灾难，灾祸', pos:'n.', role:'核心词', coll:'natural disaster', nuance:'通用高频词，指造成严重损失的自然或人为灾害'},
    {w:'catastrophe', zh:'n. 大灾难，浩劫', pos:'n.', role:'写作升级', coll:'environmental catastrophe', nuance:'程度最重，强调颠覆性、不可逆的巨大浩劫'},
    {w:'calamity', zh:'n. 灾祸，不幸事件', pos:'n.', role:'阅读替换', coll:'avert a calamity', nuance:'书面正式语，强调带来深重苦难的灾变'},
    {w:'mishap', zh:'n. 小事故，小灾难', pos:'n.', role:'口语地道', coll:'minor mishap', nuance:'对比词：指无大碍的小插曲、小意外'},
    {w:'hazard', zh:'n. 隐患，危险源', pos:'n.', role:'阅读高频', coll:'pose a hazard', nuance:'侧重潜在的物理或环境风险源'}
  ]},
  {id:'c01-2', scene:1, tag:'阅读替换', title:'侵蚀与恶化', anchor:'erosion', items:[
    {w:'erosion', zh:'n. 侵蚀，水土流失', pos:'n.', role:'核心词', coll:'soil erosion', nuance:'地理生态必考词，指风化水流或逐渐削弱'},
    {w:'degradation', zh:'n. 退化，恶化', pos:'n.', role:'写作升级', coll:'land degradation', nuance:'环境类 Task 2 王牌词，指生态质量下降'},
    {w:'depletion', zh:'n. 枯竭，消耗', pos:'n.', role:'写作升级', coll:'ozone depletion', nuance:'特指资源、能源或臭氧层被耗尽'},
    {w:'deterioration', zh:'n. 恶化，变质', pos:'n.', role:'阅读替换', coll:'rapid deterioration', nuance:'强调状况、关系或气候比原来变糟'}
  ]},
  {id:'c01-3', scene:1, tag:'逻辑词群', title:'地貌与海拔', anchor:'altitude', items:[
    {w:'altitude', zh:'n. 海拔，高度', pos:'n.', role:'核心词', coll:'at high altitude', nuance:'核心词：alt(高)+itude，指离海平面的高度'},
    {w:'elevation', zh:'n. 海拔，隆起高地', pos:'n.', role:'阅读替换', coll:'steep elevation', nuance:'地理阅读常用来替换 altitude'},
    {w:'summit', zh:'n. 顶峰；峰会', pos:'n.', role:'一词多义', coll:'reach the summit', nuance:'既指山峰最高点，也指政府首脑峰会'},
    {w:'horizon', zh:'n. 地平线；眼界', pos:'n.', role:'写作活用', coll:'broaden horizons', nuance:'必背搭配：broaden one’s horizons 开阔眼界'},
    {w:'terrain', zh:'n. 地形，地势', pos:'n.', role:'阅读高频', coll:'rugged terrain', nuance:'指某一区域的自然地表形态'}
  ]},
  {id:'c01-4', scene:1, tag:'写作升级', title:'干旱与匮乏', anchor:'scarce', items:[
    {w:'scarce', zh:'adj. 稀缺的，不足的', pos:'adj.', role:'核心词', coll:'scarce water resources', nuance:'强调供不应求、数量罕见'},
    {w:'arid', zh:'adj. 干旱的，贫瘠的', pos:'adj.', role:'阅读替换', coll:'arid climate', nuance:'特指气候少雨干燥、土地寸草难生'},
    {w:'barren', zh:'adj. 贫瘠的，荒芜的', pos:'adj.', role:'阅读替换', coll:'barren land', nuance:'指土壤无法生长作物或缺乏成果'},
    {w:'deficient', zh:'adj. 缺乏的，不足的', pos:'adj.', role:'写作升级', coll:'deficient in rainfall', nuance:'常接 in，表示某种要素未达标'}
  ]},

  // Ch.02 植物研究
  {id:'c02-1', scene:2, tag:'逻辑词群', title:'植物与植被', anchor:'vegetation', items:[
    {w:'vegetation', zh:'n. 植被，草木总称', pos:'n.', role:'核心词', coll:'dense vegetation', nuance:'不可数集合名词，指某地区植物总称'},
    {w:'flora', zh:'n. 植物群', pos:'n.', role:'阅读学术', coll:'flora and fauna', nuance:'常与 fauna（动物群）并列构成动植物群'},
    {w:'botany', zh:'n. 植物学', pos:'n.', role:'词群', coll:'structural botany', nuance:'剑桥阅读高频学科背景词'},
    {w:'shrub', zh:'n. 灌木', pos:'n.', role:'听力细节', coll:'low shrubs', nuance:'听力地图/花园场景常考低矮灌木丛'},
    {w:'foliage', zh:'n. 枝叶（总称）', pos:'n.', role:'阅读替换', coll:'green foliage', nuance:'阅读常用来替换 leaves'}
  ]},
  {id:'c02-2', scene:2, tag:'阅读替换', title:'培育与繁茂', anchor:'cultivate', items:[
    {w:'cultivate', zh:'v. 耕作，栽培；培养', pos:'v.', role:'核心词', coll:'cultivate crops', nuance:'既指种植农作物，也可升级替换 develop 培养品质'},
    {w:'nurture', zh:'v. 养育，培育', pos:'v.', role:'写作升级', coll:'nurture young plants', nuance:'强调悉心照料使其成长（植物/人才通用）'},
    {w:'thrive', zh:'v. 茁壮成长，繁荣', pos:'v.', role:'阅读高频', coll:'thrive in shade', nuance:'阅读高频替换 grow well / prosper'},
    {w:'flourish', zh:'v. 茂盛，兴旺', pos:'v.', role:'写作升级', coll:'plants flourish', nuance:'画面感强，指草木繁茂或文化经济兴盛'},
    {w:'germinate', zh:'v. 发芽，萌发', pos:'v.', role:'阅读学术', coll:'seeds germinate', nuance:'剑桥植物类阅读标志性考点词'}
  ]},
  {id:'c02-3', scene:2, tag:'逻辑词群', title:'肥沃与灌溉', anchor:'fertile', items:[
    {w:'fertile', zh:'adj. 肥沃的；富饶的', pos:'adj.', role:'核心词', coll:'fertile soil', nuance:'反义词 barren；还可指想象力丰富 fertile mind'},
    {w:'lush', zh:'adj. 苍翠繁茂的', pos:'adj.', role:'口语地道', coll:'lush green valley', nuance:'口语描述自然公园极地道的高分形容词'},
    {w:'irrigate', zh:'v. 灌溉', pos:'v.', role:'阅读核心', coll:'irrigate farmland', nuance:'农业与水资源阅读核心动词'},
    {w:'harvest', zh:'n./v. 收割，庄稼收成', pos:'n.', role:'核心词', coll:'abundant harvest', nuance:'常与 yield / crop 构成同义替换链'},
    {w:'yield', zh:'n. 产量 v. 产出', pos:'n.', role:'阅读替换', coll:'crop yield', nuance:'阅读高频：既表农作物产量，也表产生结果'}
  ]},

  // Ch.03 动物保护
  {id:'c03-1', scene:3, tag:'写作升级', title:'保护与维系', anchor:'conserve', items:[
    {w:'conserve', zh:'v. 保育，节约使用', pos:'v.', role:'核心词', coll:'conserve wildlife', nuance:'强调合理利用、防止资源或物种耗尽'},
    {w:'preserve', zh:'v. 保存，维持原貌', pos:'v.', role:'写作升级', coll:'preserve habitats', nuance:'强调完好无损地保留原状（古迹/栖息地）'},
    {w:'safeguard', zh:'v. 捍卫，保障', pos:'v.', role:'写作 7.5+', coll:'safeguard biodiversity', nuance:'政策与环保写作极具力度的替换词'},
    {w:'sustain', zh:'v. 维持，支撑生命', pos:'v.', role:'核心词', coll:'sustain marine life', nuance:'指长期提供养分或条件以维持存续'},
    {w:'restore', zh:'v. 修复，恢复', pos:'v.', role:'阅读高频', coll:'restore wetlands', nuance:'指把受损生态恢复到健康状态'}
  ]},
  {id:'c03-2', scene:3, tag:'阅读替换', title:'濒危与灭绝', anchor:'endanger', items:[
    {w:'endanger', zh:'v. 危及，使濒危', pos:'v.', role:'核心词', coll:'endangered species', nuance:'核心词：en(使)+danger→使面临灭绝风险'},
    {w:'jeopardise', zh:'v. 危害，损害', pos:'v.', role:'写作升级', coll:'jeopardise survival', nuance:'相关表达：正式书面语替换 endanger / risk'},
    {w:'extinction', zh:'n. 灭绝，消亡', pos:'n.', role:'核心词', coll:'on the brink of extinction', nuance:'必背高分短语：濒临灭绝'},
    {w:'vulnerable', zh:'adj. 脆弱的，易受伤害的', pos:'adj.', role:'全科王牌', coll:'vulnerable wildlife', nuance:'雅思全科超高频词，环保/社会弱势群体通用'}
  ]},
  {id:'c03-3', scene:3, tag:'逻辑词群', title:'栖息与演化', anchor:'habitat', items:[
    {w:'habitat', zh:'n. 栖息地', pos:'n.', role:'核心词', coll:'natural habitat', nuance:'指动植物自然生长的特定生态环境'},
    {w:'ecosystem', zh:'n. 生态系统', pos:'n.', role:'核心词', coll:'fragile ecosystem', nuance:'包含生物群落与非生物环境的整体系统'},
    {w:'adapt', zh:'v. 适应；改编', pos:'v.', role:'核心词', coll:'adapt to climate change', nuance:'注意与 adopt（采用/收养）拼写辨析'},
    {w:'evolve', zh:'v. 进化，逐步演变', pos:'v.', role:'词源', coll:'evolve over millennia', nuance:'词根 volv（滚动展开）→ 物种演化或观念发展'},
    {w:'livestock', zh:'n. 家畜，牲畜', pos:'n.', role:'阅读替换', coll:'raise livestock', nuance:'阅读常用来概括替换 cattle / sheep'}
  ]},

  // Ch.04 太空探索
  {id:'c04-1', scene:4, tag:'逻辑词群', title:'星系与轨道', anchor:'orbit', items:[
    {w:'orbit', zh:'n. 轨道 v. 绕轨运行', pos:'n.', role:'核心词', coll:'in orbit around Earth', nuance:'太空类阅读核心词，可作名词和动词'},
    {w:'satellite', zh:'n. 卫星，人造卫星', pos:'n.', role:'核心词', coll:'launch a satellite', nuance:'通信与航天话题高频词'},
    {w:'galaxy', zh:'n. 星系；银河系', pos:'n.', role:'词源', coll:'distant galaxy', nuance:'词源：源于希腊语“乳汁”(Milky Way)'},
    {w:'revolve', zh:'v. 旋转，公转', pos:'v.', role:'阅读替换', coll:'revolve around the sun', nuance:'常接 around，也可指话题围绕某核心展开'},
    {w:'sphere', zh:'n. 球体；领域，圈层', pos:'n.', role:'一词多义', coll:'celestial sphere', nuance:'构成 atmosphere / biosphere，也指社会领域'}
  ]},
  {id:'c04-2', scene:4, tag:'阅读替换', title:'探测与发射', anchor:'launch', items:[
    {w:'launch', zh:'v./n. 发射；发起，推出', pos:'v.', role:'全科高频', coll:'launch a space probe', nuance:'一词通吃：发射火箭、发起运动、推出新产品'},
    {w:'probe', zh:'n. 探测器 v. 深入探究', pos:'n.', role:'阅读替换', coll:'lunar probe', nuance:'既指无人太空探测器，也替换 investigate'},
    {w:'explore', zh:'v. 探索，勘探', pos:'v.', role:'核心词', coll:'explore outer space', nuance:'太空与未知领域探索基础词'},
    {w:'propel', zh:'v. 推进，驱使', pos:'v.', role:'写作升级', coll:'propel the spacecraft', nuance:'词根 pel（推）：物理推进或抽象驱动力'}
  ]},

  // Ch.05 学校教育
  {id:'c05-1', scene:5, tag:'逻辑词群', title:'课堂与治学', anchor:'curriculum', items:[
    {w:'curriculum', zh:'n. （全部）课程体系', pos:'n.', role:'核心词', coll:'school curriculum', nuance:'指学校或专业设置的整体课程大纲'},
    {w:'syllabus', zh:'n. 单科教学大纲', pos:'n.', role:'听力高频', coll:'course syllabus', nuance:'听力 S3 常考，指具体某一门课的提纲进度'},
    {w:'seminar', zh:'n. 研讨课，讨论会', pos:'n.', role:'听力必考', coll:'weekly seminar', nuance:'大学小班互动研讨课，区别于大课 lecture'},
    {w:'compulsory', zh:'adj. 必修的，强制的', pos:'adj.', role:'全科王牌', coll:'compulsory module', nuance:'听力选课与写作法律强制高频替换 mandatory'},
    {w:'vocational', zh:'adj. 职业技术的', pos:'adj.', role:'写作升级', coll:'vocational training', nuance:'教育类写作对比学术教育 academic 的核心词'}
  ]},
  {id:'c05-2', scene:5, tag:'阅读替换', title:'评估与习得', anchor:'evaluate', items:[
    {w:'evaluate', zh:'v. 评估，评价', pos:'v.', role:'核心词', coll:'evaluate performance', nuance:'强调客观衡量价值或效果'},
    {w:'assess', zh:'v. 评定，估量', pos:'v.', role:'阅读替换', coll:'continuous assessment', nuance:'剑桥学业测评最常用词（assignment / assessment）'},
    {w:'acquire', zh:'v. 习得（技能/知识）', pos:'v.', role:'写作升级', coll:'acquire literacy skills', nuance:'写作替换 learn / get 的第一高分动词'},
    {w:'enrol', zh:'v. 注册，报读课程', pos:'v.', role:'听力必考', coll:'enrol on a course', nuance:'英式拼写 enrol / 美式 enroll，听力 S1/S3 高频'}
  ]},

  // Ch.06 科技发明
  {id:'c06-1', scene:6, tag:'逻辑词群', title:'实验与求证', anchor:'hypothesis', items:[
    {w:'hypothesis', zh:'n. 假说，假设', pos:'n.', role:'核心词', coll:'test a hypothesis', nuance:'待实验验证的科学假说，复数 hypotheses'},
    {w:'empirical', zh:'adj. 实证的，经验主义的', pos:'adj.', role:'阅读学术', coll:'empirical evidence', nuance:'基于实验观察而非纯理论推导的证据'},
    {w:'replicate', zh:'v. 重复（实验），复制', pos:'v.', role:'阅读核心', coll:'replicate the experiment', nuance:'剑桥科研文章高频替换 repeat / reproduce'},
    {w:'infer', zh:'v. 推断，推论', pos:'v.', role:'阅读题干', coll:'infer from data', nuance:'阅读理解常考：根据已知证据合乎逻辑地推导出'},
    {w:'bias', zh:'n. 偏差，偏见', pos:'n.', role:'全科高频', coll:'eliminate bias', nuance:'实验抽样偏差或媒体主观偏见'}
  ]},
  {id:'c06-2', scene:6, tag:'写作升级', title:'革新与尖端', anchor:'innovate', items:[
    {w:'innovate', zh:'v. 创新，革新', pos:'v.', role:'核心词', coll:'technological innovation', nuance:'科技与商业写作必备词族'},
    {w:'pioneer', zh:'n. 先驱 v. 开创', pos:'n.', role:'词群', coll:'pioneer a new method', nuance:'作动词极其地道，表示率先研发或开创'},
    {w:'breakthrough', zh:'n. 重大突破', pos:'n.', role:'写作升级', coll:'scientific breakthrough', nuance:'替换 big progress，表达关键技术跨越'},
    {w:'obsolete', zh:'adj. 淘汰的，过时的', pos:'adj.', role:'阅读替换', coll:'render machines obsolete', nuance:'替换 outdated，指因新技术出现而不再使用'}
  ]},

  // Ch.07 文化历史
  {id:'c07-1', scene:7, tag:'写作升级', title:'遗产与传承', anchor:'heritage', items:[
    {w:'heritage', zh:'n. 遗产，传统瑰宝', pos:'n.', role:'核心词', coll:'cultural heritage', nuance:'文化类 Task 2 核心词，不可数名词'},
    {w:'custom', zh:'n. 风俗，习俗', pos:'n.', role:'核心词', coll:'local customs', nuance:'指社会群体长期形成的风俗习惯'},
    {w:'ritual', zh:'n. 仪式，礼仪规程', pos:'n.', role:'阅读替换', coll:'ancient ritual', nuance:'强调带有宗教或象征意义的庄重仪式'},
    {w:'archaeological', zh:'adj. 考古学的', pos:'adj.', role:'阅读高频', coll:'archaeological site', nuance:'剑桥历史考古篇章高频背景词'},
    {w:'indigenous', zh:'adj. 本土的，原住民的', pos:'adj.', role:'阅读王牌', coll:'indigenous culture', nuance:'阅读高频替换 native / local'}
  ]},

  // Ch.08 语言演化
  {id:'c08-1', scene:8, tag:'阅读替换', title:'语义与表达', anchor:'nuance', items:[
    {w:'nuance', zh:'n. 细微差别', pos:'n.', role:'核心词', coll:'subtle nuance', nuance:'指词义、语气或情感上的微妙差异'},
    {w:'clarify', zh:'v. 澄清，阐明', pos:'v.', role:'写作升级', coll:'clarify a distinction', nuance:'替换 explain clearly，使含糊观点变清晰'},
    {w:'illustrate', zh:'v. 阐明，举例说明', pos:'v.', role:'Task 1 必备', coll:'illustrate the trend', nuance:'小作文图表开头段替换 show 的高频词'},
    {w:'emphasize', zh:'v. 强调，着重指出', pos:'v.', role:'核心词', coll:'emphasize the importance', nuance:'可与 highlight / underscore 交替使用'},
    {w:'phonetic', zh:'adj. 语音的，表音的', pos:'adj.', role:'阅读学术', coll:'phonetic system', nuance:'语言学阅读常考音标与表音文字特征'}
  ]},
  {id:'c08-2', scene:8, tag:'逻辑词群', title:'主张与前提', anchor:'premise', items:[
    {w:'premise', zh:'n. 前提，立论假定', pos:'n.', role:'阅读学术', coll:'basic premise', nuance:'论证赖以成立的先决前提'},
    {w:'assumption', zh:'n. 假定，臆断', pos:'n.', role:'全科高频', coll:'challenge an assumption', nuance:'未经证实便默认成立的看法'},
    {w:'contention', zh:'n. 论点；争论', pos:'n.', role:'阅读观点', coll:'main contention', nuance:'阅读态度题常用来替换作者的核心 claim / argument'},
    {w:'consensus', zh:'n. 共识，一致意见', pos:'n.', role:'写作 7.5+', coll:'reach a consensus', nuance:'议论文开头总结学界或大众共识的高分词'}
  ]},

  // Ch.09 娱乐运动
  {id:'c09-1', scene:9, tag:'口语地道', title:'休闲与观赛', anchor:'unwind', items:[
    {w:'unwind', zh:'v. 放松，舒缓紧绷神经', pos:'v.', role:'口语 7.5+', coll:'unwind after work', nuance:'口语 Part 1 替换 relax 的绝佳地道动词'},
    {w:'spectator', zh:'n. （体育赛事）现场观众', pos:'n.', role:'核心词', coll:'cheering spectators', nuance:'特指看比赛的观众；看演出/听讲座用 audience'},
    {w:'leisure', zh:'n. 闲暇，业余时间', pos:'n.', role:'全科高频', coll:'leisure facilities', nuance:'替换 free time / spare time'},
    {w:'physique', zh:'n. 体格，体魄', pos:'n.', role:'核心词', coll:'athletic physique', nuance:'指人的身材肌肉体格特征'}
  ]},

  // Ch.10 物品材料
  {id:'c10-1', scene:10, tag:'逻辑词群', title:'材质与耐久', anchor:'durable', items:[
    {w:'durable', zh:'adj. 耐用的，持久的', pos:'adj.', role:'核心词', coll:'durable material', nuance:'材料类词汇：抗磨损、寿命长'},
    {w:'fragile', zh:'adj. 易碎的，脆弱的', pos:'adj.', role:'阅读高频', coll:'fragile glass', nuance:'物理易碎或生态/关系脆弱均可使用'},
    {w:'coarse', zh:'adj. 粗糙的，粗粒的', pos:'adj.', role:'阅读替换', coll:'coarse cloth', nuance:'形容布料、沙石质地粗糙，反义 smooth / fine'},
    {w:'synthetic', zh:'adj. 人造合成的', pos:'adj.', role:'阅读高频', coll:'synthetic fibre', nuance:'工艺材料阅读常与 natural 天然材质对照'},
    {w:'timber', zh:'n. 木材，木料', pos:'n.', role:'听力阅读', coll:'timber frame', nuance:'指建筑或工业加工用的木材，替换 wood'}
  ]},

  // Ch.11 时尚潮流
  {id:'c11-1', scene:11, tag:'口语地道', title:'衣饰与风尚', anchor:'fabric', items:[
    {w:'fabric', zh:'n. 织物，面料；社会结构', pos:'n.', role:'核心词', coll:'silk fabric', nuance:'既指纺织面料，也指 social fabric 社会肌理'},
    {w:'garment', zh:'n. （一件）衣服，服装', pos:'n.', role:'阅读替换', coll:'traditional garment', nuance:'正式单数可数词，替换 piece of clothing'},
    {w:'exquisite', zh:'adj. 精致绝伦的，细腻的', pos:'adj.', role:'口语高分', coll:'exquisite craftsmanship', nuance:'口语 P2 描述手工艺品、传统服饰的惊艳高分词'},
    {w:'fashion', zh:'n. 时尚；方式 v. 塑造成', pos:'n.', role:'一词多义', coll:'in a similar fashion', nuance:'阅读熟词僻义：in this fashion = 用这种方式，制作'}
  ]},

  // Ch.12 饮食健康
  {id:'c12-1', scene:12, tag:'逻辑词群', title:'营养与摄入', anchor:'nutrient', items:[
    {w:'nutrient', zh:'n. 营养素，养分', pos:'n.', role:'核心词', coll:'essential nutrients', nuance:'可数名词，指蛋白质、维生素等具体养分'},
    {w:'intake', zh:'n. 摄入量', pos:'n.', role:'写作升级', coll:'daily calorie intake', nuance:'健康饮食写作替换 how much we eat 的标准词'},
    {w:'deficiency', zh:'n. 缺乏（症），不足', pos:'n.', role:'阅读核心', coll:'vitamin deficiency', nuance:'医疗营养必考词，与 shortage / lack 同义替换'},
    {w:'appetite', zh:'n. 食欲，胃口；强烈欲望', pos:'n.', role:'核心词', coll:'spoil one’s appetite', nuance:'亦可引申为 appetite for knowledge 求知欲'},
    {w:'adequate', zh:'adj. 充足的，合格够用的', pos:'adj.', role:'全科高频', coll:'adequate nutrition', nuance:'替换 enough / sufficient，强调满足所需标准'}
  ]},

  // Ch.13 建筑场所
  {id:'c13-1', scene:13, tag:'听力高频', title:'栖居与场馆', anchor:'accommodation', items:[
    {w:'accommodation', zh:'n. 住处，住宿', pos:'n.', role:'听力王牌', coll:'student accommodation', nuance:'注意双 c 双 m 拼写！英式常不可数'},
    {w:'spacious', zh:'adj. 宽敞的', pos:'adj.', role:'口语地道', coll:'spacious living room', nuance:'口语描述房间/校园替换 big room 的首选词'},
    {w:'facilities', zh:'n. 设施，配套场所', pos:'n.', role:'全科高频', coll:'sports facilities', nuance:'常用复数，指供特定活动使用的场馆设备'},
    {w:'vacancy', zh:'n. 空房；职位空缺', pos:'n.', role:'听力 S1', coll:'no vacancies', nuance:'酒店订房与招聘场景双栖高频词'},
    {w:'venue', zh:'n. 举办场地，会场', pos:'n.', role:'听力替换', coll:'concert venue', nuance:'听力地图与活动通知常用来替换 place / hall'}
  ]},

  // Ch.14 交通旅行
  {id:'c14-1', scene:14, tag:'写作升级', title:'通勤与缓堵', anchor:'congestion', items:[
    {w:'congestion', zh:'n. 交通拥堵，塞车', pos:'n.', role:'核心词', coll:'traffic congestion', nuance:'城市交通类写作替换 traffic jam 的学术词'},
    {w:'commute', zh:'v./n. 通勤，上下班往返', pos:'v.', role:'口语写作', coll:'daily commute', nuance:'既可作动词也可作名词（a 40-minute commute）'},
    {w:'pedestrian', zh:'n. 行人 adj. 步行的', pos:'n.', role:'听力地图', coll:'pedestrian zone', nuance:'听力地图题步行街与城建写作高频词'},
    {w:'accessible', zh:'adj. 易到达的；无障碍的', pos:'adj.', role:'全科王牌', coll:'easily accessible', nuance:'交通便利、价格亲民、知识通俗易懂三大义项'},
    {w:'infrastructure', zh:'n. 基础设施', pos:'n.', role:'写作 7.5+', coll:'transport infrastructure', nuance:'政府投资类大作文核心词，不可数'}
  ]},

  // Ch.15 国家政府
  {id:'c15-1', scene:15, tag:'写作升级', title:'施政与调配', anchor:'allocate', items:[
    {w:'allocate', zh:'v. 拨给，分配（资金/资源）', pos:'v.', role:'写作王牌', coll:'allocate public funds', nuance:'政府预算题替换 give money 的最地道动词'},
    {w:'subsidy', zh:'n. 财政补贴，津贴', pos:'n.', role:'核心词', coll:'government subsidy', nuance:'环保能源、公共交通与农业政策高频词'},
    {w:'regulate', zh:'v. 监管，调控', pos:'v.', role:'核心词', coll:'strictly regulate', nuance:'指通过法规标准约束市场或行为'},
    {w:'authority', zh:'n. 官方当局；权威', pos:'n.', role:'核心词', coll:'local authorities', nuance:'复数 the authorities 常用来替换 the government'}
  ]},

  // Ch.16 社会经济
  {id:'c16-1', scene:16, tag:'阅读替换', title:'趋势与波动（Task 1 必背）', anchor:'fluctuate', items:[
    {w:'fluctuate', zh:'v. 波动，起伏不定', pos:'v.', role:'Task 1 核心', coll:'fluctuate wildly', nuance:'折线图上下起伏专用动词，名词 fluctuation'},
    {w:'decline', zh:'v./n. 下降，衰退；婉拒', pos:'v.', role:'全科高频', coll:'steady decline', nuance:'替换 drop / fall；熟词僻义：礼貌谢绝'},
    {w:'peak', zh:'n. 峰值 v. 达到顶峰', pos:'n.', role:'Task 1 核心', coll:'reach a peak', nuance:'动词用法 peak at 80% 极简洁地道'},
    {w:'proportion', zh:'n. 比例，份额', pos:'n.', role:'Task 1 王牌', coll:'a large proportion of', nuance:'图表作文替换 percentage / share 的核心词'},
    {w:'marginal', zh:'adj. 微小的，边缘的', pos:'adj.', role:'写作 7.5+', coll:'marginal increase', nuance:'小作文替换 slight / very small 的高分形容词'}
  ]},
  {id:'c16-2', scene:16, tag:'写作升级', title:'开支与可负担', anchor:'expenditure', items:[
    {w:'expenditure', zh:'n. 经费支出，开支', pos:'n.', role:'写作升级', coll:'public expenditure', nuance:'Task 1/2 替换 spending 的正式书面词'},
    {w:'affordable', zh:'adj. 负担得起的，价格亲民的', pos:'adj.', role:'全科王牌', coll:'affordable housing', nuance:'比 cheap 更准确正面，强调相对于收入可承受'},
    {w:'lucrative', zh:'adj. 利润丰厚的，赚钱的', pos:'adj.', role:'写作升级', coll:'lucrative market', nuance:'商业职场写作替换 profitable / well-paid'},
    {w:'poverty', zh:'n. 贫困，贫穷', pos:'n.', role:'核心词', coll:'alleviate poverty', nuance:'常与 inequality / deprivation 构成社会经济词群'}
  ]},

  // Ch.17 法律法规
  {id:'c17-1', scene:17, tag:'写作升级', title:'立法与问责', anchor:'legislation', items:[
    {w:'legislation', zh:'n. 法规，立法（不可数）', pos:'n.', role:'写作 7.5+', coll:'enact legislation', nuance:'不可数名词！替换 new laws，搭配 introduce / enact'},
    {w:'enforcement', zh:'n. 执法，强制执行', pos:'n.', role:'核心词', coll:'law enforcement', nuance:'有法必依的关键：strict enforcement'},
    {w:'liability', zh:'n. 法律责任；累赘', pos:'n.', role:'阅读替换', coll:'legal liability', nuance:'比 responsibility 更正式的法律赔偿或归责词'},
    {w:'deter', zh:'v. 威慑，震慑阻止', pos:'v.', role:'犯罪类王牌', coll:'deter potential offenders', nuance:'犯罪类 Task 2 核心：deter sb. from doing'}
  ]},

  // Ch.18 沙场争锋
  {id:'c18-1', scene:18, tag:'逻辑词群', title:'冲突与突围', anchor:'conflict', items:[
    {w:'conflict', zh:'n. 冲突，争端 v. 相抵触', pos:'n.', role:'核心', coll:'conflict of interest', nuance:'词义辨析：武装冲突或观点利益抵触'},
    {w:'resistance', zh:'n. 抵抗；阻力；抗药性', pos:'n.', role:'一词多义', coll:'fierce resistance', nuance:'阅读高频多义词：既指军事抵御，也指细菌耐药性'},
    {w:'triumph', zh:'n. 巨大胜利，成就', pos:'n.', role:'阅读替换', coll:'historic triumph', nuance:'比 victory 更富史诗感与情感张力'},
    {w:'precaution', zh:'n. 预防措施，防备', pos:'n.', role:'核心词', coll:'take precautions', nuance:'危机发生前提前采取的防范举措'}
  ]},

  // Ch.19 社会角色
  {id:'c19-1', scene:19, tag:'逻辑词群', title:'先驱与世代', anchor:'ancestor', items:[
    {w:'ancestor', zh:'n. 祖先，祖宗', pos:'n.', role:'核心词', coll:'common ancestor', nuance:'历史人类学阅读常与 descendant / offspring 对照'},
    {w:'offspring', zh:'n. 后代，子孙；幼崽', pos:'n.', role:'阅读高频', coll:'produce offspring', nuance:'单复数同形！人类与动植物后代通用学术词'},
    {w:'apprentice', zh:'n. 学徒，见习生', pos:'n.', role:'听力阅读', coll:'young apprentice', nuance:'工艺传承与职业培训场景高频词'},
    {w:'colleague', zh:'n. 同事，同僚', pos:'n.', role:'口语职场', coll:'senior colleague', nuance:'职场口语替换 coworker 的标准英式表达'}
  ]},

  // Ch.20 行为动作
  {id:'c20-1', scene:20, tag:'写作升级', title:'缓解与推行（高频动词链）', anchor:'mitigate', items:[
    {w:'mitigate', zh:'v. 减轻，缓和（风险/冲击）', pos:'v.', role:'写作 7.5+', coll:'mitigate the impact', nuance:'接负面名词 impact / risk / harm 的高分动词'},
    {w:'alleviate', zh:'v. 缓解（痛楚/拥堵/贫困）', pos:'v.', role:'全科王牌', coll:'alleviate pressure', nuance:'剑桥阅读与大作文出现率极高的“缓解”'},
    {w:'implement', zh:'v. 贯彻实施，执行', pos:'v.', role:'写作王牌', coll:'implement policies', nuance:'替换 carry out / put into practice（政策/计划）'},
    {w:'adopt', zh:'v. 采纳，采用；收养', pos:'v.', role:'核心', coll:'adopt an approach', nuance:'用法辨析：adopt 采用 vs adapt 适应'},
    {w:'collaborate', zh:'v. 协作，合作研究', pos:'v.', role:'核心词', coll:'collaborate closely', nuance:'替换 work together，常接 with sb. on sth.'}
  ]},
  {id:'c20-2', scene:20, tag:'写作升级', title:'促成与激发（告别 cause）', anchor:'foster', items:[
    {w:'foster', zh:'v. 培养，促进；抚育', pos:'v.', role:'写作 7.5+', coll:'foster creativity', nuance:'正向促成好品质、合作氛围的绝佳动词'},
    {w:'motivate', zh:'v. 激励，激发动力', pos:'v.', role:'核心词', coll:'motivate learners', nuance:'强调赋予内在动机（motivate sb. to do）'},
    {w:'trigger', zh:'v. 触发，引发（连锁反应）', pos:'v.', role:'阅读写作', coll:'trigger a crisis', nuance:'多用于迅速引发某种反应、疾病或社会事件'},
    {w:'stimulate', zh:'v. 刺激，激发（增长/兴趣）', pos:'v.', role:'全科王牌', coll:'stimulate economic growth', nuance:'经济、科技与教育类大作文替换 encourage / boost'}
  ]},

  // Ch.21 身心健康
  {id:'c21-1', scene:21, tag:'逻辑词群', title:'病症与疗愈', anchor:'chronic', items:[
    {w:'chronic', zh:'adj. 慢性的；长期顽固的', pos:'adj.', role:'核心词', coll:'chronic illness', nuance:'词根 chron（时间）：长期难愈的疾病或社会问题'},
    {w:'fatigue', zh:'n. 极度疲劳；金属疲劳', pos:'n.', role:'阅读替换', coll:'mental fatigue', nuance:'比 tiredness 更正式，指身心透支乏力'},
    {w:'immunity', zh:'n. 免疫力；豁免权', pos:'n.', role:'核心词', coll:'boost immunity', nuance:'医疗健康阅读与写作核心名词'},
    {w:'diagnosis', zh:'n. 诊断，病因判断', pos:'n.', role:'核心词', coll:'early diagnosis', nuance:'医疗场景核心词，复数 diagnoses'},
    {w:'remedy', zh:'n. 疗法，补救良策', pos:'n.', role:'一词多义', coll:'effective remedy', nuance:'既指治病药物疗法，也指解决社会弊端的良方'}
  ]},
  {id:'c21-2', scene:21, tag:'口语地道', title:'心境与性情', anchor:'temperament', items:[
    {w:'temperament', zh:'n. 气质，天生性情', pos:'n.', role:'阅读心理', coll:'calm temperament', nuance:'指与生俱来的情绪反应倾向与脾气秉性'},
    {w:'disposition', zh:'n. 性情；倾向；部署', pos:'n.', role:'高分替换', coll:'cheerful disposition', nuance:'书面优雅表达，替换 personality / nature'},
    {w:'empathy', zh:'n. 共情，同理心', pos:'n.', role:'口语写作', coll:'show empathy', nuance:'注意区别于 sympathy（同情怜悯），指感同身受'},
    {w:'misgiving', zh:'n. 疑虑，担忧', pos:'n.', role:'阅读态度', coll:'deep misgivings', nuance:'常用复数，阅读态度题替换 doubt / worry'}
  ]},

  // Ch.22 时间日期
  {id:'c22-1', scene:22, tag:'逻辑词群', title:'时序与当代', anchor:'contemporary', items:[
    {w:'contemporary', zh:'adj. 当代的；同时代的', pos:'adj.', role:'核心', coll:'contemporary society', nuance:'一词多义：既指现代的，也指历史同期的'},
    {w:'hitherto', zh:'adv. 迄今为止，直到此时', pos:'adv.', role:'阅读高阶', coll:'hitherto unknown', nuance:'剑桥学术阅读高频时间副词，等于 until now'},
    {w:'ultimately', zh:'adv. 最终，归根结底', pos:'adv.', role:'写作衔接', coll:'ultimately determine', nuance:'议论文结尾段升华核心原因的高分副词'},
    {w:'annually', zh:'adv. 每年，一年一度', pos:'adv.', role:'听力必考', coll:'held annually', nuance:'听力 S1/S2 必考同义替换：every year = annual'}
  ]},
  {id:'c22-2', scene:22, tag:'写作升级', title:'显著与轻微（程度替换链）', anchor:'crucial', items:[
    {w:'crucial', zh:'adj. 至关重要的，决定性的', pos:'adj.', role:'全科王牌', coll:'play a crucial role', nuance:'替换 very important 最稳妥自然的核心词'},
    {w:'vital', zh:'adj. 极其重要的，维持生命的', pos:'adj.', role:'写作高频', coll:'vital importance', nuance:'词根 vit（生命）：不可或缺的关键要素'},
    {w:'indispensable', zh:'adj. 不可或缺的，必需的', pos:'adj.', role:'写作 7.5+', coll:'indispensable part', nuance:'比 important 更有分量，常接 to / for'},
    {w:'notable', zh:'adj. 值得注意的，显著的', pos:'adj.', role:'Task 1 高频', coll:'notable exception', nuance:'图表与学术阅读指突出的特征或例外'},
    {w:'scarcely', zh:'adv. 几乎不，简直没有', pos:'adv.', role:'阅读否定', coll:'scarcely noticeable', nuance:'隐性否定副词（同 barely / hardly），阅读极易漏看'}
  ]},

  // 高频跨场景剑桥同义替换增强词群（覆盖阅读/听力/写作/口语核心提分点）
  {id:'cx-01', scene:16, tag:'阅读替换', title:'激增与飙升（Task 1 增长链）', anchor:'increase', items:[
    {w:'surge', zh:'v./n. 激增，猛涨', pos:'v.', role:'Task 1 高分', coll:'a sharp surge in demand', nuance:'形容短时间内势如潮水般快速冲高'},
    {w:'soar', zh:'v. 飙升，高飞', pos:'v.', role:'Task 1 7.5+', coll:'prices soared', nuance:'本身已含“急剧”之意，切勿再加 sharply 修饰'},
    {w:'escalate', zh:'v. 逐步升级，恶化加剧', pos:'v.', role:'写作高分', coll:'escalating costs', nuance:'多用于成本、冲突或危机螺旋式攀升'},
    {w:'boom', zh:'n./v. 繁荣，爆发式增长', pos:'n.', role:'口语阅读', coll:'economic boom', nuance:'指行业、旅游或人口的景气热潮'}
  ]},
  {id:'cx-02', scene:16, tag:'阅读替换', title:'骤降与萎缩（Task 1 下降链）', anchor:'decline', items:[
    {w:'plummet', zh:'v. 垂直暴跌，骤降', pos:'v.', role:'Task 1 7.5+', coll:'sales plummeted', nuance:'程度极强的下跌，无需再加 rapidly'},
    {w:'dwindle', zh:'v. 逐渐减少，日趋萎缩', pos:'v.', role:'阅读高频', coll:'dwindling resources', nuance:'强调存量一点点变少直至所剩无几'},
    {w:'shrink', zh:'v. 收缩，缩水', pos:'v.', role:'全科高频', coll:'shrinking workforce', nuance:'指规模、市场份额或面料体积变小'},
    {w:'diminish', zh:'v. 削弱，减少', pos:'v.', role:'写作升级', coll:'diminish the influence', nuance:'多用于影响力、价值或重要性减弱'}
  ]},
  {id:'cx-03', scene:20, tag:'写作升级', title:'解决与应对（告别 solve）', anchor:'solve', items:[
    {w:'tackle', zh:'v. 着手解决，处理（难题）', pos:'v.', role:'写作王牌', coll:'tackle crime and poverty', nuance:'面对棘手社会问题积极出手应对'},
    {w:'address', zh:'v. 设法解决，正视处理', pos:'v.', role:'写作 7.5+', coll:'address the root cause', nuance:'熟词高分义！大作文替换 deal with / solve 首选'},
    {w:'resolve', zh:'v. 解决（纠纷/冲突）；决心', pos:'v.', role:'核心词', coll:'resolve a dispute', nuance:'侧重彻底平息矛盾、分歧或危机'},
    {w:'combat', zh:'v. 与……作斗争，遏制', pos:'v.', role:'写作高分', coll:'combat climate change', nuance:'语气强硬，常搭配疾病、犯罪、气候变暖'}
  ]},
  {id:'cx-04', scene:8, tag:'写作升级', title:'有益与促进（告别 good for）', anchor:'beneficial', items:[
    {w:'beneficial', zh:'adj. 有益的，有利的', pos:'adj.', role:'核心词', coll:'mutually beneficial', nuance:'替换 good for，固定搭配 be beneficial to'},
    {w:'conducive', zh:'adj. 有助于……的，促成的', pos:'adj.', role:'写作 7.5+', coll:'conducive to learning', nuance:'高分形容词：营造有助于某结果的环境（接 to 名词）'},
    {w:'advantageous', zh:'adj. 占优势的，有利的', pos:'adj.', role:'写作升级', coll:'economically advantageous', nuance:'强调相比之下更具竞争或利益优势'},
    {w:'worthwhile', zh:'adj. 值得花时间精力的', pos:'adj.', role:'口语写作', coll:'a worthwhile endeavour', nuance:'口语 P2/P3 评价某段经历很有价值的高频词'}
  ]},
  {id:'cx-05', scene:21, tag:'写作升级', title:'有害与不利（告别 bad for）', anchor:'adverse', items:[
    {w:'adverse', zh:'adj. 不利的，负面的', pos:'adj.', role:'全科王牌', coll:'adverse effects', nuance:'常修饰 effect / weather / condition，不修饰人'},
    {w:'detrimental', zh:'adj. 有害的，造成损害的', pos:'adj.', role:'写作 7.5+', coll:'detrimental to health', nuance:'大作文替换 harmful to 的黄金书面词'},
    {w:'hazardous', zh:'adj. 高危的，有毒害的', pos:'adj.', role:'阅读高频', coll:'hazardous waste', nuance:'多指危及生命健康的化学物、废料或环境'},
    {w:'harmful', zh:'adj. 有害的，致损的', pos:'adj.', role:'基础核心', coll:'harmful emissions', nuance:'日常与书面通用，写作进阶可替换为 detrimental'}
  ]},
  {id:'cx-06', scene:8, tag:'阅读替换', title:'支持与拥护（阅读态度题）', anchor:'advocate', items:[
    {w:'advocate', zh:'v. 倡导，主张 n. 拥护者', pos:'v.', role:'全科王牌', coll:'advocate reform', nuance:'阅读观点题高频替换 support / argue for（后接名词/doing）'},
    {w:'endorse', zh:'v. 公开赞同，背书支持', pos:'v.', role:'阅读替换', coll:'officially endorse', nuance:'指权威机构、专家或名人公开认可某方案'},
    {w:'champion', zh:'v. 捍卫，力挺 n. 冠军', pos:'v.', role:'阅读熟词僻义', coll:'champion equal rights', nuance:'阅读必考动词义：积极为某事业发声奔走'},
    {w:'propose', zh:'v. 提议，提出方案', pos:'v.', role:'核心词', coll:'propose an alternative', nuance:'正式提出计划、法案或理论假设'}
  ]},
  {id:'cx-07', scene:8, tag:'阅读替换', title:'质疑与反驳（阅读态度题）', anchor:'dispute', items:[
    {w:'dispute', zh:'v./n. 质疑，争论', pos:'v.', role:'阅读高频', coll:'dispute the claim', nuance:'阅读判断题高频词：对某数据或观点提出异议'},
    {w:'refute', zh:'v. 驳倒，证伪', pos:'v.', role:'阅读高阶', coll:'refute a theory', nuance:'注意：不只是反对，而是拿出证据证明对方错误'},
    {w:'skeptical', zh:'adj. 持怀疑态度的', pos:'adj.', role:'态度题必背', coll:'remain skeptical about', nuance:'剑桥阅读作者态度题最高频选项之一（英式 sceptical）'},
    {w:'contradict', zh:'v. 与……相矛盾，反驳', pos:'v.', role:'核心词', coll:'contradict the evidence', nuance:'指两组事实或说法彼此冲突无法共存'}
  ]},
  {id:'cx-08', scene:19, tag:'口语地道', title:'职业与天职', anchor:'occupation', items:[
    {w:'occupation', zh:'n. 职业；占领，占用', pos:'n.', role:'听力表格', coll:'current occupation', nuance:'听力 S1 填表最标准用词；阅读中常考“占用/占领”'},
    {w:'profession', zh:'n. （需专门训练的）专业职业', pos:'n.', role:'核心词', coll:'medical profession', nuance:'特指医生、律师、教师等需资质认证的行业'},
    {w:'vocation', zh:'n. 职业使命，天职', pos:'n.', role:'高分衍生', coll:'sense of vocation', nuance:'与 vocational（职业教育的）同根，强调热爱与使命感'},
    {w:'career', zh:'n. 职业生涯，事业', pos:'n.', role:'全科高频', coll:'pursue a career', nuance:'指个人长期发展的事业轨迹'}
  ]},
  {id:'cx-09', scene:6, tag:'阅读替换', title:'复杂与精密', anchor:'complex', items:[
    {w:'intricate', zh:'adj. 错综复杂的，精细的', pos:'adj.', role:'阅读高分', coll:'intricate pattern', nuance:'形容花纹、机械结构或生态网络环环相扣'},
    {w:'sophisticated', zh:'adj. 精密先进的；见多识广的', pos:'adj.', role:'全科王牌', coll:'sophisticated technology', nuance:'科技阅读指技术高度发达，非“单纯复杂”'},
    {w:'elaborate', zh:'adj. 精心制作的 v. 详述', pos:'adj.', role:'一词多义', coll:'elaborate design', nuance:'形容工艺繁复考究；作动词 elaborate on 表详细阐述'},
    {w:'subtle', zh:'adj. 微妙的，不易察觉的', pos:'adj.', role:'核心词', coll:'subtle difference', nuance:'注意字母 b 不发音！指细微却关键的差异'}
  ]},
  {id:'cx-10', scene:21, tag:'阅读替换', title:'明显与显著', anchor:'apparent', items:[
    {w:'apparent', zh:'adj. 显而易见的；表面上的', pos:'adj.', role:'阅读双义', coll:'become apparent', nuance:'注意双义：既表明显，也表“看似如此（实则未必）”'},
    {w:'evident', zh:'adj. 明显的，有据可查的', pos:'adj.', role:'写作高频', coll:'clearly evident', nuance:'与 evidence 同源，强调有事实依据支撑的明显'},
    {w:'distinct', zh:'adj. 截然不同的；清晰的', pos:'adj.', role:'核心词', coll:'two distinct categories', nuance:'注意区分 distinctive（独特的，有特色的）'},
    {w:'prominent', zh:'adj. 突出的，杰出的，显眼的', pos:'adj.', role:'阅读写作', coll:'play a prominent role', nuance:'既指位置醒目，也指人物/地位举足轻重'}
  ]},
  {id:'cx-11', scene:1, tag:'阅读替换', title:'充沛与富足', anchor:'abundant', items:[
    {w:'abundant', zh:'adj. 丰富的，充裕的', pos:'adj.', role:'核心词', coll:'abundant rainfall', nuance:'自然资源、证据或降水充沛的高频词'},
    {w:'ample', zh:'adj. 足够的，宽敞充裕的', pos:'adj.', role:'写作口语', coll:'ample opportunity', nuance:'短小精悍，常修饰 time / space / evidence'},
    {w:'plentiful', zh:'adj. 大量的，富足的', pos:'adj.', role:'阅读替换', coll:'plentiful supply', nuance:'多指食物、物资供应充足易得'},
    {w:'sufficient', zh:'adj. 充足的，够用的', pos:'adj.', role:'全科高频', coll:'sufficient funds', nuance:'正式书面语替换 enough'}
  ]},
  {id:'cx-12', scene:22, tag:'阅读替换', title:'短暂与持久', anchor:'temporary', items:[
    {w:'temporary', zh:'adj. 暂时的，临时的', pos:'adj.', role:'核心词', coll:'temporary shelter', nuance:'听力租房工作与阅读常与 permanent 对照'},
    {w:'transient', zh:'adj. 转瞬即逝的，流动暂住的', pos:'adj.', role:'阅读高阶', coll:'transient population', nuance:'词根 trans（穿过）：匆匆过客般的短暂现象'},
    {w:'permanent', zh:'adj. 永久的，固定的', pos:'adj.', role:'核心词', coll:'permanent damage', nuance:'听力表格 permanent address（常住地址）必考'},
    {w:'enduring', zh:'adj. 持久不衰的', pos:'adj.', role:'写作高分', coll:'enduring appeal', nuance:'文化艺术类描述经典作品持久魅力的高分词'}
  ]},
  {id:'cx-13', scene:7, tag:'口语地道', title:'著名与杰出（人物地点 P2）', anchor:'renowned', items:[
    {w:'renowned', zh:'adj. 享誉盛名的，著名的', pos:'adj.', role:'口语写作', coll:'world-renowned', nuance:'替换 famous 最优雅自然，搭配 be renowned for'},
    {w:'eminent', zh:'adj. 卓越的，德高望重的', pos:'adj.', role:'阅读高阶', coll:'eminent scholar', nuance:'专指学术、科学或艺术领域地位崇高的名家'},
    {w:'prestigious', zh:'adj. 声望极高的，名牌的', pos:'adj.', role:'全科高分', coll:'prestigious university', nuance:'修饰名校、大奖或机构的首选高分词'},
    {w:'iconic', zh:'adj. 标志性的，象征性的', pos:'adj.', role:'口语建筑', coll:'iconic landmark', nuance:'口语 P2 描述城市地标建筑与经典设计的神词'}
  ]},
  {id:'cx-14', scene:5, tag:'写作升级', title:'启迪与灌输（教育类 Task 2）', anchor:'instil', items:[
    {w:'instil', zh:'v. 循序渐进地灌输，培养', pos:'v.', role:'写作 7.5+', coll:'instil discipline in children', nuance:'教育类高分搭配：instil values / confidence in sb.'},
    {w:'equip', zh:'v. 使具备（技能/素质）；配备', pos:'v.', role:'写作王牌', coll:'equip students with skills', nuance:'替换 give students skills 的满分句式'},
    {w:'enlighten', zh:'v. 启发，开导，阐明', pos:'v.', role:'写作升级', coll:'enlightening lecture', nuance:'指打破无知偏见，带来思想上的启发'},
    {w:'inspire', zh:'v. 鼓舞，激发灵感', pos:'v.', role:'全科高频', coll:'inspire curiosity', nuance:'口语描述好老师或偶像最自然的动词'}
  ]},
  {id:'cx-15', scene:15, tag:'阅读替换', title:'限制与禁止（政策法规）', anchor:'restrict', items:[
    {w:'restrict', zh:'v. 限制，约束', pos:'v.', role:'核心词', coll:'restrict access to', nuance:'控制数量、范围或准入权限'},
    {w:'prohibit', zh:'v. 明令禁止', pos:'v.', role:'阅读听力', coll:'strictly prohibited', nuance:'法律法规或场馆条例正式禁用（prohibit sb. from）'},
    {w:'curb', zh:'v./n. 遏制，控制', pos:'v.', role:'写作高分', coll:'curb carbon emissions', nuance:'政府政策类写作极高频：有效勒住不良势头'},
    {w:'impose', zh:'v. 强制推行，征收（税/罚款）', pos:'v.', role:'写作王牌', coll:'impose a ban / tax on', nuance:'政府类大作文必背：impose restrictions / taxes on'}
  ]},
  {id:'cx-16', scene:10, tag:'阅读替换', title:'丢弃与废料（环保工艺）', anchor:'discard', items:[
    {w:'discard', zh:'v. 丢弃，抛弃（无用之物）', pos:'v.', role:'阅读高频', coll:'discard old appliances', nuance:'剑桥阅读常用来替换 throw away'},
    {w:'dispose', zh:'v. 处理，清除；布置', pos:'v.', role:'核心搭配', coll:'dispose of waste', nuance:'必接介词 of！名词 waste disposal 垃圾处理'},
    {w:'debris', zh:'n. 碎片，残骸，瓦砾', pos:'n.', role:'阅读高频', coll:'marine debris', nuance:'字母 s 不发音！指灾害残骸或海洋塑料垃圾'},
    {w:'scrap', zh:'n. 废料，碎屑 v. 废弃取消', pos:'n.', role:'一词多义', coll:'scrap a plan', nuance:'作动词指彻底放弃某项计划或旧制度'}
  ]}
]

const sceneByNumber = new Map(ZHENJING_SCENES.map(s => [s.id, s]))

// Topic -> 默认章节保底映射
const topicFallback = {
  '气候与地貌':1, '环境与生态':1,
  '自然与农业':2,
  '动物与生境':3,
  '校园与课程':5, '教育与学术':5, '教育与机会':5, '学术写作':5,
  '科技与传媒':6, '科研与实验':6,
  '文化与艺术':7,
  '语言与交流':8,
  '体育与休闲':9,
  '工业与材料':10, '日常物品':10, '物品与特性':10,
  '营养与健康':12,
  '住宿与预订':13, '住房与日常':13, '生活与街区':13,
  '城市与交通':14, '运动与方向':14,
  '治理与公共服务':15, '数量与空间':15,
  '经济与商业':16, '图表与趋势':16,
  '社会与法律':17,
  '风险与应对':18,
  '人物与职业':19, '家庭与人际':19, '社会与交往':19, '工作与成长':19,
  '行动与实践':20, '动作与操作':20, '规划与决策':20,
  '健康与医疗':21, '身体与感官':21, '职场与心理':21, '情感与态度':21, '状态与处境':21, '思考与认知':21,
  '时间与安排':22, '程度与频率':22, '变化与发展':22, '特点与比较':22, '形态与特征':22, '描述与说明':22, '性质与区别':22, '评价与观点':8, '特征与描述':11
}

// 关键词精细归类：让植物、太空、时尚、建筑、沙场等专项词精准落入对应章
const keywordRules = [
  [4, /\b(orbit|galaxy|planet|lunar|solar|cosmic|cosmos|astronomy|telescope|satellite|spacecraft|astronaut|gravity|eclipse|meteor|universe|celestial)\b/i, /星系|轨道|太空|宇宙|天文|卫星|行星|月球|重力|日食/],
  [2, /\b(botany|botanical|plant|seed|crop|shrub|blossom|flower|tree|forest|timber|leaf|leaves|stem|thorn|root|maize|wheat|grain|reed|weed|flora|vegetation|germinate|photosynthesis|pollen|harvest|cultivate|fertile|irrigation|irrigate|agricultural)\b/i, /植物|发芽|花朵|灌木|树木|森林|庄稼|作物|农田|种子|枝叶|光合|花粉|收割|灌溉|肥沃/],
  [3, /\b(species|wildlife|animal|mammal|bird|insect|fish|marine|predator|prey|breed|livestock|cattle|poultry|feather|fur|flock|herd|extinction|endangered|habitat|fauna|amphibian|reptile|whale|frog)\b/i, /动物|物种|野生|栖息地|濒危|灭绝|家畜|牲畜|羽毛|哺乳|鸟类|昆虫|捕食/],
  [11, /\b(fashion|garment|clothing|cloth|fabric|textile|silk|velvet|wool|cotton|jewelry|jewellery|ornament|costume|apparel|luxury|trend|vogue|aesthetic|tailor|dress|wear|style|exquisite|blond)\b/i, /时尚|服装|衣裳|织物|面料|丝绸|珠宝|装饰|潮流|审美|穿搭|裁剪/],
  [18, /\b(war|warfare|battle|conflict|military|army|weapon|invasion|invade|defend|defence|defense|revolt|rebellion|siege|troop|soldier|combat|bomb|raid|triumph|defeat|victor|allegiance|hostile|tactic|rescue)\b/i, /战争|军事|冲突|武器|防卫|抵抗|叛乱|胜利|击败|突袭|救援|战略/],
  [9, /\b(sport|athletic|athlete|spectator|referee|tournament|championship|stadium|swimming|concert|trumpet|musical|opera|theatre|theater|cinema|movie|film|comedy|leisure|picnic|recreation)\b/i, /运动|体育|观众|裁判|比赛|游泳|音乐|电影|戏剧|休闲|娱乐|野餐/],
  [13, /\b(architecture|building|house|housing|apartment|flat|cottage|accommodation|room|bathroom|kitchen|entrance|corridor|hall|venue|monument|tower|bridge|harbour|facility|facilities|spacious|bookshop|shelter|dwelling)\b/i, /建筑|房屋|住宿|公寓|宽敞|场馆|大厅|走廊|港口|书店|设施/],
  [12, /\b(diet|dietary|nutrient|nutrition|food|meal|lunch|dinner|breakfast|fibre|fiber|digest|appetite|calorie|vitamin|protein|dairy|feast|banquet|cuisine|beverage|hunger|famine)\b/i, /饮食|营养|食物|消化|食欲|膳食|维生素|宴会|饥饿/],
  [22, /\b(annual|annually|monthly|daily|weekly|century|decade|era|epoch|dawn|dusk|twilight|midnight|contemporary|temporary|permanent|eternal|everlasting|hitherto|eventually|ultimately|subsequent|prior|chronological|duration|interval|frequency)\b/i, /每年|每月|每日|世纪|年代|黎明|黄昏|当代|永恒|迄今|最终|周期|频率/]
]

let zjCache = null

function ensureIndex(deck = words) {
  if (zjCache && (zjCache.deck === deck || (zjCache.deck.length === deck.length && deck.every((w,i) => w === zjCache.deck[i])))) return zjCache
  const byId = new Map()
  const reverseSyn = new Map()
  const bySharedSyn = new Map()
  const byGloss = new Map()
  const sceneMap = new Map()
  const sceneGroups = new Map(ZHENJING_SCENES.map(s => [s.id, []]))
  const clusterByWord = new Map()
  const glossary = new Map()
  const cleanTokens = zh => String(zh || '').replace(/^[a-z./]+\s*/i, '').replace(/（[^）]*）|\([^)]*\)/g, '')
    .split(/[，、；,;]/).map(s => s.trim()).filter(s => s.length >= 2)

  for (const c of SYNONYM_CLUSTERS) {
    for (const item of c.items) {
      const k = item.w.trim().toLowerCase()
      glossary.set(k, item)
      let arr = clusterByWord.get(k)
      if (!arr) { arr = []; clusterByWord.set(k, arr) }
      arr.push(c)
    }
  }

  for (const w of deck) {
    const k = w.word.trim().toLowerCase()
    byId.set(k, w)
    const clusterHit = clusterByWord.get(k)?.[0]
    let sceneId = clusterHit?.scene || 0
    if (!sceneId) {
      for (const [sid, enRe, zhRe] of keywordRules) {
        if (enRe.test(w.word) || zhRe.test(w.zh)) { sceneId = sid; break }
      }
    }
    if (!sceneId) sceneId = topicFallback[w.topic] || ((w.stage % 22) + 1)
    const scene = sceneByNumber.get(sceneId) || ZHENJING_SCENES[0]
    sceneMap.set(k, scene)
    sceneGroups.get(scene.id).push(w)

    for (const raw of w.syn || []) {
      const sk = raw.trim().toLowerCase()
      if (!sk || sk === k) continue
      let list = reverseSyn.get(sk)
      if (!list) { list = []; reverseSyn.set(sk, list) }
      list.push(w)
      const pk = (w.pos || '') + '|' + sk
      let shared = bySharedSyn.get(pk)
      if (!shared) { shared = []; bySharedSyn.set(pk, shared) }
      shared.push(w)
    }

    for (const tok of cleanTokens(w.zh)) {
      const gk = (w.pos || '') + '|' + tok
      let glist = byGloss.get(gk)
      if (!glist) { glist = []; byGloss.set(gk, glist) }
      glist.push(w)
    }
  }

  zjCache = {deck, byId, reverseSyn, bySharedSyn, byGloss, cleanTokens, sceneMap, sceneGroups, clusterByWord, glossary}
  return zjCache
}

export function sceneForWord(w, deck = words) {
  if (!w?.word) return ZHENJING_SCENES[0]
  const idx = ensureIndex(deck)
  const k = w.word.trim().toLowerCase()
  const cached = idx.sceneMap.get(k)
  if (cached) return cached
  const clusterHit = idx.clusterByWord.get(k)?.[0]
  if (clusterHit) return sceneByNumber.get(clusterHit.scene) || ZHENJING_SCENES[0]
  for (const [sid, enRe, zhRe] of keywordRules) {
    if (enRe.test(w.word) || zhRe.test(w.zh || '')) return sceneByNumber.get(sid) || ZHENJING_SCENES[0]
  }
  return sceneByNumber.get(topicFallback[w.topic] || 1) || ZHENJING_SCENES[0]
}

export function sceneSummary(deck = words) {
  const idx = ensureIndex(deck)
  return ZHENJING_SCENES.map(s => ({
    ...s,
    words: idx.sceneGroups.get(s.id) || [],
    count: (idx.sceneGroups.get(s.id) || []).length
  }))
}

const skillRole = {Reading:'阅读替换', Writing:'写作升级', Speaking:'口语地道', Listening:'听力辨义'}

// 为每张词卡生成 2–5 个带完整悬浮释义、搭配与辨析的同义替换项
export function richSynonymsFor(w, deck = words) {
  if (!w?.word) return []
  const idx = ensureIndex(deck)
  const key = w.word.trim().toLowerCase()
  const pos = w.pos || (w.zh?.match(/^[a-z]+\./)?.[0] || '')
  const cleanZh = (w.zh || '').replace(/^[a-z./]+\s*/i, '')
  const seen = new Set([key])
  const out = []

  function pushTerm(term, synIndex, hintItem, sourceRole) {
    const clean = String(term || '').trim()
    const tk = clean.toLowerCase()
    if (!clean || seen.has(tk)) return
    const deckCard = idx.byId.get(tk)
    if (deckCard && pos && deckCard.pos && deckCard.pos !== pos && synIndex < 0 && !hintItem) return
    seen.add(tk)
    const g = hintItem || idx.glossary.get(tk)
    const samePosCard = deckCard && (!pos || !deckCard.pos || deckCard.pos === pos) ? deckCard : null
    const itemPos = g?.pos || samePosCard?.pos || pos || 'phr.'
    const zh = g?.zh || samePosCard?.zh || (clean.includes(' ') ? '同义短语 · ' + cleanZh : itemPos + ' ' + cleanZh + '（近义）')
    const coll = g?.coll || samePosCard?.coll || (w.coll ? w.coll.replace(new RegExp('\\b' + w.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i'), clean) : '')
    const role = g?.role || sourceRole || skillRole[samePosCard?.skill || w.skill] || '语境替换'
    const nuance = g?.nuance || (samePosCard?.collZh ? '常见搭配：' + samePosCard.coll + '（' + samePosCard.collZh + '）' : '在「' + cleanZh + '」语境下可与 ' + w.word + ' 构成同义替换')
    out.push({
      term: clean,
      key: tk,
      zh,
      pos: itemPos,
      role,
      coll,
      nuance,
      synIndex,
      inDeck: !!samePosCard,
      example: samePosCard?.example || ''
    })
  }

  // 1. 保留词条自身 w.syn（确保原有的 synonym:j 索引 100% 兼容）
  ;(w.syn || []).forEach((t, j) => pushTerm(t, j, null, skillRole[w.skill]))

  // 2. 补充精选逻辑词群中的同组高频替换词
  for (const cluster of idx.clusterByWord.get(key) || []) {
    for (const item of cluster.items) {
      if (out.length >= 5) break
      pushTerm(item.w, -1, item, cluster.tag)
    }
  }

  // 3. 补充全词库反向同义词边与共链同义词（校验中文核心义项重叠，防止 deposit 押金 ↔ sediment 沉积物 等熟词多义串义）
  const zhOverlap = (a, b) => {
    const sa = a.replace(/^[a-z./]+\s*/i, '').replace(/[，、；,;\s（）()]/g, '')
    const sb = b.replace(/^[a-z./]+\s*/i, '').replace(/[，、；,;\s（）()]/g, '')
    for (const ch of sa) if (/[\u4e00-\u9fa5]/.test(ch) && sb.includes(ch)) return true
    return false
  }
  for (const peer of idx.reverseSyn.get(key) || []) {
    if (out.length >= 5) break
    if ((!pos || !peer.pos || peer.pos === pos) && zhOverlap(w.zh, peer.zh)) {
      pushTerm(peer.word, -1, null, skillRole[peer.skill] || '双向同义')
    }
  }
  for (const raw of w.syn || []) {
    if (out.length >= 4) break
    const shared = idx.bySharedSyn.get((w.pos || '') + '|' + raw.trim().toLowerCase()) || []
    for (const peer of shared) {
      if (out.length >= 4) break
      if (peer.word.toLowerCase() !== key && zhOverlap(w.zh, peer.zh)) {
        pushTerm(peer.word, -1, null, skillRole[peer.skill] || '同义词链')
      }
    }
  }

  // 4. 补充全词库同词性精准义项伙伴（例如同为 v. 维持 / n. 国家 / adj. 显著的）
  if (out.length < 3 && cleanZh) {
    for (const tok of idx.cleanTokens(w.zh)) {
      const peers = idx.byGloss.get((w.pos || '') + '|' + tok) || []
      if (peers.length > 1 && peers.length <= 10) {
        for (const peer of peers) {
          if (out.length >= 4) break
          if (peer.word.toLowerCase() !== key) pushTerm(peer.word, -1, null, skillRole[peer.skill] || '近义辨析')
        }
      }
      if (out.length >= 4) break
    }
  }

  return out
}

// 供全局「碰到了就可以看」悬浮卡查询任意词条或同义表达详情
export function wordPreviewData(term, deck = words, contextWord = null) {
  const idx = ensureIndex(deck)
  const k = String(term || '').trim().toLowerCase()
  if (!k) return null
  const card = idx.byId.get(k)
  const g = idx.glossary.get(k)
  if (!card && !g && !contextWord) return null
  const scene = card ? sceneForWord(card, deck) : (idx.clusterByWord.get(k)?.[0] ? sceneByNumber.get(idx.clusterByWord.get(k)[0].scene) : (contextWord ? sceneForWord(contextWord, deck) : null))
  const ipaMatch = /^\/([^/]+)\//.exec((card?.root || '').trim())
  const syns = card ? richSynonymsFor(card, deck).slice(0, 3).map(x => x.term) : (idx.clusterByWord.get(k)?.[0]?.items.map(x => x.w).filter(x => x.toLowerCase() !== k).slice(0, 3) || [])
  return {
    word: card?.word || g?.w || term,
    key: k,
    ipa: ipaMatch ? '/' + ipaMatch[1] + '/' : '',
    pos: g?.pos || card?.pos || '',
    zh: g?.zh || card?.zh || (contextWord ? '近义表达 · ' + contextWord.zh.replace(/^[a-z./]+\s*/i, '') : ''),
    coll: g?.coll || card?.coll || '',
    collZh: card?.collZh || '',
    nuance: g?.nuance || card?.hook || '',
    role: g?.role || skillRole[card?.skill] || '雅思核心',
    scene: scene ? `${scene.code} ${scene.title}` : '',
    syns,
    inDeck: !!card
  }
}

// A theme can contain opposites and related words. Pair only the sense used
// in this sentence with its paraphrase. Distractors refer to other rows of
// the same part of speech, so both directions use the same reviewed choices.
const practiceRows = {
  'c01-1': ['catastrophe', 'a devastating event', 'The flood became a national ___ when it destroyed most of the rice crop.', 'breakthrough conflict consensus'],
  'c01-2': ['degradation', 'a decline in quality', 'Researchers linked soil ___ to the loss of organic matter after years of intensive farming.', 'proportion altitude intake'],
  'c01-3': ['altitude', 'height above sea level', 'The campsite stood at an ___ of 2,400 metres, well above the valley floor.', 'expenditure intake orbit'],
  'c01-4': ['scarce', 'in short supply', 'After six months without rain, drinking water became ___ and the village introduced rationing.', 'abundant temporary accessible'],
  'c02-1': ['vegetation', 'plants in an area', 'The survey of riverside ___ recorded grasses, shrubs and several species of tree.', 'habitat heritage fabric'],
  'c02-2': ['cultivate', 'grow and tend', 'Families use small plots beside the river to ___ vegetables for the local market.', 'discard allocate acquire'],
  'c02-3': ['fertile', 'good for growing crops', 'A thick layer of nutrient-rich silt made the land so ___ that farmers could grow two crops a year.', 'scarce accessible durable'],
  'c03-1': ['preserve', 'keep intact', 'The park created a buffer zone to ___ the last remaining nesting sites.', 'jeopardise acquire discard'],
  'c03-2': ['jeopardise', 'put at risk', 'A road through the breeding grounds could ___ the survival of the birds.', 'preserve foster stimulate'],
  'c03-3': ['habitat', 'natural home of a species', 'Old trees provide a suitable ___ for insects that depend on decaying wood.', 'orbit ancestor occupation'],
  'c04-1': ['orbit', 'path around a body in space', 'The satellite completes one ___ around Earth every ninety minutes.', 'altitude conflict breakthrough'],
  'c04-2': ['propel', 'drive forwards', 'Engineers fitted an extra motor to ___ the spacecraft towards Mars.', 'preserve restrict acquire'],
  'c05-1': ['compulsory', 'required by the rules', 'Attendance at the safety workshop is ___ for all students entering the laboratory.', 'beneficial temporary crucial'],
  'c05-2': ['acquire', 'gain through learning', 'By interviewing residents, students can ___ practical research skills.', 'allocate discard impose'],
  'c06-1': ['hypothesis', 'a testable explanation', 'To test their ___ that light affects germination, the researchers placed half the seeds in darkness.', 'consensus legislation conflict'],
  'c06-2': ['breakthrough', 'a major advance', 'The first battery to last a full year marked a ___ in the design of remote sensors.', 'catastrophe proportion hypothesis'],
  'c07-1': ['heritage', 'traditions inherited from the past', 'Local schools teach traditional weaving to keep the cultural ___ of the island alive.', 'vegetation legislation consensus'],
  'c08-1': ['nuance', 'a subtle difference in meaning', 'The translation preserved every fact but lost a ___ of the original greeting that conveyed respect.', 'conflict consensus proportion'],
  'c08-2': ['consensus', 'general agreement', 'After three rounds of talks, the committee reached a ___ on how to divide the funds.', 'conflict hypothesis breakthrough'],
  'c09-1': ['unwind', 'relax after a busy day', 'After a demanding day on the track, the athletes like to ___ by listening to music.', 'soar decline compete'],
  'c10-1': ['durable', 'able to withstand wear', 'The chairs proved so ___ that they survived ten years of daily use without repairs.', 'temporary fertile scarce'],
  'c11-1': ['fabric', 'textile material', 'The designer chose a light cotton ___ for the summer jackets.', 'heritage vegetation habitat'],
  'c12-1': ['intake', 'amount consumed', 'Participants recorded their daily water ___ by measuring every drink.', 'expenditure altitude proportion'],
  'c13-1': ['accommodation', 'a place to stay', 'The college offers furnished ___ to visiting students who need a room for a month.', 'occupation legislation habitat'],
  'c14-1': ['accessible', 'easy to reach', 'A new bus route made the railway station more ___ to people without cars.', 'scarce renowned adverse'],
  'c15-1': ['allocate', 'set aside for a purpose', 'The council will ___ ten per cent of its budget to public libraries.', 'discard impose acquire'],
  'c16-1': ['proportion', 'share of the total', 'The ___ of commuters travelling by bicycle rose from one in ten to one in four.', 'intake expenditure altitude'],
  'c16-2': ['expenditure', 'money spent', 'The city cut annual ___ on street lighting by switching to more efficient bulbs.', 'intake proportion legislation'],
  'c17-1': ['legislation', 'laws enacted by a government', 'Parliament passed new ___ requiring companies to publish their emissions data.', 'consensus conflict expenditure'],
  'c18-1': ['conflict', 'a clash of interests', 'The two groups both claimed the same land, leading to open ___ between them.', 'consensus heritage legislation'],
  'c19-1': ['ancestor', 'an earlier member of a family line', 'The sisters traced their family tree back to a common ___ who lived in 1720.', 'occupation heritage habitat'],
  'c20-1': ['mitigate', 'make less severe', 'The flood walls cannot prevent every flood, but they can ___ the damage to nearby homes.', 'stimulate preserve impose'],
  'c20-2': ['foster', 'encourage the development of', 'The school formed mixed-age teams to ___ cooperation between younger and older pupils.', 'jeopardise discard impose'],
  'c21-1': ['chronic', 'persisting for a long time', 'What began as a brief shortage of housing became a ___ problem that lasted decades.', 'temporary beneficial renowned'],
  'c21-2': ['temperament', 'natural pattern of emotional responses', 'The twins differ in ___, as one stays calm while the other becomes anxious very quickly.', 'occupation heritage habitat'],
  'c22-1': ['annually', 'once a year', 'The prize is awarded ___, at a ceremony held every September.', 'monthly weekly daily'],
  'c22-2': ['crucial', 'essential to the outcome', 'The final vote was ___ because it alone determined whether the bill would pass.', 'temporary compulsory apparent'],
  'cx-01': ['soar', 'rise very sharply', 'With demand far above supply, prices are expected to ___ from £20 to £80 in a month.', 'plummet decline fluctuate'],
  'cx-02': ['plummet', 'fall very sharply', 'After the factory closed, daily output was forecast to ___ from 900 units to 40 overnight.', 'soar fluctuate stabilise'],
  'cx-03': ['tackle', 'take action to deal with', 'The city introduced late-night buses to ___ the problem of overcrowding on the last train.', 'preserve stimulate impose'],
  'cx-04': ['conducive', 'likely to help something happen', 'A quiet classroom with few distractions is ___ to independent study.', 'adverse accessible apparent'],
  'cx-05': ['adverse', 'unfavourable', 'The committee postponed the race because of ___ weather conditions, including strong winds.', 'beneficial temporary durable'],
  'cx-06': ['endorse', 'express public support for', 'After reviewing the evidence, all five unions agreed to ___ the proposal in a joint statement of support.', 'jeopardise discard mitigate'],
  'cx-07': ['dispute', 'challenge the accuracy of', 'Citing errors in the survey, several researchers now ___ the claim that all households benefited.', 'endorse acquire foster'],
  'cx-08': ['occupation', 'job or type of work', 'On the registration form, he listed his ___ as civil engineer.', 'temperament ancestor heritage'],
  'cx-09': ['sophisticated', 'technically advanced', 'The laboratory uses ___ sensors capable of detecting tiny changes in pressure.', 'temporary compulsory scarce'],
  'cx-10': ['apparent', 'easy to notice', 'The difference became ___ only when the two maps were placed side by side.', 'crucial temporary chronic'],
  'cx-11': ['abundant', 'available in large quantities', 'Rainfall is so ___ in this valley that the reservoirs rarely run dry.', 'scarce adverse temporary'],
  'cx-12': ['temporary', 'lasting for a limited period', 'The council provided ___ shelter for two weeks while the permanent homes were repaired.', 'durable renowned compulsory'],
  'cx-13': ['renowned', 'widely admired and well known', 'The town is ___ for its glassware, which is on display in museums around the world.', 'accessible sophisticated crucial'],
  'cx-14': ['instil', 'gradually teach a value or attitude', 'By returning every lost item, teachers hope to ___ a sense of honesty in their pupils.', 'jeopardise discard mitigate'],
  'cx-15': ['impose', 'introduce as a binding rule', 'The council plans to ___ a ban on cars in the square from next April.', 'discard mitigate acquire'],
  'cx-16': ['discard', 'throw away', 'The repair scheme encourages residents to fix old appliances rather than ___ them.', 'preserve acquire allocate']
}

const mainCards = new Set(words)
const definitions = new Map(Object.values(practiceRows).map(([word,meaning]) => [word,meaning]))
for (const [word,meaning] of Object.entries({
  stimulate:'make more active', restrict:'put limits on', beneficial:'having a good effect',
  decline:'go down', compete:'try to win', fluctuate:'move up and down', stabilise:'become steady',
  monthly:'once a month', weekly:'once a week', daily:'once a day'
})) definitions.set(word,meaning)

function curatedQuestion(cluster, idx, upgrade) {
  const [word, meaning, gap, other] = practiceRows[cluster.id]
  const item = cluster.items.find(x => x.w === word)
  const sentence = gap.replace('___',word)
  const choices = [word,...other.split(' ')]
  // Extra words are practice-only. Never grade a related anchor, another
  // part of speech or an imported homograph for a question about this sense.
  const card = idx.byId.get(word)
  const wordObj = card && card.pos === item.pos && mainCards.has(card) ? card : null
  return {
    id: (upgrade ? 'up-' : 'rd-') + cluster.id,
    clusterTitle: cluster.title,
    scene: sceneByNumber.get(cluster.scene),
    prompt: upgrade ? `哪个词能表达 “${meaning}” 并补全句子？` : `句中的 “${word}” 最接近哪个意思？`,
    context: upgrade ? gap : sentence,
    hint: upgrade ? '结合句意和搭配选词' : '按这句话中的意思选择释义',
    answer: upgrade ? word : meaning,
    options: upgrade ? choices : choices.map(w => definitions.get(w)),
    explanation: `${word} · ${item.zh.replace(/；/g,'，')} · ${meaning}。${sentence}`,
    wordObj
  }
}

export function buildSynonymDrills(mode = 'reading', deck = words, sceneFilter = 0) {
  const idx = ensureIndex(deck)
  const poolClusters = SYNONYM_CLUSTERS.filter(c => !sceneFilter || c.scene === sceneFilter)
  const questions = poolClusters.map(c => curatedQuestion(c, idx, mode === 'upgrade'))
  if (mode === 'upgrade') return questions
  // Exclude the other meanings of this headword and any answers visible
  // in the sentence. Read the source card, never a list position.
  const candidates = sceneFilter ? idx.sceneGroups.get(sceneFilter) || [] : deck
  const seen = new Set(questions.map(q => q.wordObj?.word))
  let count = 0
  for (const w of candidates) {
    if (count >= 24) break
    if (!w.syn?.length || !w.example || seen.has(w.word)) continue
    const context = w.example.toLowerCase()
    const inContext = term => context.includes(term.trim().toLowerCase())
    const answer = w.syn.find(term => term.trim() && !inContext(term))
    if (!answer) continue
    const excluded = new Set([w.word,...w.syn].map(term => term.toLowerCase()))
    const picks = []
    for (let j = 0; j < deck.length && picks.length < 3; j++) {
      const peer = deck[(count * 97 + j) % deck.length]
      if (peer.pos !== w.pos || !peer.syn?.[0] || excluded.has(peer.word.toLowerCase())) continue
      const choice = peer.syn[0]
      if (!choice.trim() || excluded.has(choice.toLowerCase()) || inContext(choice)) continue
      picks.push(choice)
      excluded.add(choice.toLowerCase())
      excluded.add(peer.word.toLowerCase())
    }
    if (picks.length < 3) continue
    questions.push({
      id: 'dk-' + w.word, clusterTitle: w.topic, scene: sceneForWord(w, deck),
      prompt: `句中的 “${w.word}” 最接近哪个意思？`,
      context: w.example, hint: '留意前后文中的搭配', answer, options: [answer, ...picks],
      explanation: `${w.word}（${w.zh}）↔ ${answer} · 常见搭配 ${w.coll}`,
      wordObj: w
    })
    count++
  }
  return questions
}

const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const shuffleLocal = a => {
  a = a.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// 独立一级模块：「同义词训练」（词群图谱 + 碰一碰速查 + 三大专项互动刷题）
export function renderSynonymHub(root, s, helpers) {
  const controller = new AbortController()
  const deck = helpers.deck()
  const idx = ensureIndex(deck)
  const scenes = sceneSummary(deck)
  let activeTag = '全部'
  let activeScene = helpers.initialScene || 0
  let query = ''
  let drill = null

  function masteredPairsCount() {
    let n = 0
    for (const c of SYNONYM_CLUSTERS) {
      if (c.items.some(it => s.cards?.[it.w.toLowerCase()]?.mastered)) n++
    }
    return n
  }

  function filteredClusters() {
    const q = query.trim().toLowerCase()
    const base = SYNONYM_CLUSTERS.filter(c => {
      if (activeScene && c.scene !== activeScene) return false
      if (activeTag !== '全部' && c.tag !== activeTag) return false
      if (!q) return true
      return c.title.toLowerCase().includes(q) ||
        c.items.some(it => it.w.toLowerCase().includes(q) || it.zh.toLowerCase().includes(q) || it.coll.toLowerCase().includes(q))
    })
    // 无论默认浏览、按场景筛选还是搜索，都将词库中的多维同义词链补充进来，保证词群充沛！
    const extra = []
    const pool = activeScene ? (idx.sceneGroups.get(activeScene) || []) : deck
    const hits = pool.filter(w => {
      if (!q) return (w.syn?.length >= 2) || (richSynonymsFor(w, deck).length >= 2)
      return w.word.toLowerCase().includes(q) || w.zh.toLowerCase().includes(q) || w.syn.some(t => t.toLowerCase().includes(q))
    }).slice(0, q ? 30 : (activeScene ? 24 : 36))
    const coveredWords = new Set(base.flatMap(c => c.items.map(it => it.w.toLowerCase())))
    for (const w of hits) {
      if (coveredWords.has(w.word.toLowerCase())) continue
      const rich = richSynonymsFor(w, deck)
      if (!rich.length) continue
      const sc = sceneForWord(w, deck)
      const tag = skillRole[w.skill] || '阅读替换'
      if (activeTag !== '全部' && tag !== activeTag) continue
      coveredWords.add(w.word.toLowerCase())
      for (const r of rich) coveredWords.add(r.key)
      extra.push({
        id: 'auto-' + w.word,
        scene: sc.id,
        tag,
        title: w.zh.replace(/^[a-z./]+\s*/i, '').split(/[，；,]/)[0] + ' · 同义组',
        anchor: w.word,
        auto: true,
        items: [
          {w: w.word, zh: w.zh, pos: w.pos, role: '词库主词', coll: w.coll, nuance: w.hook},
          ...rich.map(r => ({w: r.term, zh: r.zh, pos: r.pos, role: r.role, coll: r.coll, nuance: r.nuance}))
        ]
      })
    }
    return [...base, ...extra]
  }

  function logAnswer(card,rating) {
    drill.saveFailed = false
    if (!card) drill.extra++
    else if (helpers.record(card,rating,drill.mode === 'upgrade' ? 'write' : 'read')) drill.saved++
    else { drill.unsaved++; drill.saveFailed = true }
  }

  function creditSummary() {
    const notes = [`已记入学习记录 ${drill.saved} 题`]
    if (drill.extra) notes.push(`拓展词 ${drill.extra} 题仅本轮练习`)
    if (drill.unsaved) notes.push(`未保存 ${drill.unsaved} 题`)
    return `<p class="zj-credit">${notes.join(' · ')}</p>`
  }

  function startDrill(mode, clusterId = '') {
    const counts = {saved:0, extra:0, unsaved:0}
    if (mode === 'match') {
      const selected = SYNONYM_CLUSTERS.filter(c => !activeScene || c.scene === activeScene)
      const more = selected.length < 4 ? shuffleLocal(SYNONYM_CLUSTERS.filter(c => c.scene !== activeScene)) : []
      const pairs = [...shuffleLocal(selected),...more].slice(0,4).map(c => curatedQuestion(c, idx, true))
      drill = {
        ...counts, mode, pairs, mixed: !!more.length,
        rightOrder: shuffleLocal(pairs.map((_, i) => i)),
        picked: null, done: new Set(), misses: 0
      }
      return draw()
    }
    let pool = buildSynonymDrills(mode, deck, clusterId ? 0 : activeScene)
    if (clusterId) {
      const target = pool.filter(q => q.id.endsWith(clusterId))
      if (target.length) pool = [...target, ...shuffleLocal(pool.filter(q => !q.id.endsWith(clusterId))).slice(0, 5)]
    } else {
      pool = shuffleLocal(pool).slice(0, 8)
    }
    if (!pool.length) { helpers.toast('暂无匹配题目，已切换全部场景'); pool = shuffleLocal(buildSynonymDrills(mode, deck, 0)).slice(0, 8) }
    drill = {
      ...counts, mode,
      list: pool.map(q => ({...q, options: shuffleLocal(q.options)})),
      i: 0,
      chosen: null,
      rightCount: 0
    }
    draw()
  }

  function drawDrill() {
    if (drill.mode === 'match') {
      if (drill.done.size === drill.pairs.length) {
        return `<section class="box finish zj-finish">
          <div class="zj-badge-big">${icon('link', 28)}</div>
          <h1>同义速配完成</h1>
          <p>配对 ${drill.pairs.length} 组高频替换 · ${drill.misses ? '失误 ' + drill.misses + ' 次' : '零失误满贯'}</p>
          ${creditSummary()}
          <div class="actions center">
            <button type="button" class="btn light" data-zj="exit-drill">返回词群馆</button>
            <button type="button" class="btn" data-zj="drill:match">再来一组 ${icon('right', 16)}</button>
          </div>
        </section>`
      }
      const leftCol = drill.pairs.map((p, i) => {
        const on = drill.picked?.[0] === 'L' && drill.picked[1] === i
        return `<button type="button" class="answer zj-pair ${on ? 'chosen' : ''}" data-zj="pair:L:${i}" ${drill.done.has(i) ? 'disabled' : ''}>
          <b lang="en">${esc(p.answer)}</b><small>${esc(idx.glossary.get(p.answer).pos)}${p.wordObj ? '' : ' · 拓展词'}</small>
        </button>`
      }).join('')
      const rightCol = drill.rightOrder.map(i => {
        const p = drill.pairs[i]
        const on = drill.picked?.[0] === 'R' && drill.picked[1] === i
        return `<button type="button" class="answer zj-pair ${on ? 'chosen' : ''}" data-zj="pair:R:${i}" ${drill.done.has(i) ? 'disabled' : ''}>
          <b lang="en">${esc(definitions.get(p.answer))}</b>
        </button>`
      }).join('')
      return `<section class="study zj-drill">
        <div class="row"><button type="button" class="tool" data-zj="exit-drill" aria-label="返回">${icon('back', 18)}</button><b>同义词群速配</b><span>${drill.done.size} / ${drill.pairs.length}</span></div>
        <div class="track"><div style="width:${drill.done.size * 100 / drill.pairs.length}%"></div></div>
        <div class="box quiz">
          <p class="zj-sub">将左侧单词与右侧英文释义配对。拓展词不计入学习记录。${drill.mixed ? '本场景不足四组，已补充其他场景。' : ''}</p>
          <div class="columns"><div>${leftCol}</div><div>${rightCol}</div></div>
        </div>
      </section>`
    }

    if (drill.i >= drill.list.length) {
      return `<section class="box finish zj-finish">
        <div class="zj-badge-big">${icon('spark', 28)}</div>
        <h1>${drill.mode === 'upgrade' ? '写作升级特训完成' : '阅读替换特训完成'}</h1>
        <p>答对 ${drill.rightCount} / ${drill.list.length} 题</p>
        ${creditSummary()}
        <div class="actions center">
          <button type="button" class="btn light" data-zj="exit-drill">返回词群馆</button>
          <button type="button" class="btn" data-zj="drill:${drill.mode}">继续下一组 ${icon('right', 16)}</button>
        </div>
      </section>`
    }
    const q = drill.list[drill.i]
    const answered = drill.chosen !== null
    return `<section class="study zj-drill">
      <div class="row">
        <button type="button" class="tool" data-zj="exit-drill" aria-label="返回">${icon('back', 18)}</button>
        <b>${drill.mode === 'upgrade' ? '写作平替升级' : '阅读同义替换'}</b>
        <span>${drill.i + 1} / ${drill.list.length}</span>
      </div>
      <div class="track"><div style="width:${(drill.i + (answered ? 1 : 0)) * 100 / drill.list.length}%"></div></div>
      <article class="box quiz zj-quiz-card">
        <div class="zj-q-tags">
          <span class="zj-pill">${esc(q.scene?.code || '场景')} · ${esc(q.scene?.title || q.clusterTitle)}</span>
          <span class="zj-pill soft">${esc(q.clusterTitle)}</span>
          ${q.wordObj ? '' : '<span class="zj-pill">拓展词 · 不计入学习记录</span>'}
        </div>
        <h2>${esc(q.prompt)}</h2>
        <p class="zj-q-ctx" lang="en">${esc(q.context)}</p>
        <div class="choices">
          ${q.options.map((opt, idxOpt) => {
            const isRight = opt === q.answer
            const isPicked = drill.chosen === opt
            const cls = answered ? (isRight ? 'right-ans' : isPicked ? 'wrong-ans' : '') : ''
            return `<button type="button" class="answer ${cls}" data-zj="pick:${idxOpt}" ${answered ? 'disabled' : ''}><span lang="en">${esc(opt)}</span></button>`
          }).join('')}
        </div>
        ${answered ? `<div class="zj-explain ${drill.chosen === q.answer ? 'ok' : 'bad'}">
          <b>${drill.chosen === q.answer ? '✓ 命中同义替换' : '✕ 参考答案　' + esc(q.answer)}</b>
          <p>${esc(q.explanation)}</p>
          ${drill.saveFailed ? '<p role="status">本题未保存，请先检查本地存储。</p>' : ''}
          <button type="button" class="btn" data-zj="next-q">下一题 ${icon('right', 16)}</button>
        </div>` : `<small class="zj-hover-tip">${esc(q.hint)}</small>`}
      </article>
    </section>`
  }

  function draw() {
    if (controller.signal.aborted) return
    if (drill) {
      root.innerHTML = drawDrill()
      return
    }
    const clusters = filteredClusters()
    const tags = ['全部', '阅读替换', '写作升级', '口语地道', '逻辑词群']
    const activeSceneObj = activeScene ? sceneByNumber.get(activeScene) : null

    root.innerHTML = `<div class="zj-hub">
      <header class="zj-hero box">
        <div class="zj-hero-main">
          <div class="zj-eyebrow">${icon('link', 15)} 按场景辨析近义词，练习同义替换</div>
          <h1>同义词训练馆</h1>
          <div class="zj-metrics">
            <span data-tip="按22 大经典考场主题归类全词库"><b>22</b> 大场景</span>
            <span data-tip="精选高频逻辑词群 + 3,080 核心词双向同义网络"><b>${SYNONYM_CLUSTERS.length}+</b> 核心词群 · <b>3,080</b> 关联词</span>
            <span data-tip="包含至少 1 个已掌握单词的重点同义词群数">已点亮 <b>${masteredPairsCount()}</b> 组</span>
          </div>
        </div>
        <div class="zj-modes">
          <button type="button" class="zj-mode-card mint" data-zj="drill:reading" data-tip="结合场景例句辨认近义表达">
            <i class="tile mint">${icon('book', 20)}</i>
            <div><b>阅读替换快选</b><small>语境辨义 · 4 选 1</small></div>
          </button>
          <button type="button" class="zj-mode-card violet" data-zj="drill:upgrade" data-tip="读英文释义，选出适合这句话的书面表达">
            <i class="tile violet">${icon('spark', 20)}</i>
            <div><b>写作平替升级</b><small>英文释义 · 选词填空</small></div>
          </button>
          <button type="button" class="zj-mode-card sky" data-zj="drill:match" data-tip="将四个单词与各自的英文释义配对">
            <i class="tile sky">${icon('link', 20)}</i>
            <div><b>同义词群速配</b><small>左右连线 · 练反应</small></div>
          </button>
        </div>
      </header>

      <section class="zj-toolbar">
        <div class="zj-tags" role="tablist" aria-label="同义词用途筛选">
          ${tags.map(t => `<button type="button" class="chip ${activeTag === t ? 'on' : ''}" data-zj="tag:${t}">${t}</button>`).join('')}
          <div class="zj-search-wrap">
            <input type="search" id="zj-search" value="${esc(query)}" placeholder="搜单词 / 中文 / 搭配，碰一碰即看辨析…" aria-label="搜索同义词群">
          </div>
        </div>
        <div class="zj-scenes" aria-label="雅思词汇 22 大场景">
          <button type="button" class="zj-scene-pill ${activeScene === 0 ? 'on' : ''}" data-zj="scene:0">全部 22 场景</button>
          ${scenes.map(sc => `<button type="button" class="zj-scene-pill ${activeScene === sc.id ? 'on' : ''}" data-zj="scene:${sc.id}" data-tip="${esc(sc.focus + ' · ' + sc.cue + '（共 ' + sc.count + ' 词）')}">
            <em>${sc.code}</em>${esc(sc.title)}<small>${sc.count}</small>
          </button>`).join('')}
        </div>
        ${activeSceneObj ? `<div class="zj-scene-bar">
          <div><b>${activeSceneObj.code} · ${esc(activeSceneObj.title)}</b><span>${esc(activeSceneObj.focus)} · ${esc(activeSceneObj.cue)}</span></div>
          <button type="button" class="btn light zj-scene-study" data-zj="study-scene:${activeSceneObj.id}">刷本场景词卡（${scenes[activeSceneObj.id - 1].count} 词）${icon('right', 15)}</button>
        </div>` : ''}
      </section>

      <section class="zj-grid" aria-label="同义词词群列表">
        ${clusters.length ? clusters.map(c => {
          const sc = sceneByNumber.get(c.scene)
          return `<article class="box zj-card">
            <div class="zj-card-head">
              <div class="zj-card-meta">
                <span class="zj-pill" data-tip="${esc((sc?.focus || '') + ' · ' + (sc?.cue || ''))}">${esc(sc?.code || '场景')} ${esc(sc?.title || '')}</span>
                <span class="zj-pill role">${esc(c.tag)}</span>
              </div>
              ${c.auto ? '' : `<button type="button" class="tool zj-mini-play" data-zj="cluster-drill:${c.id}" data-tip="单独针对「${esc(c.title)}」词群测一轮" aria-label="练习${esc(c.title)}">${icon('target', 17)}</button>`}
            </div>
            <h3>${esc(c.title)}</h3>
            <div class="zj-chain">
              ${c.items.map((it, k) => {
                const learned = s.cards?.[it.w.toLowerCase()]?.mastered
                return `<button type="button" class="zj-word-chip ${k === 0 ? 'anchor' : ''} ${learned ? 'mastered' : ''}"
                  data-zj="word:${esc(it.w)}"
                  data-preview-word="${esc(it.w)}"
                  data-preview-zh="${esc(it.zh)}"
                  data-preview-coll="${esc(it.coll || '')}"
                  data-preview-role="${esc(it.role || c.tag)}"
                  data-preview-nuance="${esc(it.nuance || '')}">
                  <span lang="en">${esc(it.w)}</span>
                  <small>${esc(it.zh.replace(/^[a-z./]+\s*/i, '').split(/[，；,（]/)[0])}</small>
                </button>`
              }).join('')}
            </div>
          </article>`
        }).join('') : `<div class="box zj-empty"><p>没有找到匹配的词群，试试清空筛选或搜索其他关键词。</p><button type="button" class="btn light" data-zj="reset">重置筛选</button></div>`}
      </section>
    </div>`
  }

  root.addEventListener('click', e => {
    const btn = e.target.closest('[data-zj]')
    if (!btn) return
    const parts = btn.dataset.zj.split(':')
    const act = parts[0], arg = parts[1], arg2 = parts[2]

    if (act === 'tag') { activeTag = arg; draw(); return }
    if (act === 'scene') { activeScene = Number(arg); draw(); return }
    if (act === 'reset') { activeTag = '全部'; activeScene = 0; query = ''; draw(); return }
    if (act === 'study-scene') {
      const list = idx.sceneGroups.get(Number(arg)) || []
      if (list.length) helpers.startWords(list.slice(0, s.goal || 25), `${sceneByNumber.get(Number(arg)).code} · ${sceneByNumber.get(Number(arg)).title}`)
      return
    }
    if (act === 'drill') { startDrill(arg); return }
    if (act === 'cluster-drill') { startDrill('reading', arg); return }
    if (act === 'exit-drill') { drill = null; draw(); return }
    if (act === 'word') {
      helpers.speak(arg)
      const hit = idx.byId.get(arg.toLowerCase())
      if (hit) helpers.toast(`${hit.word} · ${hit.zh}`)
      return
    }
    if (act === 'pick' && drill && drill.chosen === null) {
      document.getElementById('hoverCard')?.setAttribute('hidden', '')
      const q = drill.list[drill.i]
      const picked = q.options[Number(arg)]
      drill.chosen = picked
      const ok = picked === q.answer
      if (ok) drill.rightCount++
      logAnswer(q.wordObj, ok ? 1 : 3)
      draw()
      return
    }
    if (act === 'next-q' && drill) {
      drill.i++
      drill.chosen = null
      draw()
      return
    }
    if (act === 'pair' && drill?.mode === 'match') {
      const side = arg, index = Number(arg2)
      if (drill.done.has(index)) return
      if (!drill.picked || drill.picked[0] === side) {
        drill.picked = [side, index]
        draw()
        return
      }
      const ok = drill.picked[1] === index
      drill.picked = null
      if (ok) {
        drill.done.add(index)
        logAnswer(drill.pairs[index].wordObj, 1)
      } else {
        drill.misses++
        helpers.toast('这组意思不同，请再读一遍释义')
      }
      draw()
    }
  }, {signal: controller.signal})

  root.addEventListener('input', e => {
    if (e.target.id !== 'zj-search') return
    query = e.target.value
    const pos = e.target.selectionStart
    draw()
    const nextInput = root.querySelector('#zj-search')
    if (nextInput) {
      nextInput.focus()
      try { nextInput.setSelectionRange(pos, pos) } catch {}
    }
  }, {signal: controller.signal})

  draw()
  return () => controller.abort()
}
