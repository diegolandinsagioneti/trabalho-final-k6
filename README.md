
# Trabalho Final – Testes de Performance com K6

## 1. Objetivo

Este projeto tem como objetivo aplicar os conceitos de automação de testes de performance utilizando a ferramenta Grafana K6, avaliando o comportamento de uma API de eCommerce em diferentes modelos de carga.

Os testes buscam identificar problemas de desempenho, verificar os tempos de resposta, analisar taxas de erros e validar o atendimento aos critérios de aceitação estabelecidos.

## 2. API utilizada

Foi utilizada a API de eCommerce disponibilizada pelo professor:

https://github.com/tiagotaq/ecommerce_performance_lab_api

A API utiliza Node.js, Express e armazenamento de dados em memória, sem necessidade de banco de dados externo.

## 3. Tecnologias utilizadas

- Grafana K6
- JavaScript
- Node.js
- Express
- JSON
- Git
- GitHub

## 4. Pré-requisitos

- Node.js 18 ou superior
- NPM
- Grafana K6
- Git

Para verificar as instalações:

```bash
node --version
npm --version
k6 version
git --version
```

Documentação para instalação do K6:

https://grafana.com/docs/k6/latest/set-up/install-k6/

## 5. Instalação e inicialização da API

Após clonar este repositório, acesse a pasta do projeto e execute:

```bash
npm install
npm start
```

A API estará disponível em:

http://localhost:3000

Documentação Swagger:

http://localhost:3000/api-docs

Endpoint para verificar a disponibilidade:

http://localhost:3000/status

Credenciais de demonstração da API local:

- E-mail: admin@ecommerce.local
- Senha: 123456

Mantenha a API em execução durante os testes.

## 6. Estrutura do projeto

```text
trabalho-final-k6/
├── src/
│   └── Código-fonte da API
├── test/
│   └── k6/
│       ├── config/
│       │   ├── environment.js
│       │   └── options.js
│       ├── data/
│       │   └── products.json
│       ├── reports/
│       │   ├── modelo-aberto.html
│       │   ├── modelo-fechado.html
│       │   ├── resultado-geral.html
│       │   └── resultado-bonus.html
│       ├── requests/
│       │   ├── auth.js
│       │   ├── catalog.js
│       │   └── customer.js
│       ├── scenarios/
│       │   ├── closed-model.js
│       │   └── open-model.js
│       ├── utils/
│       │   ├── generator.js
│       │   ├── http.js
│       │   └── metrics.js
│       └── main.js
├── tests/
├── package.json
├── package-lock.json
└── README.md
```

## 7. Como executar os testes

Com a API em execução, abra outro terminal na raiz do projeto.

### Smoke Test

Executa uma iteração para verificar o funcionamento básico do fluxo.

```bash
k6 run -e MODE=smoke test/k6/main.js
```

### Modelo fechado

```bash
k6 run -e MODE=closed test/k6/main.js
```

### Modelo aberto

```bash
k6 run -e MODE=open test/k6/main.js
```

### Execução geral

Executa os modelos fechado e aberto sequencialmente.

```bash
k6 run -e MODE=all test/k6/main.js
```

### Cenário bônus

Executa um cenário de carga progressiva para identificar problemas de performance.

```bash
k6 run -e MODE=bonus test/k6/main.js
```

O cenário bônus pode finalizar com código de saída diferente de zero devido às violações dos thresholds. Esse comportamento é esperado quando são identificados problemas de performance na API.

## 8. Conceitos obrigatórios aplicados

### 8.1. Ramp Up e Ramp Down (Stages)

Arquivo: `test/k6/config/options.js`

Implementado na configuração `closedScenario`, utilizando o executor `ramping-vus`.

```javascript
stages: [
    { duration: '30s', target: CLOSED_VUS },
    { duration: '1m', target: CLOSED_VUS },
    { duration: '30s', target: 0 }
]
```

O Ramp Up aumenta gradualmente a quantidade de usuários virtuais durante os primeiros 30 segundos.

A carga permanece estável durante 1 minuto.

O Ramp Down reduz gradualmente a quantidade de usuários até zero durante os últimos 30 segundos.

Essa estratégia permite avaliar o comportamento da API durante o crescimento, estabilização e redução da carga.

### 8.2. Think Time (Sleep)

Arquivo: `test/k6/scenarios/closed-model.js`

Função: `closedModel()`

```javascript
sleep(1);

sleep(1 + Math.random() * 2);
```

