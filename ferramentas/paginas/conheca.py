# Gera conheca/index.html a partir de ferramentas/paginas/conheca-molde.html e das listas abaixo.
# Uso, na raiz: python3 ferramentas/paginas/conheca.py ferramentas/paginas/conheca-molde.html conheca/index.html
# Os textos das seções ficam no molde; aqui ficam as três telas principais, o resto citado, a simulação, as falas dos sócios e as perguntas.
import hashlib, html, json, os, sys
e = lambda x: html.escape(x, quote=False)

# O botão abre o app já em "Criar conta" (26/12/2026: com "/" quem é novo caía na tela de Entrar). "Entrar", no topo, continua em "/".
LINK_COMECAR = "/?criar=1"

# As três telas que o médico mais abre (pelo relatório de uso) são o foco da página: (foto, nome, o que a pessoa passa a saber, frase). O título da parte é "Com o Sallos, você sabe."
# Fotos conheca/img/p-*.webp: node ferramentas/paginas/capturar-pilares.cjs
PILARES = [
    ('agenda', 'Agenda', 'Quando é o plantão.', 'Plantão e cargo fixo num calendário só.'),
    ('recebimentos', 'Recebimentos', 'Quem te deve.', 'Cada plantão tem dia de cair. Atrasou? A cobrança já sai escrita.'),
    ('hoje', 'Hoje', 'Quanto sobra.', 'O que já caiu, o que vence e o caixa de agora.'),
]

# "E ele ainda faz isso por você": o resto do app, só citado (nome, uma frase, desenho do ícone). Sem telas, para a página não ficar comprida.
MAIS = [
 ('Contas', 'O que vence hoje e na semana.', '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M15.5 14.5h2.5"/>'),
 ('Impostos', 'Estimativa de quanto separar.', '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9.5 9.5h.01M14.5 14.5h.01M15 9l-6 6"/>'),
 ('Investimentos', 'Cotação a cada 5 min no pregão.', '<path d="M4 20h16M5.5 15.5l4.5-4.5 3 3 5.5-6.5"/><path d="M15 7.5h3.5V11"/>'),
 ('Férias', 'Se as contas fecham sem você.', '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>'),
 ('Sallos Voice', 'Lance o plantão só falando.', '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4"/>'),
 ('No computador', 'O ano inteiro, mês a mês.', '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>'),
]

# Quem fez: as falas dos dois, com as palavras deles. Sem textos grandes. A linha dos três pontos saiu em 26/12/2026 (repetia as falas).
DONOS = [
 ('Eu queria resolver uma dor minha num lugar só. O que me ajudou, quero que ajude a todos.', 'João Vitor Monteiro', 'Médico, criador do Sallos', 'JM'),
 ('A gente recebe em dias diferentes, e os boletos vêm em dias fixos.', 'Fernando Sampaio', 'Médico, sócio do Sallos', 'FS'),
]

# Abertura (26/12/2026): três toques na Hoje, os dois hospitais que pagaram e o boleto. A pessoa só marca; o app faz a conta.
ABERTURA = ([
 ('O Hospital Central pagou?', 'Toque em Sim.'),
 ('E a UPA Norte?', 'Toque em Sim de novo.'),
 ('E o boleto da escola?', 'Pagou? Toque em Sim.'),
], ('O Sallos fez a conta.', 'Entrou R$ 5.440.<br>Saiu R$ 2.900.<br>Você só marcou.', 'Continuar o teste'))

# "Teste agora": três etapas que continuam a história da abertura (lançar, cobrar quem não pagou, investir), em telas do app de verdade.
# Receber e Pagar saíram daqui em 26/12/2026: repetiam os três toques da abertura.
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
 ], ('Pronto, está na agenda', 'R$ 3.060. O Sallos já sabe o dia em que vai cair.', 'Agora, cobre quem deve')),
 ('Cobrar', 'Saiba quem te deve', [
  ('A UPA Girassol não pagou', 'Era dia 10. Toque em Cobrar.'),
  ('A mensagem sai pronta', 'Toque em Enviar pelo WhatsApp.'),
 ], ('Cobrança pronta', 'No app, abre o seu WhatsApp e você confere antes de enviar.', 'Anotar um investimento')),
 ('Investir', 'Veja para onde foi a sobra', [
  ('Investiu este mês?', 'Toque em Mais.'),
  ('Investimentos', 'Toque para abrir.'),
  ('Sua carteira', 'Toque em Novo investimento.'),
  ('Quanto foi?', 'Toque para colocar R$ 4.000.'),
  ('Confira e salve', 'Toque em Salvar compra.'),
  ('Entrou na carteira', 'Volte para Hoje e veja o caixa.'),
 ], ('Do caixa para a carteira', 'Você só marcou. O Sallos fez a conta.', 'Fazer de novo')),
]

FAQ = [
 ('É pago?', 'Agora não. O Sallos está em fase de testes e é gratuito. Se um dia houver cobrança, você é avisado 30 dias antes.'),
 ('Preciso baixar na loja?', 'Não. No iPhone, abra sallos.com.br no Safari ou no Chrome, toque em Compartilhar e em Adicionar à Tela de Início. No Android, abra no Chrome, toque nos três pontinhos e em Instalar e criar atalho. Depois funciona até sem internet.'),
 ('Só quero a agenda e saber quem me deve. Dá?', 'Dá. No modo Simples aparecem só plantões, recebimentos, contas e quem te deve.'),
 ('Substitui o meu contador?', 'Não. Ele estima quanto separar e lembra do vencimento. O valor final é com o seu contador.'),
 ('O Sallos usa inteligência artificial?', 'Só em dois lugares, com a conta aberta. No Sallos Voice vão a sua frase (no iPhone, pode ir o áudio), os nomes dos seus hospitais e cargos e os dias dos plantões próximos. Em Sua semana vão totais e a categoria em que você mais gastou. Nada entra no app sem você confirmar.'),
]

