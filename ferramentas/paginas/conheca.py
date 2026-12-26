# Gera conheca/index.html a partir de ferramentas/paginas/conheca-molde.html e das listas abaixo.
# Uso, na raiz: python3 ferramentas/paginas/conheca.py ferramentas/paginas/conheca-molde.html conheca/index.html
# Os textos das seções ficam no molde; aqui ficam as abas das telas, a história em três pontos, as falas dos sócios e as perguntas.
# As fotos das telas (conheca/img/t-*.webp) saem de: node ferramentas/paginas/capturar-conheca.cjs
import html, json, sys
e = lambda x: html.escape(x, quote=False)

# O botão leva para criar a conta.
LINK_COMECAR = "/"

# "E ele ainda faz isso por você": só o que a simulação não mostra. (foto, aba, título, frase); a última é a do computador.
ABAS = [
 ('cobrar', 'Cobrar', 'Escreve a cobrança', 'WhatsApp ou e-mail. Você só envia.'),
 ('ferias', 'Férias', 'Planeja suas férias', 'Quantos plantões passar, quanto deixa de receber e se as contas continuam pagas.'),
 # com duas telas: cada linha é (foto, título, frase) e troca a tela do celular
 ('cotacoes', 'Investimentos', 'Acompanha sua carteira', [('cotacoes', 'Cotação a cada 5 minutos', 'Sozinha, durante o pregão'), ('dividendos', 'Dividendo na sua receita', 'Entra sozinho, junto com os plantões')]),
 ('impostos', 'Impostos', 'Estima o imposto', 'Quanto separar do que já caiu, em reais.'),
 ('voz', 'Falar', 'Anota o que você fala', 'Uma frase, 15 plantões. Você confere e confirma.'),
 ('ano', 'Computador', 'Mostra o ano inteiro', 'Mês a mês, com calma, na tela grande.'),
]

# A história em três pontos curtos e as falas dos dois. O João recusou textos grandes, a trilha comprida e os três quadros com desenhos.
HISTORIA = [
 ('Começou com uma dor nossa', 'A gente usava vários aplicativos, e nenhum juntava tudo.'),
 ('Mostramos aos amigos', 'Eles começaram a usar e a gostar.'),
 ('Virou o Sallos', 'O que nos ajudou agora pode ajudar você.'),
]
DONOS = [
 ('Eu queria resolver uma dor minha num lugar só. Foi uma virada de chave.', 'João Vitor Monteiro', 'Médico, criador do Sallos', 'JM'),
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
 ('Meus dados ficam seguros?', 'Eles ficam no seu aparelho e, se você quiser, numa conta só sua na nuvem. A conexão é protegida. Você baixa uma cópia ou apaga tudo quando quiser.'),
 ('Preciso baixar na loja?', 'Não. No iPhone, abra sallos.com.br no Safari ou no Google Chrome, toque em Compartilhar e em Adicionar à Tela de Início. No Android, abra no Google Chrome, toque nos três pontinhos e em Instalar e criar atalho. Depois funciona até sem internet.'),
 ('Só quero a agenda e saber quem me deve. Dá?', 'Dá. No modo Simples aparecem só plantões, recebimentos, contas e quem te deve.'),
 ('Substitui o meu contador?', 'Não. Ele estima quanto separar e lembra do vencimento. O valor final é com o seu contador.'),
 ('O Sallos usa inteligência artificial?', 'Só no Sallos Voice e em Sua semana. No Voice vão a sua frase e os nomes dos seus hospitais; em Sua semana, só números. Nada entra no app sem você confirmar.'),
]

# "E ele ainda faz isso por você" em cartões que deslizam; cada cartão tem a frase e a tela inteira (26/12/2026)
abas = "".join(f'<button type="button" id="t{i}" aria-controls="c{i}" aria-pressed="{"true" if i == 0 else "false"}">{e(a[1])}</button>' for i, a in enumerate(ABAS))
duas = lambda l: '<div class="duo" role="group" aria-label="Trocar a tela">' + "".join(f'<button type="button" aria-pressed="{"true" if k == 0 else "false"}"><b>{e(x[1])}</b><small>{e(x[2])}</small></button>' for k, x in enumerate(l)) + '</div>'
def cartao(i, a):
    l = a[3] if isinstance(a[3], list) else [(a[0], a[1])]
    if i == len(ABAS) - 1: tela = f'<img class="pcv" data-src="img/t-{a[0]}.webp" width="2160" height="1350" alt="A Visão do ano no computador (dados de exemplo)">'
    else: tela = '<div class="cel">' + "".join(f'<img data-src="img/t-{x[0]}.webp" width="780" height="1688" alt="Tela {e(x[1])} (dados de exemplo)"{" hidden" if k else ""}>' for k, x in enumerate(l)) + '</div>'
    return f'<article class="cart k{i}" id="c{i}"><div class="ci"><div class="txt"><h3>{e(a[2])}</h3>{duas(a[3]) if isinstance(a[3], list) else "<p>" + e(a[3]) + "</p>"}</div>{tela}</div></article>'
