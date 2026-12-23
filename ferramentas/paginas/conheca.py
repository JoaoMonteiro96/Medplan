# Gera conheca/index.html a partir de ferramentas/paginas/conheca-molde.html e das listas abaixo.
# Uso, na raiz: python3 ferramentas/paginas/conheca.py ferramentas/paginas/conheca-molde.html conheca/index.html
# Os textos das seções ficam no molde; aqui ficam as abas das telas, a ideia (por que o Sallos existe) e as perguntas.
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

# A ideia (23/12/2026): a dor de quem criou em três quadros curtos. O João recusou a versão em textos grandes e a trilha comprida.
# (desenho, título, uma frase)
IDEIA = [
 ('dor', 'A dor', 'O dinheiro cai em dias diferentes. O boleto tem dia certo.'),
 ('app', 'A ideia', 'Um app só para ver o que entra, o que sai e o que sobra.'),
 ('todos', 'Os colegas', 'Mostramos aos amigos, e a dor era a mesma. Agora é para você também.'),
]
DONOS = [('João Vitor Monteiro', 'Médico, criador do Sallos', 'JM'), ('Fernando Sampaio', 'Médico, sócio do Sallos', 'FS')]
V, T = '#15803D', '#0F2219'
moeda = lambda x, t: f'<g class="m cai" style="--t:{t}s"><circle cx="{x}" cy="50" r="23" fill="{V}"/><text x="{x}" y="56" fill="#fff">R$</text></g>'
bloco = lambda x, y, dx, dy, r, ic: f'<g class="m junta" style="--x:{dx}px;--y:{dy}px;--r:{r}deg;transform-origin:{x}px {y}px"><rect x="{x-26}" y="{y-26}" width="52" height="52" rx="14" fill="#EAF6DD"/><path transform="translate({x} {y})" d="{ic}" fill="none" stroke="{T}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></g>'
gente = lambda x, y, k, cor, t: f'<g class="m surge" style="--o:{x}px {y}px;--t:{t}s"><circle cx="{x}" cy="{y}" r="{k}" fill="{cor}"/><g fill="#fff"><circle cx="{x}" cy="{y-k*.24}" r="{k*.28}"/><path d="M{x-k*.5} {y+k*.56}a{k*.5} {k*.5} 0 0 1 {k} 0z"/></g></g>'
DES = {
 'dor': f'<path d="M14 88H316" stroke="{T}" stroke-width="4" stroke-linecap="round"/>' + "".join(f'<path d="M{x} 82v12" stroke="{T}" stroke-width="4" stroke-linecap="round"/>' for x in (55, 120, 205, 285)) + moeda(55, .1) + moeda(205, .5) + moeda(285, .9)
  + '<g transform="translate(120 47)"><rect x="-22" y="-28" width="44" height="56" rx="7" fill="#B42318"/><path d="M-11 -13H11M-11 -3H11M-11 7H3" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>'
  + f'<text x="55" y="118" fill="{V}">cai</text><text x="120" y="118" fill="#B42318">vence</text><text x="205" y="118" fill="{V}">cai</text><text x="285" y="118" fill="{V}">cai</text>',
 'app': f'<path d="M50 34C110 34 110 66 165 66M50 98C110 98 110 66 165 66M280 34C220 34 220 66 165 66M280 98C220 98 220 66 165 66" fill="none" stroke="{V}" stroke-width="4"/>'
  + bloco(42, 34, 34, 14, -14, 'M-13 -3 0 -12 13 -3M-9 0V10M0 0V10M9 0V10M-13 12H13') + bloco(42, 98, -6, -8, 11, 'M-12 -11H12V11H-12ZM-12 -2H12M-2 -11V11')
  + bloco(288, 34, -30, 16, 12, 'M-13 10-4 1 2 6 13 -8M6 -8H13V-1') + bloco(288, 98, 8, -8, -10, 'M-12 -9H12V12H-12ZM-12 -2H12M-6 -13V-6M6 -13V-6')
  + '<g class="m surge" style="--o:165px 66px;--t:.5s"><rect x="128" y="29" width="74" height="74" rx="19" fill="#34D399"/><g transform="translate(128 32) scale(.74)" fill="#0B2A20"><rect x="32" y="44" width="13" height="34" rx="6.5"/><rect x="55" y="28" width="13" height="50" rx="6.5"/><circle cx="61.5" cy="17" r="7"/></g></g>',
 'todos': gente(48, 82, 22, '#8CC7A1', .7) + gente(282, 82, 22, '#8CC7A1', .8) + gente(88, 40, 20, '#8CC7A1', .5) + gente(242, 40, 20, '#8CC7A1', .6) + gente(134, 70, 34, V, .1) + gente(200, 70, 34, V, .2),
}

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
ideia = "".join(f'<figure><div class="q"><svg viewBox="0 0 330 130" aria-hidden="true">{DES[d]}</svg></div><figcaption><h3>{e(t)}</h3><p>{e(l)}</p></figcaption></figure>' for d, t, l in IDEIA)
donos = "".join(f'<div><i aria-hidden="true">{e(s)}</i><span><b>{e(n)}</b>{e(q)}</span></div>' for n, q, s in DONOS)
faq = "".join(f'\n<details><summary>{e(q)}</summary><p>{e(r)}</p></details>' for q, r in FAQ)

tpl = open(sys.argv[1], encoding="utf-8").read()
for k, v in {"<!--ABAS-->": abas, "<!--ABAS-TELAS-->": telas, "<!--ABAS-TEXTO-->": textos, "<!--ABAS-ITENS-->": itens, "<!--IDEIA-->": ideia, "<!--DONOS-->": donos, "<!--FAQ-->": faq, "<!--LINK-->": LINK_COMECAR}.items():
    assert k in tpl, k
    tpl = tpl.replace(k, v)
open(sys.argv[2], "w", encoding="utf-8").write(tpl)
print(len(ABAS), "telas,", len(FAQ), "perguntas")
