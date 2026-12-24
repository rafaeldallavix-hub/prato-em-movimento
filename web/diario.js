'use strict';

const menuSemana = [
  ['Segunda','Banana com aveia e iogurte natural','Arroz, feijão, frango grelhado, couve e tomate','Maçã e castanhas sem sal','Sopa de abóbora com lentilha'],
  ['Terça','Pão integral, ovo mexido e mamão','Arroz integral, feijão preto, peixe assado e abobrinha','Iogurte natural com manga','Omelete de legumes, salada e mandioca cozida'],
  ['Quarta','Cuscuz de milho com ovo e laranja','Arroz, lentilha, carne magra e salada de repolho e cenoura','Banana com pasta de amendoim sem açúcar','Grão-de-bico com tomate, pepino e batata-doce assada'],
  ['Quinta','Iogurte natural com mamão e aveia','Arroz, feijão, frango ensopado e quiabo','Pera e amendoim sem sal','Peixe assado, purê de abóbora e brócolis'],
  ['Sexta','Tapioca com queijo minas e manga','Arroz, feijão, ovo e abóbora refogada','Goiaba e iogurte natural','Macarrão integral com molho caseiro de tomate, lentilha e salada verde'],
  ['Sábado','Pão integral com ricota e banana','Arroz, feijão, peixe assado, vinagrete e salada verde','Salada de frutas com iogurte natural','Frango desfiado com legumes e batata cozida'],
  ['Domingo','Panqueca de banana e aveia com iogurte natural','Arroz, feijão, frango assado e legumes da estação','Mamão com castanhas sem sal','Caldo de legumes com feijão e couve'],
];

for (const [dia,...refeicoes] of menuSemana) {
  const bloco=criar('details');
  const lista=criar('ul');
  refeicoes.forEach((prato,i)=>{
    const item=criar('li');
    item.append(criar('strong',['Café da manhã','Almoço','Lanche','Jantar'][i]+' · '),document.createTextNode(prato));
    lista.append(item);
  });
  bloco.append(criar('summary',dia),lista);
  el('diasCardapio').append(bloco);
}

const atividadesDiario=Object.values(grupos).flat().map(([nome])=>nome);
opcoes(el('atividadeDia'),[...atividadesDiario,'Outro exercício']);
const dataDiario=el('diaDiario');
const historico=el('historicoDiario');
const estadoDiario=el('estadoDiario');
let diaAberto='';
let revisaoDiario=0;
let exerciciosDia=[];
let registroSalvo='';
let operacaoDiario=false;

function registroAtual() {
  const passos=el('passosDia');
  return {
    alimentos:refeicao,
    passos:passos.value==='' ? null : passos.valueAsNumber,
    peso:el('peso').valueAsNumber,
    exercicios:exerciciosDia,
  };
}

function alterado() {
  return diaAberto && JSON.stringify(registroAtual())!==registroSalvo;
}

function mostrarAlteracao() {
  if (!operacaoDiario && alterado()) estadoDiario.textContent='Alterações ainda não salvas.';
}

async function apiDiario(rota,opcoes) {
  const resposta=await fetch('/api/'+rota,opcoes);
  if (resposta.redirected) throw Error('Sua sessão expirou. Entre novamente para acessar o diário.');
  const conteudo=await resposta.json();
  if (!resposta.ok) throw Error(conteudo.erro || 'Falha ao acessar o diário.');
  return conteudo;
}

function renderTreinos() {
  const lista=el('treinosDia');
  lista.replaceChildren();
  exerciciosDia.forEach((treino,i)=>{
    const linha=criar('div',undefined,'entry');
    const botao=criar('button','×','remove');
    botao.type='button';
    botao.setAttribute('aria-label','Remover '+treino.nome);
    botao.addEventListener('click',()=>{
      exerciciosDia.splice(i,1);
      renderTreinos();
      mostrarAlteracao();
    });
    linha.append(criar('span',`${treino.nome} · ${treino.minutos} min`),botao);
    lista.append(linha);
  });
}

async function atualizarHistorico() {
  const {dias}=await apiDiario('diario');
  const vazio=criar('option','Escolha uma data');
  vazio.value='';
  historico.replaceChildren(vazio);
  for(const data of dias) {
    const opcao=criar('option',data.split('-').reverse().join('/'));
    opcao.value=data;
    historico.append(opcao);
  }
}