cartoes = "".join(cartao(i, a) for i, a in enumerate(ABAS))
# abertura: as telas que se revezam no leque, a do meio primeiro na leitura (foto, nome, luz de fundo)
LEQUE = [('g-07', 'Plantões'), ('g-08', 'Hoje'), ('t-deve', 'Quem me deve'), ('g-11', 'Contas'), ('g-15', 'Investimentos')]
leque = "".join(f'<div class="cel" style="--k:{i - 2}"><img src="img/{f}.webp"{" fetchpriority=high" if i == 2 else ""} width="780" height="1688" alt="Tela {e(n)} (dados de exemplo)"></div>' for i, (f, n) in enumerate(LEQUE))
luzes = "".join(f'<i class="{"on" if i == 2 else ""}"></i>' for i in range(len(LEQUE)))
# história: um plantão de 12 horas; cada hora traz uma situação e a tela do app que resolve (hora, situação, solução, foto)
PLANTAO = [
 ('07h', 'Assumiu o plantão', 'Está na agenda', 'g-07'), ('10h', 'Caiu um pagamento', 'Marque Recebi', 'g-08'), ('13h', 'Boleto vencendo', 'Contas avisa', 'g-11'),
 ('16h', 'Hospital atrasou', 'Quem me deve mostra', 't-deve'), ('19h', 'Saiu do plantão', 'É só falar', 't-voz'),
]
vtelas = "".join(f'<img src="img/{f}.webp" loading="lazy" width="780" height="1688" alt="">' for *_, f in PLANTAO)
vira = "".join(f'<li><i>{h}</i><span>{e(x)}</span><b>{e(t)}</b></li>' for h, x, t, _ in PLANTAO) + '<li class="ult">Feito por médico, para médico.</li>'
horas = "".join(f'<b style="--i:{i}">{7 + i:02d}</b>' for i in range(12)) + "".join(f'<i style="--i:{i / 4}"></i>' for i in range(48))
# convite: o mês dos plantões das conversas do começo (paga dia 5 e dia 10; hoje é dia 20)
mes = "".join('<i></i>' if not 1 <= d <= 30 else f'<i data-d="{d}">{d}</i>' for d in range(-3, 32))
historia = "".join(f'<li><h3>{e(a)}</h3><p>{e(b)}</p></li>' for a, b in HISTORIA)
donos = "".join(f'<figure><blockquote>“{e(f)}”</blockquote><figcaption><i aria-hidden="true">{e(s)}</i><span><b>{e(n)}</b>{e(q)}</span></figcaption></figure>' for f, n, q, s in DONOS)
faq = "".join(f'\n<details><summary>{e(q)}</summary><p>{e(r)}</p></details>' for q, r in FAQ)

tpl = open(sys.argv[1], encoding="utf-8").read()
guia = json.load(open(__file__.replace("conheca.py", "guia.json"), encoding="utf-8")); assert len(guia["etapas"]) == len(ETAPAS)
for g, (n, q, ps, f) in zip(guia["etapas"], ETAPAS): assert len(g["pts"]) == len(ps) == len(g["telas"]) - 1, n
passos = {"t": guia["telas"], "e": [{"n": n, "q": q, "i": g["telas"], "p": [[r, a, b] for r, (a, b) in zip(g["pts"], ps)], "f": f} for g, (n, q, ps, f) in zip(guia["etapas"], ETAPAS)]}
telas_l = "".join(f'<img {"src" if i == 0 else "data-src"}="img/g-{i:02d}.webp"{" loading=lazy" if i == 0 else ""} width="780" height="1688" alt=""{" class=on" if i == 0 else ""}>' for i in range(len(guia["telas"])))
etapas = "".join(f'<button type="button" aria-pressed="{"true" if i == 0 else "false"}"><i>{i + 1}</i><span>{e(x[0])}<small>{e(x[1])}</small></span></button>' for i, x in enumerate(ETAPAS))
for k, v in {"<!--LANCAR-TELAS-->": telas_l, "<!--ETAPAS-->": etapas, "/*PASSOS*/": json.dumps(passos, ensure_ascii=False, separators=(",", ":")), "<!--ABAS-->": abas, "<!--CARTOES-->": cartoes, "<!--LEQUE-->": leque, "<!--LUZES-->": luzes, "<!--HORAS-->": horas, "<!--VTELAS-->": vtelas, "<!--VIRA-->": vira, "<!--MES-->": mes, "<!--HISTORIA-->": historia, "<!--DONOS-->": donos, "<!--FAQ-->": faq, "<!--LINK-->": LINK_COMECAR}.items():
    assert k in tpl, k
    tpl = tpl.replace(k, v)
open(sys.argv[2], "w", encoding="utf-8").write(tpl)
print(len(ABAS), "telas,", len(FAQ), "perguntas")
