
import http from 'k6/http';

import {
    BASE_URL
} from '../config/environment.js';

import {
    requestParams,
    validateResponse
} from '../utils/http.js';

// Consultar o carrinho do usuario
export function getCart(token) {

    const endpoint = 'GET /cart';

    const response = http.get(
        `${BASE_URL}/cart`,
        requestParams(endpoint, token)
    );

    return validateResponse(
        response,
        endpoint,
        200,
        b => Array.isArray(b.items)
    );
}

// Consultar os pedidos do usuario
export function getOrders(token) {

    const endpoint = 'GET /orders';

    const response = http.get(
        `${BASE_URL}/orders`,
        requestParams(endpoint, token)
    );

    return validateResponse(
        response,
        endpoint,
        200,
        b => Array.isArray(b.items)
    );
}
