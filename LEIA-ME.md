# Cálculo FSI

Abrir o app: https://strongsamarm-hash.github.io/calculo-fsi/

Força de impacto de objetos em queda: `F (kgf) = 4,5159 × m × √(h − 1,6)`. FSI a partir de 40 kgf.

## Publicar no GitHub Pages
1. Crie um repositório e envie todos os arquivos, mantendo as pastas `icons` e `fonts`.
2. Em Settings > Pages, escolha a branch `main` e a pasta `/ (root)`.
3. Abra o endereço gerado e toque em Instalar.

Abrir o `index.html` direto do computador funciona como calculadora, mas a instalação e o uso sem internet exigem um endereço https.

## Alterar
- Limites e fator da fórmula: início de `app.js`.
- Lista de objetos comuns: `OBJETOS`, em `app.js`.
- Depois de qualquer mudança, aumente `VERSAO` em `sw.js`.

As avaliações ficam só no aparelho. Limpar os dados do navegador apaga o histórico, então exporte a planilha antes.
