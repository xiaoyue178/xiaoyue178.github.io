// Original PDF bindings are preserved. The three omitted items have been
// assigned with the user's approval: 17 → strategy, 21 → architecture,
// 32 → coaching. Normalize each dimension to 20 before the PDF's band mapping.
export const dimensions = [
  {name:'战略布道力',short:'战略布道',ids:[4,9,17,25,35],icon:'flag',role:'资源编排者',title:'战略布道者',persona:'公司 AI 战略发言人，高层资源沟通桥梁',scene:'经营会输出完整三年规划，独立撰写专项资金、人才编制申请，协调多业务资源冲突。',gap:'长期打磨标准化落地模板、单人小试点繁琐枯燥。',desc:'从业务价值出发，连接战略、预算与资源。'},
  {name:'超级个体力',short:'超级个体',ids:[3,11,19,27],icon:'bolt',role:'组织架构设计者',title:'超级个体型',persona:'单人 AI 创新救火特种兵，无资源闭环落地',scene:'无人无预算独立跑通完整业务试点，各类技术难题自行解决。',gap:'一线培训、通俗业务话术耐心不足。',desc:'自主探索，把创新想法推进到落地闭环。'},
  {name:'业务翻译力',short:'业务翻译',ids:[2,10,18,26],icon:'chat',role:'三维治理者',title:'业务翻译官',persona:'业务 & 技术双语翻译，填平需求鸿沟',scene:'梳理模糊需求，转化技术语言给业务。',gap:'高层战略、合规体系思考不足。',desc:'读懂真实需求，让业务与技术彼此理解。'},
  {name:'产品规划力',short:'产品规划',ids:[5,12,20,36],icon:'layers',role:'人机协同管理者',title:'产品经理型',persona:'AI 场景标准化搭建师，批量复制能手',scene:'沉淀通用工作流，带团队搭建流程模板。',gap:'高层资源、合规管控偏弱。',desc:'沉淀工作流与模板，让好方法持续复用。'},
  {name:'技术架构力',short:'技术架构',ids:[6,13,21,28,29],icon:'cube',role:'组织架构设计者',title:'技术架构师',persona:'底层底座总设计师，风险预判专家',scene:'大模型、算力多方案评估，提前规避技术隐患。',gap:'讲业务收益、安抚员工不擅长。',desc:'设计稳健技术底座，提前识别落地瓶颈。'},
  {name:'数据合规力',short:'数据合规',ids:[1,14,22,30],icon:'shield',role:'三维治理者',title:'数据守门人',persona:'企业 AI 安全防火墙，合规守护者',scene:'管控外网 AI，搭建分级审核体系。',gap:'单兵创新、争取资源偏弱。',desc:'建立数据使用边界，守护企业安全底线。'},
  {name:'变革催化力',short:'变革催化',ids:[7,15,23,31],icon:'spark',role:'资源编排者',title:'变革催化师',persona:'中层阻力平衡专家',scene:'测算减负收益，化解中层抵触，搭建共赢机制。',gap:'零基础员工分层带教投入少。',desc:'协调权责与利益，让改变在组织里发生。'},
  {name:'赋能教练力',short:'赋能教练',ids:[8,16,24,32,33,34],icon:'people',role:'人机协同管理者',title:'赋能教练',persona:'全员 & 下属启蒙导师，招聘培育负责人',scene:'新人一对一带教，设计下属成长计划，面试筛选潜力人才。',gap:'单兵创新、大额资源申请弱。',desc:'陪伴团队成长，让更多人用好 AI。'}
];

export function evaluate(answers) {
  if(Object.keys(answers).length!==36 || Array.from({length:36},(_,i)=>i+1).some(id=>!Number.isInteger(answers[id]) || answers[id]<0 || answers[id]>4)) throw new Error('请完成全部题目后再提交。');
  return dimensions.map(d=>{
    const points=d.ids.map(id=>4-answers[id]);
    const normalized=points.reduce((a,b)=>a+b,0)/(d.ids.length*4)*20;
    // Continuous normalized intervals: 0; (0,5]; (5,10]; (10,15]; (15,20].
    const value=normalized===0?0:normalized<=5?2:normalized<=10?5:normalized<=15?8:10;
    return {value,level:value>=8?'高分':value>=5?'中等':'薄弱',conflict:Math.max(...points)-Math.min(...points)>=4};
  });
}

export function shuffle(items) {
  const result=[...items];
  for(let i=result.length-1;i>0;i--) {
    const random=new Uint32Array(1); crypto.getRandomValues(random);
    const j=Math.floor((random[0]/4294967296)*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}
