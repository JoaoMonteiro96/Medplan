# Gera conheca/index.html a partir de ferramentas/paginas/conheca-molde.html e das listas abaixo.
# Uso, na raiz: python3 ferramentas/paginas/conheca.py ferramentas/paginas/conheca-molde.html conheca/index.html
# As fotos das telas (img/n-*.jpg e img/pc-inicio.jpg) saem de: node ferramentas/paginas/capturar-telas.cjs
import html, sys
e = html.escape

OK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4 4 10-10"/></svg>'
NAO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 12h12"/></svg>'
X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M15 9l-6 6M9 9l6 6"/></svg>'
CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.8 2.8L16 10"/></svg>'

# O problema: (antes, depois)
DORES = [
 ("Você não sabe ao certo quanto cada hospital ainda te deve.", "Cada plantão vira um valor a receber, com a data. Atrasou? O app avisa e monta a cobrança."),
 ("O imposto chega de surpresa e o dinheiro já foi gasto.", "O app diz quanto separar de cada recebimento e lembra das guias antes de vencer."),
 ("No fim do mês, o dinheiro some e você não sabe para onde foi.", "Você vê o caminho: o que caiu, o que pagou, quanto investiu e quanto ainda está livre."),
]

# Recursos: (rótulo, título, frase, itens, imagem, descrição da imagem)
RECURSOS = [
 ("Hoje", "O seu mês numa tela só", "Saldo, o que já caiu, as contas pagas e quanto investiu. E o caminho do dinheiro: do que recebeu até o que ainda está livre.",
  ["Próximo plantão com horário", "Para confirmar: um toque no que caiu ou foi pago"], "img/n-hoje.jpg", "Tela Hoje com saldo, anéis do mês e o caminho do dinheiro (dados de exemplo)"),
 ("Recebimentos", "Saiba o que cada hospital ainda te deve", "Cada plantão vira um valor a receber, separado por hospital. Se atrasou, o botão Cobrar abre o WhatsApp do financeiro com a mensagem pronta.",
  ["Plantão fixo e cargo com salário", "Dividendos entram sozinhos"], "img/n-recebimentos.jpg", "Recebimentos do mês separados por hospital (dados de exemplo)"),
 ("Contas", "Recebe, paga e vê quanto sobra", "As contas fixas voltam sozinhas todo mês. A semana mostra o que vence em cada dia, e a fatura do cartão entra com cada compra separada.",
  ["Paguei com um toque, com Desfazer", "Quanto ainda está livre para gastar"], "img/n-contas.jpg", "Tela Contas com a semana e a lista de contas (dados de exemplo)"),
 ("Impostos", "Quanto separar, sem fazer conta", "O app calcula o imposto do mês pelo jeito que você recebe, avisa o vencimento das guias e lembra das notas para emitir.",
  ["Imposto de renda do ano", "Relatório para o contador"], "img/n-impostos.jpg", "Tela de impostos com o valor do mês e as guias (dados de exemplo)"),
 ("Metas", "Quando posso dar menos plantões?", "O app pega o que seus investimentos rendem e transforma em plantões: quantos você já pode deixar de dar hoje, em 5 e em 10 anos, e quando o rendimento paga todas as contas.",
  ["Usa o que a carteira rendeu de verdade", "Ajuste o valor do plantão e o quanto investe"], "img/n-menos.jpg", "Cartão Quando posso dar menos plantões, com barras de hoje a 10 anos (dados de exemplo)"),
 ("Investimentos", "A carteira com análise completa", "Ações, fundos imobiliários, renda fixa, exterior e bitcoin, com preço atualizado durante o pregão. Toque num ativo para ver os indicadores e 5 anos de gráfico.",
  ["P/VP, rendimento, P/L e ROE", "Importe a nota da corretora"], "img/n-analise.jpg", "Análise completa de um fundo imobiliário com indicadores (dados de exemplo)"),
]

