# Troca de código nos contatos

Web app estático em português para transformar um arquivo de contatos `.vcf`:

- verifica somente propriedades `TEL`;
- permite escolher o código antigo e o código novo (começa com `015` e `021`);
- substitui somente quando o valor começa exatamente com o código antigo;
- mantém todo o restante do vCard, sem criar ou remover telefones;
- processa tudo no navegador, sem servidor.

## Uso no iPhone

1. No app Contatos, exporte a lista de contatos como vCard (`.vcf`).
2. Abra este app no Safari e selecione o arquivo exportado.
3. Confira a prévia e use **Compartilhar / salvar vCard**.
4. Abra o arquivo no Contatos para importar.

O Safari não oferece a sites o acesso necessário para editar a agenda diretamente. Faça um backup antes da importação. Dependendo da versão do iOS e da conta de contatos, substitua os contatos originais de forma controlada antes de importar o arquivo revisado para evitar duplicatas.

## Abrir como aplicativo pelo GitHub Pages

Não abra `index.html` pela tela de arquivos do GitHub: aquela tela mostra o código-fonte. Ative o GitHub Pages em **Settings → Pages → Build and deployment → Deploy from a branch**, escolha a branch `main` e a pasta `/ (root)`. Depois abra:

`https://eduardomolinero.github.io/codigo-operadora/`

Esse endereço carrega o `index.html` como aplicativo no Safari. Também é possível escolher **Adicionar à Tela de Início** no menu de compartilhamento do Safari.

## Executar localmente

Sirva esta pasta com qualquer servidor HTTP estático ou publique os quatro arquivos em um hosting estático. Não é necessário instalar dependência ou configurar backend.
