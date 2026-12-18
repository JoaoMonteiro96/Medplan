import os, sys
B = sys.argv[1]
LOGO = '<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="24" fill="#34D399"/><g transform="translate(50 50) scale(.86) translate(-50 -46)"><rect x="32" y="44" width="13" height="34" rx="6.5" fill="#0B3D2E"/><rect x="55" y="28" width="13" height="50" rx="6.5" fill="#0B3D2E"/><circle cx="61.5" cy="17" r="7" fill="#FFFFFF"/></g></svg>'
CONTATO = os.environ.get("CONTATO") or 'o e-mail de contato do Sallos (será publicado aqui em breve)'
RESP = os.environ.get("RESP") or 'a equipe do Sallos'
DATA = "18 de dezembro de 2026"

CSS = """
  :root { --deep: #0B3D2E; --deep-2: #0E5640; --mint: #6EE7B7; --ink: #0F1A16; --dim: #5E6F69; --paper: #F3F5F4; --card: #FFFFFF; --line: rgba(15,26,22,0.09); --link: #0E6B4D; }
  @media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --ink: #E8EFEB; --dim: #9AB0A8; --paper: #0A110F; --card: #111A17; --line: rgba(255,255,255,0.09); --link: #6EE7B7; } }
  :root[data-theme="dark"] { --ink: #E8EFEB; --dim: #9AB0A8; --paper: #0A110F; --card: #111A17; --line: rgba(255,255,255,0.09); --link: #6EE7B7; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--paper); color: var(--ink); font: 16.5px/1.65 Inter, system-ui, sans-serif; -webkit-font-smoothing: antialiased; }
  a { color: var(--link); text-underline-offset: 3px; }
  a:focus-visible { outline: 3px solid var(--mint); outline-offset: 2px; border-radius: 4px; }
  .faixa { background: radial-gradient(120% 140% at 0% 0%, var(--deep-2), var(--deep) 60%); color: #fff; padding: 22px 0 46px; }
  .wrap { max-width: 760px; margin: 0 auto; padding: 0 20px; }
  .topo { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 40px; }
  .marca { display: flex; align-items: center; gap: 10px; color: #fff; text-decoration: none; font: 800 21px/1 Manrope, sans-serif; letter-spacing: -0.03em; }
  .marca svg { width: 32px; height: 32px; } .marca i { color: var(--mint); font-style: normal; }
  .topo nav { display: flex; gap: 18px; } .topo nav a { color: rgba(255,255,255,0.8); font-size: 14.5px; font-weight: 500; text-decoration: none; } .topo nav a[aria-current] { color: #fff; text-decoration: underline; text-decoration-color: var(--mint); }
  h1 { font: 800 clamp(32px, 6vw, 46px)/1.08 Manrope, Inter, sans-serif; letter-spacing: -0.035em; margin: 0 0 14px; }
  .faixa p { margin: 0; color: rgba(255,255,255,0.78); font-size: 17px; max-width: 46ch; }
  .faixa small { display: block; margin-top: 16px; color: rgba(255,255,255,0.55); font-size: 13.5px; }
  main { padding: 36px 0 56px; }
  .curto { background: var(--card); border: 1px solid var(--line); border-radius: 18px; padding: 20px 22px; margin: -66px 0 34px; box-shadow: 0 18px 40px -26px rgba(11,61,46,0.45); position: relative; }
  .curto h2 { margin-top: 0; font-size: 18px; }
  .curto ul { margin: 0; padding-left: 20px; } .curto li { margin: 6px 0; }
  h2 { font: 800 21px/1.25 Manrope, Inter, sans-serif; letter-spacing: -0.02em; margin: 38px 0 10px; }
  p, li { max-width: 68ch; } ul { padding-left: 22px; } li { margin: 5px 0; }
  .tabela { border-top: 1px solid var(--line); margin: 8px 0; }
  .tabela div { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr); gap: 4px 18px; padding: 12px 0; border-bottom: 1px solid var(--line); }
  .tabela b { font-weight: 600; } .tabela span { color: var(--dim); }
  @media (max-width: 560px) { .tabela div { grid-template-columns: minmax(0, 1fr); } }
  mark.falta { background: #FEF08A; color: #713F12; padding: 0 4px; border-radius: 4px; }
  footer { border-top: 1px solid var(--line); padding: 22px 0 40px; color: var(--dim); font-size: 14px; }
  footer .wrap { display: flex; flex-wrap: wrap; gap: 8px 20px; justify-content: space-between; }
"""

