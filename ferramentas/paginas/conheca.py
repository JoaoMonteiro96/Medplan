# Gera conheca/index.html a partir de ferramentas/paginas/conheca-molde.html e das listas abaixo.
# Uso, na raiz: python3 ferramentas/paginas/conheca.py ferramentas/paginas/conheca-molde.html conheca/index.html
# Os textos das seções ficam no molde; aqui ficam a trilha (a história do João), as abas das telas e as perguntas.
# As fotos das telas (conheca/img/t-*.webp) saem de: node ferramentas/paginas/capturar-conheca.cjs
import html, sys
e = lambda x: html.escape(x, quote=False)

# O botão leva para criar a conta.
LINK_COMECAR = "/"

# (foto, aba, título, frase, três itens)
ABAS = [
 ('agenda', 'Plantões', 'A escala inteira do mês', 'Cada hospital com a sua cor e a sua sigla.', ['Lança em dois toques', 'Plantão que se repete', 'Férias e troca com colega']),
 ('impostos', 'Impostos', 'Quanto separar, em reais', 'Uma estimativa do que você já recebeu.', ['Lembrete do vencimento', 'Porcentagem de cada hospital', 'Boleto do contador junto']),
 ('voz', 'Voice', 'Fale e está na agenda', 'Uma frase, 15 plantões. Você confere e confirma.', ['Lança plantão e gasto', 'Responde quem te deve', 'Funciona escrevendo também']),
]

