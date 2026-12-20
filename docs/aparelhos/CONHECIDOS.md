# O que já quebrou em cada aparelho

A regra: o Sallos sai igual em qualquer aparelho, letra e zoom. Problemas só do iPhone ficam em `docs/iphone/CONHECIDOS.md`.

| Quando | Aparelho | O que aconteceu | Causa | Conserto | Confirmado no aparelho? |
|---|---|---|---|---|---|
| 20/12/2026 | Galaxy S21/S24 (Android, Chrome) | App abriu com tudo grande | Letra grande do Android: o Chrome aumenta o texto sozinho | `text-size-adjust: 100%` + `:where(body *){max-height:9999999px}` + `letraAjustar` (mede e corrige; guarda em `mediplan-letra`) | Sim ("Agora foi") |
| 20/12/2026 | Galaxy (Android) | Letra abria grande e encolhia depois de um instante | A medida só rodava depois de o app abrir | Script do `index.html` aplica a proporção guardada antes de a tela aparecer | Falta confirmar |
| 20/12/2026 | Galaxy (Android) | Dava para dar zoom na página | Zoom de pinça liberado | `maximum-scale=1, user-scalable=no` e `touch-action: pan-x pan-y` | Falta confirmar |
| 09/12/2026 | Galaxy Z Fold 6 fechado (344 px) | Caixinhas de Contas e abas de Investimentos apertadas | Tela estreita com letra maior | `caixasCabem`, abas que rolam (`inv-tabs`) | Sim |
| 09/12/2026 | Galaxy Z Fold | Tela piscando ao fechar janela | Cópia sem fim da janela que fecha | `useJanelasVivas` ignora `#saidas` | Sim |

## O que a simulação não mostra
- A letra do Android (Configurações › Tela › Tamanho da fonte) e o "Zoom da tela".
- O Samsung Internet (letra própria e modo escuro forçado) e o navegador de dentro do Instagram/WhatsApp.
- Teclado de verdade, barra de gestos, furo da câmera.
- iPhone de verdade (Safari e ícone).
