# Gera conheca/index.html a partir de ferramentas/paginas/conheca-molde.html e das listas abaixo.
# Uso, na raiz: python3 ferramentas/paginas/conheca.py ferramentas/paginas/conheca-molde.html conheca/index.html
# Os textos das seções ficam no molde; aqui ficam as abas das telas, a história em três pontos, as falas dos sócios e as perguntas.
# As fotos das telas (conheca/img/t-*.webp) saem de: node ferramentas/paginas/capturar-conheca.cjs
import html, json, sys
e = lambda x: html.escape(x, quote=False)

# O botão leva para criar a conta.
LINK_COMECAR = "/"

# (foto, aba, título, frase, três itens)
ABAS = [
 ('hoje', 'Hoje', 'O seu mês numa tela', 'Quanto tem em caixa, o que entrou e o que já pagou.', ['Próximo plantão', '“Caiu na conta?” com um toque', 'Resumo da sua semana']),
 ('contas', 'Contas', 'O que vence esta semana', 'Dia por dia, com o botão Paguei.', ['Conta fixa entra sozinha', 'Fatura do cartão por categoria', 'Mostra o que falta pagar']),
 ('impostos', 'Impostos', 'Quanto separar, em reais', 'Uma estimativa do que você já recebeu.', ['Lembrete do vencimento', 'Porcentagem de cada hospital', 'Boleto do contador junto']),
 ('invest', 'Investimentos', 'Sua carteira num lugar só', 'Ações, FIIs, ETFs, renda fixa e exterior.', ['Preço do pregão', 'Dividendos por mês', 'Importa a nota da corretora']),
 ('voz', 'Voice', 'Fale e está na agenda', 'Uma frase, 15 plantões. Você confere e confirma.', ['Lança plantão e gasto', 'Responde quem te deve', 'Funciona escrevendo também']),
]

# A história em três pontos curtos e as falas dos dois. O João recusou textos grandes, a trilha comprida e os três quadros com desenhos.
HISTORIA = [
 ('Começou com uma dor nossa', 'Cada hospital pagava num dia, e os boletos tinham dia certo. Nada juntava tudo.'),
 ('Mostramos aos amigos', 'Eles começaram a usar e a gostar.'),
 ('Virou o Sallos', 'O que nos ajudou agora pode ajudar você.'),
]
DONOS = [
 ('Eu queria resolver uma dor minha num lugar só. Foi uma virada de chave: hoje acompanho e ajusto meus gastos e investimentos num único aplicativo.', 'João Vitor Monteiro', 'Médico, criador do Sallos', 'JM'),
 ('A gente recebe em dias diferentes, e os boletos vêm em dias fixos. Com o Sallos, entendi como ganho, como gasto e passei a programar as contas e os investimentos.', 'Fernando Sampaio', 'Médico, sócio do Sallos', 'FS'),
]

# Toque guiado (23/12/2026): lançar um plantão em 7 toques. ([x, y, largura, altura] do toque em 390 x 844, título, frase).
# Telas conheca/img/l-0..7.webp e os pontos: node ferramentas/paginas/capturar-lancar.cjs
PASSOS = [
 ([169, 771, 52, 52], 'Toque no botão verde', 'É por ele que tudo começa.'),
 ([15, 491, 360, 64], 'Escolha Plantão', 'Cargo fixo fica logo abaixo.'),
 ([282, 206, 102, 84], 'Onde é o plantão?', 'Toque em UPA Norte.'),
 ([109, 341, 83, 66], 'Qual turno?', 'Toque em SN, o plantão da noite.'),
 ([31, 659, 42, 42], 'Que dia?', 'Toque no 27.'),
 ([126, 659, 42, 42], 'Tem mais? Marque junto', 'Toque também no 29.'),
 ([236, 778, 136, 52], 'Agora é só lançar', 'Toque em Lançar 2.'),
]