# A trilha (23/12/2026): a alma da página. Cada aperto que o João contou virou uma parte do app. Só fatos que ele contou, frases curtas.
# (desenho, aperto, uma linha, no que virou, foto, descrição da foto)
TRILHA = [
 ('dias', '4 empresas, 4 dias de pagamento', 'Sou médico. Cada uma paga num dia.', 'Virou Recebimentos', 'receb', 'Tela Recebimentos'),
 ('atraso', 'O do dia 10 só caiu no dia 20', 'Às vezes, nem caía no mês.', 'Virou Quem me deve', 'cobrar', 'Tela Quem me deve, com a cobrança pronta'),
 ('boleto', 'O boleto não esperou', 'Paguei com o dinheiro do mês anterior.', 'Virou Contas', 'contas', 'Tela Contas'),
 ('investi', 'Investi o dinheiro de uma conta', 'Eu não sabia quanto sobrava de verdade.', 'Virou Saldo em caixa', 'hoje', 'Tela Hoje, com o saldo em caixa'),
 ('apps', 'Um aplicativo para cada coisa', 'Eu juntava tudo para entender o mês.', 'Virou um app só', 'invest', 'Tela Investimentos'),
]
AUTOR = ('João Vitor Monteiro', 'Médico, criador do Sallos', 'JM')
FIM_TRILHA = ('Mostrei aos colegas. O Fernando entrou.', 'Quase 2 anos depois, o que me ajudou pode ajudar você.', 'Fernando Sampaio, médico, sócio do Sallos', 'FS')
V, T = '#15803D', '#0F2219'
linha = lambda dias: f'<path d="M14 104H346" stroke="{T}" stroke-width="4" stroke-linecap="round"/>' + "".join(f'<path d="M{20+d*13} 98v12" stroke="{T}" stroke-width="4" stroke-linecap="round"/><text x="{20+d*13}" y="134" fill="{T}">{d}</text>' for d in dias)
moeda = lambda x, y=66, c='', st='': f'<g class="m {c}" style="{st}"><circle cx="{x}" cy="{y}" r="24" fill="{V}"/><text x="{x}" y="{y+6}" fill="#fff">R$</text></g>'
boleto = lambda x, y, cor, t='': f'<g transform="translate({x} {y})"><rect x="-23" y="-30" width="46" height="60" rx="7" fill="{cor}" {t}/><path d="M-12 -14H12M-12 -3H12M-12 8H4" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>'
bloco = lambda x, y, dx, dy, r, ic: f'<g class="m junta" style="--x:{dx}px;--y:{dy}px;--r:{r}deg;transform-origin:{x}px {y}px"><rect x="{x-27}" y="{y-27}" width="54" height="54" rx="14" fill="#fff"/><path transform="translate({x} {y})" d="{ic}" fill="none" stroke="{T}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></g>'
DES = {
 'dias': linha([5, 10, 15, 20]) + "".join(moeda(20 + d * 13, 66, 'cai', f'--t:{i*.22}s') for i, d in enumerate([5, 10, 15, 20])),
 'atraso': linha([10, 20]) + f'<circle cx="150" cy="66" r="22.5" fill="none" stroke="{V}" stroke-width="3" stroke-dasharray="6 6"/>' + moeda(280, 66, 'anda', '--x:-130px'),
 'boleto': linha([12, 20]) + boleto(176, 62, '#B42318') + moeda(280, 66, 'cai', '--t:.7s'),
 'investi': f'<rect x="58" y="42" width="52" height="66" rx="8" fill="none" stroke="#B42318" stroke-width="3.5" stroke-dasharray="7 7"/><text x="84" y="134" fill="{T}">Conta</text>' + f'<path d="M236 108V84M262 108V66M288 108V46M314 108V24" stroke="{V}" stroke-width="15" stroke-linecap="round" opacity=".38"/><text x="275" y="134" fill="{T}">Bolsa</text>' + moeda(275, 72, 'anda', '--x:-191px'),
 'apps': f'<path d="M58 40C120 40 120 75 180 75M58 110C120 110 120 75 180 75M302 40C240 40 240 75 180 75M302 110C240 110 240 75 180 75" fill="none" stroke="{V}" stroke-width="4"/>'
  + bloco(50, 40, 34, 18, -14, 'M-13 -3 0 -12 13 -3M-9 0V10M0 0V10M9 0V10M-13 12H13') + bloco(50, 110, -6, -8, 11, 'M-12 -11H12V11H-12ZM-12 -2H12M-2 -11V11')
  + bloco(310, 40, -30, 20, 12, 'M-13 10-4 1 2 6 13 -8M6 -8H13V-1') + bloco(310, 110, 8, -10, -10, 'M-12 -9H12V12H-12ZM-12 -2H12M-6 -13V-6M6 -13V-6')
  + '<g class="m surge" style="--t:.5s"><rect x="143" y="38" width="74" height="74" rx="19" fill="#34D399"/><g transform="translate(143 41) scale(.74)" fill="#0B2A20"><rect x="32" y="44" width="13" height="34" rx="6.5"/><rect x="55" y="28" width="13" height="50" rx="6.5"/><circle cx="61.5" cy="17" r="7"/></g></g>',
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
pessoa = lambda n, q, s: f'<i aria-hidden="true">{e(s)}</i><span><b>{e(n)}</b>{e(q)}</span>'
curva = lambda i: "M50 0C50 28 16 22 16 50S50 72 50 100" if i % 2 == 0 else "M50 0C50 28 84 22 84 50S50 72 50 100"
via = lambda i: "".join(f'<svg class="{c}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="{curva(i)}"/></svg>' for c in ("vb", "vv"))
trilha = "".join(f'''
<div class="pas{" par" if i % 2 else ""}"><div class="via" aria-hidden="true">{via(i)}<b>{i+1}</b></div><div class="dor"><svg viewBox="0 0 360 142" aria-hidden="true">{DES[d]}</svg><h3>{e(t)}</h3><p>{e(l)}</p></div><div class="fez"><div class="cel"><img src="img/t-{f}.webp" loading="lazy" width="780" height="1688" alt="{e(a)} (dados de exemplo)"></div><p><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l5 5L19 7"/></svg>{e(v)}</p></div></div>''' for i, (d, t, l, v, f, a) in enumerate(TRILHA))
trilha += f'''
<div class="fimt"><div class="dois" aria-hidden="true"><span>{AUTOR[2]}</span><span>{FIM_TRILHA[3]}</span></div><h3>{e(FIM_TRILHA[0])}</h3><p>{e(FIM_TRILHA[1])}</p><small>{e(FIM_TRILHA[2])}</small></div>'''
faq = "".join(f'\n<details><summary>{e(q)}</summary><p>{e(r)}</p></details>' for q, r in FAQ)

tpl = open(sys.argv[1], encoding="utf-8").read()
for k, v in {"<!--ABAS-->": abas, "<!--ABAS-TELAS-->": telas, "<!--ABAS-TEXTO-->": textos, "<!--ABAS-ITENS-->": itens, "<!--AUTOR-->": pessoa(*AUTOR), "<!--TRILHA-->": trilha, "<!--FAQ-->": faq, "<!--LINK-->": LINK_COMECAR}.items():
    assert k in tpl, k
    tpl = tpl.replace(k, v)
open(sys.argv[2], "w", encoding="utf-8").write(tpl)
print(len(ABAS), "telas,", len(FAQ), "perguntas")
