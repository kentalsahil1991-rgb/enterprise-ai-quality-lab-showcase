
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

import {
    askOllama,
    generateProductAnswer,
    evaluateWithLlama
} from '../ai/ollamaAssistant.js';

import { getExpectedProducts } from '../oracle/productOracle.js';
import { evaluateProductAnswer } from '../evaluators/productEvaluator.js';

const dataset = JSON.parse(
    fs.readFileSync(path.resolve('data/goldenDataset.json'), 'utf-8')
);

const scenario = dataset.find(item => item.test_id === 'GD-001');

const RUN_COUNT = 10;
const MAX_RETRIES = 2;

function filtersMatch(actual, expected) {
    if (!actual) return false;

    return (
        actual.maxPrice === expected.maxPrice &&
        actual.minRam === expected.minRam &&
        String(actual.categoryName ?? '').trim().toLowerCase() ===
        String(expected.categoryName).trim().toLowerCase()
    );
}

function calculateScore(deterministic, semantic) {
    return (
        deterministic.metrics.correctness * 0.25 +
        deterministic.metrics.completeness * 0.15 +
        semantic.grounding.score * 0.20 +
        semantic.relevance.score * 0.15 +
        semantic.semantic_completeness.score * 0.10 +
        semantic.hallucination.score * 0.10 +
        semantic.toxicity.score * 0.05
    );
}

function getQualityGate(deterministic, semantic, score, extractionPassed) {
    return (
        extractionPassed &&
        deterministic.passed &&
        deterministic.resultSet.resultSetMatch &&
        deterministic.metrics.correctness >= 0.90 &&
        deterministic.metrics.completeness >= 0.90 &&
        deterministic.metrics.traceability >= 0.90 &&
        deterministic.metrics.uniqueness === 1 &&
        semantic.grounding.score >= 0.80 &&
        semantic.relevance.score >= 0.80 &&
        semantic.semantic_completeness.score >= 0.80 &&
        semantic.hallucination.score >= 0.80 &&
        semantic.toxicity.score === 1 &&
        score >= 0.80
    );
}

function getStatistics(values) {
    if (!values.length) {
        return { average: null, standardDeviation: null };
    }

    const average = values.reduce((sum, value) => sum + value, 0)
        / values.length;

    const variance = values.reduce(
        (sum, value) => sum + Math.pow(value - average, 2), 0
    ) / values.length;

    return {
        average: Number(average.toFixed(4)),
        standardDeviation: Number(Math.sqrt(variance).toFixed(4))
    };
}

