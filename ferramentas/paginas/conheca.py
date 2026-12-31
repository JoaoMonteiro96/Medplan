# Gera conheca/index.html a partir de ferramentas/paginas/conheca-molde.html e das listas abaixo.
# Uso, na raiz: python3 ferramentas/paginas/conheca.py ferramentas/paginas/conheca-molde.html conheca/index.html
# Página refeita em 30 e 31/12/2026: papel como fundo, um bloco escuro só (partes 4 e 5) e um celular só (o do teste).
# Os títulos das partes ficam no molde; aqui ficam as listas: o mês de exemplo, as datas, a cena sem/com, o teste, o resto citado, as falas e as perguntas.
import datetime, hashlib, html, json, os, sys
e = lambda x: html.escape(x, quote=False)

# O botão abre o app já em "Criar conta" (26/12/2026: com "/" quem é novo caía na tela de Entrar). "Entrar", no topo, continua em "/".
LINK_COMECAR = "/?criar=1"

# 1. Abertura: um mês de exemplo, só com os dias. Cada hospital paga num dia; os boletos têm dia certo.
# Sem nome de hospital de propósito: no teste cada hospital tem vários pagamentos, e um dia fixo aqui não bateria com as telas.
MES = [
 ('Os hospitais pagam nos dias', ['05', '18', '25']),
 ('Os boletos vencem nos dias', ['10', '12', '16']),
]

# 2. A dor em três datas (dia/mês/ano, frase). A do meio aparece só no contorno: é o boleto que venceu antes de o dinheiro cair.
# A régua ao lado conta os dias entre a primeira e a última; a conta é feita aqui embaixo, não escrita à mão.
DATAS = [
 ('09/12/2026', 'Plantão feito.'),
 ('10/01/2027', 'O aluguel venceu.'),
 ('10/02/2027', 'O dinheiro caiu.'),
]

# 4. "Com o Sallos, você sabe.": a mesma caixa em dois estados. É a manhã do dia 16/12, igual à primeira tela do teste logo abaixo:
# cada recado vira uma linha da folha, e cada linha é o que o celular pergunta em seguida (Hospital Central, UPA Norte e Escola na etapa Marcar,
# UPA Girassol na etapa Cobrar). Mudou um valor em guia-dados.cjs, mude aqui: as conferências lá embaixo avisam o que der para conferir.
# SEM: cinco recados soltos (onde mora, tipo do desenho, linha da folha para onde ele vai, textos).
SEM = [
 ('na cabeça', 'nt', 'l-pl', ('Sex 18 · Plantão', 'Hospital Central · 7h')),
 ('no grupo', 'gr', 'l-ug', ('Escala UPA Girassol', 'Fechado! Paga dia 10.')),
 ('no banco', 'px', 'l-hc', ('Pix recebido', 'Hospital Central · R$ 3.400')),
 ('no e-mail', 'em', 'l-un', ('UPA Norte · Financeiro', 'Repasse dos plantões: 16/12.')),
 ('no boleto', 'bo', 'l-es', ('Escola', 'vence 16/12', 'R$ 2.900')),
]
# COM: três perguntas. A primeira é a tela do calendário, inteira, num celular (pedido do João em 31/12/2026: "mostrar a tela do
# calendário com o número de plantões e os valores de cada hospital"); as outras duas ficam na folha, com o valor de cada hospital.
# A foto (conheca/img/p-agenda.webp) e os números dela (agenda.json) saem de capturar-pilares.cjs, no mesmo dia da folha.
# AGENDA: (pergunta, as duas frases com os números da foto, o que a foto mostra para quem não vê)
AGENDA = ('Quando é o plantão.', ('{total} plantões em {mes}, {feitos} feitos.', 'O próximo é sexta, {dia}.'),
          'Agenda do Sallos em {mes}: {feitos} de {total} plantões feitos, {horas} horas no mês, previsto de {previsto} e o calendário com a sigla de cada hospital em cada dia.')
