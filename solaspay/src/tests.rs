#![cfg(test)]

use crate::contract::{SolasPayContract, SolasPayContractClient, Error};
use crate::types::{PaymentStatus, RefundStatus};
use soroban_sdk::{token, Address, Env, String};
use soroban_sdk::testutils::Address as _;

fn setup_test_env<'a>() -> (Env, SolasPayContractClient<'a>, Address, Address, Address, Address, Address) {
    let env = Env::default();
    env.mock_all_auths();

    let contract_id = env.register_contract(None, SolasPayContract);
    let client = SolasPayContractClient::new(&env, &contract_id);

    let admin = Address::generate(&env);
    let operator = Address::generate(&env);
    let merchant = Address::generate(&env);
    let customer = Address::generate(&env);

    // Register a mock USDC token contract
    let token_admin = Address::generate(&env);
    let token_address = env.register_stellar_asset_contract(token_admin.clone());
    
    // Initialize the contract
    client.initialize(&admin, &operator);

    (env, client, admin, operator, merchant, customer, token_address)
}

#[test]
fn test_initialization() {
    let (_env, client, admin, operator, _, _, _) = setup_test_env();
    
    // Verify it cannot be initialized again
    let res = client.try_initialize(&admin, &operator);
    assert!(res.is_err());
}

#[test]
fn test_register_merchant() {
    let (env, client, _, _, merchant, _, _) = setup_test_env();

    let merchant_id = String::from_str(&env, "merchant_1");
    
    // Register merchant
    client.register_merchant(&merchant_id, &merchant);

    // Get merchant address and verify
    let addr = client.get_merchant(&merchant_id);
    assert_eq!(addr, merchant);
}

#[test]
fn test_create_and_register_payment() {
    let (env, client, _, _, merchant, customer, token_address) = setup_test_env();
    let merchant_id = String::from_str(&env, "merchant_1");
    client.register_merchant(&merchant_id, &merchant);

    let payment_id = String::from_str(&env, "payment_1");
    let amount = 1000i128;

    // Mint tokens to customer
    let token_admin = token::StellarAssetClient::new(&env, &token_address);
    token_admin.mint(&customer, &amount);

    // Create payment (with transfer)
    client.create_payment(&customer, &payment_id, &merchant_id, &amount, &token_address);

    // Verify payment was stored
    let payment = client.get_payment(&payment_id);
    assert_eq!(payment.payment_id, payment_id);
    assert_eq!(payment.amount, amount);
    assert_eq!(payment.refunded_amount, 0);
    assert_eq!(payment.status, PaymentStatus::Confirmed);

    // Verify contract holds the tokens
    let token_client = token::Client::new(&env, &token_address);
    assert_eq!(token_client.balance(&client.address), amount);
}

#[test]
fn test_refunds() {
    let (env, client, _, operator, merchant, _, token_address) = setup_test_env();
    let merchant_id = String::from_str(&env, "merchant_1");
    client.register_merchant(&merchant_id, &merchant);

    let payment_id = String::from_str(&env, "payment_1");
    let amount = 1_000_000i128; // 1,000,000 cents (10,000 USDC)

    // Mint tokens directly to the contract (simulating a registered payment checkout)
    let token_admin = token::StellarAssetClient::new(&env, &token_address);
    token_admin.mint(&client.address, &amount);

    // Register payment (gateway reports payment is confirmed)
    client.register_payment(&payment_id, &merchant_id, &amount, &token_address);

    let refund_amount_1 = 300_000i128;
    let reason = String::from_str(&env, "Customer return");

    // Create refund 1
    let refund_id_1 = client.create_refund(&payment_id, &refund_amount_1, &reason, &merchant);
    assert_eq!(refund_id_1, String::from_str(&env, "refund_1"));

    // Verify refund metadata
    let refund = client.get_refund(&refund_id_1);
    assert_eq!(refund.id, refund_id_1);
    assert_eq!(refund.payment_id, payment_id);
    assert_eq!(refund.amount, refund_amount_1);
    assert_eq!(refund.status, RefundStatus::Pending);

    // Process refund 1 (operator role required)
    let token_client = token::Client::new(&env, &token_address);
    client.process_refund(&operator, &refund_id_1);

    // Verify refund status is Completed
    let refund = client.get_refund(&refund_id_1);
    assert_eq!(refund.status, RefundStatus::Completed);

    // Verify payment updated
    let payment = client.get_payment(&payment_id);
    assert_eq!(payment.refunded_amount, refund_amount_1);
    assert_eq!(payment.status, PaymentStatus::Confirmed);

    // Verify balances (1% fee subtracted)
    // 1% of 300,000 is 3,000.
    // Merchant (requester) gets 297,000
    // Operator gets 3,000
    assert_eq!(token_client.balance(&merchant), 297_000);
    assert_eq!(token_client.balance(&operator), 3_000);
    assert_eq!(token_client.balance(&client.address), amount - refund_amount_1);
}

