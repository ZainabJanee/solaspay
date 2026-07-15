import {
  Account,
  Address,
  Contract,
  Keypair,
  rpc,
  TransactionBuilder,
  xdr,
  scValToNative,
  nativeToScVal,
} from "@stellar/stellar-sdk";

export interface SDKConfig {
  rpcUrl: string;
  networkPassphrase: string;
  contractId: string;
}

export interface PaymentInfo {
  payment_id: string;
  merchant_id: string;
  amount: string;
  token: string;
  refunded_amount: string;
  status: 'Confirmed' | 'Refunded';
}

export interface RefundInfo {
  id: string;
  payment_id: string;
  amount: string;
  reason: string;
  requester: string;
  status: 'Pending' | 'Completed' | 'Rejected' | 'Cancelled';
}

export class SolasPaySDK {
  private rpcServer: rpc.Server;
  private networkPassphrase: string;
  private contract: Contract;

  constructor(config: SDKConfig) {
    this.rpcServer = new rpc.Server(config.rpcUrl);
    this.networkPassphrase = config.networkPassphrase;
    this.contract = new Contract(config.contractId);
  }

  /**
   * Helper to fetch account sequence and build standard Soroban tx
   */
  private async buildAndSubmit(
    signerSecret: string,
    functionName: string,
    args: xdr.ScVal[]
  ): Promise<string> {
    const keypair = Keypair.fromSecret(signerSecret);
    const sourceAddress = keypair.publicKey();

    const accountResponse = await this.rpcServer.getAccount(sourceAddress);
    const account = new Account(sourceAddress, accountResponse.sequenceNumber());

    const operation = this.contract.call(functionName, ...args);
    const tx = new TransactionBuilder(account, {
      fee: "1000",
      networkPassphrase: this.networkPassphrase,
    })
      .addOperation(operation)
      .setTimeout(30)
      .build();

    const simResponse = await this.rpcServer.simulateTransaction(tx);
    if (rpc.Api.isSimulationSuccess(simResponse)) {
      const assembledTx = rpc.assembleTransaction(tx, simResponse) as any;
      assembledTx.sign(keypair);
      
      const sendResponse = await this.rpcServer.sendTransaction(assembledTx);
      if (sendResponse.status === "ERROR") {
        throw new Error(`Transaction send failed: ${JSON.stringify(sendResponse)}`);
      }

      let status: any = sendResponse.status;
      let txHash = sendResponse.hash;
      let getResponse;

      for (let i = 0; i < 15; i++) {
        getResponse = await this.rpcServer.getTransaction(txHash);
        status = getResponse.status as any;
        if (status === "SUCCESS" || status === "FAILED") {
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }

      if (status !== "SUCCESS") {
        throw new Error(`Transaction execution failed or timed out: ${status}`);
      }

      return txHash;
    } else {
      throw new Error(`Simulation failed: ${simResponse.error}`);
    }
  }

  /**
   * Initialize the SolasPay contract
   */
  public async initialize(adminAddress: string, operatorAddress: string, adminSecret: string): Promise<string> {
    return this.buildAndSubmit(adminSecret, "initialize", [
      Address.fromString(adminAddress).toScVal(),
      Address.fromString(operatorAddress).toScVal(),
    ]);
  }

  /**
   * Onboard and register a merchant
   */
  public async registerMerchant(merchantId: string, merchantAddress: string, operatorSecret: string): Promise<string> {
    return this.buildAndSubmit(operatorSecret, "register_merchant", [
      nativeToScVal(merchantId),
      Address.fromString(merchantAddress).toScVal(),
    ]);
  }

  /**
   * Create a payment charge (transfers tokens from customer)
   */
  public async createPayment(
    customerAddress: string,
    paymentId: string,
    merchantId: string,
    amount: bigint,
    tokenAddress: string,
    customerSecret: string
  ): Promise<string> {
    return this.buildAndSubmit(customerSecret, "create_payment", [
      Address.fromString(customerAddress).toScVal(),
      nativeToScVal(paymentId),
      nativeToScVal(merchantId),
      nativeToScVal(amount),
      Address.fromString(tokenAddress).toScVal(),
    ]);
  }

  /**
   * Register a payment (used by the gateway to confirm on-chain payment metadata)
   */
  public async registerPayment(
    paymentId: string,
    merchantId: string,
    amount: bigint,
    tokenAddress: string,
    operatorSecret: string
  ): Promise<string> {
    return this.buildAndSubmit(operatorSecret, "register_payment", [
      nativeToScVal(paymentId),
      nativeToScVal(merchantId),
      nativeToScVal(amount),
      Address.fromString(tokenAddress).toScVal(),
    ]);
  }

  /**
   * Request a refund (partial or full)
   */
  public async createRefund(
    paymentId: string,
    refundAmount: bigint,
    reason: string,
    requesterAddress: string,
    requesterSecret: string
  ): Promise<string> {
    return this.buildAndSubmit(requesterSecret, "create_refund", [
      nativeToScVal(paymentId),
      nativeToScVal(refundAmount),
      nativeToScVal(reason),
      Address.fromString(requesterAddress).toScVal(),
    ]);
  }

  /**
   * Process a refund and execute the on-chain payout
   */
  public async processRefund(refundId: string, operatorAddress: string, operatorSecret: string): Promise<string> {
    return this.buildAndSubmit(operatorSecret, "process_refund", [
      Address.fromString(operatorAddress).toScVal(),
      nativeToScVal(refundId),
    ]);
  }

  /**
   * Reject a refund request
   */
  public async rejectRefund(refundId: string, operatorAddress: string, operatorSecret: string): Promise<string> {
    return this.buildAndSubmit(operatorSecret, "reject_refund", [
      Address.fromString(operatorAddress).toScVal(),
      nativeToScVal(refundId),
    ]);
  }

  /**
   * Cancel a pending refund request
   */
  public async cancelRefund(refundId: string, requesterAddress: string, requesterSecret: string): Promise<string> {
    return this.buildAndSubmit(requesterSecret, "cancel_refund", [
      Address.fromString(requesterAddress).toScVal(),
      nativeToScVal(refundId),
    ]);
  }

  /**
   * Query payment metadata from the contract state
   */
  public async getPayment(paymentId: string, clientAddress: string): Promise<PaymentInfo> {
    const tx = new TransactionBuilder(new Account(clientAddress, "0"), {
      fee: "100",
      networkPassphrase: this.networkPassphrase,
    })
      .addOperation(this.contract.call("get_payment", nativeToScVal(paymentId)))
      .setTimeout(30)
      .build();

    const simResponse = await this.rpcServer.simulateTransaction(tx);
    if (rpc.Api.isSimulationSuccess(simResponse) && simResponse.result) {
      const native = scValToNative(simResponse.result.retval);
      return {
        payment_id: native.payment_id,
        merchant_id: native.merchant_id,
        amount: native.amount.toString(),
        token: native.token,
        refunded_amount: native.refunded_amount.toString(),
        status: Number(native.status) === 0 ? 'Confirmed' : 'Refunded',
      };
    }
    throw new Error("Failed to query payment information");
  }

  /**
   * Query refund metadata from the contract state
   */
  public async getRefund(refundId: string, clientAddress: string): Promise<RefundInfo> {
    const tx = new TransactionBuilder(new Account(clientAddress, "0"), {
      fee: "100",
      networkPassphrase: this.networkPassphrase,
    })
      .addOperation(this.contract.call("get_refund", nativeToScVal(refundId)))
      .setTimeout(30)
      .build();

    const simResponse = await this.rpcServer.simulateTransaction(tx);
    if (rpc.Api.isSimulationSuccess(simResponse) && simResponse.result) {
      const native = scValToNative(simResponse.result.retval);
      const statuses = ['Pending', 'Completed', 'Rejected', 'Cancelled'] as const;
      return {
        id: native.id,
        payment_id: native.payment_id,
        amount: native.amount.toString(),
        reason: native.reason,
        requester: native.requester,
        status: statuses[Number(native.status)] || 'Pending',
      };
    }
    throw new Error("Failed to query refund information");
  }
}
