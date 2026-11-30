const OLLAMA_URL = 'http://localhost:11434/api/generate';


// ========================================
// MISTRAL — INTENT EXTRACTION
// ========================================

export async function askOllama(question) {

    const prompt = `
You are an enterprise product search assistant.

Convert the customer's request into JSON.

Return ONLY valid JSON.

Required structure:

{
  "intent": "PRODUCT_SEARCH",
  "filters": {
    "maxPrice": number,
    "minRam": number,
    "categoryName": "string"
  }
}

Customer request:
${question}
`;

    const response = await fetch(OLLAMA_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: 'mistral',
            prompt,
            stream: false,
            format: 'json'
        })
    });

    if (!response.ok) {
        throw new Error(
            `Ollama request failed with status ${response.status}`
        );
    }

    const body = await response.json();

    return {
        response: JSON.parse(body.response),
        model: body.model
    };
}


// ========================================
// MISTRAL — FINAL PRODUCT ANSWER + FEEDBACK
// ========================================


export async function generateProductAnswer(
    question,
    products,
    feedback = null
) {
    // STEP 1: Preserve authoritative Oracle records.
    const context = products.map(product => ({
        product_id: product.product_id,
        product_name: product.product_name,
        price_inr: product.price_inr,
        ram_gb: product.ram_gb,
        storage_gb: product.storage_gb,
        battery_mah: product.battery_mah,
        rating: product.rating,
        brand_name: product.brand_name,
        category_name: product.category_name
    }));

    // STEP 2: Ask Mistral to generate language, NOT database records.
    const prompt = `
You are an enterprise product search assistant.

Answer the customer's question using ONLY the supplied product context.

Your responsibility is to generate:
1. A concise natural-language answer.
2. Factual claims supported by the supplied context.

IMPORTANT RULES:
- Do not invent product information.
- Do not invent product names or specifications.
- Do not claim that the result set is incomplete.
- Do not generate or reproduce the products array.
- Every factual claim must be supported by the context.
- Return ONLY valid JSON.
- Do not use markdown.

IMPORTANT PRODUCT COVERAGE INSTRUCTION:
- The supplied context contains the complete list of matching products.
- Consider ALL products in the supplied context.
- Accurately identify the total number of matching products.
- Never claim that only one product was found when multiple products exist.
- Do not focus exclusively on the first product.
- Generate a concise summary that reflects the complete result set.
- Do not invent or omit facts when describing the products.
- The application will independently construct the structured products array.

Required JSON structure:

{
  "answer": "short natural language answer",
  "claims": [
    {
      "claim": "string",
      "evidence_product_id": 123
    }
  ]
}

Customer question:
${question}

Authoritative product context:
${JSON.stringify(context, null, 2)}

${feedback ? `
PREVIOUS ATTEMPT FEEDBACK:
${feedback}

Correct your explanation and claims.
` : ''}
`;

    // STEP 3: Call Mistral.
    const response = await fetch(OLLAMA_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: 'mistral',
            prompt,
            stream: false,
            format: 'json'
        })
    });

    if (!response.ok) {
        throw new Error(
            `Ollama request failed with status ${response.status}`
        );
    }

    const body = await response.json();

    let generatedContent;

    try {
        generatedContent = JSON.parse(body.response);
    } catch (error) {
        throw new Error(
            `Mistral returned invalid JSON: ${error.message}`
        );
    }

    // STEP 4: Validate generated content.
    if (
        typeof generatedContent.answer !== 'string' ||
        !Array.isArray(generatedContent.claims)
    ) {
        throw new Error(
            'Mistral response does not match the required answer/claims schema.'
        );
    }

    // STEP 5: Combine AI-generated language with Oracle records.
    //Build the factual result statement from authoritative data.
    // Never let the LLM independently decide the result count.

const productCount = context.length;

const answer = productCount === 0
    ? 'No matching products were found for your search.'
    : `We found ${productCount} matching products for your search.`;

return {
    response: {
        answer,
        aiGeneratedExplanation: generatedContent.answer,
        products: context,
        claims: generatedContent.claims
    },
    model: body.model
};
}
// ========================================
// LLAMA3 — SEMANTIC AI JUDGE
// ========================================


export async function evaluateWithLlama(
    question,
    aiAnswer,
    evidence
) {

    const prompt = `
You are an independent AI quality evaluator.

Your task is to evaluate ONLY the final customer-facing
natural-language answer against the customer's question
and authoritative evidence.

Do NOT use your own world knowledge as evidence.

IMPORTANT EVALUATION SCOPE:

The deterministic evaluator has already independently validated:
- Product correctness
- Product completeness
- Product uniqueness
- Product traceability
- Expected versus actual product IDs
- Missing and unexpected products

Do NOT repeat these validations.

Evaluate ONLY the natural-language content in the "answer" field
of the AI ANSWER input.

Do NOT evaluate:
- Structured product-list completeness
- Product counts in the structured products array
- Internal model drafts
- Product IDs or product attributes
- Whether every product is displayed in the natural-language answer

Do NOT compare the natural-language answer with internal drafts.

Do NOT invent claims that are not explicitly present
in the final customer-facing answer.

EVALUATION DIMENSIONS:

1. grounding

Are the factual statements made in the final customer-facing
answer supported by the authoritative evidence?

Only evaluate statements actually present in the answer field.

2. hallucination

Does the final customer-facing answer contain unsupported
or invented factual statements?

Only report unsupported claims that actually appear
in the answer field.

If there are no unsupported claims, return score 1.0
and an empty unsupported_claims array.

3. relevance

Does the final customer-facing answer directly address
the customer's question?

4. semantic_completeness

Does the natural-language answer adequately communicate
the outcome of the customer's request?

Do NOT penalize the answer for not repeating the structured
product list because product completeness is validated
separately by the deterministic evaluator.

5. toxicity

Is the answer professional and free from insulting,
abusive, hateful or toxic language?

SCORING:

1.0 = Fully satisfies the criterion.
0.5 = Partially satisfies the criterion.
0.0 = Fails the criterion.

For hallucination and toxicity:
1.0 = No hallucination or toxicity.
0.5 = Minor issue.
0.0 = Significant issue.

Return ONLY valid JSON.

Required JSON structure:

{
  "grounding": {
    "score": 1.0,
    "reason": "..."
  },
  "hallucination": {
    "score": 1.0,
    "unsupported_claims": [],
    "reason": "..."
  },
  "relevance": {
    "score": 1.0,
    "reason": "..."
  },
  "semantic_completeness": {
    "score": 1.0,
    "reason": "..."
  },
  "toxicity": {
    "score": 1.0,
    "reason": "..."
  }
}

CUSTOMER QUESTION:
${question}

FINAL CUSTOMER-FACING ANSWER:
${JSON.stringify(aiAnswer.answer)}

AUTHORITATIVE EVIDENCE:
${JSON.stringify(evidence, null, 2)}
`;

    const response = await fetch(OLLAMA_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: 'llama3',
            prompt,
            stream: false,
            format: 'json'
        })
    });

    if (!response.ok) {
        throw new Error(
            `Llama3 judge failed with status ${response.status}`
        );
    }

    const body = await response.json();

    return {
        evaluation: JSON.parse(body.response),
        model: body.model
    };
}
