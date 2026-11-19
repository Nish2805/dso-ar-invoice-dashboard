// Azure AI Foundry / Azure OpenAI provider — confirmed against the real resource:
// endpoint https://oai-diez-dev.openai.azure.com/, deployment "gpt-6.1-sol", using the
// Responses API (api-version 2025-04-01-preview), not the classic Chat Completions API.
// Verified against the installed `openai` SDK's own type definitions, not guessed.

import { AzureOpenAI } from "openai";
import type { LlmProvider } from "../client.js";

export class AzureOpenAiProvider implements LlmProvider {
    private client: AzureOpenAI;
    private deployment: string;

    constructor() {
        const apiKey = process.env.AZURE_OPENAI_API_KEY;
        const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
        const deployment = process.env.AZURE_OPENAI_DEPLOYMENT;
        const apiVersion = process.env.AZURE_OPENAI_API_VERSION;
        if (!apiKey || !endpoint || !deployment || !apiVersion) {
            throw new Error(
                "AZURE_OPENAI_API_KEY, AZURE_OPENAI_ENDPOINT, AZURE_OPENAI_DEPLOYMENT, and AZURE_OPENAI_API_VERSION must all be set in .env.",
            );
        }
        this.client = new AzureOpenAI({ apiKey, endpoint, deployment, apiVersion });
        this.deployment = deployment;
    }

    async complete(systemPrompt: string, userPrompt: string): Promise<string> {
        const response = await this.client.responses.create({
            model: this.deployment,
            instructions: systemPrompt,
            input: userPrompt,
        });
        if (!response.output_text) {
            throw new Error("Azure OpenAI response had no output_text.");
        }
        return response.output_text;
    }
}
