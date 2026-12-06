
import http from 'k6/http';

import { check } from 'k6';

import {
    BASE_URL,
    ADMIN_EMAIL,
    ADMIN_PASSWORD
} from './config/environment.js';

import {
    testOptions
} from './config/options.js';

import {
    login
} from './requests/auth.js';

import {
    closedModel as runClosedModel
} from './scenarios/closed-model.js';

import {
    openModel as runOpenModel
} from './scenarios/open-model.js';

// Configuracoes dos testes
export const options = testOptions;

// Executado uma unica vez antes dos cenarios
export function setup() {

    const response = http.get(
        `${BASE_URL}/status`
    );

    const available = check(response, {

        'API disponivel':
            r => r.status === 200
    });

    if (!available) {

        throw new Error(
            'API indisponivel. Execute npm start.'
        );
    }

    // Autenticacao do administrador
    const adminToken = login(
        ADMIN_EMAIL,
        ADMIN_PASSWORD
    );

    if (!adminToken) {

        throw new Error(
            'Falha na autenticacao do administrador.'
        );
    }

    // Identificador unico da execucao
    const runId =
        `${Date.now()}-${Math.floor(Math.random() * 1000000000)}`;

    console.log(
        'Setup realizado com sucesso.'
    );

    // Dados disponibilizados aos cenarios
    return {

        adminToken: adminToken,

        runId: runId
    };
}

// Executa o modelo fechado
export function closedModel(data) {

    runClosedModel(data);
}

// Executa o modelo aberto
export function openModel(data) {

    runOpenModel(data);
}

// Funcao padrao
export default function (data) {

    runClosedModel(data);
}

// Executado apos finalizar os cenarios
export function teardown() {

    console.log(
        'Execucao dos testes de performance finalizada.'
    );
}
