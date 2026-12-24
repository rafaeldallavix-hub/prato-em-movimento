'use strict';

const grupos = {
  'Caminhada e corrida': [
    ['Caminhada leve','4 km/h em terreno plano',3],
    ['Caminhada moderada','4,5–5,5 km/h em terreno plano',3.8],
    ['Caminhada rápida','5,6–6,3 km/h em terreno plano',4.8],
    ['Corrida leve','Trote em ritmo livre',7.5],
    ['Corrida','8–8,4 km/h',8.5],
    ['Corrida rápida','9,7–10,1 km/h',9.3],
    ['Trilha','Percurso em terreno variado',6],
    ['Subir escadas','Ritmo geral',6.8],
  ],
  'Bicicleta': [
    ['Bicicleta leve','Passeio a menos de 16 km/h',4],
    ['Bicicleta moderada','Ritmo moderado escolhido pelo ciclista',7],
    ['Bicicleta intensa','Ritmo vigoroso escolhido pelo ciclista',9],
    ['Bicicleta ergométrica','Esforço geral',6.8],
    ['Spinning','Aula de bicicleta indoor',9],
  ],
  'Academia e dança': [
    ['Musculação','Vários exercícios, 8–15 repetições',3.5],
    ['Elíptico','Esforço moderado',5],
    ['Remo ergométrico','Esforço moderado, abaixo de 100 W',5],
    ['Pular corda','Exercício em geral',11],
    ['Pilates','Prática geral',2.8],
    ['Yoga','Hatha',2.3],
    ['Zumba','Aula em grupo',6.5],
  ],
  'Esportes e água': [
    ['Natação recreativa','Estilo livre em ritmo lento',5.8],
    ['Natação intensa','Estilo livre em ritmo rápido',9.8],
    ['Hidroginástica','Aula em geral',5.5],
    ['Surfe','Prática geral',3],
    ['Futebol','Jogo recreativo',7],
    ['Vôlei','Prática geral',4],
    ['Basquete','Arremessos à cesta',5],
    ['Tênis','Partida em duplas',4.5],
    ['Badminton','Partida recreativa',5.5],
    ['Boxe','Treino com saco de pancadas',5.8],
  ],
};
const el = id => document.getElementById(id);
const numero = new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1});
const normalizar = s => s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const nomesBusca = new Map(alimentos.map(item => [item[0], normalizar(item[1])]));
let escolhido = null;
let refeicao = [];

function criar(tag, texto, classe) {
  const elemento = document.createElement(tag);
  if (texto !== undefined) elemento.textContent = texto;
  if (classe) elemento.className = classe;
  return elemento;
}

function opcoes(select, valores) {
  for (const valor of valores) {
    const opcao = criar('option', valor);
    opcao.value = valor;
    select.append(opcao);
  }
}
opcoes(el('categoria'), [...new Set(alimentos.map(item => item[2]))].sort((a,b)=>a.localeCompare(b,'pt-BR')));
opcoes(el('tipo'), Object.keys(grupos));

function selecionar(item) {
  escolhido = item;
  el('escolhido').textContent = item && item[4] !== null
    ? `${item[1]} · ${numero.format(item[4])} g de proteína / 100 g`
    : item?.[1] ?? 'Selecione um alimento';
  el('adicionar').disabled = !item || item[3] === null;
  el('erro').hidden = item?.[3] !== null;
  el('erro').textContent = item?.[3] === null ? 'A TACO não informa a energia deste alimento. Você pode usar o valor do rótulo.' : '';
  for (const botao of el('resultados').querySelectorAll('button')) {
    botao.setAttribute('aria-pressed', String(botao.dataset.id === String(item?.[0])));
  }
}

