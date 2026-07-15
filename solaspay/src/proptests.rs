#![cfg(test)]

extern crate std;

use crate::contract::{SolasPayContract, SolasPayContractClient, Error};
use soroban_sdk::{token, Address, Env, String};
use soroban_sdk::testutils::Address as _;
use proptest::prelude::*;

fn execute_property_test(payment_amount: i128, refund_amounts: std::vec::Vec<i128>) {
    let env = Env::default();
    env.mock_all_auths();

    let contract_id = env.register_contract(None, SolasPayContract);
    let client = SolasPayContractClient::new(&env, &contract_id);

    let admin = Address::generate(&env);
    let operator = Address::generate(&env);
    let merchant = Address::generate(&env);

    let token_admin = Address::generate(&env);
    let token_address = env.register_stellar_asset_contract(token_admin);
    
    // Initialize
    client.initialize(&admin, &operator);
    
    // Register merchant
    let merchant_id = String::from_str(&env, "merchant_1");
    client.register_merchant(&merchant_id, &merchant);

    let payment_id = String::from_str(&env, "payment_1");

    if payment_amount <= 0 {
        let res = client.try_register_payment(&payment_id, &merchant_id, &payment_amount, &token_address);
        assert!(res.is_err());
        return;
    }

    // Register payment
    client.register_payment(&payment_id, &merchant_id, &payment_amount, &token_address);

    let reason = String::from_str(&env, "proptest refund");
    let mut current_refunded_sum = 0i128;

    for r_amount in refund_amounts {
        if r_amount <= 0 {
            let res = client.try_create_refund(&payment_id, &r_amount, &reason, &merchant);
            assert!(res.is_err());
            continue;
        }

        let res = client.try_create_refund(&payment_id, &r_amount, &reason, &merchant);
        if current_refunded_sum + r_amount <= payment_amount {
            assert!(res.is_ok(), "Refund of {} should succeed since sum {} + {} <= payment amount {}", r_amount, current_refunded_sum, r_amount, payment_amount);
            let refund_id = res.unwrap().unwrap();
            
            // Mint tokens to contract so it can payout the refund
            let token_admin_client = token::StellarAssetClient::new(&env, &token_address);
            token_admin_client.mint(&client.address, &r_amount);
            
            client.process_refund(&operator, &refund_id);
            current_refunded_sum += r_amount;
        } else {
            assert!(res.is_err(), "Refund of {} should fail since sum {} + {} > payment amount {}", r_amount, current_refunded_sum, r_amount, payment_amount);
            if let Err(Ok(err)) = res {
                assert_eq!(err, Error::RefundExceedsPayment);
            }
        }
    }
}

proptest! {
    #![proptest_config(ProptestConfig::with_cases(64))]
    #[test]
    fn test_refund_invariant(
        payment_amount in 1..1_000_000i128,
        refund_amounts in prop::collection::vec(0..500_000i128, 1..5)
    ) {
        execute_property_test(payment_amount, refund_amounts);
    }
}
