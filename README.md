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
├── docs/
│   └── Relatorio_Bonus_K6.pdf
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
    http_req_duration: [`avg<=${SLO_MS}`],
    http_req_failed: ['rate<=0.01'],
    checks: ['rate>=0.99'],
    dropped_iterations: ['count==0']
};
```

Os critérios de latência média de até 400 ms e taxa de erros de até 1% também são avaliados individualmente para os endpoints ativos em cada modo:

```javascript
for (const endpoint of activeEndpoints) {
    thresholds[`latencia_endpoint{endpoint:${endpoint}}`] = [
        `avg<=${SLO_MS}`
    ];
    thresholds[`erros_endpoint{endpoint:${endpoint}}`] = [
        'rate<=0.01'
    ];
}
```

O trecho acima destaca os critérios de aprovação. No código também existem thresholds auxiliares `rate>=0` para as métricas `erros_http_5xx`, `erros_http_4xx` e `erros_sem_resposta`, com tags por endpoint, para exibição no resumo sem impor novas condições de reprovação quando há amostras.

Os checks aprovados (mínimo de 99%) e a ausência de iterações descartadas são critérios complementares do projeto. P95, máximo e percentual de respostas individuais acima de 400 ms são indicadores diagnósticos, não critérios obrigatórios de aprovação.

A métrica `http_req_failed` segue a classificação HTTP do K6, enquanto `erros_endpoint` representa falhas nas validações do teste. Nenhuma delas, isoladamente, comprova que a falha foi causada pela aplicação.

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
| SLO_MS | 400 | Limite de latência média em ms |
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
export const registeredUsers = new Counter('usuarios_cadastrados');
export const endpointLatency = new Trend('latencia_endpoint', true);
export const endpointErrors = new Rate('erros_endpoint');
export const aboveSlo = new Rate('respostas_acima_slo');
export const serverErrors = new Rate('erros_http_5xx');
export const clientErrors = new Rate('erros_http_4xx');
export const noResponseErrors = new Rate('erros_sem_resposta');
```

| Métrica | Tipo | Finalidade |
|---|---|---|
| usuarios_cadastrados | Counter | Contabilizar cadastros bem-sucedidos |
| latencia_endpoint | Trend | Registrar a duração das requisições em milissegundos |
| erros_endpoint | Rate | Calcular a proporção de requisições com falhas nas validações |
| respostas_acima_slo | Rate | Calcular a proporção de requisições individuais acima do limite de latência |
| erros_http_5xx | Rate | Calcular a proporção de respostas HTTP 500 a 599 |
| erros_http_4xx | Rate | Calcular a proporção de respostas HTTP 400 a 499 |
| erros_sem_resposta | Rate | Calcular a proporção de requisições sem resposta HTTP (status 0) |

A função `recordMetrics()` registra os resultados utilizando tags de identificação dos endpoints. As taxas são calculadas sobre as requisições registradas nessa função para cada endpoint.

As métricas auxiliares permitem investigar a origem das falhas, sem excluir falhas funcionais da métrica `erros_endpoint`. A classificação por código HTTP não comprova sozinha a causa do erro: é necessário verificar a validade da requisição, a resposta e, quando necessário, os logs da API.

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

O enunciado atualizado estabelece os seguintes objetivos de nível de serviço (SLO) para cada endpoint da API:

| Métrica | Critério do professor |
|---|---|
| Latência/duração média | <= 400 ms |
| Taxa de erros atribuíveis à aplicação | <= 1% |

O projeto utiliza os seguintes critérios complementares e indicadores de diagnóstico:

| Métrica | Critério ou finalidade |
|---|---|
| Checks aprovados | >= 99% |
| Iterações descartadas | 0 |
| Latência P95 e máxima | Informativas |
| Respostas individuais acima de 400 ms | Informativa |
| Erros HTTP 5xx, 4xx e sem resposta | Investigação da origem das falhas |

