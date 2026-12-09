
import { Counter, Rate, Trend } from 'k6/metrics';
import { SLO_MS } from '../config/environment.js';

// Contabiliza os usuarios cadastrados com sucesso
export const registeredUsers =
    new Counter('usuarios_cadastrados');

// Registra o tempo de resposta de cada endpoint
export const endpointLatency =
    new Trend('latencia_endpoint', true);

// Registra a taxa de falhas de cada endpoint
export const endpointErrors =
    new Rate('erros_endpoint');

// Registra a taxa de respostas acima do SLO
export const aboveSlo =
    new Rate('respostas_acima_slo');

// Registra a taxa de erros HTTP 5xx
export const serverErrors =
    new Rate('erros_http_5xx');

// Registra a taxa de erros HTTP 4xx
export const clientErrors =
    new Rate('erros_http_4xx');

// Registra a taxa de requisicoes sem resposta HTTP
export const noResponseErrors =
    new Rate('erros_sem_resposta');

// Funcao responsavel por registrar as metricas
export function recordMetrics(response, endpoint, success) {

    const tags = {
        endpoint: endpoint
    };

    const status = response.status;

    endpointLatency.add(
        response.timings.duration,
        tags
    );

    endpointErrors.add(
        !success,
        tags
    );

    aboveSlo.add(
        response.timings.duration > SLO_MS,
        tags
    );

    serverErrors.add(
        status >= 500 && status <= 599,
        tags
    );

    clientErrors.add(
        status >= 400 && status <= 499,
        tags
    );

    noResponseErrors.add(
        status === 0,
        tags
    );
}
