# Cheguei Seguro 📍

Protótipo web responsivo de check-in voluntário para portfólio. A proposta é explorar um jeito de confirmar uma chegada sem criar um histórico de deslocamentos.

## O que funciona nesta versão

- **Simulação escolar:** três cenários em uma escola fictícia: chegada, leitura inconclusiva e fora da zona. O mapa é ilustrativo. O raio é de 120 m.
- **Teste neste aparelho:** ao tocar no botão, o navegador pode pedir permissão e fazer uma única leitura de localização. A tela exibe o horário e a margem de erro, não as coordenadas.
- **Limpeza:** limpa o resultado local e ignora respostas pendentes. Para revogar a permissão do site, use as configurações do navegador.

A simulação considera a distância e a margem de erro: se o círculo estimado está inteiramente dentro da zona, mostra “dentro”; se está inteiramente fora, “fora”; se cruza a borda, “inconclusivo”. É uma estimativa, não uma garantia.

## Rodar localmente

1. Extraia a pasta ou clone o repositório.
2. Abra um terminal na pasta que contém `index.html`.
3. Execute `python -m http.server 8000 --bind 127.0.0.1`.
4. Abra `http://localhost:8000` no mesmo computador. No Android, para testar a localização real, use uma versão hospedada em HTTPS. Abrir o HTML diretamente costuma servir para a simulação, mas a disponibilidade de geolocalização depende do navegador.

Não precisa de chave de API, banco, login nem biblioteca de mapas. O navegador pode usar GPS ou outras fontes para estimar a posição.

## Adicionar ao GitHub

Você pode criar um repositório chamado `cheguei-seguro` ou subir a pasta para o repositório do seu perfil. Envie **os arquivos extraídos**, não só o ZIP. Num repositório próprio, deixe `index.html` na raiz. Para abrir a demo pelo Android, ative GitHub Pages em **Settings → Pages** e configure o deploy pela branch e pasta onde colocou o site. Um Pages público mostra a mesma demo fictícia para todos; não coloque pessoas, horários, endereços reais ou credenciais nos arquivos.

## Testes
`node tests/logic.mjs` roda os testes de lógica sem instalar bibliotecas. Para testar em Chromium:

`python -m pip install playwright`  
`python -m playwright install chromium`  
`python tests/smoke.py`

O teste usa localização simulada, não as coordenadas do aparelho. Testa layout mobile, os três cenários, leitura autorizada, negação de permissão pela aplicação e ausência de requisições externas.

## Privacidade e próximos passos

- Sem servidor de localização, armazenamento de coordenadas, compartilhamento ou rastreamento em segundo plano. A página não faz requisições a serviços externos. O serviço que hospeda o site pode manter seus próprios registros de acesso à página.
- Uma versão Android futura pode usar Kotlin e Jetpack Compose. Antes de compartilhar check-ins, defina autenticação, convite aceito pelas partes, acesso restrito e revogável, expiração dos registros e regras claras para lidar com dados de menores. Para uso real com crianças, avalie o melhor interesse e os requisitos aplicáveis antes de coletar dados.
- Não é sistema de emergência nem antifurto; uma leitura não comprova a presença de uma pessoa. Para um Android perdido ou furtado, use o Localizador do Google. O protótipo não reproduz essa função.

Referências: [Geolocation (W3C)](https://www.w3.org/TR/geolocation/) · [ANPD: tratamento de dados de crianças e adolescentes](https://www.gov.br/anpd/pt-br/assuntos/noticias/anpd-divulga-enunciado-sobre-o-tratamento-de-dados-pessoais-de-criancas-e-adolescentes) · [Localizador do Android](https://support.google.com/accounts/answer/6160491?hl=pt)

