
export const BASE_URL =
    __ENV.BASE_URL || 'http://localhost:3000';

export const ADMIN_EMAIL =
    __ENV.ADMIN_EMAIL || 'admin@ecommerce.local';

export const ADMIN_PASSWORD =
    __ENV.ADMIN_PASSWORD || '123456';

export const CLOSED_VUS =
    Number(__ENV.CLOSED_VUS || 10);

export const OPEN_RATE =
    Number(__ENV.OPEN_RATE || 5);

export const SLO_MS =
    Number(__ENV.SLO_MS || 400);