Os thresholds gerais complementam os thresholds individuais dos endpoints ativos. A aprovação da média global não substitui a avaliação por endpoint.

O threshold de `erros_endpoint` considera todas as falhas de validação e funciona como alerta de qualidade. Para comprovar uma violação do SLO de erros da aplicação, devem ser descartadas, mediante investigação, falhas provocadas por requisições inválidas ou pelo próprio teste. O código HTTP, por si só, não determina a causa raiz.

A identificação de pelo menos dois endpoints distintos com média superior a 400 ms e/ou taxa de erros da aplicação superior a 1% constitui o objetivo do bônus.

## 11. Resultados das execuções da versão revisada

| Indicador | Smoke | Fechado | Aberto | Geral | Bônus |
|---|---:|---:|---:|---:|---:|
| Duração | 5,6 s | 2m04,7s | 1m | 3m20,2s | 2m40s |
| Requisições HTTP | 12 | 1.772 | 902 | 2.655 | 12.017 |
| Checks realizados | 23 | 3.543 | 1.803 | 5.309 | 24.033 |
| Checks aprovados | 100% | 100% | 100% | 99,96% | 87,21% |
| Latência média (ms) | 32,73 | 29,48 | 64,51 | 42,09 | 1.040 |
| P95 (ms) | 83,52 | 76,73 | 72,71 | 75 | 2.510 |
| Máxima (ms) | 89,73 | 167,23 | 160,91 | 203 | 3.470 |
| Taxa de erros HTTP | 0% | 0% | 0% | 0,03% | 12,78% |
| Iterações concluídas | 1 | 177 | 300 | 476 | 4.005 |
| Iterações descartadas | 0 | 0 | 0 | 0 | 144 |
| Iterações interrompidas | 0 | 0 | 0 | 0 | 0 |
| Thresholds | Aprovados | Aprovados | Aprovados | Aprovados | Violados |

Na execução geral, foram cadastrados 175 usuários. Houve uma resposta HTTP 5xx em 476 chamadas de GET /orders (0,21%), causando dois checks reprovados. A taxa permaneceu abaixo de 1%. Todos os thresholds foram atendidos. Os percentuais reproduzem a apresentação do terminal K6; os valores em segundos convertidos para milissegundos são aproximados.

## 12. Bônus – Investigação de problemas de performance

O cenário `bonusScenario`, em `test/k6/config/options.js`, utiliza o executor `ramping-arrival-rate`, com taxa inicial de 5 iterações/s, 100 VUs pré-alocados, máximo de 300 VUs e `gracefulStop` de 30 segundos.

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

A carga dura 160 segundos e alcança a taxa nominal máxima de 120 requisições/s, considerando três chamadas sequenciais por iteração. O cenário utiliza `openModel(data)`, com reaproveitamento do token do administrador obtido no setup.

### 12.1. Resultados por endpoint

| Endpoint | Média no modelo aberto | Média no bônus | P95 no bônus | Máxima no bônus | Falhas no bônus |
|---|---:|---:|---:|---:|---:|
| GET /products | 60,61 ms | 1.210 ms | 2.590 ms | 3.470 ms | 0/4.005 (0%) |
| GET /search/products | 70,80 ms | 1.780 ms | 2.330 ms | 2.820 ms | 0/4.005 (0%) |
| GET /orders | 62,54 ms | 122,08 ms | 377,93 ms | 1.550 ms | 1.536/4.005 (38,35%) |

### 12.2. Problema 1 – GET /products

A requisição GET `/products?page=1&limit=10` valida status 200, lista não vazia e tipos dos campos id, name e price. Todas as 4.005 chamadas passaram nos checks. A média de aproximadamente 1.210 ms é 3,03 vezes o limite de 400 ms. O threshold de latência foi violado.

### 12.3. Problema 2 – GET /search/products

