import "server-only";

/**
 * 결제 연동 자리. 지금은 항상 승인하는 테스트 결제다.
 * 실제 결제사(예: 토스페이먼츠)를 붙일 때 이 인터페이스만 구현하면 된다.
 */
export type PaymentResult = { ok: true; provider: string; ref: string } | { ok: false; reason: string };

export interface PaymentProvider {
  charge(input: { amount: number; method: string; orderName: string }): Promise<PaymentResult>;
  refund(ref: string, amount: number): Promise<PaymentResult>;
}

export const paymentProvider: PaymentProvider = {
  async charge() {
    return { ok: true, provider: "test", ref: `test_${crypto.randomUUID().slice(0, 12)}` };
  },
  async refund(ref) {
    return { ok: true, provider: "test", ref };
  },
};
