# Roteiro para incidentes de segurança (Sallos)

Para usar se algum dia houver suspeita de que dados de usuários vazaram, foram vistos por quem não devia, apagados ou alterados sem a pessoa querer.

Regra de ouro: **não apagar nada que sirva de prova** e **não colar senha, chave ou dado de usuário no chat**.

Este roteiro não substitui um advogado. Num incidente real, fale com um assim que possível.

---

## O que conta como incidente

- Alguém de fora conseguiu entrar no Supabase, no GitHub ou no e-mail do Sallos.
- Uma chave secreta (`sb_secret`, `service_role`, token da brapi, senhas do cofre) apareceu num lugar público, como o GitHub, um print ou uma conversa.
- Uma pessoa vê dados que não são dela.
- Muitos dados de usuários somem ou mudam de uma vez sem explicação. Exemplo: o apagão de 06/12/2026.
- O celular ou o computador onde você entra no Supabase foi roubado ou invadido.

Na dúvida, trate como incidente e siga o roteiro.

---

## Hora 0 a 2: conter

1. **Anote a hora** em que você ficou sabendo. Os prazos da lei contam a partir daí.
2. **Troque o acesso ao Supabase:** sua senha, e confira o login em dois passos (2FA). Faça o mesmo no GitHub e no e-mail.
3. **Troque as chaves**, se houver chance de alguma ter vazado. No painel do Supabase:
   - Project Settings › API: gere chaves novas e desative as antigas. Depois peça ao Claude para trocar a chave pública no app e publicar.
   - Edge Functions › Secrets: troque `CRON_SEGREDO` e `BRAPI_TOKEN`.
   - Vault: gere códigos novos para `sallos_cron` e `sallos_relatorio`. A página de pendências do Claude faz isso.
4. **Desconecte todo mundo**, se houver chance de uma conta ter sido usada por outra pessoa. Em Authentication, encerre as sessões. O Claude ajuda a achar o botão.
5. **Se for erro do próprio app** (dados sumindo), peça ao Claude para **parar a causa primeiro**, por exemplo voltando à versão anterior, e só depois consertar.

## Hora 2 a 24: entender

Responda por escrito, num arquivo em `privado/incidentes/` (fora do Git):

- O que aconteceu e como você descobriu.
- Quando começou e quando foi contido.
- **Quais dados:** login (e-mail), plantões, contas, investimentos, notas fiscais (arquivos da pasta `notas`)?
- **Quantas pessoas.** O Claude ajuda com consultas de contagem que não mostram dados pessoais, como no diagnóstico de 06/12.
- Os dados foram **vistos ou copiados**, ou só **apagados ou alterados**?
- Dá para **devolver**? A tabela `records_hist` guarda 60 dias de versões anteriores de cada item.

## Até 3 dias úteis: decidir se avisa

A lei (LGPD, artigo 48, e a Resolução CD/ANPD nº 15/2024) manda avisar a **ANPD** e as **pessoas afetadas** quando o incidente puder causar **risco ou dano relevante**. Exemplos:

- dados financeiros ou de login vistos ou copiados por alguém de fora;
- muitas pessoas atingidas;
- dados que permitem golpe ou fraude.

**Prazo:** 3 dias úteis desde que você ficou sabendo. Empresa de pequeno porte tem **prazo em dobro** (6 dias úteis). Se ainda faltar informação, avise com o que tiver e complete depois.

Não precisa avisar quando não há risco relevante. Por exemplo, um erro que apagou dados de um único usuário, sem ninguém de fora ver nada, e que foi corrigido. Mesmo assim, **registre** (próxima seção).

### Como avisar a ANPD

Pelo site da ANPD (gov.br/anpd), em "Comunicação de incidente de segurança", com o formulário próprio. Informe:

- o que aconteceu, quando, e quando você soube;
- quais dados e quantas pessoas;
- os riscos para as pessoas;
- o que já foi feito para conter e consertar;
- o seu contato como responsável.

### Como avisar as pessoas

Por e-mail para quem foi afetado, e por um aviso dentro do app se fizer sentido. Use linguagem simples. Modelo:

> **Assunto: Aviso importante sobre a sua conta no Sallos**
>
> Olá,
>
> No dia [data], identificamos [o que aconteceu, em uma frase simples]. Os dados envolvidos foram: [lista].
>
> O que já fizemos: [contenção, ex.: trocamos as chaves de acesso e encerramos as sessões abertas].
>
> O que recomendamos que você faça: [ex.: entrar de novo no app e trocar sua senha; desconfiar de mensagens pedindo dados em nome do Sallos].
>
> O Sallos nunca pede senha, código ou dados de cartão por mensagem.
>
> Se tiver dúvidas, responda este e-mail ou escreva para [e-mail de contato].
>
> [Seu nome], responsável pelo Sallos

## Sempre: registrar

Todo incidente, avisado ou não, fica registrado em `privado/incidentes/AAAA-MM-DD.md`, e **guardado por 5 anos**. O registro tem:

- data e hora do incidente e de quando você soube;
- o que aconteceu e quais dados;
- quantas pessoas;
- o que foi feito;
- se avisou a ANPD e as pessoas, e por quê (ou por que não).

## Depois: aprender

- Descubra a causa e o que impede que se repita.
- Peça ao Claude um teste automático que pegue o mesmo problema no futuro. Foi o que aconteceu com `nuvem-fechar.cjs` e `nuvem-protecao.cjs`.
- Atualize este roteiro se algo não funcionou como estava escrito.

---

## Contatos úteis

- **Suporte do Supabase:** pelo painel, em Support.
- **ANPD:** gov.br/anpd.
- **Advogado de LGPD:** [preencher].
- **E-mail de contato do Sallos:** [preencher quando definido].

## Registro de incidentes já ocorridos

- **06/12/2026:** um erro de sincronização apagou dados de um único usuário (o próprio dono). Ninguém de fora viu nada. A causa foi corrigida e publicada no mesmo dia, junto com proteções novas e a cópia de 60 dias (`records_hist`). O diagnóstico mostrou que nenhum outro usuário teve o mesmo problema. Não foi preciso avisar a ANPD (sem risco relevante a terceiros).
