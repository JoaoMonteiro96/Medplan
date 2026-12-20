# Gera conheca/index.html a partir de ferramentas/paginas/conheca-molde.html e das listas abaixo.
# Uso, na raiz: python3 ferramentas/paginas/conheca.py ferramentas/paginas/conheca-molde.html conheca/index.html
# As fotos das telas (img/n-*.jpg e img/pc-inicio.jpg) saem de: node ferramentas/paginas/capturar-telas.cjs
# Página refeita em 11/12/2026: texto primeiro, telas reais, sem ícones decorativos.
import html, sys
e = html.escape

# O botão leva para criar a conta.
LINK_COMECAR = "/"

# Um mês comum: (dia, o que acontece na vida, o que o Sallos faz). <b> marca o que o app faz.
MES = [
 ("03", "Plantão noturno na UPA Norte. 12 horas.", "Você lança em <b>dois toques</b>. O app já sabe o valor, o imposto e o dia em que esse dinheiro deve cair."),
 ("10", "O Hospital Central não pagou o mês passado.", "O app <b>avisa do atraso</b> e monta a mensagem de cobrança para o WhatsApp do financeiro."),
 ("15", "Caíram R$ 8.200 na conta. Quanto disso é imposto?", "Ele diz <b>quanto separar, em reais</b>, e lembra da guia antes de vencer."),
 ("20", "Vencem o aluguel, a escola e a fatura do cartão.", "As contas da semana aparecem numa lista. <b>Paguei</b> com um toque, e dá para desfazer."),
 ("30", "Sobrou dinheiro este mês? Quanto?", "Você vê <b>o que entrou, o que saiu, o que investiu</b> e o que ainda está livre."),
]

# Telas: (rótulo, título, texto, detalhe, imagem, descrição)
BLOCOS = [
 ("Quem me deve", "Quem te deve, e há quantos dias", "Por hospital. Atrasou? Um toque em Cobrar.", "", "img/n-deve.jpg", "Tela Quem me deve: o que falta receber e o atraso de cada hospital (dados de exemplo)"),
 ("Contas", "Quanto você tem e quanto vai pagar", "As contas da semana, com Paguei em um toque.", "", "img/n-contas.jpg", "Tela Contas com a semana e a lista de contas (dados de exemplo)"),
 ("Impostos", "Quanto separar para o imposto", "Em reais, com lembrete no dia de pagar.", "", "img/n-impostos.jpg", "Tela de impostos com o valor estimado do mês e o lembrete da guia (dados de exemplo)"),
 ("Metas", "Quando posso dar menos plantões?", "Uma simulação: o rendimento estimado, contado em plantões.", "", "img/n-menos.jpg", "Cartão Quando posso dar menos plantões (dados de exemplo)"),
]

# O mês em dias: (dia, entra, valor, sai, valor, atrasou?). Dados de exemplo.
FLUXO = [
 ("05", "Hospital Central", "R$ 8.200", "Aluguel", "R$ 4.500", False),
 ("10", "UPA Norte", "R$ 4.080", "Escola", "R$ 2.900", True),
 ("15", "Salário do cargo fixo", "R$ 9.500", "", "", False),
 ("17", "", "", "Fatura do cartão", "R$ 6.480", False),
 ("20", "", "", "Imposto da empresa", "R$ 2.300", False),
 ("25", "Hospital São Lucas", "R$ 5.440", "Condomínio", "R$ 1.200", False),
]

# Também faz: (título, frase)
TAMBEM = [
 ("Plantão e cargo fixo", "No mesmo calendário, cada hospital com a sua sigla e a sua cor."),
 ("Atraso dos hospitais", "Quanto cada hospital costuma atrasar e quando o dinheiro deve cair de verdade."),
 ("Resumo da manhã", "Um aviso no celular com o plantão do dia e as contas que vencem."),
 ("Férias sem susto", "Veja quanto deixa de receber e se as contas continuam pagas."),
 ("Vale a pena esse plantão?", "Quanto entra de verdade, depois do imposto, e quanto dá por hora."),
 ("Funciona sem internet", "Lance no subsolo do hospital. Quando a internet voltar, tudo se sincroniza."),
]

