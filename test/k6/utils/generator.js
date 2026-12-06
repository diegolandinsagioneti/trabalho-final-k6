import exec from 'k6/execution';

export function generateUser(runId) {

    const uniqueId =
        `${runId}-${exec.scenario.name}-${exec.vu.idInTest}-${exec.scenario.iterationInTest}`;

    return {
        name: `Cliente K6 ${uniqueId}`,
        email: `cliente-${uniqueId}@teste.com`,
        password: 'TesteK6@123'
    };
}