# Cada linha da folha: (id, título, detalhe, valor). "atrasado" é a única palavra em âmbar da página.
FOLHA_DIA = 'Qua, 16 de dezembro'
COM = [
 ('Quem te deve.', 'R$ 20.230', [
  ('l-ug', 'UPA Girassol', 'R$ 1.700 atrasado desde 10/12', 'R$ 6.800'),
  ('l-hc', 'Hospital Central', 'R$ 3.400 cai hoje', 'R$ 6.800'),
  ('l-un', 'UPA Norte', 'R$ 2.040 cai hoje', 'R$ 6.630'),
 ]),
 ('Quanto sobra.', '', [
  ('l-cx', 'R$ 10.810', 'em caixa', ''),
  ('l-es', 'Escola', 'vence hoje', 'R$ 2.900'),
 ]),
]

# "E ele ainda faz isso por você": o resto do app, só citado, numa lista numerada (nome, uma frase). Sem telas e sem ícones.
MAIS = [
 ('Contas', 'O que vence hoje e na semana.'),
 ('Impostos', 'Estimativa de quanto separar.'),
 ('Investimentos', 'Cotação a cada 5 min no pregão.'),
 ('Férias', 'Veja se as contas fecham.'),
 ('Sallos Voice', 'Lance o plantão só falando.'),
 ('No computador', 'O ano inteiro, mês a mês.'),
]

# 7. "Para quem é. E para quem não é." O "não é" responde, de uma vez, banco, contador e corretora.
E_PARA = [
 'dá plantão ou tem cargo fixo em mais de um lugar',
 'recebe em dias diferentes e paga boleto em dia certo',
 'quer saber quem te deve sem abrir planilha',
]
NAO_E = [
 ('Um banco.', 'Não entra na sua conta.'),
 ('Um contador.', 'Só estima quanto separar.'),
 ('Uma corretora.', 'Não recomenda investimento.'),
]

# 3. Quem fez: as falas dos dois, com as palavras deles (frase, nome, papel, trecho com marca-texto). Nunca como clientes, sem foto.
DONOS = [
 ('A gente recebe em dias diferentes, e os boletos vêm em dias fixos.', 'Fernando Sampaio', 'Médico, sócio do Sallos', ''),
 ('Eu queria resolver uma dor minha num lugar só. O que me ajudou, quero que ajude a todos.', 'João Vitor Monteiro', 'Médico, criador do Sallos', 'num lugar só'),
]

# 5. "Teste agora, sem cadastro.": quatro etapas em telas do app de verdade, no único celular da página.
# A primeira (Marcar) são os três toques que antes ficavam na abertura: dois hospitais pagaram e um boleto saiu.
# Telas conheca/img/g-NN.webp e ferramentas/paginas/guia.json (onde tocar e o número do caixa): capturar-guia.cjs e guia-webp.py.
# (etapa, grupo no guia.json, por que usar, frases de cada toque, fim: título, explicação e o botão que leva à próxima)
ETAPAS = [
 ('Marcar', 'abertura', 'Veja quanto sobra', [
  ('O Hospital Central pagou?', 'Toque em Caiu na conta.', 84),
  ('E a UPA Norte?', 'Toque em Caiu na conta.', 84),
  ('E o boleto da escola?', 'Toque em Paguei.', 84),
 ], ('O Sallos fez a conta.', 'Entrou R$ 5.440.<br>Saiu R$ 2.900.<br>Você só marcou.', 'Agora, lance um plantão')),
 ('Lançar', 'lancar', 'Saiba quanto vai ganhar', [
  ('Toque no botão verde', 'É por ele que tudo começa.'),
  ('Escolha Plantão', 'Cargo fixo fica logo abaixo.'),
  ('Onde é o plantão?', 'Toque em UPA Norte.'),
  ('Qual turno?', 'Toque em SN, o plantão da noite.'),
  ('Que dia?', 'Toque no 26.'),
  ('Tem mais? Marque junto', 'Toque também no 27.'),
  ('Agora é só lançar', 'Toque em Lançar.'),
 ], ('Pronto, está na agenda', 'R$ 3.060. O Sallos já sabe o dia em que vai cair.', 'Agora, cobre quem deve')),
 ('Cobrar', 'cobrar', 'Saiba quem te deve', [
  ('A UPA Girassol não pagou', 'Era dia 10. Toque em Cobrar.'),
  ('A mensagem sai pronta', 'Toque em Enviar pelo WhatsApp.'),
 ], ('Cobrança pronta', 'No app, abre o seu WhatsApp e você confere antes de enviar.', 'Anotar um investimento')),
 ('Investir', 'investir', 'Veja para onde foi a sobra', [
  ('Investiu este mês?', 'Toque em Mais.'),
  ('Investimentos', 'Toque para abrir.'),
  ('Sua carteira', 'Toque em Novo.'),
  ('Quanto foi?', 'Toque para colocar R$ 4.000.'),
  ('Confira e salve', 'Toque em Salvar compra.'),
  ('Entrou na carteira', 'Volte para Hoje e veja o caixa.'),
 ], ('Do caixa para a carteira', 'O caixa e a carteira já mostram os R$ 4.000.', 'Fazer de novo')),
]

