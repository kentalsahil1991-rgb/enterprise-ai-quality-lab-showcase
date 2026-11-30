import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { askOllama } from '../ai/ollamaAssistant.js';

const goldenDatasetPath = path.resolve('data/goldenDataset.json');

const goldenDataset = JSON.parse(
    fs.readFileSync(goldenDatasetPath, 'utf-8')
);

test('Mistral should extract correct intent and filters from Golden Dataset', async () => {
    const scenario = goldenDataset[0];

    const result = await askOllama(scenario.question);

    console.log('Model:', result.model);
    console.log('AI structured response:', result.response);

    // 1. Validate intent
    expect(result.response.intent)
        .toBe(scenario.intent);

    // 2. Validate maximum price
    expect(result.response.filters.maxPrice)
        .toBe(scenario.filters.maxPrice);

    // 3. Validate minimum RAM
    expect(result.response.filters.minRam)
        .toBe(scenario.filters.minRam);

    // 4. Validate category after normalization
    expect(
        result.response.filters.categoryName
            .trim()
            .toLowerCase()
    ).toBe(
        scenario.filters.categoryName
            .trim()
            .toLowerCase()
    );
});