import { SolasPaySDK } from "../src/index";
import { Keypair } from "@stellar/stellar-sdk";

// Mock the entire @stellar/stellar-sdk library to allow mock-based testing of the SDK logic
jest.mock("@stellar/stellar-sdk", () => {
  const original = jest.requireActual("@stellar/stellar-sdk");
  
  // Custom mock server implementation
  const mockServer = jest.fn().mockImplementation(() => {
    return {
      getAccount: jest.fn().mockResolvedValue({ sequenceNumber: "100" }),
      simulateTransaction: jest.fn().mockResolvedValue({
        status: "SUCCESS",
        result: {
          retval: original.nativeToScVal({
            payment_id: "payment_1",
            merchant_id: "merchant_1",
            amount: 1000n,
            token: "CAS3J7GYROIPR5667ST6C3XYZ",
            refunded_amount: 0n,
            status: 0,
          }),
        },
        latestLedger: 1234,
      }),
      sendTransaction: jest.fn().mockResolvedValue({
        status: "PENDING",
        hash: "tx_hash_123",
      }),
      getTransaction: jest.fn().mockResolvedValue({
        status: "SUCCESS",
        hash: "tx_hash_123",
      }),
    };
  });

  return {
    ...original,
    rpc: {
      Server: mockServer,
      Api: {
        isSimulationSuccess: () => true,
        isSimulationError: () => false,
      },
      assembleTransaction: jest.fn().mockImplementation((tx, sim) => {
        return {
          sign: jest.fn(),
          toXDR: jest.fn().mockReturnValue("mock_xdr"),
          build: () => {
            return {
              sign: jest.fn(),
            };
          },
        };
      }),
    },
  };
});

describe("SolasPaySDK", () => {
  let sdk: SolasPaySDK;
  const validContractId = "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABSC4";

  beforeEach(() => {
    sdk = new SolasPaySDK({
      rpcUrl: "https://soroban-testnet.stellar.org",
      networkPassphrase: "Test SDF Network ; September 2015",
      contractId: validContractId,
    });
  });

  it("should query payment details and parse the native representation correctly", async () => {
    const randomAddress = Keypair.random().publicKey();
    const payment = await sdk.getPayment("payment_1", randomAddress);
    expect(payment.payment_id).toBe("payment_1");
    expect(payment.merchant_id).toBe("merchant_1");
    expect(payment.amount).toBe("1000");
    expect(payment.refunded_amount).toBe("0");
    expect(payment.status).toBe("Confirmed");
  });
});
