import {dimensions, evaluate, shuffle} from './model.js';
import {questions} from './questions.js';

export const VERSION='aipti-2026-12-v2';
export const roles=['业务管理 / 业务骨干','IT、算法、技术研发类','数据治理、风控合规类','项目运营、培训、综合职能','其他跨界岗位'];
const animals=[
  {name:'远见鹰',english:'EAGLE',color:'#7de7ef',tagline:'让好想法，找到前进的方向。',tags:['战略视野','资源连接'],symbol:'路线图'},
  {name:'独行豹',english:'PANTHER',color:'#b394ff',tagline:'一个人，也能跑通一个新可能。',tags:['自主探索','闭环落地'],symbol:'便携电脑'},
  {name:'灵巧狐',english:'FOX',color:'#ffaa75',tagline:'把业务的想法，译成技术的答案。',tags:['需求洞察','双向沟通'],symbol:'沟通耳麦'},
  {name:'筑梦狸',english:'BEAVER',color:'#ffd85c',tagline:'把一次好方法，变成无数次好用。',tags:['流程设计','资产复用'],symbol:'工作流蓝图'},
  {name:'智构鸮',english:'OWL',color:'#8dbbff',tagline:'搭好稳健底座，让创新走得更远。',tags:['稳健底座','风险预判'],symbol:'结构立方体'},
  {name:'守护龟',english:'TURTLE',color:'#8be5bf',tagline:'守住安全边界，才能放心向前。',tags:['数据治理','合规守护'],symbol:'防护盾牌'},
  {name:'破局象',english:'ELEPHANT',color:'#eea0e8',tagline:'让不同的力量，一起推动改变。',tags:['协作共赢','化解阻力'],symbol:'变革扩音器'},
  {name:'共鸣豚',english:'DOLPHIN',color:'#d7f574',tagline:'陪更多人上手，让团队一起进步。',tags:['耐心带教','团队成长'],symbol:'陪伴手势'}
];
export const profiles=dimensions.map(({ids,icon,...d},i)=>({...d,...animals[i],id:i,dimension:d.name}));
// Preserve the original dimension name separately from the animal name.
profiles.forEach((p,i)=>{p.dimension=dimensions[i].name;});
export function publicConfig(){return {version:VERSION,roles,profiles};}
export function newSession(){return {...publicConfig(),session_id:crypto.randomUUID(),order:shuffle(questions.map(q=>q.id)),option_order:Object.fromEntries(questions.map(q=>[q.id,shuffle([0,1,2,3,4])])),questions};}
export function validatePayload(body){
  if(body.version!==VERSION)return {status:409,code:'VERSION_CHANGED',message:'测评内容已更新，请重新开始。'};
  if(!Number.isInteger(body.role)||body.role<0||body.role>=roles.length)return {status:400,code:'INVALID_ROLE',message:'请先选择你的核心工作岗位。'};
  if(!body.answers||typeof body.answers!=='object'||Array.isArray(body.answers))return {status:400,code:'INVALID_ANSWERS',message:'请完成全部题目。'};
  const keys=Object.keys(body.answers);
  if(keys.some(k=>!questions.some(q=>String(q.id)===k)))return {status:400,code:'INVALID_ANSWERS',message:'题目内容不匹配，请重新开始。'};
  const missing=questions.filter(q=>body.answers[q.id]===undefined).map(q=>q.id);
  if(missing.length)return {status:400,code:'INCOMPLETE',message:'还有题目未完成，请补充后提交。',missing};
  if(keys.length!==36||questions.some(q=>!Number.isInteger(body.answers[q.id])||body.answers[q.id]<0||body.answers[q.id]>4))return {status:400,code:'INVALID_ANSWERS',message:'选项格式不正确，请核对后提交。'};
  return null;
}
export function computeResult(answers){
  const scores=evaluate(answers).map((s,i)=>({...s,normalized:dimensions[i].ids.reduce((sum,id)=>sum+4-answers[id],0)/(dimensions[i].ids.length*4)*20,dimension:dimensions[i].name,id:i}));
  const high=scores.filter(s=>s.value>=8).map(s=>s.id);
  const max=Math.max(...scores.map(s=>s.normalized));
  const top=scores.filter(s=>Math.abs(s.normalized-max)<1e-10).map(s=>s.id);
  const mode=high.length===0?'explore':high.length>1?'composite':'single';
  return {scores,high,top,mode,primary:high.length&&top.length===1?top[0]:null};
}
export async function submitAssessment(body){
  const invalid=validatePayload(body);if(invalid)return invalid;
  const result=computeResult(body.answers);
  const conflicts=result.scores.filter(s=>s.conflict).map(s=>({dimension:s.dimension,ids:dimensions[s.id].ids}));
  if(conflicts.length&&body.confirmed!==true)return {status:409,code:'REVIEW_RECOMMENDED',message:'你该类场景作答反差较大，建议核对题目后再提交，可取消返回修改。',conflicts};
  const canonical=JSON.stringify([VERSION,body.role,...questions.map(q=>body.answers[q.id])]);
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical));
  const id=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  return {status:200,version:VERSION,result_id:id,role:body.role,...result};
}
