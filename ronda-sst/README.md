# Ronda SST 🦺

Protótipo web de inspeção de **Segurança e Saúde no Trabalho**, criado para o portfólio de **Marcos Lionel**. A demo simula uma inspeção na Oficina Horizonte, com dados fictícios.

**[Abrir a demo](https://marcos17lionel.github.io/marcos17lionel/ronda-sst/)**

## Experimente em um minuto

1. Em **Inspeção**, toque em **Preencher exemplo** e depois em **Registrar avaliação**. O caso fictício já traz risco, ação corretiva, equipe responsável e prazo.
2. Em **Pendências**, confira a ação. Para concluir, escreva por exemplo “Caixas retiradas e passagem liberada”.
3. Em **Relatório**, confira o resultado. O PDF inclui as fotos; o CSV leva só os dados tabulares e a contagem de fotos.

## Fotografar uma evidência

- Na tela **Inspeção**, selecione um item e use **Tirar foto** para solicitar a câmera traseira, se o navegador oferecer esse recurso. **Escolher imagem** permite usar a galeria ou um arquivo.
- Confira a miniatura e toque em **Registrar avaliação**. Também é possível acrescentar ou remover fotos nos **Itens já avaliados**. São até duas por item, conformes ou não.
- A página reduz a foto e a reconverte para JPEG no aparelho, sem carregar o arquivo original para um servidor. Os registros de uma versão anterior permanecem no mesmo armazenamento do navegador. Evite pessoas identificáveis, crachás e documentos reais nesta demo.

Experimente também registrar outro item como **Conforme**; nesse caso não é criado um plano de ação.

## O problema que a interface resolve

Um checklist aponta o problema, mas não mostra quem ficou responsável por resolvê-lo. Por isso, o formulário exige **risco, ação, responsável e prazo** quando encontra um desvio. O fluxo separa descoberta, acompanhamento e relatório. Um registro de correção é obrigatório para encerrar a pendência. O relatório preserva tanto a observação inicial quanto a correção.

## Rodar e testar

Aplicação estática em HTML, CSS e JavaScript, sem dependências de execução.

- Na pasta que contém `index.html`: `python -m http.server 8000 --bind 127.0.0.1`. Abra `http://localhost:8000/`.
- Na mesma pasta: `node --test test.cjs` (Node.js 20 ou mais recente).
- Para conferir offline no celular: abra a demo via HTTPS, espere **Pronto para abrir offline**, ative o modo avião e recarregue. O service worker guarda os arquivos da interface, e o navegador mantém os registros locais. Se o navegador apagar dados do site, use navegação privada ou impedir o armazenamento, a persistência pode não estar disponível.

## Escopo e privacidade

- Sem conta, sincronização, rastreamento, servidor de registros ou serviços externos. O host processa o acesso à página; as avaliações ficam no navegador e no arquivo que você exportar.
- Use apenas dados fictícios. **Zerar dados desta demo** apaga as avaliações salvas naquele navegador após confirmação.
- Uma inspeção simulada, com até um registro por item. Não substitui documentação, laudos ou procedimentos oficiais de SST.
