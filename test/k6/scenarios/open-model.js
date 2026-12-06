
import { group } from 'k6';

import {
    getProducts,
    searchProducts
} from '../requests/catalog.js';

import {
    getOrders
} from '../requests/customer.js';

// Modelo aberto de carga
export function openModel(data) {

    group('Consultas com throughput definido', function () {

        getProducts();

        searchProducts();

        getOrders(data.adminToken);
    });
}