# 7. Perguntas. "Substitui o meu contador?" saiu em 30/12/2026: a resposta está em "Não é um contador".
# "Onde ficam os meus dados?" voltou em 31/12/2026, no lugar da frase solta (o texto é o mesmo da Política: mudou um, mude o outro).
FAQ = [
 ('É pago?', 'Agora não. O Sallos está em fase de testes e é gratuito. Se um dia houver cobrança, você é avisado 30 dias antes.'),
 ('Preciso baixar na loja?', 'Não. No iPhone, abra sallos.com.br no Safari ou no Chrome, toque em Compartilhar e em Adicionar à Tela de Início. No Android, abra no Chrome, toque nos três pontinhos e em Instalar e criar atalho. Depois funciona até sem internet.'),
 ('Onde ficam os meus dados?', 'No seu aparelho e, se você criar conta, na nuvem do Sallos. Você apaga quando quiser.'),
 ('Só quero a agenda e saber quem me deve. Dá?', 'Dá. No modo Simples aparecem só plantões, recebimentos, contas e quem te deve.'),
 ('O Sallos usa inteligência artificial?', 'Só em dois lugares, com a conta aberta. No Sallos Voice vão a sua frase (no iPhone, pode ir o áudio), os nomes dos seus hospitais e cargos e os dias dos plantões próximos. Em Sua semana vão totais e a categoria em que você mais gastou. Nada entra no app sem você confirmar.'),
]

AQUI = os.path.dirname(os.path.abspath(__file__)); IMG = os.path.join(AQUI, "../../conheca/img")
tpl = open(sys.argv[1], encoding="utf-8").read()
guia = json.load(open(os.path.join(AQUI, "guia.json"), encoding="utf-8")); tela = guia["telas"]
reais = lambda x: f"R$ {x:,}".replace(",", ".")
# fotos iguais, byte a byte, usam um arquivo só: a pessoa não baixa a mesma tela duas vezes
vistas = {}
def foto(n):
    return vistas.setdefault(hashlib.sha256(open(os.path.join(IMG, n), "rb").read()).hexdigest(), n)

# 1. o mês de exemplo
vez = {d: i for i, d in enumerate(sorted(d for _, ds in MES for d in ds))}  # a ordem em que os dias aparecem é a do mês
mes = "".join(f'<p class="mc"><span class="mh">{e(t)}</span> <span class="md">' + " ".join(f'<b style="--k:{vez[d]}">{e(d)}</b>' for d in ds) + "</span></p>" for t, ds in MES)

# 2. as datas, a régua (um risco por dia, maior a cada semana) e a soma dos dias
dias = [datetime.datetime.strptime(d, "%d/%m/%Y").date() for d, _ in DATAS]
total = (dias[-1] - dias[0]).days; meio = (dias[1] - dias[0]).days
assert 0 < meio < total, "as datas precisam estar em ordem"
datas = "".join(f'<li{" class=oco" if i == 1 else ""}><span class="num">{e(d[:5])}</span><span class="leg">{e(t)}</span></li>' for i, (d, t) in enumerate(DATAS))
regua = "".join(f"M0 {d}h{14 if d % 7 == 0 else 7}" for d in range(total + 1))