O Think Time simula o intervalo entre as ações realizadas por um usuário real.

Foram utilizadas pausas fixas de 1 segundo e pausas aleatórias entre 1 e 3 segundos durante a navegação e entre iterações.

No modelo aberto, não foram adicionadas pausas artificiais, pois a taxa de chegada das iterações é controlada pelo executor.

### 8.3. Checks

Arquivos:

- `test/k6/main.js`
- `test/k6/utils/http.js`
- `test/k6/requests/`

Função principal: `validateResponse()`

Os checks verificam se as respostas retornadas pela API apresentam o status HTTP esperado e se o conteúdo recebido atende às validações funcionais.

Exemplo:

```javascript
const success = check(response, {
    [`${endpoint}: status ${expectedStatus}`]:
        r => r.status === expectedStatus,

    [`${endpoint}: corpo valido`]:
        r => {
            try {
                return body !== null &&
                    Boolean(validateBody(body));
            } catch (error) {
                return false;
            }
        }
});
```

São realizadas validações de cadastro, autenticação, produtos, categorias, estoque, carrinho e pedidos.

### 8.4. Thresholds

Arquivo: `test/k6/config/options.js`

Os thresholds definem os critérios de aprovação dos testes de performance.

```javascript
const thresholds = {
    http_req_duration: [
        `p(95)<=${SLO_MS}`,
        `max<=${SLO_MS}`
    ],

    http_req_failed: ['rate<0.01'],

    checks: ['rate>=0.99'],

    dropped_iterations: ['count==0']
};
```

Critérios estabelecidos:

- Latência P95 de até 400 ms.
- Latência máxima de até 400 ms.
- Taxa de erros inferior a 1%.
- Taxa de checks aprovados igual ou superior a 99%.
- Nenhuma iteração descartada.

Também foram implementados thresholds individuais para cada endpoint, utilizando métricas customizadas e tags.

### 8.5. Geração dinâmica de dados únicos

Arquivo: `test/k6/utils/generator.js`

Função: `generateUser()`

```javascript
const uniqueId =
    `${runId}-${exec.scenario.name}-${exec.vu.idInTest}-${exec.scenario.iterationInTest}`;
```

```javascript
return {
    name: `Cliente K6 ${uniqueId}`,
    email: `cliente-${uniqueId}@teste.com`,
    password: 'TesteK6@123'
};
```

O identificador é composto por:

- Identificador da execução.
- Nome do cenário.
- Identificador do usuário virtual.
- Identificador da iteração.

Essa implementação permite gerar novos usuários com e-mails distintos, evitando conflitos de cadastro durante as execuções.

### 8.6. Reaproveitamento de dados de outra request

Arquivos:

- `test/k6/requests/auth.js`
- `test/k6/scenarios/closed-model.js`
- `test/k6/scenarios/open-model.js`
- `test/k6/utils/http.js`

Após realizar o cadastro, os dados do usuário são utilizados na requisição de login.

```javascript
token = login(
    user.email,
    user.password
);
```

O token retornado pela autenticação é utilizado nas requisições protegidas.

```javascript
headers.Authorization = `Bearer ${token}`;
```

O token é reaproveitado nas consultas de usuário autenticado, carrinho e pedidos.

Também existe reaproveitamento do identificador de um produto retornado pela listagem:

```javascript
const id = products.items[0].id;

getProductById(id);
getStock(id);
```

Dessa forma, as requisições utilizam informações válidas provenientes de chamadas anteriores.

### 8.7. Variáveis de ambiente

Arquivos:

- `test/k6/config/environment.js`
- `test/k6/config/options.js`

As variáveis de ambiente permitem alterar configurações sem modificar o código-fonte.

```javascript
export const BASE_URL =
    __ENV.BASE_URL || 'http://localhost:3000';

export const CLOSED_VUS =
    Number(__ENV.CLOSED_VUS || 10);

export const OPEN_RATE =
    Number(__ENV.OPEN_RATE || 5);

export const SLO_MS =
    Number(__ENV.SLO_MS || 400);
```

Variáveis disponíveis:

| Variável | Valor padrão | Finalidade |
|---|---|---|
| BASE_URL | http://localhost:3000 | Endereço da API |
| ADMIN_EMAIL | admin@ecommerce.local | Usuário administrador de testes |
| ADMIN_PASSWORD | 123456 | Senha de demonstração |
| CLOSED_VUS | 10 | Usuários virtuais do modelo fechado |
| OPEN_RATE | 5 | Iterações por segundo do modelo aberto |
| SLO_MS | 400 | Limite de latência |
| MODE | all | Cenário de execução |

