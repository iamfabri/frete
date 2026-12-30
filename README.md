# Lucro do Frete

*[English below](#freight-profit)*

App de celular (PWA) que mostra quanto sobra de cada frete depois dos gastos e faz o balanço do mês. Funciona sem internet.

**Versão alfa:** é a primeira versão, experimental, e pode ter erros. Não use como único registro dos seus fretes.

Abrir: https://iamfabri.com/frete/

- Vários fretes, com origem, destino, data e valor
- Gastos por tipo: combustível, pedágio, alimentação e borracharia
- Balanço do mês: recebido, gastos por tipo, lucro, melhor e pior frete, comparação com o mês anterior
- Português e inglês, tema claro e escuro

O frete conta no mês da data dele. Os dados ficam só no aparelho (IndexedDB): apagar os dados do navegador ou perder o celular apaga os fretes.

## Arquivos

| Arquivo | O que faz |
|---|---|
| `js/calc.js` | Contas e datas, em centavos |
| `js/db.js` | Grava e lê os fretes no aparelho |
| `js/app.js` | Telas e botões |
| `js/i18n.js` | Textos em português e inglês |
| `sw.js` | Cópia do app para abrir sem internet |

**Erros e sugestões:** contato.iamfabri@gmail.com

## Licença

© 2026 Fabrício Figueiredo. Todos os direitos reservados. Não é código aberto; o uso é permitido somente a pessoas autorizadas. Veja [LICENSE](LICENSE).

---

# Freight Profit

Phone app (PWA) that shows what is left of each freight trip after expenses and sums up the month. Works with no internet.

**Alpha version:** this is the first version, experimental, and may have errors. Do not use it as the only record of your trips.

Open: https://iamfabri.com/frete/

- Many trips, with origin, destination, date and value
- Expenses by kind: fuel, toll, food and tire repair
- Month balance: received, expenses by kind, profit, best and worst trip, comparison with the previous month
- Portuguese and English, light and dark theme

A trip counts in the month of its date. Data stays only on the device (IndexedDB): clearing browser data or losing the phone erases the trips.

## Files

| File | What it does |
|---|---|
| `js/calc.js` | Calculations and dates, in cents |
| `js/db.js` | Stores and reads trips on the device |
| `js/app.js` | Screens and buttons |
| `js/i18n.js` | Portuguese and English texts |
| `sw.js` | Copy of the app to open with no internet |

**Mistakes and suggestions:** contato.iamfabri@gmail.com

## License

© 2026 Fabrício Figueiredo. All rights reserved. Not open source; only authorized people may use it. See [LICENSE](LICENSE).