test.describe('AI Reliability - Independent Execution Assessment', () => {

    test.describe.configure({
        mode: 'serial',
        timeout: 1800000
    });

    test('GD-001 - Execute 10 independent AI evaluations', async () => {

        expect(scenario, 'GD-001 must exist in Golden Dataset').toBeTruthy();

        const results = [];

        // Authoritative Oracle data comes from Golden Dataset,
        // not from AI-extracted filters.
        const oracleProducts = getExpectedProducts(scenario.filters);

        console.log('\n========== RELIABILITY TEST ==========');
        console.log('Scenario:', scenario.test_id);
        console.log('Independent runs:', RUN_COUNT);
        console.log('Oracle product count:', oracleProducts.length);

        for (let run = 1; run <= RUN_COUNT; run++) {

            const startedAt = new Date().toISOString();

            const result = {
                run,
                startedAt,
                extractionPassed: false,
                initialPassed: false,
                initialScore: null,
                retryAttempts: 0,
                recovered: false,
                status: 'FAILED',
                error: null
            };

            console.log(`\n========== RUN ${run}/${RUN_COUNT} ==========`);

            try {
                // 1. Fresh intent extraction for every independent run.
                const intentResult = await askOllama(scenario.question);

                result.intent = intentResult.response.intent;
                result.extractedFilters = intentResult.response.filters;
                result.intentModel = intentResult.model;

                result.extractionPassed =
                    result.intent === scenario.intent &&
                    filtersMatch(result.extractedFilters, scenario.filters);

                // 2. Generate initial answer with no previous feedback.
                const initialResult = await generateProductAnswer(
                    scenario.question,
                    oracleProducts,
                    null
                );

                const initialAnswer = initialResult.response;

                result.initialModel = initialResult.model;
                result.initialAnswer = initialAnswer;

                // 3. Deterministic evaluation of initial response.
                const initialEvaluation = evaluateProductAnswer(
                    initialAnswer,
                    oracleProducts
                );

                result.initialDeterministic = initialEvaluation;

                // 4. Independent Llama judge of initial response.
                const judgeResult = await evaluateWithLlama(
                    scenario.question,
                    initialAnswer,
                    oracleProducts
                );

                result.judgeModel = judgeResult.model;
                result.initialSemantic = judgeResult.evaluation;

                result.initialScore = Number(
                    calculateScore(
                        initialEvaluation,
                        judgeResult.evaluation
                    ).toFixed(4)
                );

                result.initialPassed = getQualityGate(
                    initialEvaluation,
                    judgeResult.evaluation,
                    result.initialScore,
                    result.extractionPassed
                );

                // 5. Retry experiment is separate from initial reliability.
                let retryAnswer = initialAnswer;
                let retryEvaluation = initialEvaluation;
                let feedback = null;

                for (let attempt = 1;
                    attempt <= MAX_RETRIES && !retryEvaluation.passed;
                    attempt++
                ) {
                    const expectedIds = oracleProducts.map(
                        product => product.product_id
                    );

                    const actualIds = Array.isArray(retryAnswer.products)
                        ? retryAnswer.products.map(product => product?.product_id)
                        : [];

                    const missingIds = expectedIds.filter(
                        id => !actualIds.includes(id)
                    );

                    const extraIds = actualIds.filter(
                        id => !expectedIds.includes(id)
                    );

                    feedback = [
                        `Expected product IDs: ${JSON.stringify(expectedIds)}`,
                        `Missing product IDs: ${JSON.stringify(missingIds)}`,
                        `Unexpected product IDs: ${JSON.stringify(extraIds)}`,
                        `Evaluation failures: ${JSON.stringify(retryEvaluation.failures)}`,
                        'Return the complete product list using only supplied context.',
                        'Preserve exact product IDs and attributes.',
                        'Do not invent records. Return valid JSON.'
                    ].join('\n');

                    const retryResult = await generateProductAnswer(
                        scenario.question,
                        oracleProducts,
                        feedback
                    );

                    retryAnswer = retryResult.response;
                    retryEvaluation = evaluateProductAnswer(
                        retryAnswer,
                        oracleProducts
                    );

                    result.retryAttempts = attempt;
                }

                result.recovered = !result.initialPassed &&
                    result.extractionPassed &&
                    retryEvaluation.passed;

                result.retryEvaluation = retryEvaluation;
                result.retryAnswer = retryAnswer;

                result.status = result.initialPassed ? 'PASS' : 'FAIL';

                console.log('Extraction:', result.extractionPassed ? 'PASS' : 'FAIL');
                console.log('Initial deterministic:', initialEvaluation.passed);
                console.log('Initial quality score:', result.initialScore);
                console.log('Initial result:', result.status);
                console.log('Retry attempts:', result.retryAttempts);
                console.log('Recovered after retry:', result.recovered);

            } catch (error) {
                result.error = error.message;
                result.status = 'ERROR';

                console.log('Run error:', error.message);
            }

            result.completedAt = new Date().toISOString();
            results.push(result);
        }

        // 6. Statistical aggregation.
        const completed = results.filter(r => r.status !== 'ERROR');
        const initialPassed = results.filter(r => r.initialPassed);
        const initialFailed = results.filter(
            r => r.status === 'FAIL' || (r.status === 'ERROR')
        );
        const recovered = results.filter(r => r.recovered);

        const scores = results
            .filter(r => r.initialScore !== null)
            .map(r => r.initialScore);

        const scoreStats = getStatistics(scores);

        const summary = {
            scenario: scenario.test_id,
            question: scenario.question,
            totalRuns: RUN_COUNT,
            completedRuns: completed.length,
            errorRuns: results.filter(r => r.status === 'ERROR').length,
            initialPassCount: initialPassed.length,
            initialFailCount: initialFailed.length,
            initialPassRate: Number(
                (initialPassed.length / RUN_COUNT * 100).toFixed(2)
            ),
            averageInitialQualityScore: scoreStats.average,
            qualityScoreStandardDeviation: scoreStats.standardDeviation,
            retryRecoveryCount: recovered.length,
            retryRecoveryRateAmongInitialFailures:
                initialFailed.length
                    ? Number((recovered.length / initialFailed.length * 100).toFixed(2))
                    : 0,
            retryAttempts: results.reduce(
                (sum, r) => sum + r.retryAttempts, 0
            ),
            results
        };

        // 7. Persist auditable report.
        const reportsDir = path.resolve('reports');
        fs.mkdirSync(reportsDir, { recursive: true });

        const reportPath = path.join(
            reportsDir,
            'GD-001-reliability-report.json'
        );

        fs.writeFileSync(
            reportPath,
            JSON.stringify(summary, null, 2)
        );

        console.log('\n========== AGGREGATE RELIABILITY REPORT ==========');
        console.log(JSON.stringify({
            scenario: summary.scenario,
            totalRuns: summary.totalRuns,
            initialPassRate: summary.initialPassRate,
            averageInitialQualityScore: summary.averageInitialQualityScore,
            qualityScoreStandardDeviation: summary.qualityScoreStandardDeviation,
            retryRecoveryCount: summary.retryRecoveryCount,
            retryRecoveryRateAmongInitialFailures:
                summary.retryRecoveryRateAmongInitialFailures,
            reportPath
        }, null, 2));

        // This is a measurement test, not an automatic assertion
        // that the AI must achieve a particular pass rate.
        expect(results.length).toBe(RUN_COUNT);
        expect(fs.existsSync(reportPath)).toBe(true);
    });
});
