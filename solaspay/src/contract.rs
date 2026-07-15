use crate::types::{DataKey, Payment, PaymentStatus, Refund, RefundStatus};
use crate::events;
use soroban_sdk::{contract, contractimpl, contracterror, Address, Env, String, Vec, Bytes};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    NotInitialized = 1,
    AlreadyInitialized = 2,
    Unauthorized = 3,
    MerchantNotFound = 4,
    MerchantAlreadyExists = 5,
    PaymentNotFound = 6,
    PaymentAlreadyExists = 7,
    RefundNotFound = 8,
    RefundNotPending = 9,
    RefundExceedsPayment = 16, // Error #16 as specified in the specifications
    InvalidAmount = 11,
    PaymentNotConfirmed = 12,
}

#[contract]
pub struct SolasPayContract;

#[contractimpl]
impl SolasPayContract {
    pub fn initialize(env: Env, admin: Address, operator: Address) -> Result<(), Error> {
        if env.storage().instance().has(&DataKey::Admin) {
            return Err(Error::AlreadyInitialized);
        }
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::Operator, &operator);
        env.storage().instance().set(&DataKey::RefundCount, &0u64);
        Ok(())
    }

    pub fn set_operator(env: Env, new_operator: Address) -> Result<(), Error> {
        let admin: Address = env.storage().instance().get(&DataKey::Admin).ok_or(Error::NotInitialized)?;
        admin.require_auth();
        env.storage().instance().set(&DataKey::Operator, &new_operator);
        Ok(())
    }

    pub fn register_merchant(env: Env, merchant_id: String, merchant_address: Address) -> Result<(), Error> {
        let operator: Address = env.storage().instance().get(&DataKey::Operator).ok_or(Error::NotInitialized)?;
        operator.require_auth();

        let key = DataKey::Merchant(merchant_id.clone());
        if env.storage().persistent().has(&key) {
            return Err(Error::MerchantAlreadyExists);
        }
        env.storage().persistent().set(&key, &merchant_address);
        Ok(())
    }

    pub fn get_merchant(env: Env, merchant_id: String) -> Result<Address, Error> {
        let key = DataKey::Merchant(merchant_id);
        env.storage().persistent().get(&key).ok_or(Error::MerchantNotFound)
    }

    pub fn create_payment(
        env: Env,
        customer: Address,
        payment_id: String,
        merchant_id: String,
        amount: i128,
        token: Address,
    ) -> Result<(), Error> {
        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }

        // Verify merchant exists
        let _merchant_address = Self::get_merchant(env.clone(), merchant_id.clone())?;

        let payment_key = DataKey::Payment(payment_id.clone());
        if env.storage().persistent().has(&payment_key) {
            return Err(Error::PaymentAlreadyExists);
        }

        customer.require_auth();

        // Escrow funds by transferring to the contract address
        let token_client = soroban_sdk::token::Client::new(&env, &token);
        token_client.transfer(&customer, &env.current_contract_address(), &amount);

        let payment = Payment {
            payment_id,
            merchant_id,
            amount,
            token,
            refunded_amount: 0,
            status: PaymentStatus::Confirmed,
        };

        env.storage().persistent().set(&payment_key, &payment);
        Ok(())
    }

    pub fn register_payment(
        env: Env,
        payment_id: String,
        merchant_id: String,
        amount: i128,
        token: Address,
    ) -> Result<(), Error> {
        let operator: Address = env.storage().instance().get(&DataKey::Operator).ok_or(Error::NotInitialized)?;
        operator.require_auth();

        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }

        // Verify merchant exists
        let _merchant_address = Self::get_merchant(env.clone(), merchant_id.clone())?;

        let payment_key = DataKey::Payment(payment_id.clone());
        if env.storage().persistent().has(&payment_key) {
            return Err(Error::PaymentAlreadyExists);
        }

        let payment = Payment {
            payment_id,
            merchant_id,
            amount,
            token,
            refunded_amount: 0,
            status: PaymentStatus::Confirmed,
        };

        env.storage().persistent().set(&payment_key, &payment);
        Ok(())
    }

    pub fn get_payment(env: Env, payment_id: String) -> Result<Payment, Error> {
        let key = DataKey::Payment(payment_id);
        env.storage().persistent().get(&key).ok_or(Error::PaymentNotFound)
    }

    pub fn create_refund(
        env: Env,
        payment_id: String,
        refund_amount: i128,
        reason: String,
        requester: Address,
    ) -> Result<String, Error> {
        if refund_amount <= 0 {
            return Err(Error::InvalidAmount);
        }

        // Retrieve payment
        let payment_key = DataKey::Payment(payment_id.clone());
        let payment: Payment = env.storage().persistent().get(&payment_key).ok_or(Error::PaymentNotFound)?;

        // Only Confirmed payments can be refunded
        if payment.status != PaymentStatus::Confirmed {
            return Err(Error::PaymentNotConfirmed);
        }

        // Verify requester is authorized (either the merchant, operator, or admin)
        requester.require_auth();

        let merchant_address = Self::get_merchant(env.clone(), payment.merchant_id.clone())?;
        let admin: Address = env.storage().instance().get(&DataKey::Admin).ok_or(Error::NotInitialized)?;
        let operator: Address = env.storage().instance().get(&DataKey::Operator).ok_or(Error::NotInitialized)?;

        if requester != merchant_address && requester != admin && requester != operator {
            return Err(Error::Unauthorized);
        }

        // Calculate currently requested/active refunds to verify we don't exceed the total amount
        let refunds_key = DataKey::PaymentRefunds(payment_id.clone());
        let mut refund_ids: Vec<String> = env.storage().persistent().get(&refunds_key).unwrap_or(Vec::new(&env));

        let mut active_refund_sum: i128 = 0;
        for id in refund_ids.iter() {
            let ref_key = DataKey::Refund(id.clone());
            if let Some(r) = env.storage().persistent().get::<DataKey, Refund>(&ref_key) {
                if r.status == RefundStatus::Pending || r.status == RefundStatus::Completed {
                    active_refund_sum += r.amount;
                }
            }
        }

        if active_refund_sum + refund_amount > payment.amount {
            return Err(Error::RefundExceedsPayment);
        }

        // Generate refund ID
        let mut count: u64 = env.storage().instance().get(&DataKey::RefundCount).unwrap_or(0);
        count += 1;
        env.storage().instance().set(&DataKey::RefundCount, &count);
        let refund_id = generate_refund_id(&env, count);

        // Store new refund
        let refund = Refund {
            id: refund_id.clone(),
            payment_id: payment_id.clone(),
            amount: refund_amount,
            reason: reason.clone(),
            requester: requester.clone(),
            status: RefundStatus::Pending,
        };

        let ref_key = DataKey::Refund(refund_id.clone());
        env.storage().persistent().set(&ref_key, &refund);

        // Add to payment's refund list
        refund_ids.push_back(refund_id.clone());
        env.storage().persistent().set(&refunds_key, &refund_ids);

        // Emit event
        events::emit_refund_created(&env, refund_id.clone(), payment_id, refund_amount, requester);

        Ok(refund_id)
    }

    pub fn process_refund(env: Env, operator: Address, refund_id: String) -> Result<(), Error> {
        let stored_operator: Address = env.storage().instance().get(&DataKey::Operator).ok_or(Error::NotInitialized)?;
        stored_operator.require_auth();
        if operator != stored_operator {
            return Err(Error::Unauthorized);
        }

        let ref_key = DataKey::Refund(refund_id.clone());
        let mut refund: Refund = env.storage().persistent().get(&ref_key).ok_or(Error::RefundNotFound)?;

        if refund.status != RefundStatus::Pending {
            return Err(Error::RefundNotPending);
        }

        let payment_key = DataKey::Payment(refund.payment_id.clone());
        let mut payment: Payment = env.storage().persistent().get(&payment_key).ok_or(Error::PaymentNotFound)?;

        // Only Confirmed payments can be refunded
        if payment.status != PaymentStatus::Confirmed {
            return Err(Error::PaymentNotConfirmed);
        }

        // Double check sum
        if payment.refunded_amount + refund.amount > payment.amount {
            return Err(Error::RefundExceedsPayment);
        }

        // Calculate 1% fee
        let fee = refund.amount / 100;
        let refund_to_user = refund.amount - fee;

        // Perform transfers from contract balance
        let token_client = soroban_sdk::token::Client::new(&env, &payment.token);
        token_client.transfer(&env.current_contract_address(), &refund.requester, &refund_to_user);
        if fee > 0 {
            token_client.transfer(&env.current_contract_address(), &operator, &fee);
        }

        // Update refund status
        refund.status = RefundStatus::Completed;
        env.storage().persistent().set(&ref_key, &refund);

        // Update payment
        payment.refunded_amount += refund.amount;
        if payment.refunded_amount == payment.amount {
            payment.status = PaymentStatus::Refunded;
        }
        env.storage().persistent().set(&payment_key, &payment);

        // Emit event
        events::emit_refund_completed(&env, refund_id, refund.payment_id, refund.amount, fee);

        Ok(())
    }

    pub fn reject_refund(env: Env, operator: Address, refund_id: String) -> Result<(), Error> {
        let stored_operator: Address = env.storage().instance().get(&DataKey::Operator).ok_or(Error::NotInitialized)?;
        stored_operator.require_auth();
        if operator != stored_operator {
            return Err(Error::Unauthorized);
        }

        let ref_key = DataKey::Refund(refund_id.clone());
        let mut refund: Refund = env.storage().persistent().get(&ref_key).ok_or(Error::RefundNotFound)?;

        if refund.status != RefundStatus::Pending {
            return Err(Error::RefundNotPending);
        }

        refund.status = RefundStatus::Rejected;
        env.storage().persistent().set(&ref_key, &refund);

        events::emit_refund_rejected(&env, refund_id, refund.payment_id, refund.reason);

        Ok(())
    }

    pub fn cancel_refund(env: Env, requester: Address, refund_id: String) -> Result<(), Error> {
        requester.require_auth();

        let ref_key = DataKey::Refund(refund_id.clone());
        let mut refund: Refund = env.storage().persistent().get(&ref_key).ok_or(Error::RefundNotFound)?;

        if refund.status != RefundStatus::Pending {
            return Err(Error::RefundNotPending);
        }

        let admin: Address = env.storage().instance().get(&DataKey::Admin).ok_or(Error::NotInitialized)?;
        if requester != refund.requester && requester != admin {
            return Err(Error::Unauthorized);
        }

        refund.status = RefundStatus::Cancelled;
        env.storage().persistent().set(&ref_key, &refund);

        events::emit_refund_cancelled(&env, refund_id, refund.payment_id);

        Ok(())
    }

    pub fn get_refund(env: Env, refund_id: String) -> Result<Refund, Error> {
        let ref_key = DataKey::Refund(refund_id);
        env.storage().persistent().get(&ref_key).ok_or(Error::RefundNotFound)
    }

    pub fn get_payment_refunds(env: Env, payment_id: String) -> Result<Vec<Refund>, Error> {
        let refunds_key = DataKey::PaymentRefunds(payment_id);
        let refund_ids: Vec<String> = env.storage().persistent().get(&refunds_key).unwrap_or(Vec::new(&env));
        let mut refunds = Vec::new(&env);
        for id in refund_ids.iter() {
            let ref_key = DataKey::Refund(id);
            if let Some(r) = env.storage().persistent().get(&ref_key) {
                refunds.push_back(r);
            }
        }
        Ok(refunds)
    }
}

fn generate_refund_id(env: &Env, count: u64) -> String {
    let mut buf = [0u8; 32];
    let prefix = b"refund_";
    let prefix_len = prefix.len();
    buf[..prefix_len].copy_from_slice(prefix);

    let mut temp = count;
    let mut num_len = 0;
    if temp == 0 {
        buf[prefix_len] = b'0';
        num_len = 1;
    } else {
        let mut t = temp;
        let mut len = 0;
        while t > 0 {
            len += 1;
            t /= 10;
        }
        num_len = len;
        let mut idx = prefix_len + len - 1;
        while temp > 0 {
            let digit = (temp % 10) as u8;
            buf[idx] = b'0' + digit;
            if idx > prefix_len {
                idx -= 1;
            }
            temp /= 10;
        }
    }

    let total_len = prefix_len + num_len;
    String::from_bytes(env, &buf[..total_len])
}
