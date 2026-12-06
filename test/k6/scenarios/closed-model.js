
import { sleep, group } from 'k6';

import {
    generateUser
} from '../utils/generator.js';

import {
    register,
    login,
    getAuthenticatedUser
} from '../requests/auth.js';

import {
    getCategories,
    getProducts,
    getProductById,
    getStock,
    searchProducts
} from '../requests/catalog.js';

import {
    getCart,
    getOrders
} from '../requests/customer.js';

// Modelo fechado de carga
export function closedModel(data) {

    const user = generateUser(data.runId);

    let token = null;

    group('Cadastro e autenticacao', function () {

        const registered = register(user);

        if (registered) {
            token = login(
                user.email,
                user.password
            );
        }

        if (token) {
            getAuthenticatedUser(token, user.email);
        }
    });

    if (!token) {
        sleep(1);
        return;
    }

    // Think Time
    sleep(1);

    group('Navegacao no catalogo', function () {

        getCategories();

        const products = getProducts();

        if (products && products.items.length > 0) {

            const id = products.items[0].id;

            getProductById(id);
            getStock(id);
        }

        // Think Time entre 1 e 3 segundos
        sleep(1 + Math.random() * 2);

        searchProducts();
    });

    group('Area do cliente', function () {

        getCart(token);
        getOrders(token);
    });

    // Think Time antes da proxima iteracao
    sleep(1 + Math.random() * 2);
}
