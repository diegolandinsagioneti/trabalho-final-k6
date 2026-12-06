
import { check } from 'k6';
import { recordMetrics } from './metrics.js';

// Configura os parametros das requisicoes
export function requestParams(endpoint, token) {

    const headers = {
        'Content-Type': 'application/json'
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    return {
        headers: headers,
        tags: {
            name: endpoint,
            endpoint: endpoint
        },
        timeout: '15s'
    };
}

// Converte a resposta para JSON com seguranca
export function safeJson(response) {

    try {
        return response.json();
    } catch (error) {
        return null;
    }
}

// Valida o status HTTP e o conteudo da resposta
export function validateResponse(
    response,
    endpoint,
    expectedStatus,
    validateBody
) {

    const body = safeJson(response);

    const success = check(response, {

        [`${endpoint}: status ${expectedStatus}`]:
            r => r.status === expectedStatus,

        [`${endpoint}: corpo valido`]:
            r => {
                try {
                    return body !== null && Boolean(validateBody(body));
                } catch (error) {
                    return false;
                }
            }
    });

    recordMetrics(response, endpoint, success);

    return success ? body : null;
}
