# Gera conheca/index.html a partir de ferramentas/paginas/conheca-molde.html e das listas abaixo.
# Uso, na raiz: python3 ferramentas/paginas/conheca.py ferramentas/paginas/conheca-molde.html conheca/index.html
# Os textos das seções ficam no molde; aqui ficam as abas das telas, a história, as falas dos sócios e as perguntas.
# As fotos das telas (conheca/img/t-*.webp) saem de: node ferramentas/paginas/capturar-conheca.cjs
import html, sys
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

# A dor de quem criou, contada em ordem (pedido do João em 23/12/2026). Só o que eles contaram: não inventar fatos.
HISTORIA = [
 'Somos médicos. Cada hospital pagava num dia, e os boletos tinham dia certo.',
 'O dinheiro entrava, saía, e a gente não tinha o controle.',
 'Então fizemos um app para nós: plantões, contas e investimentos num lugar só.',
 'Mostramos aos amigos, e eles gostaram. A dor não era só nossa.',
 'O Sallos existe para nenhum colega passar pelo que a gente passou.',
]

# (fala, nome, quem é, iniciais). Fala de pessoa real: só mudar com o ok dela.
DONOS = [
 ('Eu passei por isso e não quero que outro colega passe. Ter tudo num lugar só foi uma virada de chave para mim.', 'João Vitor Monteiro', 'Médico, criador do Sallos', 'JM'),
 ('Eu recebia em dias diferentes, com boleto em dia fixo, e não tinha tanto controle. Hoje sei como ganho, como gasto e programo as contas.', 'Fernando Sampaio', 'Médico, sócio do Sallos', 'FS'),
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
historia = "".join(f"<p>{e(x)}</p>" for x in HISTORIA)
donos = "".join(f'<figure><blockquote>“{e(f)}”</blockquote><figcaption><i aria-hidden="true">{e(s)}</i><span><b>{e(n)}</b>{e(q)}</span></figcaption></figure>' for f, n, q, s in DONOS)
faq = "".join(f'\n<details><summary>{e(q)}</summary><p>{e(r)}</p></details>' for q, r in FAQ)

tpl = open(sys.argv[1], encoding="utf-8").read()
for k, v in {"<!--ABAS-->": abas, "<!--ABAS-TELAS-->": telas, "<!--ABAS-TEXTO-->": textos, "<!--ABAS-ITENS-->": itens, "<!--HISTORIA-->": historia, "<!--DONOS-->": donos, "<!--FAQ-->": faq, "<!--LINK-->": LINK_COMECAR}.items():
    assert k in tpl, k
    tpl = tpl.replace(k, v)
open(sys.argv[2], "w", encoding="utf-8").write(tpl)
print(len(ABAS), "telas,", len(FAQ), "perguntas")