A pesquisa utiliza termos e faixas de preço da massa externa, com parâmetros codificados, paginação e validação de status 200, conteúdo e preço. Todas as 4.005 chamadas passaram nos checks. A média de aproximadamente 1.780 ms é 4,45 vezes o limite de 400 ms. O threshold de latência foi violado.

### 12.4. Problema 3 – GET /orders

A consulta utiliza o token Bearer obtido no setup e espera status 200 e um array `items`. Foram registradas 1.536 respostas HTTP 5xx em 4.005 chamadas (38,35%), sem erros 4xx nem requisições sem resposta. As 1.536 falhas provocaram 3.072 checks reprovados. A média de 122,08 ms ficou dentro do limite, mas o threshold de falhas foi violado. Trata-se de evidência adicional de falhas do lado do servidor; o código HTTP específico e a causa raiz não foram determinados.

### 12.5. Conclusão e limitações

Os dois endpoints de catálogo ultrapassaram a latência média de 400 ms com 0% de falhas de validação, atendendo ao critério numérico de dois endpoints distintos para o bônus. A consulta de pedidos apresentou uma taxa elevada de respostas 5xx como evidência adicional.

Foram registradas 144 iterações descartadas, cerca de 3,47% das 4.149 iterações contabilizadas (concluídas mais descartadas). Essas iterações não representam erros HTTP da aplicação. A carga efetivamente iniciada foi inferior à programada; não houve monitoramento de CPU, memória ou análise de causa raiz que permita atribuir os resultados exclusivamente à API. Os resultados descrevem o ambiente local avaliado.

O K6 finalizou com violações dos thresholds de checks, dropped_iterations, erros_endpoint de GET /orders, http_req_duration, http_req_failed e latencia_endpoint dos dois endpoints de catálogo. Esse resultado é esperado para a investigação e não deve ser mascarado por alterações nos critérios.

## 13. Relatórios de execução

- [Web Dashboard da execução geral](test/k6/reports/resultado-geral.html)
- [Web Dashboard do cenário bônus](test/k6/reports/resultado-bonus.html)
- [Relatório de evidências do bônus (PDF)](docs/Relatorio_Bonus_K6.pdf)

Abra os arquivos HTML originais em um navegador. Os resultados individuais dos modelos fechado e aberto também estão consolidados na seção 11.

### Gerando relatórios no Windows (CMD)

Com a API em execução, execute na raiz do projeto:

```cmd
if not exist test\k6\reports mkdir test\k6\reports
set K6_WEB_DASHBOARD=true
set K6_WEB_DASHBOARD_EXPORT=test/k6/reports/resultado-geral.html
k6 run -e MODE=all test/k6/main.js
```

Para o cenário bônus:

```cmd
set K6_WEB_DASHBOARD=true
set K6_WEB_DASHBOARD_EXPORT=test/k6/reports/resultado-bonus.html
k6 run -e MODE=bonus test/k6/main.js
```

Para gerar relatórios individuais, utilize `MODE=closed` ou `MODE=open` e altere o nome de exportação para `modelo-fechado.html` ou `modelo-aberto.html`, respectivamente. A exportação exige uma versão do K6 compatível com Web Dashboard e pode sobrescrever arquivos existentes. A violação de thresholds pode produzir código de saída diferente de zero mesmo com relatório gerado.

## 14. Conclusão

O projeto contempla os 13 conceitos obrigatórios descritos na seção 8. O Smoke Test e os modelos fechado, aberto e geral atenderam aos thresholds configurados. O cenário de carga progressiva evidenciou degradação de desempenho em dois endpoints de catálogo e respostas HTTP 5xx na consulta de pedidos. Os resultados e as limitações estão documentados neste README e no relatório complementar do bônus.

## 15. Referências

- Material didático da disciplina de Automação de Testes de Performance.
- Documentação oficial do Grafana K6: https://grafana.com/docs/k6/latest/
- API de eCommerce disponibilizada pelo professor: https://github.com/tiagotaq/ecommerce_performance_lab_api
