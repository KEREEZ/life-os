const roles={search:'knowledge',chief:'knowledge',index:'knowledge',extractPast:'annales',importPast:'annales',plan:'planner',apply:'planner'};
export function normalizeAgentPolicy(value){return Object.fromEntries(['knowledge','annales','planner'].map(key=>[key,value?.[key]!==false]));}
export function agentAllowed(policy,action){return action==='undo'||(Object.hasOwn(roles,action)&&normalizeAgentPolicy(policy)[roles[action]]);}
