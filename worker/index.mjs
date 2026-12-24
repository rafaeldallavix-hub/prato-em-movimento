const headers = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json = (dados,status=200)=>Response.json(dados,{status,headers});
const faixa = (valor,min,max)=>typeof valor==='number' && Number.isFinite(valor) && valor>=min && valor<=max;
const texto = (valor,max)=>typeof valor==='string' && valor.length<=max && valor.trim().length>0;
const dataValida = dia => /^\d{4}-\d{2}-\d{2}$/.test(dia) &&
  Number.isFinite(Date.parse(dia)) && new Date(dia).toISOString().slice(0,10)===dia;

function dadosValidos(d) {
  return d && Array.isArray(d.alimentos) && d.alimentos.length<=300 &&
    d.alimentos.every(a=>a && texto(a.nome,200) && texto(a.porcao,100) &&
      faixa(a.kcal,0,1e9) && (a.proteina===null || faixa(a.proteina,0,1e9))) &&
    Array.isArray(d.exercicios) && d.exercicios.length<=100 &&
    d.exercicios.every(a=>a && texto(a.nome,100) && faixa(a.minutos,1,1440) && Number.isInteger(a.minutos)) &&
    (d.passos===null || (faixa(d.passos,0,100000) && Number.isInteger(d.passos))) &&
    faixa(d.peso,20,400);
}

async function diario(req,env,url,ctx) {
  const identidade=await ctx.access?.getIdentity();
  const usuario=identidade?.email?.trim().toLowerCase();
  if(!usuario) return json({erro:'Entre com seu e-mail para usar o diário.'},401);
  if(url.pathname==='/api/sessao' && req.method==='GET') {
    return json({email:identidade.email});
  }
  if(url.pathname==='/api/diario' && req.method==='GET') {
    const {results}=await env.DB.prepare(
      'SELECT dia FROM diario WHERE usuario = ? ORDER BY dia DESC LIMIT 90'
    ).bind(usuario).all();
    return json({dias:results.map(r=>r.dia)});
  }
  const dia=url.pathname.slice('/api/diario/'.length);
  if(!url.pathname.startsWith('/api/diario/') || !dataValida(dia)) return json({erro:'Data inválida.'},400);
  if(req.method==='GET') {
    const reg=await env.DB.prepare(
      'SELECT dados, revisao FROM diario WHERE usuario = ? AND dia = ?'
    ).bind(usuario,dia).first();
    return json(reg ? {dados:JSON.parse(reg.dados),revisao:reg.revisao} : {dados:null,revisao:0});
  }
  if(req.method!=='PUT') return json({erro:'Método inválido.'},405);
  if(req.headers.get('Origin')!==url.origin || !req.headers.get('Content-Type')?.startsWith('application/json')) {
    return json({erro:'Origem inválida.'},403);
  }
  const corpo=await req.text();
  if(corpo.length>180000) return json({erro:'Registro muito grande.'},413);
  let entrada;
  try { entrada=JSON.parse(corpo); } catch { return json({erro:'Registro inválido.'},400); }
  if(!entrada || !dadosValidos(entrada.dados) || !Number.isSafeInteger(entrada.revisao) || entrada.revisao<0) {
    return json({erro:'Confira os valores do diário.'},400);
  }
  const dados=JSON.stringify(entrada.dados);
  const revisao=entrada.revisao;
  const result=revisao===0
    ? await env.DB.prepare('INSERT INTO diario (usuario,dia,dados,revisao) VALUES (?,?,?,1) ON CONFLICT DO NOTHING').bind(usuario,dia,dados).run()
    : await env.DB.prepare('UPDATE diario SET dados = ?, revisao = revisao + 1 WHERE usuario = ? AND dia = ? AND revisao = ?').bind(dados,usuario,dia,revisao).run();
  if(!result.meta.changes) return json({erro:'Este dia foi alterado em outra sessão. Abra a data novamente antes de salvar.'},409);
  return json({revisao:revisao+1});
}

export default {
  async fetch(req,env,ctx) {
    const url=new URL(req.url);
    if(url.pathname.startsWith('/api/')) {
      try { return await diario(req,env,url,ctx); }
      catch { return json({erro:'O diário está temporariamente indisponível.'},503); }
    }
    const asset=Object.hasOwn(assets,url.pathname) ? assets[url.pathname] : null;
    return asset && req.method==='GET'
      ? new Response(asset[0],{headers:{...headers,'Content-Type':asset[1]+'; charset=utf-8'}})
      : new Response('Página não encontrada',{status:404,headers});
  }
};