ICONES = {
 "cal": '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
 "sol": '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
 "balanca": '<path d="M12 4v16M7 20h10M5 8h14M5 8l-2.5 6a3 3 0 0 0 5 0L5 8zM19 8l-2.5 6a3 3 0 0 0 5 0L19 8z"/>',
 "alvo": '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
 "ajuda": '<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9.2a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.5-2.7 4"/><path d="M12 17.3v.1"/>',
 "raio": '<path d="M13 2.5 4.5 13.5h6.5l-1 8 8.5-11h-6.5l1-8z"/>',
 "offline": '<path d="M2.5 8.8a14 14 0 0 1 4.2-2.6M9.8 5.4A14 14 0 0 1 21.5 8.8M5.5 12.3a9 9 0 0 1 3.4-2M13.5 10.1a9 9 0 0 1 5 2.2M8.8 15.6a4.5 4.5 0 0 1 6.4 0M12 19.5h.01M3 3l18 18"/>',
 "cadeado": '<rect x="4.5" y="10.5" width="15" height="10" rx="2.2"/><path d="M8 10.5V7.3a4 4 0 0 1 8 0v3.2M12 14.5v2.5"/>',
 "grafico": '<path d="M4 19V5M4 19h16M8 15l3.5-4 3 2.5L20 8"/>',
 "sino": '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15l1.5-2zM10 20.5a2 2 0 0 0 4 0"/>',
 "cel": '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
 "nuvem": '<path d="M7 18.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.6 3.8 3.8 0 0 1-.6 7.4H7z"/>',
}
TEC = [
 ("raio", "Abre na hora", "O app fica guardado no aparelho e abre na hora, mesmo com o 4G fraco do hospital."),
 ("offline", "Funciona sem internet", "Lance o plantão no subsolo do hospital. Quando a internet voltar, tudo se sincroniza."),
 ("cadeado", "Conexão protegida", "Tudo trafega criptografado (HTTPS) e cada conta só enxerga os próprios dados. Dá para travar o app com um código."),
 ("grafico", "Dados oficiais", "Cotações da B3 a cada 5 minutos no pregão, proventos da B3, CDI e IPCA do Banco Central."),
 ("sino", "Resumo da manhã", "Um aviso no celular com o plantão do dia, as contas que vencem e o que deve cair."),
 ("cel", "Instala sem loja", "Abra sallos.com.br e coloque na tela inicial. Segure o ícone para lançar um plantão direto."),
]
MAIS = [
 ("cal", "Calendário do mês", "Plantões de dia (SD) e de noite (SN), recebimentos, contas e seus eventos."),
 ("sol", "Férias sem susto", "Veja quanto deixa de receber e se as contas continuam pagas."),
 ("balanca", "Vale a pena esse plantão?", "Quanto entra de verdade e quanto dá por hora."),
 ("alvo", "Metas em plantões", "Quantos plantões em cada hospital pagam a sua meta."),
 ("ajuda", "Ajuda passo a passo", "Perguntas com o caminho de cada tela, dentro do app."),
 ("nuvem", "Celular e computador", "Os mesmos dados nos dois, com cópia na nuvem."),
]

# Planos (07/12/2026, escolha do João): 7 dias grátis e depois R$ 29,90 por mês ou R$ 299 por ano, pelo Mercado Pago.
# O botão leva para criar a conta (LINK_COMECAR). Quando o link de assinatura do Mercado Pago existir, ele entra em LINK_ASSINAR.
LINK_COMECAR = "/"
TUDO = [(True, "Plantões, calendário e cobrança no WhatsApp"), (True, "Contas, metas e “Quando posso dar menos plantões?”"),
        (True, "Impostos: guias, notas do mês e IR do ano"), (True, "Investimentos com preço do pregão e dividendos"),
        (True, "Importar nota da corretora e fatura do cartão"), (True, "Celular e computador, com cópia na nuvem")]
# (nome, para quem, preço, sufixo, selo, itens, botão, classe do botão, destaque?, linha extra)
PLANOS = [
 ("Mensal", "Para começar sem compromisso", "R$ 29,90", "por mês", "", TUDO, "Começar 7 dias grátis", "btn-claro", False, "Cancele quando quiser"),
 ("Anual", "Para quem já decidiu organizar o ano", "R$ 299", "por ano", "2 meses de graça", TUDO, "Começar 7 dias grátis", "btn-cheio", True, "Sai por R$ 24,92 por mês"),
]

