# Do pendrive ao Excel

Protótipo de interface de Marcos Lionel para conferência de registros de ponto. A amostra fictícia simula a leitura do pendrive. Os horários são processados no navegador.

## Abrir e experimentar

Extraia o ZIP e abra `ponto.html` no navegador. Mantenha a pasta `codigo-ponto` ao lado do HTML. O fluxo de demonstração funciona offline.

1. Carregue a amostra. Ana tem quatro horas registradas e a saída de Caio está pendente.
2. Informe 13:30 como saída de Caio. Para a entrada às 09:00, a interface calcula 4h30.
3. Exporte o CSV e confira os 270 minutos na linha de Caio. O arquivo usa ponto e vírgula como delimitador.

## Executar o teste

Na pasta que contém ponto.html, com Node.js 20 ou superior:

```sh
node --test codigo-ponto/ponto.test.cjs
```

O teste executa o JavaScript da interface com controles simulados. Verifica o bloqueio com saída ausente ou anterior ou igual à entrada, a liberação com saída válida, o total no CSV e o bloqueio após apagar a saída.

[Experimentar online](https://marcos-lionel-digital.broadounce8.chatgpt.site/ponto.html) · [Fale comigo sobre estágios pelo Instagram](https://www.instagram.com/marcoslyoneo/)