function bloquear(bloqueado) {
  operacaoDiario=bloqueado;
  dataDiario.disabled=bloqueado;
  historico.disabled=bloqueado;
  el('camposDiario').disabled=bloqueado || !diaAberto;
}

async function abrirDia(dia) {
  if (!dia || operacaoDiario) return;
  if (alterado() && !window.confirm('Descartar as alterações do dia atual?')) {
    dataDiario.value=diaAberto;
    historico.value='';
    return;
  }
  bloquear(true);
  estadoDiario.textContent='Carregando dia…';
  const antes=JSON.stringify(registroAtual());
  try {
    const {dados,revisao}=await apiDiario('diario/'+dia);
    if (antes!==JSON.stringify(registroAtual())) throw Error('Você editou o diário durante o carregamento. Abra a data novamente.');
    refeicao=dados?.alimentos ?? [];
    exerciciosDia=dados?.exercicios ?? [];
    el('passosDia').value=dados?.passos ?? '';
    if(dados) el('peso').value=dados.peso;
    diaAberto=dia;
    revisaoDiario=revisao;
    dataDiario.value=dia;
    historico.value='';
    registroSalvo=JSON.stringify(registroAtual());
    el('formTreino').reset();
    atualizarTreinoLivre();
    mostrarRefeicao();
    renderTreinos();
    estadoDiario.textContent=dados ? 'Registro carregado.' : 'Nenhum registro salvo para este dia.';
  } catch(erro) {
    dataDiario.value=diaAberto;
    historico.value='';
    estadoDiario.textContent=erro.message;
  } finally { bloquear(false); }
}

function atualizarTreinoLivre() {
  const livre=el('atividadeDia').value==='Outro exercício';
  el('campoExercicioLivre').hidden=!livre;
  el('exercicioLivre').required=livre;
}

el('atividadeDia').addEventListener('change',atualizarTreinoLivre);
el('formTreino').addEventListener('submit',evento=>{
  evento.preventDefault();
  const selecao=el('atividadeDia').value;
  const nome=selecao==='Outro exercício' ? el('exercicioLivre').value.trim() : selecao;
  if(!nome || exerciciosDia.length>=100) {
    estadoDiario.textContent=nome ? 'Limite de 100 exercícios por dia.' : 'Informe o nome do exercício.';
    return;
  }
  exerciciosDia.push({nome,minutos:el('duracaoDia').valueAsNumber});
  evento.target.reset();
  atualizarTreinoLivre();
  renderTreinos();
  mostrarAlteracao();
});

el('salvarDiario').addEventListener('click',async ()=>{
  if(!diaAberto || operacaoDiario || !el('peso').reportValidity() || !el('passosDia').reportValidity()) return;
  bloquear(true);
  estadoDiario.textContent='Salvando dia…';
  const dados=registroAtual();
  const copia=JSON.stringify(dados);
  try {
    const {revisao}=await apiDiario('diario/'+diaAberto,{
      method:'PUT',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({dados,revisao:revisaoDiario}),
    });
    revisaoDiario=revisao;
    registroSalvo=copia;
    estadoDiario.textContent=alterado() ? 'Dia salvo. Há alterações mais recentes para salvar.' : 'Dia salvo na sua conta.';
    try { await atualizarHistorico(); } catch { estadoDiario.textContent+=' O seletor de histórico será atualizado ao reabrir o site.'; }
  } catch(erro) { estadoDiario.textContent=erro.message; }
  finally { bloquear(false); }
});

dataDiario.addEventListener('change',()=>abrirDia(dataDiario.value));
historico.addEventListener('change',()=>abrirDia(historico.value));
el('passosDia').addEventListener('input',mostrarAlteracao);
el('peso').addEventListener('input',mostrarAlteracao);
document.addEventListener('refeicao-alterada',mostrarAlteracao);
window.addEventListener('beforeunload',evento=>{
  if(alterado()) { evento.preventDefault(); evento.returnValue=''; }
});

async function iniciarDiario() {
  try {
    const {email}=await apiDiario('sessao');
    const conta=el('contaDiario');
    conta.textContent='Sair';
    conta.href='/signout-with-chatgpt?return_to=%2F';
    el('identidadeDiario').textContent=email ? 'Conta conectada · '+email : 'Conta ChatGPT conectada';
    const hoje=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    await abrirDia(hoje);
    try { await atualizarHistorico(); } catch { estadoDiario.textContent+=' Não foi possível carregar a lista de dias salvos.'; }
  } catch(erro) { estadoDiario.textContent=erro.message; }
}
iniciarDiario();
