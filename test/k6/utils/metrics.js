
import { Counter, Rate, Trend } from 'k6/metrics';
import { SLO_MS } from '../config/environment.js';

// Contabiliza os usuarios cadastrados com sucesso
export const registeredUsers =
    new Counter('usuarios_cadastrados');

// Registra o tempo de resposta de cada endpoint
export const endpointLatency =
    new Trend('latencia_endpoint', true);

// Registra a taxa de erros de cada endpoint
export const endpointErrors =
    new Rate('erros_endpoint');

// Registra a taxa de respostas acima do SLO
export const aboveSlo =
    new Rate('respostas_acima_slo');

// Funcao responsavel por registrar as metricas
export function recordMetrics(response, endpoint, success) {

    const tags = {
        endpoint: endpoint
    };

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
}