FAQ = [
 ('É pago?', 'Agora não. O Sallos está em fase de testes e é gratuito. Se um dia houver cobrança, você é avisado 30 dias antes.'),
 ('Meus dados ficam seguros?', 'Eles ficam no seu aparelho e, se você quiser, numa conta só sua na nuvem. A conexão é protegida. Você baixa uma cópia ou apaga tudo quando quiser.'),
 ('Precisa ligar no meu banco?', 'Não. O Sallos não pede senha de banco. Você lança falando, digitando ou importando a fatura e a nota da corretora.'),
 ('Substitui o meu contador?', 'Não. Ele estima quanto separar e lembra do vencimento. O valor final é com o seu contador.'),
 ('Preciso baixar na loja?', 'Não. Abra sallos.com.br no celular e toque em Adicionar à Tela de Início (iPhone) ou Instalar app (Android).'),
 ('Só quero a agenda e saber quem me deve. Dá?', 'Dá. No modo Simples aparecem só plantões, recebimentos, contas e quem te deve.'),
 ('Funciona sem internet?', 'Funciona. Você lança no subsolo do hospital e, quando a internet volta, tudo se atualiza.'),
 ('O Sallos usa inteligência artificial?', 'Só quando você usa o Sallos Voice ou abre Sua semana. No Voice vão a frase que você disse e os nomes dos seus hospitais; em Sua semana, só números, sem nomes. Nada entra no app sem você confirmar.'),
 ('O Sallos indica investimentos?', 'Não. Ele mostra os números do que você já tem. As decisões são suas.'),
]

h = lambda i: "" if i == 0 else " hidden"
abas = "".join(f'<button type="button" role="tab" id="t{i}" aria-controls="tela" aria-selected="{"true" if i == 0 else "false"}">{e(a[1])}</button>' for i, a in enumerate(ABAS))
telas = "".join(f'<img {"src" if i == 0 else "data-src"}="img/t-{a[0]}.webp"{" loading=lazy" if i == 0 else ""} width="780" height="1688" alt="Tela {e(a[1])} (dados de exemplo)"{h(i)}>' for i, a in enumerate(ABAS))
textos = "".join(f'<div data-l{h(i)}><h3>{e(a[2])}</h3><p>{e(a[3])}</p></div>' for i, a in enumerate(ABAS))
itens = "".join(f'<ul data-k{h(i)}>' + "".join(f'<li>{e(x)}</li>' for x in a[4]) + '</ul>' for i, a in enumerate(ABAS))
historia = "".join(f'<li><h3>{e(a)}</h3><p>{e(b)}</p></li>' for a, b in HISTORIA)
donos = "".join(f'<figure><blockquote>“{e(f)}”</blockquote><figcaption><i aria-hidden="true">{e(s)}</i><span><b>{e(n)}</b>{e(q)}</span></figcaption></figure>' for f, n, q, s in DONOS)
faq = "".join(f'\n<details><summary>{e(q)}</summary><p>{e(r)}</p></details>' for q, r in FAQ)

tpl = open(sys.argv[1], encoding="utf-8").read()
telas_l = "".join(f'<img {"src" if i == 0 else "data-src"}="img/l-{i}.webp"{" loading=lazy" if i == 0 else ""} width="780" height="1688" alt=""{" class=on" if i == 0 else ""}>' for i in range(len(PASSOS) + 1))
for k, v in {"<!--LANCAR-TELAS-->": telas_l, "/*PASSOS*/": json.dumps(PASSOS, ensure_ascii=False, separators=(",", ":")), "<!--ABAS-->": abas, "<!--ABAS-TELAS-->": telas, "<!--ABAS-TEXTO-->": textos, "<!--ABAS-ITENS-->": itens, "<!--HISTORIA-->": historia, "<!--DONOS-->": donos, "<!--FAQ-->": faq, "<!--LINK-->": LINK_COMECAR}.items():
    assert k in tpl, k
    tpl = tpl.replace(k, v)
open(sys.argv[2], "w", encoding="utf-8").write(tpl)
print(len(ABAS), "telas,", len(FAQ), "perguntas")