Exemplo:

```bash
k6 run -e MODE=closed -e CLOSED_VUS=20 test/k6/main.js
```

### 8.8. SharedArray – Data Driven Testing

Arquivos:

- `test/k6/data/products.json`
- `test/k6/requests/catalog.js`

A massa de dados externa é armazenada em um arquivo JSON contendo termos de pesquisa e intervalos de preços.

```javascript
const products = new SharedArray(
    'Massa de produtos',
    function () {
        return JSON.parse(
            open('../data/products.json')
        );
    }
);
```

A seleção dos dados ocorre conforme a iteração:

```javascript
const index =
    exec.scenario.iterationInTest % products.length;

const data = products[index];
```

A massa contempla pesquisas por:

- Notebook
- Smartphone
- Headphone
- Monitor
- Gaming

O SharedArray permite compartilhar a massa de dados entre os usuários virtuais, reduzindo a duplicação de dados em memória.

As informações são utilizadas na função `searchProducts()`.

### 8.9. Função Setup

Arquivo: `test/k6/main.js`

Função: `setup()`

A função setup é executada uma única vez antes dos cenários de carga.

Suas responsabilidades são:

- Verificar a disponibilidade da API.
- Autenticar o administrador.
- Gerar um identificador para a execução.
- Disponibilizar os dados necessários aos cenários.

```javascript
return {
    adminToken: adminToken,
    runId: runId
};
```

O token do administrador é reaproveitado pelo modelo aberto, enquanto o identificador da execução é utilizado na geração de usuários únicos no modelo fechado.

Caso a API esteja indisponível ou a autenticação falhe, a execução é interrompida.

### 8.10. Métricas customizadas

Arquivo: `test/k6/utils/metrics.js`

Foram implementadas métricas customizadas utilizando Counter, Trend e Rate.

```javascript
export const registeredUsers =
    new Counter('usuarios_cadastrados');

export const endpointLatency =
    new Trend('latencia_endpoint', true);

export const endpointErrors =
    new Rate('erros_endpoint');

export const aboveSlo =
    new Rate('respostas_acima_slo');
```

| Métrica | Tipo | Finalidade |
|---|---|---|
| usuarios_cadastrados | Counter | Contabilizar cadastros bem-sucedidos |
| latencia_endpoint | Trend | Registrar o tempo de resposta |
| erros_endpoint | Rate | Calcular a taxa de falhas nas validações |
| respostas_acima_slo | Rate | Calcular respostas acima do limite de latência |

A função `recordMetrics()` registra os resultados utilizando tags de identificação dos endpoints.

Isso permite analisar individualmente os problemas de desempenho de cada rota.

### 8.11. Modelo de carga fechado

Arquivos:

- `test/k6/config/options.js`
- `test/k6/scenarios/closed-model.js`

Executor utilizado:

```javascript
executor: 'ramping-vus'
```

O modelo fechado é baseado na quantidade de usuários virtuais.

Configuração padrão:

- 30 segundos de Ramp Up.
- 10 usuários virtuais como carga alvo.
- 1 minuto de estabilização.
- 30 segundos de Ramp Down.
- Duração de carga de 2 minutos.

Fluxo executado:

1. Gerar usuário único.
2. Cadastrar usuário.
3. Realizar login.
4. Consultar usuário autenticado.
5. Consultar categorias.
6. Listar produtos.
7. Consultar detalhes de um produto.
8. Consultar estoque.
9. Pesquisar produtos.
10. Consultar carrinho.
11. Consultar pedidos.

A quantidade de iterações depende do tempo necessário para cada usuário concluir o fluxo.

### 8.12. Modelo de carga aberto

Arquivos:

- `test/k6/config/options.js`
- `test/k6/scenarios/open-model.js`

Executor utilizado:

```javascript
executor: 'constant-arrival-rate'
```

Configuração padrão:

```javascript
rate: OPEN_RATE,
timeUnit: '1s',
duration: '1m',
preAllocatedVUs: 20,
maxVUs: 100
```

O modelo aberto é baseado na taxa de chegada de novas iterações, independentemente do tempo de conclusão das iterações anteriores, desde que existam usuários virtuais disponíveis.

A carga padrão é de 5 iterações por segundo durante 1 minuto.

