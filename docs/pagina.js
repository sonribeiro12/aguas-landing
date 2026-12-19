// WhatsApp oficial da Vitrya atendido pela IA do Águas (canal final 0040 no CRM).
const WHATSAPP = '5565943000040';
const CRM = 'https://app.ribeiroimoveis.net/api/public-landing-aguas';
const $ = id => document.getElementById(id);
const digitos = texto => texto.replace(/\D/g, '');
const milhar = n => Number(n).toLocaleString('pt-BR');

$('telefone').addEventListener('input', e => {
  let d = digitos(e.target.value);
  if (d.length > 11 && d.startsWith('55')) d = d.slice(2);
  d = d.slice(0, 11);
  e.target.value = d.length > 7 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
});
$('idade').addEventListener('input', e => { e.target.value = digitos(e.target.value); });
$('renda').addEventListener('input', e => { const d = digitos(e.target.value.replace(/,\d{0,2}$/, '')).slice(0, 6); e.target.value = d ? milhar(d) : ''; });

function conferir() {
  const nome = $('nome').value.replace(/\s+/g, ' ').trim(), telefone = digitos($('telefone').value);
  const idade = Number($('idade').value), renda = Number(digitos($('renda').value));
  const erros = [
    [!/^\p{L}[\p{L}'’.-]*( [\p{L}'’.-]+)+$/u.test(nome), 'nome', 'Escreva seu nome e sobrenome.'],
    [!/^[1-9][1-9]9\d{8}$/.test(telefone), 'telefone', 'Confira o WhatsApp com DDD.'],
    [!(idade >= 18 && idade <= 100), 'idade', 'Informe sua idade (a partir de 18 anos).'],
    [!(renda >= 500 && renda <= 100000), 'renda', 'Informe a renda da família por mês.'],
    [!$('autoriza').checked, 'autoriza', 'Marque a autorização para continuar.']
  ];
  for (const [ruim, campo] of erros) $(campo).setAttribute('aria-invalid', String(ruim));
  const primeiro = erros.find(([ruim]) => ruim);
  $('aviso').textContent = primeiro ? primeiro[2] : '';
  if (primeiro) { $(primeiro[1]).focus(); return null; }
  return { nome, telefone, idade, renda, autoriza: true, site: $('formulario').elements.site.value };
}

$('formulario').addEventListener('input', e => { $('aviso').textContent = ''; e.target.removeAttribute('aria-invalid'); });

function origem() {
  const busca = new URLSearchParams(location.search);
  return Object.fromEntries(['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid']
    .filter(c => busca.get(c)).map(c => [c, busca.get(c).slice(0, 200)]));
}

// O CRM reconhece a frase "pré-cadastro do Águas do Cerrado" e a IA calcula com nome, idade e renda. Não mudar sem ajustar lá.
const mensagem = d => `Oi! Fiz o pré-cadastro do Águas do Cerrado.\nQuero simular.\n\nNome: ${d.nome}\nIdade: ${d.idade} anos\nRenda: ${d.renda} reais`;

$('formulario').addEventListener('submit', async evento => {
  evento.preventDefault();
  const dados = conferir();
  if (!dados) return;
  const botao = $('enviar');
  botao.disabled = true; botao.textContent = 'Preparando...';
  try {
    const limite = new AbortController(), relogio = setTimeout(() => limite.abort(), 8000);
    const resposta = await fetch(CRM, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...dados, origem: origem() }), signal: limite.signal, keepalive: true });
    clearTimeout(relogio);
    if (resposta.status === 400) {
      const erro = await resposta.json().catch(() => ({}));
      $('aviso').textContent = erro.message || 'Confira os dados e tente de novo.';
      botao.disabled = false; botao.textContent = 'Quero minha simulação';
      return;
    }
  } catch { /* Sem conexão com o CRM: a mensagem do WhatsApp também abre a ficha. */ }
  const texto = mensagem(dados);
  $('mensagem').textContent = texto;
  $('zap').href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
  $('pronto-titulo').textContent = `${dados.nome.split(' ')[0]}, falta só um toque`;
  $('formulario').hidden = true; $('pronto').hidden = false;
  $('pronto-titulo').focus({ preventScroll: true });
  $('cadastro').scrollIntoView({ block: 'start', behavior: 'instant' });
});

function aluguel() {
  const valor = Number($('valor').value), anos = Number($('anos').value), tempo = `${anos} ${anos === 1 ? 'ano' : 'anos'}`;
  $('valor-v').textContent = `R$ ${milhar(valor)}`; $('anos-v').textContent = tempo;
  $('total').textContent = `R$ ${milhar(valor * 12 * anos)}`; $('total-texto').textContent = `pagos em ${tempo} de aluguel`;
}
$('valor').addEventListener('input', aluguel); $('anos').addEventListener('input', aluguel);

new IntersectionObserver(([v]) => $('barra').classList.toggle('sobe', !v.isIntersecting && v.boundingClientRect.top < 0)).observe($('cadastro'));
