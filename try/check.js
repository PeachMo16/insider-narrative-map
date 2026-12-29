/* PeachMo16 · Gold Digger · tools/refute.mjs (plain JSON) */
const isDeepStrictEqual=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const operators = new Map([
  ['>',(a,b)=>a>b], ['>=',(a,b)=>a>=b], ['<',(a,b)=>a<b], ['<=',(a,b)=>a<=b], ['=',(a,b)=>a===b]
]);

const key = (context,metric,method) => JSON.stringify([context,metric,method]);
function validate(input) {
  const {scope,contexts,when,expect,rows}=input;
  const named=s=>typeof s==='string' && s.trim()!=='' && !/[\x00-\x1f\x7f]/.test(s);
  if (!named(scope)||!Array.isArray(contexts)||!contexts.length||!contexts.every(named)||
      new Set(contexts).size!==contexts.length) throw new Error('List distinct contexts and a scope');
  if (!Array.isArray(when)||!Array.isArray(expect)||!expect.length||!Array.isArray(rows))
    throw new Error('Provide when, expect and rows');
  for (const c of [...when,...expect]) {
    if (![c.metric,c.left,c.right].every(named)||c.left===c.right||!operators.has(c.op))
      throw new Error('Invalid two-method comparison');
  }
  const ids=new Set(), facts=new Map(), allowed=new Set(contexts);
  for (const r of rows) {
    const k=key(r.context,r.metric,r.method);
    if (!allowed.has(r.context)||![r.id,r.method,r.metric,r.source].every(named)||!Number.isFinite(r.value))
      throw new Error('Each record needs an ID, context, metric, method, numeric value and source');
    if (ids.has(r.id)||facts.has(k)) throw new Error('Duplicate record or conflicting observations');
    facts.set(k,r);
    ids.add(r.id);
  }
  return facts;
}

function checkPair(facts,context,c) {
  const pair=[c.left,c.right].map(method=>facts.get(key(context,c.metric,method)));
  const missing=[c.left,c.right].filter((_,i)=>!pair[i]).map(method=>({metric:c.metric,method}));
  const pass=missing.length ? null : operators.get(c.op)(pair[0].value,pair[1].value);
  return { clause:c, pass, missing, ids:pair.filter(Boolean).map(r=>r.id) };
}

function investigate(input) {
  const facts=validate(input);
  const {scope,when,expect,contexts}=input;
  const results=contexts.map(context=>{
    const gates=when.map(c=>checkPair(facts,context,c));
    const tests=expect.map(c=>checkPair(facts,context,c));
    const missing=[...gates,...tests].flatMap(p=>p.missing);
    const base={context,gates,tests,missing};
    if (gates.some(g=>g.pass===false)) return {...base,status:'outside'};
    if (gates.some(g=>g.pass===null)) return {...base,status:'unknown'};
    // Every guard must hold. One failed expectation is sufficient. Shared
    // records count only once, including those supporting the premise.
    const required=gates.flatMap(g=>g.ids);
    const counterexamples=tests.filter(c=>c.pass===false)
      .map(c=>[...new Set([...required,...c.ids])]).sort((a,b)=>a.length-b.length);
    if (!counterexamples.length) return {...base,status:missing.length?'unknown':'observed'};
    const winning=new Set(counterexamples[0]);
    const certificate={scope,context,when,expect,evidence:input.rows.filter(r=>winning.has(r.id))};
    if (!verify(input,certificate)) throw new Error('Independent evidence check failed');
    return {...base,status:'refuted',certificate};
  });
  const counts=Object.fromEntries(['observed','refuted','outside','unknown'].map(s=>[s,results.filter(r=>r.status===s).length]));
  return {scope,when,expect,counts,results};
}

// Relax one strict expectation at a time. Keep the question's scope, premise,
// units and every other comparison fixed. This never changes the input.
function stressTest(input) {
  const original=investigate(input);
  const failures=report=>report.results.filter(r=>r.status==='refuted').map(r=>r.context);
  const before=failures(original);
  const alternatives=input.expect.flatMap((c,index)=>{
    if (!['>','<'].includes(c.op)) return [];
    const expect=input.expect.map((term,i)=>i===index ? {...term,op:term.op+'='} : term);
    const relaxed=investigate({...input,expect});
    const remaining=failures(relaxed);
    return [{ index, expect, counts:relaxed.counts, remaining, removed:before.filter(x=>!remaining.includes(x)) }];
  });
  return { ...original, alternatives };
}

// Independent verifier. Look up all rows by their ID, compare every field and
// re-evaluate a contradiction from those rows alone. Removing any one record
// must destroy the contradiction. Missing observations never count as false.
function verify(input,certificate) {
  validate(input);
  if (!certificate || !Array.isArray(certificate.evidence)) return false;
  const {scope,context,when,expect,evidence}=certificate;
  if (scope!==input.scope||!input.contexts.includes(context)||
      !isDeepStrictEqual(input.when,when)||!isDeepStrictEqual(input.expect,expect)) return false;
  const records=new Map(input.rows.map(r=>[r.id,r]));
  if (!evidence.every(r=>r && r.context===context && isDeepStrictEqual(records.get(r.id),r))) return false;
  const proves=rows=>{
    const compare=c=>{
      const read=m=>rows.find(r=>r.metric===c.metric && r.method===m);
      const a=read(c.left),b=read(c.right);
      if (!a||!b) return undefined;
      const diff=Math.sign(a.value-b.value);
      return ({'>':diff===1,'>=':diff>=0,'<':diff===-1,'<=':diff<=0,'=':diff===0})[c.op];
    };
    return when.every(c=>compare(c)===true) && expect.some(c=>compare(c)===false);
  };
  return proves(evidence) && evidence.every((_,i)=>!proves(evidence.filter((_,j)=>j!==i)));
}