Cada iteração executa três requisições:

- GET /products
- GET /search/products
- GET /orders

A taxa nominal é de 15 requisições por segundo.

### 8.13. Modularização dos testes

O projeto foi dividido em módulos utilizando import e export do JavaScript.

A separação de responsabilidades facilita a manutenção, organização e reutilização do código.

| Diretório | Responsabilidade |
|---|---|
| config | Configurações, variáveis e thresholds |
| data | Massa de dados externa |
| requests | Requisições e validações da API |
| scenarios | Fluxos dos modelos de carga |
| utils | Funções auxiliares, métricas e geração de dados |
| reports | Evidências das execuções |

O arquivo `main.js` centraliza a configuração e a execução dos cenários.

## 9. Endpoints testados

| Método | Endpoint | Finalidade |
|---|---|---|
| GET | /status | Disponibilidade da API |
| POST | /auth/register | Cadastro de usuário |
| POST | /auth/login | Autenticação |
| GET | /auth/me | Usuário autenticado |
| GET | /categories | Listagem de categorias |
| GET | /products | Listagem de produtos |
| GET | /products/:id | Detalhes de produto |
| GET | /products/:id/stock | Consulta de estoque |
| GET | /search/products | Pesquisa de produtos |
| GET | /cart | Consulta de carrinho |
| GET | /orders | Consulta de pedidos |

## 10. SLO e critérios de aceitação

O SLO estabelecido pelo professor determina que o tempo de resposta deve ser de até 400 ms.

| Métrica | Critério |
|---|---|
| Latência máxima | <= 400 ms |
| Latência P95 | <= 400 ms |
| Taxa de erros | < 1% |
| Checks aprovados | >= 99% |
| Iterações descartadas | 0 |
| Respostas acima do SLO | 0% |

Os critérios adicionais foram definidos para complementar a avaliação de performance e confiabilidade.

## 11. Resultado da execução geral

A execução geral dos modelos fechado e aberto apresentou os seguintes resultados:

| Indicador | Resultado |
|---|---|
| Duração | 3 minutos e 20 segundos |
| Requisições HTTP | 2.635 |
| Checks realizados | 5.269 |
| Checks aprovados | 100% |
| Taxa de erros | 0% |
| Usuários cadastrados | 173 |
| Iterações concluídas | 474 |
| Iterações descartadas | 0 |
| Latência média | 43,69 ms |
| Latência P95 | 87,21 ms |
| Latência máxima | 364,79 ms |

Resultado: APROVADO.

Todos os thresholds foram atendidos durante a execução geral.

## 12. Bônus – Investigação de problemas de performance

Foi criado um cenário complementar utilizando o executor `ramping-arrival-rate`.

Arquivo: `test/k6/config/options.js`

Configuração: `bonusScenario`

```javascript
stages: [
    { duration: '20s', target: 10 },
    { duration: '20s', target: 25 },
    { duration: '40s', target: 25 },
    { duration: '20s', target: 40 },
    { duration: '40s', target: 40 },
    { duration: '20s', target: 0 }
]
```

Características:

- Taxa inicial de 5 iterações por segundo.
- Taxa máxima de 40 iterações por segundo.
- Duração de carga de 2 minutos e 40 segundos.
- 100 usuários virtuais pré-alocados.
- Limite de 300 usuários virtuais.
- Taxa nominal máxima de 120 requisições por segundo.

O cenário foi executado duas vezes, permitindo verificar a reprodução dos problemas identificados.

### 12.1. Resultados gerais

| Indicador | Execução 1 | Execução 2 |
|---|---|---|
| Requisições HTTP | 12.200 | 12.167 |
| Checks aprovados | 87,08% | 87,67% |
| Taxa de erros | 12,91% | 12,32% |
| Latência média | 1.010 ms | 1.020 ms |
| Latência P95 | 2.500 ms | 2.500 ms |
| Latência máxima | 2.630 ms | 3.080 ms |
| Iterações concluídas | 4.066 | 4.055 |
| Iterações descartadas | 83 | 94 |

### 12.2. Problema 1 – GET /products

Problema identificado: lentidão na listagem de produtos sob carga.

| Indicador | Execução 1 | Execução 2 |
|---|---|---|
| Latência média | 1.220 ms | 1.210 ms |
| Latência P95 | 2.510 ms | 2.520 ms |
| Latência máxima | 2.630 ms | 3.080 ms |
| Respostas acima de 400 ms | 86,12% | 85,77% |
| Taxa de erros | 0% | 0% |

