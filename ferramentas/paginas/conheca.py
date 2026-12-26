# Gera conheca/index.html a partir de ferramentas/paginas/conheca-molde.html e das listas abaixo.
# Uso, na raiz: python3 ferramentas/paginas/conheca.py ferramentas/paginas/conheca-molde.html conheca/index.html
# Os textos das seções ficam no molde; aqui ficam as três telas principais, o resto citado, a simulação, as falas dos sócios e as perguntas.
import html, json, sys
e = lambda x: html.escape(x, quote=False)

# O botão leva para criar a conta.
LINK_COMECAR = "/"

# As três telas que o médico mais abre (pelo relatório de uso) são o foco da página: (foto, nome, pergunta do colega, resposta, frase).
# Fotos conheca/img/p-*.webp: node ferramentas/paginas/capturar-pilares.cjs
PILARES = [
 ('agenda', 'Agenda', 'Quem pega sexta e domingo?', 'Pegou? Já está na agenda.', 'Plantão e cargo fixo num calendário só, com o valor e o dia em que cai.'),
 ('recebimentos', 'Recebimentos', 'A UPA já pagou?', 'Saiba quem te deve.', 'Cada plantão tem o dia de cair. Atrasou? Você cobra num toque.'),
 ('hoje', 'Hoje', 'Sobrou quanto esse mês?', 'Seu mês numa tela.', 'O que já caiu, o que vence e quanto sobra.'),
]

# "E ele ainda faz isso por você": o resto do app, só citado (nome, uma frase, desenho do ícone). Sem telas, para a página não ficar comprida.
MAIS = [
 ('Contas', 'Nenhum boleto vence escondido.', '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M15.5 14.5h2.5"/>'),
 ('Impostos', 'Quanto separar do que já caiu.', '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9.5 9.5h.01M14.5 14.5h.01M15 9l-6 6"/>'),
 ('Investimentos', 'Cotação a cada 5 minutos, durante o pregão.', '<path d="M4 20h16M5.5 15.5l4.5-4.5 3 3 5.5-6.5"/><path d="M15 7.5h3.5V11"/>'),
 ('Férias', 'Quanto deixa de receber e se as contas fecham.', '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>'),
 ('Sallos Voice', 'Saiu do plantão? É só falar.', '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4"/>'),
 ('No computador', 'O ano inteiro, mês a mês.', '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>'),
]

# Quem fez: as falas dos dois, com as palavras deles. Sem textos grandes. A linha dos três pontos saiu em 26/12/2026 (repetia as falas).
DONOS = [
 ('Eu queria resolver uma dor minha num lugar só. O que me ajudou, quero que ajude a todos.', 'João Vitor Monteiro', 'Médico, criador do Sallos', 'JM'),
 ('A gente recebe em dias diferentes, e os boletos vêm em dias fixos.', 'Fernando Sampaio', 'Médico, sócio do Sallos', 'FS'),
]

# "Use o app agora" (23/12/2026): quatro etapas, uma história só (lançar, receber, pagar, investir), em telas do app de verdade.
# Telas conheca/img/g-NN.webp e ferramentas/paginas/guia.json (onde tocar e o número do caixa): capturar-guia.cjs e guia-webp.py.
# (etapa, por que usar, frases de cada toque, fim: título, explicação e o botão que leva à próxima)
ETAPAS = [
 ('Lançar', 'Saiba quanto vai ganhar', [
  ('Toque no botão verde', 'É por ele que tudo começa.'),
  ('Escolha Plantão', 'Cargo fixo fica logo abaixo.'),
  ('Onde é o plantão?', 'Toque em UPA Norte.'),
  ('Qual turno?', 'Toque em SN, o plantão da noite.'),
  ('Que dia?', 'Toque no 26.'),
  ('Tem mais? Marque junto', 'Toque também no 27.'),
  ('Agora é só lançar', 'Toque em Lançar 2.'),
 ], ('Pronto, está na agenda', 'Dias 26 e 27. O Sallos já sabe quanto e quando vai cair.', 'Agora, receba')),
 ('Receber', 'Saiba o que já caiu', [
  ('O Hospital Central pagou?', 'Toque em Sim.'),
  ('A UPA Norte também?', 'Toque em Sim de novo.'),
 ], ('O caixa subiu R$ 5.440', 'Só conta o que já caiu.', 'Agora, pague uma conta')),
 ('Pagar', 'Nenhum boleto esquecido', [
  ('Hora dos boletos', 'Abra Contas.'),
  ('As contas da semana', 'Na Escola, toque em Paguei.'),
  ('A conta saiu da lista', 'Volte para Hoje e veja o caixa.'),
 ], ('O caixa baixou R$ 2.900', 'Tocou em Paguei, saiu do caixa.', 'Agora, um investimento')),
 ('Investir', 'Veja para onde foi a sobra', [
  ('Investiu este mês?', 'Toque em Mais.'),
  ('Investimentos', 'Toque para abrir.'),
  ('Sua carteira', 'Toque em Novo investimento.'),
  ('Quanto foi?', 'Toque para colocar R$ 4.000.'),
  ('Confira e salve', 'Toque em Salvar compra.'),
  ('Entrou na carteira', 'Volte para Hoje e veja o caixa.'),
 ], ('Do caixa para a carteira', 'Caiu, pagou, investiu: o Sallos faz a conta e você sabe quanto tem.', 'Fazer de novo')),
]

