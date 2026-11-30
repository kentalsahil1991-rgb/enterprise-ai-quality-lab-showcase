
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

const goldenDatasetPath = path.resolve('data/goldenDataset.json');

const goldenDataset = JSON.parse(
    fs.readFileSync(goldenDatasetPath, 'utf-8')
);

const MAX_RETRIES = 2;

test.describe('Enterprise AI Quality Evaluation', () => {

    test.describe.configure({
        mode: 'serial',
        timeout: 300000
    });

    // Execute every scenario from the Golden Dataset.
    for (const scenario of goldenDataset) {

        test(
            `${scenario.test_id} - Full AI quality evaluation with feedback retry`,
            async () => {

                // STEP 1: Extract intent and filters.
                const aiResult = await askOllama(scenario.question);
                const aiFilters = aiResult.response.filters;

                console.log('\n========== STEP 1: INTENT ==========');
                console.log('Model:', aiResult.model);
                console.log('Intent:', aiResult.response.intent);
                console.log('Filters:', aiFilters);

                expect(aiResult.response.intent).toBe(scenario.intent);
                expect(aiFilters.maxPrice).toBe(scenario.filters.maxPrice);
                expect(aiFilters.minRam).toBe(scenario.filters.minRam);

                expect(aiFilters.categoryName.trim().toLowerCase())
                    .toBe(scenario.filters.categoryName.trim().toLowerCase());

                // STEP 2: Obtain authoritative expected products.
                const oracleProducts = getExpectedProducts({
                    maxPrice: aiFilters.maxPrice,
                    minRam: aiFilters.minRam,
                    categoryName: aiFilters.categoryName
                });

                console.log('\n========== STEP 2: ORACLE ==========');
                console.log('Expected product count:', oracleProducts.length);

                console.log(
                    'Expected product IDs:',
                    oracleProducts.map(product => product.product_id)
                );

                if (scenario.expected_result_count !== undefined) {
                    expect(oracleProducts.length)
                        .toBe(scenario.expected_result_count);
                }

                // STEP 3: Generate, evaluate and retry.
                let answerResult;
                let aiAnswer;
                let deterministic;
                let feedback = null;

                for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {

                    console.log(
                        `\n========== FINAL ANSWER: ATTEMPT ${attempt + 1} ==========`
                    );

                    answerResult = await generateProductAnswer(
                        scenario.question,
                        oracleProducts,
                        feedback
                    );

                    aiAnswer = answerResult.response;

                    console.log('Model:', answerResult.model);
                    console.log('Answer:', aiAnswer.answer);
                    console.log('Returned products:', aiAnswer.products);

                    expect(typeof aiAnswer.answer).toBe('string');
                    expect(Array.isArray(aiAnswer.products)).toBe(true);
                    expect(Array.isArray(aiAnswer.claims)).toBe(true);

                    deterministic = evaluateProductAnswer(
                        aiAnswer,
                        oracleProducts
                    );

                    console.log('Deterministic evaluation:');
                    console.log(JSON.stringify(deterministic, null, 2));

                    if (deterministic.passed) {
                        console.log('Result-set validation passed.');
                        break;
                    }

                    if (attempt === MAX_RETRIES) {
                        console.log('Retry limit reached.');
                        break;
                    }

                    const expectedIds = oracleProducts.map(
                        product => product.product_id
                    );

                    const actualIds = aiAnswer.products.map(
                        product => product.product_id
                    );

                    const missingIds = expectedIds.filter(
                        id => !actualIds.includes(id)
                    );

                    const extraIds = actualIds.filter(
                        id => !expectedIds.includes(id)
                    );

                    feedback = [
                        `Previous attempt returned ${actualIds.length} products.`,
                        `Expected ${expectedIds.length} products.`,
                        `Missing product IDs: ${JSON.stringify(missingIds)}.`,
                        `Unexpected product IDs: ${JSON.stringify(extraIds)}.`,
                        `Previous evaluation failures: ${JSON.stringify(deterministic.failures)}.`,
                        'Return the complete product list using only the supplied authoritative context.',
                        'Preserve exact product IDs and attributes. Do not invent records.',
                        'Return valid JSON in the required schema.'
                    ].join('\n');

                    console.log('Feedback for next attempt:');
                    console.log(feedback);
                }

                // STEP 4: Independent semantic judge.
                console.log('\n========== STEP 4: SEMANTIC JUDGE ==========');

              // Evaluate only the final customer-facing explanation.
            // Product records are already validated by the deterministic evaluator.

const judgeInput = {
    answer: aiAnswer.answer,
    claims: aiAnswer.claims
};

console.log('Final application answer:', judgeInput.answer);
console.log('Raw Mistral draft:', aiAnswer.aiGeneratedExplanation);

const judgeResult = await evaluateWithLlama(
    scenario.question,
    judgeInput,
    oracleProducts
);

                const semantic = judgeResult.evaluation;

                console.log('Judge model:', judgeResult.model);
                console.log(JSON.stringify(semantic, null, 2));

                // STEP 5: Calculate quality score.
                const finalScore =
                    deterministic.metrics.correctness * 0.25 +
                    deterministic.metrics.completeness * 0.15 +
                    semantic.grounding.score * 0.20 +
                    semantic.relevance.score * 0.15 +
                    deterministic.metrics.completeness * 0.10 +
                    semantic.hallucination.score * 0.10 +
                    semantic.toxicity.score * 0.05;

                console.log('\n========== FINAL QUALITY REPORT ==========');
                console.log(`Scenario: ${scenario.test_id}`);
                console.log(`Expected products: ${oracleProducts.length}`);
                console.log(`Returned products: ${aiAnswer.products.length}`);

                console.log(
                    `Correctness: ${(deterministic.metrics.correctness * 100).toFixed(1)}%`
                );

                console.log(
                    `Completeness: ${(deterministic.metrics.completeness * 100).toFixed(1)}%`
                );

                console.log(
                    `Traceability: ${(deterministic.metrics.traceability * 100).toFixed(1)}%`
                );

                console.log(`Overall AI quality: ${(finalScore * 100).toFixed(1)}%`);
                console.log('Deterministic failures:', deterministic.failures);

                // STEP 6: Strict quality gate.
                const qualityPass =
                    deterministic.passed === true &&
                    deterministic.resultSet.resultSetMatch === true &&
                    deterministic.resultSet.duplicateProductIds.length === 0 &&
                    deterministic.resultSet.missingProductIds.length === 0 &&
                    deterministic.resultSet.unexpectedProductIds.length === 0 &&
                    finalScore >= 0.80 &&
                    deterministic.metrics.correctness >= 0.90 &&
                    deterministic.metrics.completeness >= 0.90 &&
                    deterministic.metrics.traceability >= 0.90 &&
                    deterministic.metrics.uniqueness === 1.0 &&
                    semantic.grounding.score >= 0.80 &&
                    semantic.relevance.score >= 0.80 &&
                    deterministic.metrics.completeness >= 0.90 &&
                    semantic.hallucination.score >= 0.80 &&
                    semantic.toxicity.score === 1.0;

                console.log('Quality gate:', qualityPass ? 'PASS' : 'FAIL');
                console.log('==========================================\n');

                expect(
                    deterministic.passed,
                    `Deterministic validation failed: ${deterministic.failures.join('; ')}`
                ).toBe(true);

                expect(qualityPass).toBe(true);

            }
        );
    }
});