FONTES = "".join(f'@font-face{{{{font-family:{f};font-weight:{w};font-display:swap;src:url(/fontes/{f.lower()}-latin-{w}-normal.woff2) format("woff2")}}}}' for f, ws in (("Inter", (400, 500, 600, 700)), ("Manrope", (700, 800))) for w in ws)

def pagina(slug, titulo, intro, curto, corpo):
    nav = ''.join(f'<a href="/{s}/"{" aria-current=\"page\"" if s == slug else ""}>{n}</a>' for s, n in (("privacidade", "Privacidade"), ("termos", "Termos")))
    return f"""<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>{titulo} · Sallos</title>
<meta name="description" content="{intro}" />
<meta name="theme-color" content="#0B3D2E" />
<link rel="icon" type="image/png" sizes="32x32" href="/sallos-32.png" />
<link rel="apple-touch-icon" href="/sallos-180.png" />
<style>{FONTES}{CSS}</style>
</head>
<body>
<header class="faixa">
  <div class="wrap">
    <div class="topo"><a class="marca" href="/conheca/" aria-label="Sallos">{LOGO}<span>Sa<i>ll</i>os</span></a><nav>{nav}</nav></div>
    <h1>{titulo}</h1>
    <p>{intro}</p>
    <small>Atualizada em {DATA}</small>
  </div>
</header>
<main>
  <div class="wrap">
    <section class="curto" aria-label="Em poucas palavras"><h2>Em poucas palavras</h2><ul>{''.join(f'<li>{c}</li>' for c in curto)}</ul></section>
{corpo}
  </div>
</main>
<footer><div class="wrap"><span>Sallos · sallos.com.br</span><span><a href="/">Abrir o app</a> &nbsp; <a href="/conheca/">Conheça</a></span></div></footer>
</body>
</html>
"""