INCLUI = [
 "Plantões, cargo fixo e calendário",
 "Quem me deve e cobrança pelo WhatsApp",
 "Sallos Voice: lance e pergunte falando",
 "Contas, fatura do cartão e metas",
 "Impostos: guias, notas do mês e IR do ano",
 "Investimentos com preço do pregão e dividendos",
 "Importar nota da corretora",
 "Celular e computador, com cópia na nuvem",
]

FAQ = [
 ("É pago?", "Agora não. O Sallos está em fase de testes e é gratuito. Se um dia houver cobrança, você é avisado 30 dias antes."),
 ("Posso sair quando quiser?", "Pode. Seus dados continuam seus: dá para baixar uma cópia ou excluir tudo, em Configurações."),
 ("Substitui o meu contador?", "Não. O Sallos organiza seus números e estima os impostos para você ter uma ideia do que separar. Confirme com seu contador. Ele também gera um relatório para mandar ao contador."),
 ("Preciso entender de contabilidade?", "Não. Você lança o que recebe e o que paga, e o app mostra uma estimativa de quanto separar para o imposto, em reais."),
 ("Preciso baixar na loja de aplicativos?", "Não. Abra sallos.com.br no celular e siga os 3 passos de instalar, logo acima. Ele abre como um aplicativo, inclusive sem internet."),
 ("Só quero a agenda e saber quem me deve. Dá?", "Dá. No modo Simples o app mostra só plantões, recebimentos, contas e quem te deve. Impostos e investimentos ficam guardados para quando você quiser."),
 ("Meus dados ficam seguros?", "A conexão é protegida e cada conta só enxerga os próprios dados. Eles ficam no seu aparelho e, se você quiser, numa conta só sua na nuvem. Dá para exportar ou excluir tudo quando quiser."),
 ("O Sallos usa inteligência artificial?", "Só quando você usa o Sallos Voice ou abre Sua semana. No Voice vão a frase que você disse e os nomes dos seus hospitais; em Sua semana, só números, sem nomes. Nada entra no app sem você confirmar."),
 ("O Sallos indica investimentos?", "Não. Ele organiza o que você já tem e mostra os números. As decisões são suas."),
]

def seguro(t):  # escapa tudo, menos <b> e </b>
    return e(t).replace("&lt;b&gt;", "<b>").replace("&lt;/b&gt;", "</b>")

mes = "\n".join(f'''        <div class="dia rv"><div class="n">dia<b>{d}</b></div><p class="vida">{e(v)}</p><p class="app">{seguro(a)}</p></div>''' for (d, v, a) in MES)
blocos = "\n".join(f'''        <figure class="rv"><div class="foto-cel"><img src="{img}" alt="{e(alt)}" loading="lazy" width="390" height="844" /></div><figcaption><b>{e(t)}</b><span>{e(p)}</span></figcaption></figure>''' for (r, t, p, det, img, alt) in BLOCOS)
def lado(nome, v, cls, atraso=False):
    if not nome: return f'<div class="{cls}"></div>'
    tag = '<span class="fx-tag">Atrasou</span>' if atraso else ''
    return f'<div class="{cls}">{e(nome)}<b>{"+ " if cls == "fx-e" else "− "}{e(v)}</b>{tag}</div>'
fluxo = "\n".join(f'        <div class="fx-l{" atraso" if at else ""}">{lado(en, ev, "fx-e", at)}<div class="fx-d">{d}</div>{lado(sa, sv, "fx-s")}</div>' for (d, en, ev, sa, sv, at) in FLUXO)
tambem = "\n".join(f'        <div class="rv"><b>{e(t)}</b><span>{e(d)}</span></div>' for (t, d) in TAMBEM)
inclui = "\n".join(f'            <li>{e(i)}</li>' for i in INCLUI)
faq = "\n".join(f'        <details><summary>{e(q)}</summary><p>{e(r)}</p></details>' for (q, r) in FAQ)

tpl = open(sys.argv[1], encoding="utf-8").read()
for k, v in {"<!--BLOCOS-->": blocos, "<!--TAMBEM-->": tambem, "<!--INCLUI-->": inclui, "<!--FAQ-->": faq, "<!--LINK-->": LINK_COMECAR}.items():
    assert k in tpl, k
    tpl = tpl.replace(k, v)
open(sys.argv[2], "w", encoding="utf-8").write(tpl)
print(len(MES), "dias,", len(BLOCOS), "telas,", len(TAMBEM), "extras,", len(FAQ), "perguntas")
