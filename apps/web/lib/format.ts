export function formatGhs(pesewas: number): string {
  return `GH₵ ${(pesewas / 100).toFixed(2)}`;
}