GRUPO = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="9" r="3.2"/><path d="M3 19a6 6 0 0 1 12 0M16 6.4a3 3 0 0 1 0 5.4M17.5 14a6 6 0 0 1 3.5 5"/></svg>'
AQUI = os.path.dirname(os.path.abspath(__file__)); IMG = os.path.join(AQUI, "../../conheca/img")
# fotos iguais, byte a byte, usam um arquivo só: a pessoa não baixa a mesma tela duas vezes
vistas = {}
def foto(n):
    return vistas.setdefault(hashlib.sha256(open(os.path.join(IMG, n), "rb").read()).hexdigest(), n)
pilares = "".join(f'<article class="pil p{i + 1}" id="{f}"><div class="pt"><p class="pq">{e(n)}</p><h3>{e(t)}</h3><p class="ps">{e(x)}</p></div><div class="cel"><img src="img/{foto(f"p-{f}.webp")}" loading="lazy" width="780" height="1688" alt="Tela {e(n)} (dados de exemplo)"></div></article>' for i, (f, n, t, x) in enumerate(PILARES))
mais = "".join(f'<li><svg viewBox="0 0 24 24" aria-hidden="true">{d}</svg><div><b>{e(n)}</b>{e(x)}</div></li>' for n, x, d in MAIS)
donos = "".join(f'<figure><blockquote>“{e(f)}”</blockquote><figcaption><i aria-hidden="true">{e(s)}</i><span><b>{e(n)}</b>{e(q)}</span></figcaption></figure>' for f, n, q, s in DONOS)
faq = "".join(f'\n<details><summary>{e(q)}</summary><p>{e(r)}</p></details>' for q, r in FAQ)

tpl = open(sys.argv[1], encoding="utf-8").read()
guia = json.load(open(os.path.join(AQUI, "guia.json"), encoding="utf-8")); tela = guia["telas"]
grupos = {g["nome"]: g for g in guia["etapas"]}; hero = grupos.pop("abertura"); grupos = list(grupos.values()); assert len(grupos) == len(ETAPAS)
for g, ps in [(hero, ABERTURA[0])] + [(g, x[2]) for g, x in zip(grupos, ETAPAS)]: assert len(g["pts"]) == len(ps) == len(g["telas"]) - 1, g["nome"]
soma = lambda sinal: sum(d for d in (sinal * (tela[b]["v"] - tela[a]["v"]) for a, b in zip(hero["telas"], hero["telas"][1:])) if d > 0)
for x in (soma(1), soma(-1)): assert f"R$ {x:,}".replace(",", ".") in ABERTURA[1][1], x  # a frase do fim bate com as telas
usa = lambda g, ps: [[r, a, b] for r, (a, b) in zip(g["pts"], ps)]
passos = {"t": tela, "a": {"i": hero["telas"], "p": usa(hero, ABERTURA[0]), "f": ABERTURA[1]}, "e": [{"n": n, "q": q, "i": g["telas"], "p": usa(g, ps), "f": f} for g, (n, q, ps, f) in zip(grupos, ETAPAS)]}
abertura = "".join(f'<img {"src" if i == 0 else "data-src"}="img/{foto(f"g-{k:02d}.webp")}"{" fetchpriority=high class=on" if i == 0 else ""} width="780" height="1688" alt="{"Tela Hoje do Sallos, com o saldo em caixa e a pergunta Caiu na conta? (valores de exemplo)" if i == 0 else ""}">' for i, k in enumerate(hero["telas"]))
telas_l = "".join(f'<img {"src" if i == 0 else "data-src"}="img/{foto(f"g-{i:02d}.webp")}"{" loading=lazy" if i == 0 else ""} width="780" height="1688" alt=""{" class=on" if i == 0 else ""}>' for i in range(len(tela)))
etapas = "".join(f'<button type="button" aria-pressed="{"true" if i == 0 else "false"}"><i>{i + 1}</i><span>{e(x[0])}<small>{e(x[1])}</small></span></button>' for i, x in enumerate(ETAPAS))
for k, v in {"<!--LANCAR-TELAS-->": telas_l, "<!--ETAPAS-->": etapas, "/*PASSOS*/": json.dumps(passos, ensure_ascii=False, separators=(",", ":")), "<!--ABERTURA-->": abertura, "<!--PILARES-->": pilares, "<!--MAIS-->": mais, "<!--DONOS-->": donos, "<!--FAQ-->": faq, "<!--LINK-->": LINK_COMECAR}.items():
    assert k in tpl, k
    tpl = tpl.replace(k, v)
tpl = tpl.replace("R$ ", "R$\u00a0")  # o R$ nunca fica numa linha e o valor na outra
open(sys.argv[2], "w", encoding="utf-8").write(tpl)
print(len(PILARES), "telas principais,", len(MAIS), "citadas,", len(FAQ), "perguntas")
