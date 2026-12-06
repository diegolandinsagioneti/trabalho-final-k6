
import http from 'k6/http';
import { SharedArray } from 'k6/data';
import exec from 'k6/execution';

import {
    BASE_URL
} from '../config/environment.js';

import {
    requestParams,
    validateResponse
} from '../utils/http.js';

// Leitura da massa de dados externa
const products = new SharedArray(
    'Massa de produtos',
    function () {
        return JSON.parse(
            open('../data/products.json')
        );
    }
);

// Consultar categorias
export function getCategories() {

    const endpoint = 'GET /categories';

    const response = http.get(
        `${BASE_URL}/categories`,
        requestParams(endpoint)
    );

    return validateResponse(
        response,
        endpoint,
        200,
        b => Array.isArray(b.items)
            && b.items.length > 0
    );
}

// Listar produtos
export function getProducts() {

    const endpoint = 'GET /products';

    const response = http.get(
        `${BASE_URL}/products?page=1&limit=10`,
        requestParams(endpoint)
    );

    return validateResponse(
        response,
        endpoint,
        200,
        b => Array.isArray(b.items)
            && b.items.length > 0
            && b.items.every(p =>
                typeof p.id === 'number'
                && typeof p.name === 'string'
                && typeof p.price === 'number'
            )
    );
}

// Consultar um produto pelo ID
export function getProductById(id) {

    const endpoint = 'GET /products/:id';

    const response = http.get(
        `${BASE_URL}/products/${id}`,
        requestParams(endpoint)
    );

    return validateResponse(
        response,
        endpoint,
        200,
        b => b.id === id
    );
}

// Consultar o estoque de um produto
export function getStock(id) {

    const endpoint = 'GET /products/:id/stock';

    const response = http.get(
        `${BASE_URL}/products/${id}/stock`,
        requestParams(endpoint)
    );

    return validateResponse(
        response,
        endpoint,
        200,
        b => b.productId === id
            && typeof b.stock === 'number'
            && b.stock >= 0
    );
}

// Pesquisar produtos utilizando o SharedArray
export function searchProducts() {

    const index =
        exec.scenario.iterationInTest % products.length;

    const data = products[index];

    const endpoint = 'GET /search/products';

    const url =
        `${BASE_URL}/search/products` +
        `?q=${encodeURIComponent(data.term)}` +
        `&minPrice=${data.minPrice}` +
        `&maxPrice=${data.maxPrice}` +
        '&page=1&limit=10';

    const response = http.get(
        url,
        requestParams(endpoint)
    );

    return validateResponse(
        response,
        endpoint,
        200,
        b => Array.isArray(b.items)
            && b.items.length > 0
            && b.items.every(p =>
                `${p.name} ${p.description || ''}`
                    .toLowerCase()
                    .includes(data.term.toLowerCase())
                && p.price >= data.minPrice
                && p.price <= data.maxPrice
            )
    );
}
