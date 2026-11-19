// Provider-agnostic LLM interface. Swapping models/providers later (e.g. back to Claude) is a
// change to getProvider() below, not a rewrite of generate.ts or the prompt templates.

export interface LlmProvider {
    complete(systemPrompt: string, userPrompt: string): Promise<string>;
}

export async function getProvider(): Promise<LlmProvider> {
    const { AzureOpenAiProvider } = await import("./providers/azure-openai.js");
    return new AzureOpenAiProvider();
}
