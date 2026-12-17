# PLF Performance Hub: atualizações

Este repositório guarda os instaladores do **PLF Performance Hub** (builds de
teste) e o arquivo que o aplicativo consulta para saber se existe versão nova.
O código-fonte não fica aqui.

- `latest.json`: versão mais recente, endereço do instalador e assinatura.
- `releases/`: o instalador da versão mais recente.

O aplicativo só instala um arquivo cuja assinatura confere com a chave pública
embutida nele. O instalador ainda não tem certificado de assinatura de código,
então o Windows pode mostrar o aviso do SmartScreen na instalação manual.