#[test]
fn test_refund_limits() {
    let (env, client, _, operator, merchant, _, token_address) = setup_test_env();
    let merchant_id = String::from_str(&env, "merchant_1");
    client.register_merchant(&merchant_id, &merchant);

    let payment_id = String::from_str(&env, "payment_1");
    let amount = 1_000_000i128;

    // Mint tokens directly to the contract so it can execute refunds
    let token_admin = token::StellarAssetClient::new(&env, &token_address);
    token_admin.mint(&client.address, &amount);

    client.register_payment(&payment_id, &merchant_id, &amount, &token_address);

    let reason = String::from_str(&env, "Return");
    
    // Issue three partial refunds total 1,000,000
    let r1 = client.create_refund(&payment_id, &300_000, &reason, &merchant);
    let r2 = client.create_refund(&payment_id, &400_000, &reason, &merchant);
    let r3 = client.create_refund(&payment_id, &300_000, &reason, &merchant);

    // Attempt a fourth refund which would exceed the amount
    let res = client.try_create_refund(&payment_id, &1, &reason, &merchant);
    assert!(res.is_err());
    
    // Verify it is specifically error #16 (RefundExceedsPayment)
    if let Err(Ok(err)) = res {
        assert_eq!(err, Error::RefundExceedsPayment);
    } else {
        panic!("expected Error::RefundExceedsPayment");
    }

    // Process all three refunds
    client.process_refund(&operator, &r1);
    client.process_refund(&operator, &r2);
    client.process_refund(&operator, &r3);

    // Verify payment status is now Refunded
    let payment = client.get_payment(&payment_id);
    assert_eq!(payment.status, PaymentStatus::Refunded);
    assert_eq!(payment.refunded_amount, amount);
}

#[test]
fn test_cancel_and_reject_refunds() {
    let (env, client, _, operator, merchant, _, token_address) = setup_test_env();
    let merchant_id = String::from_str(&env, "merchant_1");
    client.register_merchant(&merchant_id, &merchant);

    let payment_id = String::from_str(&env, "payment_1");
    let amount = 100_000i128;

    client.register_payment(&payment_id, &merchant_id, &amount, &token_address);
    let reason = String::from_str(&env, "Return");

    // Create refund to reject
    let r1 = client.create_refund(&payment_id, &50_000, &reason, &merchant);
    client.reject_refund(&operator, &r1);
    let refund = client.get_refund(&r1);
    assert_eq!(refund.status, RefundStatus::Rejected);

    // Create refund to cancel
    let r2 = client.create_refund(&payment_id, &50_000, &reason, &merchant);
    client.cancel_refund(&merchant, &r2);
    let refund = client.get_refund(&r2);
    assert_eq!(refund.status, RefundStatus::Cancelled);

    // Since both were rejected/cancelled, we should still be able to refund up to 100_000
    let r3 = client.create_refund(&payment_id, &100_000, &reason, &merchant);
    let refund = client.get_refund(&r3);
    assert_eq!(refund.status, RefundStatus::Pending);
}