Na segunda execução, 3.478 de 4.055 requisições ultrapassaram o SLO.

Apesar de as respostas apresentarem conteúdo válido e status HTTP esperado, o endpoint não atende aos requisitos de tempo de resposta sob a carga aplicada.

Resultado: REPROVADO.

### 12.3. Problema 2 – GET /search/products

Problema identificado: lentidão na pesquisa de produtos sob carga.

| Indicador | Execução 1 | Execução 2 |
|---|---|---|
| Latência média | 1.760 ms | 1.760 ms |
| Latência P95 | 2.050 ms | 2.100 ms |
| Latência máxima | 2.150 ms | 2.640 ms |
| Respostas acima de 400 ms | 86,57% | 86,65% |
| Taxa de erros | 0% | 0% |

Na segunda execução, 3.514 de 4.055 requisições ultrapassaram o SLO.

O problema foi reproduzido nas duas execuções.

Resultado: REPROVADO.

### 12.4. Problema 3 – GET /orders

Problema identificado: elevada taxa de erros durante consultas de pedidos sob carga.

| Indicador | Execução 1 | Execução 2 |
|---|---|---|
| Latência média | 64,65 ms | 79,73 ms |
| Latência P95 | 90,32 ms | 146,66 ms |
| Latência máxima | 185,45 ms | 1.240 ms |
| Respostas acima de 400 ms | 0% | 1,65% |
| Taxa de erros | 38,76% | 36,99% |
| Requisições com falha | 1.576 | 1.500 |

Além da elevada taxa de erros, a segunda execução apresentou 67 requisições com tempo de resposta acima de 400 ms.

O relatório do terminal não detalha os códigos HTTP recebidos nas falhas. Portanto, a causa raiz dos erros não foi determinada.

Resultado: REPROVADO.

### 12.5. Conclusão do cenário bônus

Foram identificados três endpoints que não atenderam aos critérios de aceitação sob a carga aplicada:

- GET /products: latência elevada.
- GET /search/products: latência elevada.
- GET /orders: elevada taxa de erros e ocorrências de latência acima do SLO.

Os problemas foram reproduzidos em duas execuções.

Também foram identificadas iterações descartadas, indicando que parte da carga programada não foi iniciada pelo gerador de carga.

As violações dos thresholds demonstram que a API não atendeu aos critérios de performance definidos nesse cenário.

Não foi realizada uma análise de causa raiz nem um monitoramento detalhado dos recursos da máquina. Os resultados representam o comportamento observado no ambiente local de testes.

## 13. Relatórios de execução

Os relatórios HTML estão disponíveis no diretório `test/k6/reports`.

- [Relatório do modelo fechado](test/k6/reports/modelo-fechado.html)
- [Relatório do modelo aberto](test/k6/reports/modelo-aberto.html)
- [Relatório da execução geral](test/k6/reports/resultado-geral.html)
- [Relatório do cenário bônus](test/k6/reports/resultado-bonus.html)

Para visualizar os relatórios, abra os respectivos arquivos HTML no navegador.

O relatório do bônus corresponde à segunda execução apresentada na análise.

### Gerando novos relatórios no Windows (CMD)

```cmd
set K6_WEB_DASHBOARD=true
set K6_WEB_DASHBOARD_EXPORT=test/k6/reports/resultado-bonus.html
k6 run -e MODE=bonus test/k6/main.js
```

A execução pode sobrescrever o relatório anterior.

## 14. Conclusão

O projeto contemplou todos os 13 conceitos obrigatórios solicitados no desafio de testes de performance com K6.

Foram implementados modelos de carga aberto e fechado, geração dinâmica de dados, autenticação com reaproveitamento de token, validações funcionais, métricas customizadas, thresholds, variáveis de ambiente, massa de dados externa e modularização.

A execução geral demonstrou que a API atende aos critérios de aceitação na carga inicial.

Entretanto, a execução complementar com carga progressiva identificou problemas de desempenho e confiabilidade em três endpoints, demonstrando a importância da realização de testes de performance em diferentes condições de carga.

## 15. Referências

- Material didático da disciplina de Automação de Testes de Performance.
- Documentação oficial do Grafana K6: https://grafana.com/docs/k6/latest/
- API de eCommerce disponibilizada pelo professor: https://github.com/tiagotaq/ecommerce_performance_lab_api
