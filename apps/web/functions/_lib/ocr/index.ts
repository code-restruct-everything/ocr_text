import { cloudflareAiOcrProvider } from "./cloudflare-ai";
import { mathpixOcrProvider } from "./mathpix";
import { mockOcrProvider } from "./mock";
import { simpletexOcrProvider } from "./simpletex";
import { vpsOcrProvider } from "./vps";

export type Env = {
  OCR_PROVIDER?: string;
  VPS_OCR_URL?: string;
  VPS_OCR_API_KEY?: string;
  CLOUDFLARE_AI_MODEL?: string;
  SIMPLETEX_API_URL?: string;
  SIMPLETEX_UAT?: string;
  SIMPLETEX_APP_ID?: string;
  SIMPLETEX_APP_SECRET?: string;
  MATHPIX_APP_ID?: string;
  MATHPIX_APP_KEY?: string;
  AI?: {
    run: (model: string, input: Record<string, unknown>) => Promise<unknown>;
  };
};

export type OcrResult = {
  latex: string;
  provider: string;
  raw?: unknown;
};

export type OcrProvider = (input: {
  image: File;
  imageArrayBuffer: ArrayBuffer;
  mimeType: string;
  env: Env;
}) => Promise<OcrResult>;

type ProviderName = "vps" | "cloudflare-ai" | "simpletex" | "mathpix" | "mock";

const providerMap: Record<ProviderName, OcrProvider> = {
  vps: vpsOcrProvider,
  "cloudflare-ai": cloudflareAiOcrProvider,
  simpletex: simpletexOcrProvider,
  mathpix: mathpixOcrProvider,
  mock: mockOcrProvider
};

function hasValue(value: string | undefined): boolean {
  return Boolean(value && value.trim());
}

function resolveProviderName(env: Env): ProviderName {
  const explicit = env.OCR_PROVIDER?.trim() as ProviderName | undefined;
  if (explicit && explicit in providerMap) {
    return explicit;
  }

  if (hasValue(env.VPS_OCR_URL) && hasValue(env.VPS_OCR_API_KEY)) {
    return "vps";
  }

  if (env.AI) {
    return "cloudflare-ai";
  }

  return "mock";
}

function isProviderConfigured(name: ProviderName, env: Env): boolean {
  switch (name) {
    case "vps":
      return hasValue(env.VPS_OCR_URL) && hasValue(env.VPS_OCR_API_KEY);
    case "cloudflare-ai":
      return Boolean(env.AI);
    case "simpletex":
      return hasValue(env.SIMPLETEX_API_URL) && (hasValue(env.SIMPLETEX_UAT) || (hasValue(env.SIMPLETEX_APP_ID) && hasValue(env.SIMPLETEX_APP_SECRET)));
    case "mathpix":
      return hasValue(env.MATHPIX_APP_ID) && hasValue(env.MATHPIX_APP_KEY);
    case "mock":
      return true;
    default:
      return false;
  }
}

export async function runOcr(input: {
  image: File;
  imageArrayBuffer: ArrayBuffer;
  mimeType: string;
  env: Env;
}): Promise<OcrResult> {
  const selected = resolveProviderName(input.env);
  const provider = isProviderConfigured(selected, input.env) ? providerMap[selected] : providerMap.mock;
  return provider(input);
}