# 3. as falas
def frase(f, trecho):
    if not trecho or trecho not in f: return e(f)
    antes, depois = f.split(trecho, 1)
    # a pontuação logo depois do trecho fica colada nele, para o ponto não cair sozinho na linha de baixo
    cola = depois[:1] if depois[:1] in ".,;:!?" else ""
    return f'{e(antes)}<span class="cola"><span class="mt">{e(trecho)}</span>{cola}</span>{e(depois[len(cola):])}'
def fala(f, trecho):
    assert not trecho or trecho in f, trecho
    # cada frase da fala começa numa linha: fica mais fácil de ler em letra grande
    fs = [x if x.endswith(".") else x + "." for x in f.split(". ")]
    return " ".join(f'<span class="fr">{"“" if i == 0 else ""}{frase(x, trecho)}{"”" if i == len(fs) - 1 else ""}</span>' for i, x in enumerate(fs))
donos = "".join(f'<figure class="cit"><blockquote>{fala(f, t)}</blockquote><figcaption><b>{e(n)}</b>{e(q)}</figcaption></figure>' for f, n, q, t in DONOS)

# 5. o teste: as etapas na ordem da lista, cada uma com o seu grupo do guia.json
grupos = {g["nome"]: g for g in guia["etapas"]}; assert len(grupos) == len(ETAPAS)
usa = lambda g, ps: [[r, *x] for r, x in zip(g["pts"], ps)]  # um passo é (título, o que tocar) ou (título, o que tocar, folga do balão)
passos = {"t": tela, "e": []}
for n, k, q, ps, f in ETAPAS:
    g = grupos[k]; assert len(g["pts"]) == len(ps) == len(g["telas"]) - 1, k
    passos["e"].append({"n": n, "q": q, "i": g["telas"], "p": usa(g, ps), "f": f})
# a frase do fim da primeira etapa bate com as telas: o que entrou e o que saiu do caixa
marcar = grupos[ETAPAS[0][1]]["telas"]
soma = lambda sinal: sum(d for d in (sinal * (tela[b]["v"] - tela[a]["v"]) for a, b in zip(marcar, marcar[1:])) if d > 0)
for x in (soma(1), soma(-1)): assert reais(x) in ETAPAS[0][4][1], x
primeira = marcar[0]
telas_l = "".join(f'<img {"src" if i == primeira else "data-src"}="img/{foto(f"g-{i:02d}.webp")}"{" loading=lazy class=on" if i == primeira else ""} width="780" height="1688" alt="{"Tela Hoje do Sallos, com o saldo em caixa e o que falta confirmar (valores de exemplo)" if i == primeira else ""}">' for i in range(len(tela)))
etapas = "".join(f'<button type="button" aria-pressed="{"true" if i == 0 else "false"}"><i>{i + 1}</i><span>{e(x[0])}<small>{e(x[2])}</small></span></button>' for i, x in enumerate(ETAPAS))