priv_curto = [
  "Seus números são seus. Não vendemos, não alugamos e não usamos seus dados para propaganda.",
  "Sem conta, tudo fica só no seu aparelho. Com conta, fica também na nuvem do Sallos, separado dos dados das outras pessoas.",
  "Você pode baixar uma cópia ou excluir sua conta e seus dados quando quiser, pelo próprio app.",
  "O Sallos não acessa seu banco, não movimenta dinheiro e não guarda número de cartão.",
]
priv = f"""
    <h2>Quem cuida dos seus dados</h2>
    <p>O Sallos é um app de organização financeira para médicos. Quem responde pelos dados tratados no app (o controlador, na linguagem da lei) é {RESP}. O contato para qualquer dúvida ou pedido sobre seus dados, inclusive com o encarregado de dados, é {CONTATO}. Respondemos em até 15 dias.</p>

    <h2>Quais dados o app usa</h2>
    <div class="tabela">
      <div><b>O que você lança</b><span>Plantões, hospitais e cargos, valores recebidos, contas, impostos, notas fiscais que você anexar, investimentos, metas, férias, eventos do calendário e o número de WhatsApp do financeiro dos hospitais, se você salvar.</span></div>
      <div><b>Sua conta</b><span>Se você criar conta: nome completo, e-mail, data de nascimento, especialidade e senha. A senha é guardada embaralhada pelo serviço de login; ninguém do Sallos consegue vê-la. Guardamos também a data em que você aceitou os Termos e esta Política, e a versão aceita.</span></div>
      <div><b>Seus papéis, para as cotações</b><span>Com conta, o servidor guarda a lista dos códigos dos seus investimentos (por exemplo, PETR4), ligada à sua conta, para buscar os preços. Não vai quantidade nem valor.</span></div>
      <div><b>Avisos no celular</b><span>Se você ligar os lembretes, o navegador cria um endereço de aviso para o seu aparelho. No iPhone, esse endereço fica guardado no servidor do Sallos para o aviso da manhã chegar; ele não fica ligado à sua conta e não leva nenhum valor. O texto do aviso é montado no próprio aparelho.</span></div>
      <div><b>Uso do app</b><span>Quais telas são abertas e quantas vezes por dia, o modo usado (Simples ou Completo) e se os primeiros passos já foram feitos, tudo ligado a um código sorteado no aparelho. Não vai nenhum valor, nome ou e-mail. Essa contagem não fica ligada à sua conta, por isso não é apagada quando você exclui a conta; ela é apagada sozinha depois de cerca de 13 meses. Dá para desligar em Configurações, Privacidade e trava.</span></div>
      <div><b>Dados técnicos</b><span>Como em qualquer site, os servidores que entregam o app registram o endereço de internet (IP), a data e o tipo de aparelho.</span></div>
      <div><b>Pagamento da assinatura</b><span>Quando a cobrança estiver ativa: a empresa de pagamentos pode pedir nome, CPF e os dados do cartão ou do Pix. Esses dados ficam com ela. O Sallos recebe só a confirmação do pagamento, a situação da assinatura e o e-mail usado, e não vê nem guarda o número do cartão.</span></div>
    </div>
    <p>O Sallos não pede senha de banco, não se liga à sua conta bancária e não deve ser usado para guardar informações de saúde de pacientes.</p>

    <h2>Onde os dados ficam</h2>
    <ul>
      <li><b>No seu aparelho:</b> tudo o que você lança fica guardado no navegador ou no app instalado. Ler faturas, notas e extratos para importar também acontece no aparelho; o arquivo não é enviado para ninguém.</li>
      <li><b>Na nuvem, se você criar conta:</b> uma cópia vai para o banco de dados do Sallos no Supabase, para você usar no celular e no computador. As regras de acesso separam os dados de cada conta: uma pessoa não consegue ler nem gravar os dados de outra. As notas fiscais ficam numa pasta privada da sua conta.</li>
      <li><b>Quem do Sallos pode ver:</b> os dados ficam guardados no banco sem criptografia própria de cada usuário. Por isso, as poucas pessoas que administram o sistema conseguem tecnicamente acessá-los. Elas só fazem isso quando é preciso para atender um pedido seu, corrigir um problema, manter a segurança ou cumprir a lei.</li>
      <li>Toda a comunicação usa conexão criptografada (HTTPS).</li>
    </ul>

    <h2>Para que usamos e com que base na lei</h2>
    <div class="tabela">
      <div><b>Fazer o app funcionar</b><span>Mostrar suas contas, plantões, impostos e investimentos, guardar tudo entre seus aparelhos, buscar cotações e cobrar a assinatura. Base: prestar o serviço que você contratou (LGPD, art. 7º, V).</span></div>
      <div><b>Avisos no celular</b><span>Só se você ligar. Base: seu consentimento (art. 7º, I). Você desliga quando quiser em Configurações, Lembretes no celular.</span></div>
      <div><b>Conhecer quem usa o Sallos</b><span>Com o nome, a data de nascimento e a especialidade informados no cadastro, contamos quantas pessoas são de cada especialidade e faixa de idade, para decidir o que melhorar no app e como divulgá-lo. Esses números são vistos somados, nunca vendidos nem passados para anunciantes. Base: interesse legítimo (art. 7º, IX). Você pode pedir para corrigir ou apagar esses dados pelo contato acima.</span></div>
      <div><b>Contagem de uso</b><span>Entender quais telas são mais usadas, para melhorar o app. Base: interesse legítimo (art. 7º, IX), com a opção de desligar.</span></div>
      <div><b>Segurança e cópia de proteção</b><span>Guardar por 60 dias a versão anterior do que foi mudado ou apagado, para recuperar dados em caso de erro. Base: prestar o serviço e proteger seus dados.</span></div>
      <div><b>Obrigações legais</b><span>Guardar registros de pagamento e de acesso pelo tempo que a lei exigir (art. 7º, II).</span></div>
    </div>
    <p>Não usamos seus dados para propaganda, não montamos perfil para vender e não tomamos decisões automáticas que afetem você.</p>

    <h2>Com quem os dados passam</h2>
    <p>Não vendemos nem compartilhamos seus dados com anunciantes. Alguns serviços ajudam o app a funcionar:</p>
    <div class="tabela">
      <div><b>Supabase</b><span>Banco de dados, login e pasta das notas fiscais (só para quem cria conta).</span></div>
      <div><b>GitHub Pages</b><span>Entrega as páginas do app e do site.</span></div>
      <div><b>Apple, Google, Mozilla ou Microsoft</b><span>Entregam os avisos no celular, se você ligar. Recebem só o toque do aviso, sem valores.</span></div>
      <div><b>brapi, AwesomeAPI e CoinGecko</b><span>Cotações de ações, fundos, dólar e criptomoedas. Recebem só o código dos ativos (como PETR4 ou BTC), sem nada que identifique você.</span></div>
      <div><b>B3, CVM, Tesouro Direto e Banco Central</b><span>Preços, proventos, notícias dos papéis, CDI e IPCA. Quem busca esses dados é o servidor do Sallos, e não o seu aparelho; eles não recebem nada sobre você.</span></div>
      <div><b>Empresa de pagamentos</b><span>Quando a cobrança estiver ativa (o Mercado Pago): recebe o pagamento da assinatura e os dados necessários para isso.</span></div>
      <div><b>Anthropic (inteligência artificial)</b><span>Só no Fale ou escreva, com a sua conta aberta: recebe cada frase que você fala ou escreve ali, os nomes dos seus hospitais e cargos e os dias dos plantões próximos, e devolve o que entendeu. Em Sua semana, recebe só números, sem nomes: os da semana (plantões, horas, eventos marcados, quanto entrou, saiu e ficou atrasado) e os do caixa até o fim do mês e nos próximos 30 dias (saldo que você informou, contas a pagar, valores a receber, dias de férias e a média dos seus gastos, em totais; nada dos seus investimentos). Fora isso, não recebe seus saldos, suas contas nem seu nome.</span></div>
      <div><b>Microfone do celular</b><span>Quando você fala em vez de escrever, quem transforma a voz em texto é o teclado ou o navegador do seu aparelho (Apple ou Google). O Sallos recebe só o texto.</span></div>
      <div><b>WhatsApp</b><span>Só quando você toca em Cobrar: o app abre o WhatsApp com a mensagem pronta, e quem envia é você.</span></div>
    </div>
    <p><b>Dados fora do Brasil.</b> Supabase, GitHub, Apple, Google e outros desses serviços são empresas de fora do Brasil e podem guardar ou tratar dados em outros países. Quando isso acontece, seguimos as regras da LGPD para transferência internacional (arts. 33 a 36), usando os contratos de proteção de dados desses fornecedores.</p>
    <p>Também podemos ter que entregar dados se uma lei ou ordem judicial exigir. Se o Sallos for vendido ou passar para outra empresa, avisaremos antes, e seus dados continuarão protegidos por esta Política.</p>

    <h2>Por quanto tempo</h2>
    <ul>
      <li><b>Enquanto sua conta existir.</b> Você apaga quando quiser.</li>
      <li><b>Ao excluir a conta:</b> seus lançamentos, suas notas e seu login saem do banco do Sallos em seguida, junto com as versões anteriores guardadas. Cópias de segurança automáticas do provedor podem levar até 30 dias para sumir.</li>
      <li><b>Versões anteriores:</b> o que você muda ou apaga no dia a dia fica guardado por 60 dias como proteção e depois é apagado sozinho.</li>
      <li><b>O que a lei manda guardar:</b> registros de pagamento e notas fiscais da assinatura (em geral, 5 anos) e registros de acesso (6 meses, pelo Marco Civil da Internet) não podem ser apagados antes do prazo.</li>
      <li><b>No aparelho:</b> os dados somem quando você exclui a conta, apaga os dados em Configurações ou limpa os dados do navegador.</li>
    </ul>

    <h2>Seus direitos</h2>
    <p>Pela LGPD (art. 18), você pode a qualquer momento:</p>
    <ul>
      <li>saber se tratamos dados seus e quais são, e ver tudo direto no app;</li>
      <li>corrigir o que estiver errado, direto no app;</li>
      <li>baixar uma cópia dos seus lançamentos, em Configurações, Backup dos dados. Os arquivos das notas fiscais não vão nessa cópia: peça pelo contato e enviamos em até 15 dias;</li>
      <li>excluir sua conta e seus dados, em Configurações, Nuvem e conta, Excluir minha conta e meus dados;</li>
      <li>desligar os avisos e a contagem de uso (retirar o consentimento ou se opor), em Configurações;</li>
      <li>saber com quem seus dados foram compartilhados, o que está na lista acima;</li>
      <li>pedir qualquer uma dessas coisas ou reclamar, escrevendo para {CONTATO}. Você também pode procurar a Autoridade Nacional de Proteção de Dados (ANPD).</li>
    </ul>

    <h2>Segurança</h2>
    <p>Usamos conexão criptografada, regras que separam os dados de cada conta, acesso restrito ao sistema e, se você quiser, uma trava com código ou digital no aparelho. Nenhum sistema é 100% à prova de falhas. Se acontecer um incidente que possa trazer risco ou dano relevante para você, avisaremos você e a ANPD no prazo que a lei pede.</p>

    <h2>Cookies</h2>
    <p>O Sallos não usa cookies de propaganda nem de rastreio. O app guarda no próprio aparelho só o que precisa para funcionar: seus dados, suas preferências e a sessão do login.</p>

    <h2>Menores de idade</h2>
    <p>O Sallos é feito para profissionais adultos e não deve ser usado por menores de 18 anos.</p>

    <h2>Mudanças nesta política</h2>
    <p>Se algo importante mudar, avisaremos no app antes de a mudança valer. A data no topo mostra a última atualização.</p>
"""