FAQ = [
 ('É pago?', 'Agora não. O Sallos está em fase de testes e é gratuito. Se um dia houver cobrança, você é avisado 30 dias antes.'),
 ('Preciso baixar na loja?', 'Não. No iPhone, abra sallos.com.br no Safari ou no Google Chrome, toque em Compartilhar e em Adicionar à Tela de Início. No Android, abra no Google Chrome, toque nos três pontinhos e em Instalar e criar atalho. Depois funciona até sem internet.'),
 ('Só quero a agenda e saber quem me deve. Dá?', 'Dá. No modo Simples aparecem só plantões, recebimentos, contas e quem te deve.'),
 ('Substitui o meu contador?', 'Não. Ele estima quanto separar e lembra do vencimento. O valor final é com o seu contador.'),
 ('O Sallos usa inteligência artificial?', 'Só no Sallos Voice e em Sua semana. No Voice vão a sua frase e os nomes dos seus hospitais; em Sua semana, só números. Nada entra no app sem você confirmar.'),
]

GRUPO = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="9" r="3.2"/><path d="M3 19a6 6 0 0 1 12 0M16 6.4a3 3 0 0 1 0 5.4M17.5 14a6 6 0 0 1 3.5 5"/></svg>'
# abertura: as três telas lado a lado, a Hoje no meio
TRIO = [('agenda', -1), ('hoje', 0), ('recebimentos', 1)]
nome = {p[0]: p[1] for p in PILARES}
trio = "".join(f'<div class="cel" style="--k:{k}"><img src="img/p-{f}.webp"{" fetchpriority=high" if k == 0 else ""} width="780" height="1688" alt="Tela {e(nome[f])} (dados de exemplo)"></div>' for f, k in TRIO)
pilares = "".join(f'<article class="pil p{i + 1}" id="{f}"><div class="pt"><p class="pq">{GRUPO}<span>{e(q)}</span></p><h3>{e(t)}</h3><p class="ps">{e(x)}</p></div><div class="cel"><img src="img/p-{f}.webp" loading="lazy" width="780" height="1688" alt="Tela {e(n)} (dados de exemplo)"></div></article>' for i, (f, n, q, t, x) in enumerate(PILARES))
mais = "".join(f'<li><svg viewBox="0 0 24 24" aria-hidden="true">{d}</svg><div><b>{e(n)}</b>{e(x)}</div></li>' for n, x, d in MAIS)
donos = "".join(f'<figure><blockquote>“{e(f)}”</blockquote><figcaption><i aria-hidden="true">{e(s)}</i><span><b>{e(n)}</b>{e(q)}</span></figcaption></figure>' for f, n, q, s in DONOS)
faq = "".join(f'\n<details><summary>{e(q)}</summary><p>{e(r)}</p></details>' for q, r in FAQ)

tpl = open(sys.argv[1], encoding="utf-8").read()
guia = json.load(open(__file__.replace("conheca.py", "guia.json"), encoding="utf-8")); assert len(guia["etapas"]) == len(ETAPAS)
for g, (n, q, ps, f) in zip(guia["etapas"], ETAPAS): assert len(g["pts"]) == len(ps) == len(g["telas"]) - 1, n
passos = {"t": guia["telas"], "e": [{"n": n, "q": q, "i": g["telas"], "p": [[r, a, b] for r, (a, b) in zip(g["pts"], ps)], "f": f} for g, (n, q, ps, f) in zip(guia["etapas"], ETAPAS)]}
telas_l = "".join(f'<img {"src" if i == 0 else "data-src"}="img/g-{i:02d}.webp"{" loading=lazy" if i == 0 else ""} width="780" height="1688" alt=""{" class=on" if i == 0 else ""}>' for i in range(len(guia["telas"])))
etapas = "".join(f'<button type="button" aria-pressed="{"true" if i == 0 else "false"}"><i>{i + 1}</i><span>{e(x[0])}<small>{e(x[1])}</small></span></button>' for i, x in enumerate(ETAPAS))
for k, v in {"<!--LANCAR-TELAS-->": telas_l, "<!--ETAPAS-->": etapas, "/*PASSOS*/": json.dumps(passos, ensure_ascii=False, separators=(",", ":")), "<!--TRIO-->": trio, "<!--PILARES-->": pilares, "<!--MAIS-->": mais, "<!--DONOS-->": donos, "<!--FAQ-->": faq, "<!--LINK-->": LINK_COMECAR}.items():
    assert k in tpl, k
    tpl = tpl.replace(k, v)
open(sys.argv[2], "w", encoding="utf-8").write(tpl)
print(len(PILARES), "telas principais,", len(MAIS), "citadas,", len(FAQ), "perguntas")