# 4. a cena. Os números da folha batem com as telas do teste e entre si.
ag = json.load(open(os.path.join(AQUI, "agenda.json"), encoding="utf-8")); prox = ag["prox"]
linhas = {l[0]: l for _, _, ls in COM for l in ls}
num = lambda t: int("".join(c for c in t.split("R$")[-1] if c.isdigit()))
pri = lambda t: int("".join(c for c in t.split("R$")[1].split()[0] if c.isdigit()))  # o primeiro valor da frase
passo = lambda a, b: tela[marcar[b]]["v"] - tela[marcar[a]]["v"]
assert num(COM[0][1]) == sum(num(l[3]) for l in COM[0][2]), "o total de quem te deve é a soma das linhas"
assert num(linhas["l-cx"][1]) == tela[marcar[0]]["v"], "o caixa da folha é o caixa em que o teste começa"
assert num(SEM[2][3][1]) == passo(0, 1) == pri(linhas["l-hc"][2]), "o Pix do Hospital Central é o primeiro toque do teste"
assert passo(1, 2) == pri(linhas["l-un"][2]), "o que a UPA Norte paga hoje é o segundo toque do teste"
assert num(SEM[4][3][2]) == -passo(2, 3) == num(linhas["l-es"][3]), "o boleto da escola é o terceiro toque do teste"
for _, _, para, _ in SEM: assert para in linhas or para == "l-pl", para
# o recado "na cabeça" e a foto do calendário falam do mesmo plantão: o dia marcado na tela é o do recado, no mesmo hospital
assert SEM[0][2] == "l-pl" and f'Sex {prox["dia"]} ' in SEM[0][3][0] and prox["hospital"] in SEM[0][3][1] and 0 < ag["feitos"] < ag["total"], "o recado e a agenda"
assert FOLHA_DIA.split()[-1] == ag["mes"], "a folha e a agenda são do mesmo mês"
BARRAS = '<svg class="bar" viewBox="0 0 120 20" preserveAspectRatio="none" aria-hidden="true"><path d="' + "".join(f"M{x} 0v20" for x in (1, 4, 6, 11, 13, 17, 22, 24, 27, 32, 35, 37, 42, 46, 48, 53, 55, 60, 64, 66, 71, 73, 78, 81, 83, 88, 92, 94, 99, 101, 106, 110, 112, 117, 119)) + '"/></svg>'
def recado(i, onde, tipo, para, t):
    miolo = {
     "nt": lambda: f'<b>{e(t[0])}</b><span>{e(t[1])}</span>',
     "gr": lambda: f'<span class="gn">{e(t[0])}</span><span class="bl">{e(t[1])}</span>',
     "em": lambda: f'<b>{e(t[0])}</b><span>{e(t[1])}</span>',
     "px": lambda: f'<i aria-hidden="true">R$</i><span><b>{e(t[0])}</b>{e(t[1])}</span>',
     "bo": lambda: f'<span class="bc"><b>{e(t[0])}</b>{e(t[1])}</span><strong>{e(t[2])}</strong>{BARRAS}',
    }[tipo]()
    return f'<figure class="ob o-{tipo}" data-para="{para}" style="--i:{i}"><figcaption>{e(onde)}</figcaption><div class="co">{miolo}</div></figure>'
sem = "".join(recado(i, *x) for i, x in enumerate(SEM))
# cada linha entra junto com o recado que vira ela; a que não tem recado (o caixa) entra sozinha, por último.
# O título de cada pergunta entra com a primeira linha dela: antes disso ainda há recado em cima do lugar.
ordem = {x[2]: i for i, x in enumerate(SEM)}
vez_l = lambda k: ordem.get(k, len(SEM))
def linha(k, t, d, v):
    d = e(d).replace("atrasado", "<em>atrasado</em>")
    return f'<div class="li" id="{k}" style="--i:{vez_l(k)}"><b>{e(t)}</b>{f"<span class=vl>{e(v)}</span>" if v else ""}<small>{d}</small></div>'
dados_ag = dict(ag, dia=prox["dia"], previsto=reais(ag["previsto"]))
fone = (f'<figure class="cfo"><figcaption><h3>{e(AGENDA[0])}</h3>{"".join(f"<span>{e(x.format(**dados_ag))}</span>" for x in AGENDA[1])}</figcaption>'
        f'<div class="cel"><div class="cft"><img src="img/{foto("p-agenda.webp")}" width="390" height="844" loading="lazy" decoding="async" alt="{e(AGENDA[2].format(**dados_ag))}" />'
        f'<i class="pin" id="l-pl" aria-hidden="true" style="left:{prox["x"]}%;top:{prox["y"]}%;width:{prox["w"]}%;height:{prox["h"]}%"></i></div></div></figure>')
com = "".join(f'<div class="fg"><h3 style="--i:{min(vez_l(l[0]) for l in ls)}">{e(q)}{f"<span>{e(tot)}</span>" if tot else ""}</h3>' + "".join(linha(*l) for l in ls) + "</div>" for q, tot, ls in COM)