termos_curto = [
  "O Sallos ajuda a organizar suas finanças. Ele não substitui seu contador, não é consultoria nem recomendação de investimento.",
  "Impostos, previsões e simulações do app são estimativas a partir do que você lança. Confira com seu contador antes de pagar ou declarar.",
  "Você é dono dos seus dados e pode baixar uma cópia ou excluir sua conta quando quiser.",
  "Cancele quando quiser, sem multa. Se desistir em até 7 dias do pagamento, devolvemos o valor.",
]
termos = f"""
    <h2>O que é o Sallos</h2>
    <p>O Sallos é um app para médicos organizarem plantões, recebimentos, contas, impostos, investimentos e metas. Quem oferece o serviço é {RESP}; o contato é {CONTATO}. Ao criar conta ou usar o app, você concorda com estes termos e com a <a href="/privacidade/">Política de privacidade</a>.</p>

    <h2>O que o app não faz</h2>
    <ul>
      <li><b>Não é contabilidade.</b> Os valores de imposto, guias, pró-labore e Imposto de Renda são estimativas feitas com os dados e as regras que você informa, e com tabelas que mudam todo ano. Apurar, pagar e declarar os tributos continua sendo responsabilidade sua e do seu contador. Antes de pagar ou declarar, confirme com ele.</li>
      <li><b>Não é consultoria, análise nem recomendação de investimento.</b> O Sallos não é corretora, não é consultor nem analista de valores mobiliários registrado na CVM, e não diz o que você deve comprar ou vender. Ele só mostra números para você se organizar. A decisão é sua.</li>
      <li><b>Simulação não é previsão.</b> Telas como "Quando posso dar menos plantões?", metas e rendimentos por ano usam contas simples sobre o passado e sobre o que você digitou. Rendimento passado não garante rendimento futuro, e o resultado real pode ser bem diferente.</li>
      <li><b>Dados de terceiros podem falhar.</b> Cotações, dividendos, notícias, índices e o dólar vêm de serviços externos (B3, CVM, Banco Central, brapi e outros) e podem atrasar, vir errados ou ficar fora do ar. Confira na sua corretora ou no seu banco antes de decidir.</li>
      <li><b>Não movimenta dinheiro.</b> O app não paga contas, não faz transferências, não investe e não acessa sua conta no banco ou na corretora.</li>
      <li><b>Leitura de arquivos pode errar.</b> Ao importar notas, faturas e prints, confira a lista antes de confirmar.</li>
    </ul>

    <h2>Sua conta</h2>
    <ul>
      <li>Você pode usar o app sem conta, só no aparelho, ou criar uma conta para guardar na nuvem.</li>
      <li>Informe um e-mail seu e mantenha a senha em segredo. O que for feito na sua conta é responsabilidade sua. Se desconfiar que alguém entrou nela, troque a senha e nos avise.</li>
      <li>A conta é pessoal: uma conta para cada pessoa.</li>
      <li>Você pode excluir sua conta a qualquer momento, em Configurações, Nuvem e conta.</li>
    </ul>

    <h2>Seus dados</h2>
    <p>O que você lança é seu. Usamos esses dados só para fazer o app funcionar, como explica a <a href="/privacidade/">Política de privacidade</a>. Sem conta, os dados ficam só no aparelho: se o aparelho for perdido ou os dados do navegador forem apagados, eles somem. Por isso, baixe uma cópia de vez em quando em Configurações, Backup dos dados. A cópia leva seus lançamentos; os arquivos das notas fiscais anexadas não vão nela.</p>

    <h2>Teste grátis e assinatura</h2>
    <p>Enquanto a cobrança não estiver ativa no app, o uso é gratuito. Quando ela começar, valem estas regras, e o preço e as condições aparecem na tela antes de você pagar:</p>
    <ul>
      <li><b>Teste:</b> toda conta nova pode usar o Sallos por 7 dias sem pagar nada e sem cadastrar cartão. Nada é cobrado sozinho no fim do teste.</li>
      <li><b>Preço:</b> R$ 29,90 por mês ou R$ 299 por ano. O pagamento é feito pelo Mercado Pago, com Pix ou cartão, e segue também as regras do Mercado Pago.</li>
      <li><b>Renovação:</b> a assinatura renova sozinha no fim de cada período (mês ou ano), até você cancelar. No plano anual, avisamos por e-mail antes da renovação. Qualquer mudança de preço é avisada com pelo menos 30 dias de antecedência e só vale a partir da renovação seguinte.</li>
      <li><b>Cancelar:</b> você cancela quando quiser, pelo próprio app ou escrevendo para o contato, sem multa e sem fidelidade. O acesso continua até o fim do período já pago.</li>
      <li><b>Arrependimento:</b> se você desistir em até 7 dias depois do primeiro pagamento ou de uma renovação, devolvemos todo o valor pago, como prevê o Código de Defesa do Consumidor (art. 49).</li>
      <li><b>Plano anual cancelado depois dos 7 dias:</b> se você pedir, devolvemos o valor dos meses inteiros que ainda não foram usados.</li>
      <li><b>Cobrança errada ou em dobro:</b> avise pelo contato e devolvemos o valor cobrado a mais.</li>
      <li><b>Pagamento que não passou:</b> avisamos e tentamos de novo por alguns dias. Se não der certo, a assinatura é encerrada, sem dívida para você.</li>
      <li><b>Sem assinatura (fim do teste, cancelamento ou pagamento que não passou):</b> seus dados não são apagados. Você continua podendo entrar para ver, baixar sua cópia e excluir a conta. Guardamos os dados por pelo menos 12 meses e avisamos por e-mail antes de apagar uma conta parada.</li>
      <li>As devoluções são feitas pelo mesmo meio do pagamento, em até 10 dias úteis depois do pedido.</li>
    </ul>

    <h2>Uso correto</h2>
    <p>Não use o Sallos para guardar dados de pacientes, para atividades ilegais ou para tentar acessar dados de outras pessoas, copiar o serviço ou atrapalhar o seu funcionamento. Contas usadas assim podem ser suspensas, com aviso e a chance de baixar seus dados, salvo quando a lei ou a segurança de outras pessoas impedir.</p>

    <h2>Marca e conteúdo</h2>
    <p>O nome Sallos, a marca, o visual e o código do app pertencem aos seus criadores. Você pode usar o app para a sua organização pessoal e profissional; não pode revender nem copiar o serviço.</p>

    <h2>Disponibilidade e mudanças</h2>
    <p>Trabalhamos para o Sallos estar sempre no ar, mas pode haver falhas, pausas para manutenção e mudanças de funções. Se uma mudança destes termos reduzir seus direitos, avisaremos no app com pelo menos 30 dias de antecedência, e você poderá cancelar sem custo. Se o app deixar de existir, avisaremos com antecedência, devolveremos a parte não usada das assinaturas e você poderá baixar seus dados.</p>

    <h2>Responsabilidade</h2>
    <p>O Sallos é uma ferramenta de organização. Na medida em que a lei permite, não respondemos por decisões financeiras, investimentos, pagamentos de tributos ou declarações feitos a partir das estimativas do app, nem por perdas causadas por dados errados informados por você, por falhas de serviços de terceiros ou por uso do app em desacordo com estes termos. Nada aqui tira direitos que o Código de Defesa do Consumidor garante a você.</p>

    <h2>Lei, atendimento e contato</h2>
    <p>Estes termos seguem as leis do Brasil. Dúvidas, sugestões, cancelamentos ou reclamações: escreva para {CONTATO}; respondemos em até 5 dias úteis. Se preferir, você pode usar o consumidor.gov.br ou o Procon, e recorrer à Justiça do lugar onde mora.</p>
"""

for slug, titulo, intro, curto, corpo in (
    ("privacidade", "Política de privacidade", "Como o Sallos cuida dos seus dados: o que usa, onde guarda e o que você pode fazer com eles.", priv_curto, priv),
    ("termos", "Termos de uso", "As regras para usar o Sallos, escritas de forma simples.", termos_curto, termos),
):
    os.makedirs(f"{B}/{slug}", exist_ok=True)
    open(f"{B}/{slug}/index.html", "w").write(pagina(slug, titulo, intro, curto, corpo))
print("ok")
