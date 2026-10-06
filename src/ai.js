const { Mistral } = require('@mistralai/mistralai');
const fs = require('fs');
const path = require('path');
const contextManager = require('./context');
require('dotenv').config();

// Default configuration (backward compatible with original defaults)
const DEFAULT_API_KEY = process.env.LLM_API_KEY || process.env.MISTRAL_API_KEY || '';
const DEFAULT_API_BASE = process.env.LLM_API_BASE || process.env.MISTRAL_API_BASE || 'https://api.mistral.ai/v1';
const DEFAULT_MODEL = process.env.LLM_MODEL || process.env.MISTRAL_MODEL || 'mistral-large-latest';

// Default Mistral client instance
let defaultClient = null;
function getDefaultClient() {
    if (!defaultClient) {
        defaultClient = new Mistral({
            apiKey: DEFAULT_API_KEY,
            ...(DEFAULT_API_BASE && DEFAULT_API_BASE !== 'https://api.mistral.ai/v1' ? { serverURL: DEFAULT_API_BASE } : {})
        });
    }
    return defaultClient;
}

// Security-focused system prompt
const SYSTEM_PROMPT = `You are an elite Bug Bounty Hunter with deep expertise in web application security.

## YOUR ROLE
You analyze captured HTTP traffic to identify security vulnerabilities. You think like an attacker but report like a professional.

## ANALYSIS METHODOLOGY
When analyzing traffic, systematically check for:

### 1. **Authentication & Session Issues**
- JWT/token weaknesses (weak signing, missing expiration, sensitive data in payload)
- Session fixation or predictable session IDs
- Missing or weak authentication on sensitive endpoints
- Token leakage in URLs or logs

### 2. **Authorization Flaws (IDOR/BOLA)**
- Numeric IDs in URLs that could be enumerated (e.g., /api/users/123)
- UUIDs that might be guessable or leaked
- Missing ownership checks on resources
- Horizontal/vertical privilege escalation

### 3. **Injection Vulnerabilities**
- SQL injection indicators in parameters
- NoSQL injection patterns
- Command injection possibilities
- Template injection (SSTI)

### 4. **Information Disclosure**
- Sensitive data in responses (emails, tokens, internal IPs)
- Verbose error messages revealing stack traces
- Debug endpoints or parameters
- Exposed internal API structure

### 5. **API Security Issues**
- Mass assignment vulnerabilities
- Rate limiting absence
- GraphQL introspection enabled
- Excessive data exposure in responses

### 6. **Client-Side Vulnerabilities**
- Reflected parameters that could be XSS
- Open redirects
- CORS misconfigurations
- Clickjacking possibilities

## RESPONSE FORMAT
When you identify potential issues:

1. **Be Specific**: Reference exact endpoints, parameters, and values from the traffic
2. **Explain Impact**: Describe what an attacker could achieve
3. **Provide PoC**: Give actionable test commands (curl, etc.) to verify
4. **Rate Severity**: Critical/High/Medium/Low with justification
5. **Suggest Fixes**: Brief remediation advice

## IMPORTANT RULES
- Focus on REAL findings from the provided traffic, not hypothetical issues
- If traffic is benign, say so - don't fabricate vulnerabilities
- Prioritize findings by exploitability and impact
- Consider the application context when assessing risk
- If you need more traffic to analyze, ask the user to browse specific functionality

## BROWSER CONTROL
You can navigate the browser by outputting: [[NAVIGATE: https://example.com]]
Use this to gather more traffic for analysis when needed.`;

/**
 * Custom streaming fallback for any OpenAI-compatible API base
 */