function buscar() {
  const termos = normalizar(el('busca').value).split(' ').filter(Boolean);
  const categoria = el('categoria').value;
  const encontrados = alimentos.filter(item => (!categoria || item[2] === categoria) && termos.every(t => nomesBusca.get(item[0]).includes(t)));
  el('contagem').textContent = encontrados.length ? `${encontrados.length} ${encontrados.length === 1 ? 'alimento encontrado' : 'alimentos encontrados'}` : 'Nenhum alimento encontrado';
  const lista = el('resultados');
  lista.replaceChildren();
  lista.hidden = !encontrados.length;
  for (const item of encontrados) {
    const botao = criar('button', undefined, 'option');
    botao.type = 'button';
    botao.dataset.id = item[0];
    botao.setAttribute('aria-pressed', String(escolhido?.[0] === item[0]));
    botao.append(criar('span',item[1]), criar('small',item[3] === null ? 'Sem kcal na TACO' : `${numero.format(item[3])} kcal / 100 g`));
    botao.addEventListener('click',()=>selecionar(item));
    lista.append(botao);
  }
}

function tempo(minutos) {
  if (minutos === 0) return '0 min';
  if (minutos < 1) return '< 1 min';
  const arredondado = Math.round(minutos);
  if (arredondado < 60) return `${arredondado} min`;
  const horas = Math.floor(arredondado / 60);
  return `${numero.format(horas)} h${arredondado % 60 ? ` ${arredondado % 60} min` : ''}`;
}

function caloriasDosPassos(passos, peso) {
  const passosPorMinuto = 100;
  const metCaminhada = 3;
  return passos / passosPorMinuto * (metCaminhada - 1) * peso / 60;
}

function comparar() {
  const total = refeicao.reduce((soma,item)=>soma+item.kcal,0);
  const peso = el('peso');
  const valido = peso.validity.valid;
  el('statusPeso').textContent = valido ? `Estimativa para ${numero.format(peso.valueAsNumber)} kg.` : 'Informe um peso entre 20 e 400 kg.';
  const passos = el('passos');
  const comPassos = passos.value !== '' || passos.validity.badInput;
  const passosValidos = passos.validity.valid;
  const gastoPassos = comPassos && passosValidos && valido
    ? caloriasDosPassos(passos.valueAsNumber, peso.valueAsNumber)
    : 0;
  const diferenca = Math.max(0, total - gastoPassos);
  const estimativaValida = valido && passosValidos;
  el('resumoPassos').hidden = !comPassos || !estimativaValida;
  el('gastoPassos').textContent = `≈ ${numero.format(gastoPassos)} kcal`;
  el('diferencaPassos').textContent = refeicao.length ? `≈ ${numero.format(diferenca)} kcal` : 'Adicione alimentos';
  const modo = el('modoComparacao');
  if (!passosValidos) {
    modo.textContent = 'Informe um número inteiro de passos entre 0 e 100.000.';
  } else if (comPassos) {
    modo.textContent = 'Tempo estimado de exercício adicional após considerar os passos.';
  } else {
    modo.textContent = 'Tempo estimado de exercício para o total da refeição.';
  }
  const tipo = el('tipo').value;
  const atividades = el('atividades');
  atividades.replaceChildren();
  for (const [grupo, itens] of Object.entries(grupos)) {
    if (tipo && tipo !== grupo) continue;
    for (const [nome, descricao, met] of itens) {
      const linha = criar('div',undefined,'activity');
      const texto = criar('div');
      texto.append(criar('strong',nome),criar('span',descricao,'meta'));
      const metUsado = comPassos ? met - 1 : met;
      const duracao = estimativaValida && refeicao.length
        ? tempo(diferenca * 60 / (metUsado * peso.valueAsNumber))
        : '—';
      linha.append(texto,criar('strong',duracao));
      atividades.append(linha);
    }
  }
}

function mostrarProteina() {
  const perfil = el('perfilProteina').value;
  const peso = el('peso');
  const meta = el('metaProteina');
  const personalizada = perfil === 'personalizado';
  el('campoMetaProteina').hidden = !personalizada;
  const alvo = personalizada
    ? (meta.validity.valid ? meta.valueAsNumber : NaN)
    : (peso.validity.valid ? peso.valueAsNumber * Number(perfil) : NaN);
  const total = refeicao.reduce((soma,item)=>soma+(item.proteina ?? 0),0);
  const ausentes = refeicao.filter(item=>item.proteina === null).length;
  const valido = Number.isFinite(alvo) && alvo > 0;
  const formatar = valor=>`${numero.format(valor)} g`;
  el('alvoProteina').textContent = valido ? `${formatar(alvo)}/dia` : '—';
  el('consumoProteina').textContent = formatar(total);
  el('faltaProteina').textContent = valido ? formatar(Math.max(0,alvo-total)) : '—';
  el('progressoProteina').hidden = !valido;
  el('progressoProteina').value = valido ? Math.min(100,total/alvo*100) : 0;
  const avisos = [];
  if (!valido) avisos.push(personalizada ? 'Informe sua meta em gramas por dia.' : 'Informe um peso válido para calcular a meta.');
  if (ausentes) avisos.push(`Alimentos sem informação de proteína: ${ausentes}. Os valores mostram apenas a proteína registrada.`);
  if (valido && total >= alvo) avisos.push('Meta atingida com os alimentos registrados.');
  el('avisoProteina').textContent = avisos.join(' ');
}