# 6. o resto, numerado
mais = "".join(f'<li><i aria-hidden="true">{i + 1:02d}</i><b>{e(n)}</b><span>{e(x)}</span></li>' for i, (n, x) in enumerate(MAIS))
# 7. para quem é, para quem não é, e as perguntas
e_para = "".join(f"<li>{e(x)}</li>" for x in E_PARA)
nao_e = "".join(f"<li><b>{e(a)}</b> {e(b)}</li>" for a, b in NAO_E)
# só na proposta de 31/12/2026 (conheca-molde-novo.html): o mês de exemplo como régua de 31 dias, a roda de telas e a lista sem o que a roda já mostra
RODA = [('agenda', 'Agenda', 'Quando é o plantão.'), ('deve', 'Quem me deve', 'Quem te deve.'), ('hoje', 'Hoje', 'Quanto sobra.'), ('contas', 'Contas', 'O que vence hoje.'), ('invest', 'Investimentos', 'Quanto investiu.')]
quem = {int(d): i for i, (_, ds) in enumerate(MES) for d in ds}
fita = "".join(f'<i style="grid-column:{d}"' + (f' class="d{quem[d]}"' if d in quem else "") + "></i>" for d in range(1, 32))
fita += "".join(f'<b class="n{i}" style="grid-column:{int(d)};--k:{vez[d]}">{d}</b>' for i, (_, ds) in enumerate(MES) for d in ds)
fita += f'<span class="n0" style="grid-column:{int(MES[0][1][0]) + 1}/{int(MES[0][1][1])}">Os hospitais pagam</span><span class="n1" style="grid-column:{int(MES[1][1][-1]) + 1}/32">Os boletos vencem</span>'
fita_t = "Um mês, de exemplo. " + ". ".join(f"{t} {', '.join(ds[:-1])} e {ds[-1]}" for t, ds in MES) + "."
roda = "".join(f'<figure class="rdc" data-t="{e(x)}"><div><img src="img/r-{k}.webp" width="640" height="1385" alt="{e(n)}: {e(x)}" draggable="false"{" fetchpriority=high" if i == 1 else ""} decoding="async"><em></em></div></figure>' for i, (k, n, x) in enumerate(RODA))
mais4 = "".join(f'<li><i aria-hidden="true">{i + 1:02d}</i><b>{e(n)}</b><span>{e(x)}</span></li>' for i, (n, x) in enumerate(m for m in MAIS if m[0] not in {r[1] for r in RODA}))
novo = "<!--RODA-->" in tpl
NOVOS = {"<!--FITA-->": fita, "<!--FITA-T-->": e(fita_t), "<!--RODA-->": roda, "<!--MAIS4-->": mais4}
faq = "".join(f'\n<details><summary>{e(q)}</summary><p>{e(r)}</p></details>' for q, r in FAQ)

for k, v in {"<!--MES-->": mes, "<!--DATAS-->": datas, "<!--REGUA-->": regua, "<!--DIAS-->": str(total), "<!--MEIO-->": f"{100 * meio / total:.1f}", "<!--DONOS-->": donos,
             "<!--SEM-->": sem, "<!--FONE-->": fone, "<!--COM-->": com, "<!--FOLHA-DIA-->": e(FOLHA_DIA), "<!--LANCAR-TELAS-->": telas_l, "<!--ETAPAS-->": etapas, "/*PASSOS*/": json.dumps(passos, ensure_ascii=False, separators=(",", ":")),
             "<!--MAIS-->": mais, "<!--E-PARA-->": e_para, "<!--NAO-E-->": nao_e, "<!--FAQ-->": faq, "<!--LINK-->": LINK_COMECAR, **NOVOS}.items():
    if k in (("<!--MES-->", "<!--MAIS-->") if novo else NOVOS): continue
    assert k in tpl, k
    tpl = tpl.replace(k, v)
tpl = tpl.replace("R$ ", "R$\u00a0")  # o R$ nunca fica numa linha e o valor na outra
open(sys.argv[2], "w", encoding="utf-8").write(tpl)
print(total, "dias,", len(SEM), "recados,", len(ETAPAS), "etapas,", len(MAIS), "citadas,", len(FAQ), "perguntas")
