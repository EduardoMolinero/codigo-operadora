# Troca de código nos contatos

Web app estático em português para transformar um arquivo de contatos `.vcf`:

- verifica somente propriedades `TEL`;
- substitui `015` por `021` somente quando o valor começa exatamente com `015`;
- mantém todo o restante do vCard, sem criar ou remover telefones;
- processa tudo no navegador, sem servidor.

## Uso no iPhone

1. No app Contatos, exporte a lista de contatos como vCard (`.vcf`).
2. Abra este app no Safari e selecione o arquivo exportado.
3. Confira a prévia e use **Compartilhar / salvar vCard**.
4. Abra o arquivo no Contatos para importar.

O Safari não oferece a sites o acesso necessário para editar a agenda diretamente. Faça um backup antes da importação. Dependendo da versão do iOS e da conta de contatos, substitua os contatos originais de forma controlada antes de importar o arquivo revisado para evitar duplicatas.

## Executar localmente

Sirva esta pasta com qualquer servidor HTTP estático ou publique os quatro arquivos em um hosting estático. Não é necessário instalar dependência ou configurar backend.
