
import {
    CLOSED_VUS,
    OPEN_RATE,
    SLO_MS
} from './environment.js';

const mode = __ENV.MODE || 'all';

// Endpoints utilizados no modelo fechado
const endpoints = [
    'POST /auth/register',
    'POST /auth/login',
    'GET /auth/me',
    'GET /categories',
    'GET /products',
    'GET /products/:id',
    'GET /products/:id/stock',
    'GET /search/products',
    'GET /cart',
    'GET /orders'
];

// Thresholds gerais
const thresholds = {
    http_req_duration: [
        `avg<=${SLO_MS}`
    ],

    http_req_failed: [
        'rate<=0.01'
    ],

    checks: [
        'rate>=0.99'
    ],

    dropped_iterations: [
        'count==0'
    ]
};

// Seleciona os endpoints conforme o modo
const activeEndpoints =
    mode === 'open' || mode === 'bonus'
        ? [
            'GET /products',
            'GET /search/products',
            'GET /orders'
        ]
        : endpoints;

// Thresholds individuais por endpoint
for (const endpoint of activeEndpoints) {

    thresholds[
        `latencia_endpoint{endpoint:${endpoint}}`
    ] = [
        `avg<=${SLO_MS}`
    ];

    thresholds[
        `erros_endpoint{endpoint:${endpoint}}`
    ] = [
        'rate<=0.01'
    ];

    // Metricas auxiliares para investigacao
    thresholds[
        `erros_http_5xx{endpoint:${endpoint}}`
    ] = [
        'rate>=0'
    ];

    thresholds[
        `erros_http_4xx{endpoint:${endpoint}}`
    ] = [
        'rate>=0'
    ];

    thresholds[
        `erros_sem_resposta{endpoint:${endpoint}}`
    ] = [
        'rate>=0'
    ];
}

// Modelo fechado
const closedScenario = {

    executor: 'ramping-vus',

    exec: 'closedModel',

    startVUs: 0,

    stages: [

        // Ramp-up
        {
            duration: '30s',
            target: CLOSED_VUS
        },

        // Estabilizacao
        {
            duration: '1m',
            target: CLOSED_VUS
        },

        // Ramp-down
        {
            duration: '30s',
            target: 0
        }
    ],

    gracefulRampDown: '10s',

    gracefulStop: '10s'
};

// Modelo aberto
const openScenario = {

    executor: 'constant-arrival-rate',

    exec: 'openModel',

    rate: OPEN_RATE,

    timeUnit: '1s',

    duration: '1m',

    preAllocatedVUs: 20,

    maxVUs: 100,

    gracefulStop: '30s'
};

// Cenario para investigar problemas de performance
const bonusScenario = {

    executor: 'ramping-arrival-rate',

    exec: 'openModel',

    startRate: 5,

    timeUnit: '1s',

    stages: [

        { duration: '20s', target: 10 },

        { duration: '20s', target: 25 },

        { duration: '40s', target: 25 },

        { duration: '20s', target: 40 },

        { duration: '40s', target: 40 },

        { duration: '20s', target: 0 }
    ],

    preAllocatedVUs: 100,

    maxVUs: 300,

    gracefulStop: '30s'
};

// Seleciona o modo de execucao
let scenarios;

switch (mode) {

    case 'smoke':

        scenarios = {

            smoke_test: {

                executor: 'per-vu-iterations',

                exec: 'closedModel',

                vus: 1,

                iterations: 1,

                maxDuration: '1m'
            }
        };

        break;

    case 'closed':

        scenarios = {
            closed_model: closedScenario
        };

        break;

    case 'open':

        scenarios = {
            open_model: openScenario
        };

        break;

    case 'bonus':

        scenarios = {
            bonus_test: bonusScenario
        };

        break;

    case 'all':

        scenarios = {

            closed_model: closedScenario,

            open_model: {

                ...openScenario,

                startTime: '2m20s'
            }
        };

        break;

    default:

        throw new Error(
            `MODE invalido: ${mode}`
        );
}

// Exporta as configuracoes do teste
export const testOptions = {

    scenarios: scenarios,

    thresholds: thresholds,

    summaryTrendStats: [
        'avg',
        'min',
        'med',
        'max',
        'p(90)',
        'p(95)',
        'p(99)'
    ]
};
