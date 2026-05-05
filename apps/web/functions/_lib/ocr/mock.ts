import type { OcrProvider } from "./index";

export const mockOcrProvider: OcrProvider = async () => {
  return {
    latex: "\\int_0^1 x^2 dx = \\frac{1}{3}",
    provider: "mock",
    raw: { mock: true }
  };
};
