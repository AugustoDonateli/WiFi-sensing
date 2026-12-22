# Simulação: dá para achar a pessoa com 5 placas?

**Tudo aqui é simulado.** Nenhum número desta pasta foi medido com as placas. Serviu para decidir o plano (`docs/plano-no-escuro.md`) antes de comprar qualquer coisa.

A simulação inventa uma casa (paredes que refletem, móveis, uma parede no meio), uma pessoa andando e as placas trocando sinal. A força do tremor foi comparada com as gravações reais de 15/10/2026: ficou na mesma faixa sem parede e **mais fraca** que a real atrás da parede.

Dois cômodos de 3,5 × 4 m, 5 placas, média de 6 casas inventadas:

| Como aprendeu | Erro típico | Acertou o cômodo |
|---|---|---|
| Nada, só a sala vazia | 3,10 m | 54% |
| Ensinado em outras 8 casas | 2,02 m | 72% |
| **Ensinado ali mesmo, 4 minutos** | **0,54 m** | **96%** |
| Controle: chutar sempre o meio | 1,32 m | 47% |

- **Tempo de aula** (outro sorteio de casas): 1 min dá 0,62 m; 2 min, 0,58 m; 4 min, 0,55 m; 8 min, 0,54 m.
- **Um móvel muda de lugar depois da aula:** o erro sobe de 0,55 m para 1,26 m, quase o chute.
- **Mais placas, ensinando ali:** 4 placas 0,81 m; 5 placas 0,54 m; 6 placas 0,47 m; 8 placas 0,40 m.

**O que a simulação não tem:** outros Wi-Fi no ar, pacotes perdidos, pessoa diferente da que ensinou, portas abrindo. Na vida real deve ser pior. Já o método "sem ensinar" é simples e pode ser melhorado: o Ghostline relatou resultado melhor que o nosso nesse caso.

```
python simular.py cal 3              # compara a força do tremor com as gravações reais
python simular.py dois 0 6           # dois cômodos com parede, 6 casas
python simular.py um 0 6             # um cômodo
python tempo_e_moveis.py tempo 1     # tempo de aula, casa 1
python tempo_e_moveis.py muda 1      # móveis fora do lugar, casa 1
```
