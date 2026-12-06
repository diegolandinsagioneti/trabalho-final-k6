
import http from 'k6/http';

import {
    BASE_URL
} from '../config/environment.js';

import {
    requestParams,
    validateResponse
} from '../utils/http.js';

import {
    registeredUsers
} from '../utils/metrics.js';

// Cadastrar um novo usuario
export function register(user) {

    const endpoint = 'POST /auth/register';

    const response = http.post(
        `${BASE_URL}/auth/register`,
        JSON.stringify(user),
        requestParams(endpoint)
    );

    const body = validateResponse(
        response,
        endpoint,
        201,
        b => b.user
            && b.user.email === user.email
            && b.user.name === user.name
            && typeof b.user.id === 'number'
    );

    if (body) {
        registeredUsers.add(1);
    }

    return body;
}

// Realizar login e retornar o token
export function login(email, password) {

    const endpoint = 'POST /auth/login';

    const response = http.post(
        `${BASE_URL}/auth/login`,
        JSON.stringify({ email, password }),
        requestParams(endpoint)
    );

    const body = validateResponse(
        response,
        endpoint,
        200,
        b => typeof b.token === 'string'
            && b.token.length > 0
            && b.user
            && b.user.email === email
    );

    return body ? body.token : null;
}

// Consultar o usuario autenticado
export function getAuthenticatedUser(token, email) {

    const endpoint = 'GET /auth/me';

    const response = http.get(
        `${BASE_URL}/auth/me`,
        requestParams(endpoint, token)
    );

    return validateResponse(
        response,
        endpoint,
        200,
        b => b.user
            && b.user.email === email
    );
}