FAQ = [
 ("Quanto custa?", "Os primeiros 7 dias são grátis, sem cartão. Depois, R$ 29,90 por mês ou R$ 299 por ano (sai por R$ 24,92 por mês). O pagamento é pelo Mercado Pago, com Pix ou cartão."),
 ("Posso cancelar quando quiser?", "Pode. Não tem fidelidade nem multa. Se cancelar, seus dados continuam seus: dá para exportar ou excluir tudo."),
 ("Substitui o meu contador?", "Não. O Sallos organiza seus números e estima os impostos para você não ter surpresa. Ele também gera um relatório para mandar ao contador."),
 ("Preciso baixar na loja de aplicativos?", "Não. Abra sallos.com.br no navegador e coloque na tela inicial. Ele funciona como um aplicativo, inclusive sem internet."),
 ("Meus dados ficam seguros?", "A conexão é protegida e cada conta só enxerga os próprios dados. Eles ficam no seu aparelho e, se você quiser, numa conta só sua na nuvem. Dá para exportar ou excluir tudo quando quiser."),
 ("Preciso entender de contabilidade?", "Não. Você lança o que recebe e o que paga, e o app mostra quanto separar para o imposto, em reais."),
 ("O Sallos indica investimentos?", "Não. Ele organiza o que você já tem e mostra os números. As decisões são suas."),
]

def svg(nome, tam=""):
    return f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICONES[nome]}</svg>'

dores = "\n".join(f'''        <div class="dor rv" style="--d:{k * 0.1:.1f}s"><div class="antes">{X}<span>{e(a)}</span></div><hr /><div class="depois">{CHECK}<span>{e(d)}</span></div></div>''' for k, (a, d) in enumerate(DORES))
rec = "\n".join(f'''          <div class="rec">
            <small>{e(k)}</small><h3>{e(h)}</h3><p>{e(p)}</p>
            <ul>{"".join(f"<li>{OK}<span>{e(i)}</span></li>" for i in itens)}</ul>
            <div class="cel-m"><div class="cel"><div class="tela"><img class="on" src="{img}" alt="{e(alt)}" loading="lazy" width="390" height="844" /></div></div></div>
          </div>''' for (k, h, p, itens, img, alt) in RECURSOS)
telas = "\n".join(f'            <img src="{img}" alt="" loading="lazy" width="390" height="844" />' for (_, _, _, _, img, _) in RECURSOS)
pontos = "".join("<i></i>" for _ in RECURSOS)
tec = "\n".join(f'        <div class="rv" style="--d:{(k % 3) * 0.08:.2f}s"><i>{svg(i)}</i><b>{e(t)}</b><span>{e(d)}</span></div>' for k, (i, t, d) in enumerate(TEC))
mais = "\n".join(f'        <div class="rv" style="--d:{(k % 3) * 0.08:.2f}s">{svg(i)}<b>{e(t)}</b><span>{e(d)}</span></div>' for k, (i, t, d) in enumerate(MAIS))
def plano(p, k):
    nome, para, preco, suf, selo, itens, bt, cls, pro, extra = p
    li = "".join(f'<li class="{"" if ok else "nao"}">{OK if ok else NAO}<span>{t if "<b>" in t else e(t)}</span></li>' for ok, t in itens)
    return f'''        <div class="plano rv {"pro" if pro else ""}" style="--d:{k * 0.1:.1f}s">{f'<span class="selo">{e(selo)}</span>' if selo else ""}
          <h3>{e(nome)}</h3><p class="para">{e(para)}</p>
          <div class="preco">{e(preco)}<small>{e(suf)}</small></div>
          <p class="extra">{e(extra)}</p>
          <ul>{li}</ul>
          <a class="btn {cls}" href="{LINK_COMECAR}">{e(bt)}</a>
        </div>'''
planos = "\n".join(plano(p, k) for k, p in enumerate(PLANOS))
faq = "\n".join(f'        <details><summary>{e(q)}</summary><p>{e(r)}</p></details>' for (q, r) in FAQ)

tpl = open(sys.argv[1], encoding="utf-8").read()
for k, v in {"<!--DORES-->": dores, "<!--RECURSOS-->": rec, "<!--RECURSOS_TELAS-->": telas, "<!--RECURSOS_PONTOS-->": pontos, "<!--MAIS-->": mais, "<!--PLANOS-->": planos, "<!--TEC-->": tec, "<!--FAQ-->": faq}.items():
    assert k in tpl, k
    tpl = tpl.replace(k, v)
open(sys.argv[2], "w", encoding="utf-8").write(tpl)
print(len(DORES), "dores,", len(RECURSOS), "recursos,", len(MAIS), "extras,", len(TEC), "de tecnologia,", len(PLANOS), "planos,", len(FAQ), "perguntas")