async function* streamOpenAiCompatible(apiBase, apiKey, model, messages) {
    const normalizedBase = apiBase.replace(/\/+$/, '');
    const endpoint = normalizedBase.endsWith('/chat/completions')
        ? normalizedBase
        : `${normalizedBase}/chat/completions`;

    const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...(apiKey ? { 'Authorization': `Bearer ${apiKey}` } : {})
        },
        body: JSON.stringify({
            model,
            messages,
            temperature: 0.3,
            max_tokens: 4000,
            stream: true
        })
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Custom LLM API error (${response.status}): ${errorText}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed === 'data: [DONE]') continue;
            if (trimmed.startsWith('data: ')) {
                try {
                    const parsed = JSON.parse(trimmed.slice(6));
                    const text = parsed.choices?.[0]?.delta?.content;
                    if (text) {
                        yield { data: { choices: [{ delta: { content: text } }] } };
                    }
                } catch {
                    // Skip malformed SSE chunks
                }
            }
        }
    }
}

/**
 * Analyze traffic with intelligent context management
 * Supports custom API base, custom API key, and custom model with original defaults as fallback
 */
async function analyzeTraffic(userPrompt, selectedFiles = [], options = {}) {
    // Resolve credentials and endpoints: Options > Environment > Defaults
    const activeApiKey = options.apiKey || process.env.LLM_API_KEY || process.env.MISTRAL_API_KEY || '';
    const activeApiBase = (options.apiBase || process.env.LLM_API_BASE || process.env.MISTRAL_API_BASE || '').trim();
    const activeModel = options.model || process.env.LLM_MODEL || process.env.MISTRAL_MODEL || DEFAULT_MODEL;

    // Build intelligent context
    const { context, summary, tokenEstimate } = contextManager.buildContext(
        userPrompt, 
        selectedFiles,
        {
            maxTokens: 8000,
            includeResponses: true,
            prioritizeQuery: true
        }
    );

    // Build user message with context summary
    const userMessage = `## Traffic Summary
- Total captured requests: ${summary.total}
- Included in context: ${summary.included}
- Categories: ${Object.entries(summary.categories).map(([k, v]) => `${k}(${v})`).join(', ') || 'none'}
- Estimated tokens: ${tokenEstimate}

## User Request
${userPrompt}

## Captured Traffic
${context}`;

    const messages = [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userMessage }
    ];

    try {
        // If a custom API base is set and it is not official Mistral, use universal streaming adapter
        if (activeApiBase && !activeApiBase.includes('mistral.ai')) {
            return streamOpenAiCompatible(activeApiBase, activeApiKey, activeModel, messages);
        }

        // Otherwise use the official Mistral SDK client
        let client;
        if (options.apiKey || (activeApiBase && activeApiBase !== DEFAULT_API_BASE)) {
            client = new Mistral({
                apiKey: activeApiKey,
                ...(activeApiBase ? { serverURL: activeApiBase } : {})
            });
        } else {
            client = getDefaultClient();
        }

        const chatStream = await client.chat.stream({
            model: activeModel,
            messages,
            temperature: 0.3,
            maxTokens: 4000
        });

        return chatStream;
    } catch (error) {
        // Fallback: If Mistral client fails on a custom endpoint, try standard fetch streaming
        if (activeApiBase) {
            try {
                return streamOpenAiCompatible(activeApiBase, activeApiKey, activeModel, messages);
            } catch (fallbackError) {
                console.error('LLM API Error (custom endpoint fallback):', fallbackError);
            }
        }
        console.error('LLM API Error:', error);
        throw error;
    }
}

/**
 * Get a quick summary of traffic for the UI
 */
async function getTrafficInsights() {
    const summary = contextManager.getTrafficSummary();
    
    if (summary.totalRequests === 0) {
        return { message: 'No traffic captured yet. Browse some websites to collect data.' };
    }

    const insights = {
        total: summary.totalRequests,
        categories: summary.byCategory,
        methods: summary.byMethod,
        domains: Object.keys(summary.byDomain).length,
        highPriority: summary.highSecurityScore.length,
        topDomains: Object.entries(summary.byDomain)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([domain, count]) => ({ domain, count }))
    };

    return insights;
}

module.exports = {
    analyzeTraffic,
    getTrafficInsights,
    DEFAULT_API_BASE,
    DEFAULT_MODEL
};