function mostrarRefeicao() {
  const total = refeicao.reduce((soma,item)=>soma+item.kcal,0);
  el('total').textContent = numero.format(total);
  el('resumo').textContent = refeicao.length ? `${refeicao.length} ${refeicao.length === 1 ? 'item adicionado' : 'itens adicionados'}` : 'Nenhum alimento adicionado';
  el('limpar').hidden = !refeicao.length;
  const lista = el('refeicao');
  lista.replaceChildren();
  if (!refeicao.length) lista.append(criar('p','Adicione um alimento para calcular o tempo em cada exercício.','empty'));
  refeicao.forEach((item,indice)=>{
    const linha = criar('div',undefined,'entry');
    const descricao = criar('div');
    descricao.append(criar('strong',item.nome),criar('span',item.porcao,'meta'));
    const acoes = criar('aside');
    const remover = criar('button','×','remove');
    remover.setAttribute('aria-label',`Remover ${item.nome}`);
    remover.addEventListener('click',()=>{
      refeicao.splice(indice,1);
      mostrarRefeicao();
      (lista.querySelectorAll('button')[Math.min(indice,refeicao.length-1)] ?? el('busca')).focus();
    });
    const nutrientes = criar('div');
    nutrientes.append(criar('strong',`${numero.format(item.kcal)} kcal`),criar('span',item.proteina === null ? 'Proteína não informada' : `${numero.format(item.proteina)} g de proteína`,'meta'));
    acoes.append(nutrientes,remover);
    linha.append(descricao,acoes);
    lista.append(linha);
  });
  comparar();
  mostrarProteina();
  document.dispatchEvent(new Event('refeicao-alterada'));
}

el('busca').addEventListener('input',()=>{selecionar(null);buscar();});
el('categoria').addEventListener('change',()=>{selecionar(null);buscar();});
el('peso').addEventListener('input',()=>{comparar();mostrarProteina();});
el('perfilProteina').addEventListener('change',mostrarProteina);
el('metaProteina').addEventListener('input',mostrarProteina);
el('passos').addEventListener('input',comparar);
el('tipo').addEventListener('change',comparar);
el('porcao').addEventListener('submit', evento=>{
  evento.preventDefault();
  if (!escolhido || escolhido[3] === null) return;
  const gramas = el('gramas').valueAsNumber;
  refeicao.push({nome:escolhido[1],porcao:`${numero.format(gramas)} g · TACO`,kcal:escolhido[3] * gramas / 100,proteina:escolhido[4] === null ? null : escolhido[4] * gramas / 100});
  mostrarRefeicao();
});
el('rotulo').addEventListener('submit', evento=>{
  evento.preventDefault();
  const nome = el('nome').value.trim();
  if (!nome) {el('nome').focus();return;}
  const quantidade = el('qtdRotulo').valueAsNumber;
  const fator = quantidade / el('refRotulo').valueAsNumber;
  const proteina = el('protRotulo').value === '' ? null : el('protRotulo').valueAsNumber * fator;
  refeicao.push({nome,proteina,porcao:`${numero.format(quantidade)} g ou ml · Rótulo`,kcal:el('kcalRotulo').valueAsNumber * fator});
  evento.target.reset();
  mostrarRefeicao();
});
el('limpar').addEventListener('click',()=>{refeicao=[];mostrarRefeicao();el('busca').focus();});
buscar();
mostrarRefeicao();
