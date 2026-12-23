# Gera conheca/index.html a partir de ferramentas/paginas/conheca-molde.html e das listas abaixo.
# Uso, na raiz: python3 ferramentas/paginas/conheca.py ferramentas/paginas/conheca-molde.html conheca/index.html
# As fotos das telas (img/n-*.jpg e img/pc-inicio.jpg) saem de: node ferramentas/paginas/capturar-telas.cjs
# Os textos das seções ficam no molde; aqui ficam só a lista "O que tem" e as perguntas.
import html, sys
e = html.escape

# O botão leva para criar a conta.
LINK_COMECAR = "/"

INCLUI = [
 "Plantões e cargo fixo no calendário",
 "Quem me deve e cobrança no WhatsApp",
 "Quanto cada hospital costuma atrasar",
 "Contas, fatura do cartão e metas",
 "Impostos, notas do mês e IR do ano",
 "Investimentos e dividendos",
 "Lançar e perguntar falando",
 "Resumo da manhã no celular",
 "Férias: quanto deixa de receber",
 "Vale a pena esse plantão?",
 "Funciona sem internet",
 "Cópia na nuvem, se você quiser",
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

inclui = "\n".join(f'            <li>{e(i)}</li>' for i in INCLUI)
faq = "\n".join(f'        <details><summary>{e(q)}</summary><p>{e(r)}</p></details>' for (q, r) in FAQ)

tpl = open(sys.argv[1], encoding="utf-8").read()
for k, v in {"<!--INCLUI-->": inclui, "<!--FAQ-->": faq, "<!--LINK-->": LINK_COMECAR}.items():
    assert k in tpl, k
    tpl = tpl.replace(k, v)
open(sys.argv[2], "w", encoding="utf-8").write(tpl)
print(len(INCLUI), 'itens,', len(FAQ), 'perguntas')
