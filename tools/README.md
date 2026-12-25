# Ferramentas

- `gerar_layout_iphone.py`: gera o layout de botões do iPhone (`site/kit/PLF-layout-iPhone.bin`) e o mapa da página `/celular` a partir de `layout-plf.json`; recusa botão fora da tela, pequeno demais ou por cima de outro. Exemplo: `python3 tools/gerar_layout_iphone.py`

Lições:

- Nunca edite `site/celular-botoes.js` à mão: mude `tools/layout-plf.json` e rode a ferramenta.
- O formato do arquivo segue o VoidLink. Se uma versão nova do app recusar a importação, compare com `widgetTemplatesIPhone.bin` do código dele.
