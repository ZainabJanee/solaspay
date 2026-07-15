use soroban_sdk::{contracttype, Address, String};

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[contracttype]
pub enum RefundStatus {
    Pending = 0,
    Completed = 1,
    Rejected = 2,
    Cancelled = 3,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[contracttype]
pub enum PaymentStatus {
    Confirmed = 0,
    Refunded = 1,
}

#[derive(Clone, Debug, Eq, PartialEq)]
#[contracttype]
pub struct Refund {
    pub id: String,
    pub payment_id: String,
    pub amount: i128,
    pub reason: String,
    pub requester: Address,
    pub status: RefundStatus,
}

#[derive(Clone, Debug, Eq, PartialEq)]
#[contracttype]
pub struct Payment {
    pub payment_id: String,
    pub merchant_id: String,
    pub amount: i128,
    pub token: Address,
    pub refunded_amount: i128,
    pub status: PaymentStatus,
}

#[derive(Clone, Debug, Eq, PartialEq)]
#[contracttype]
pub enum DataKey {
    Admin,
    Operator,
    Merchant(String),         // Maps merchant_id (String) -> merchant_address (Address)
    Payment(String),          // Maps payment_id (String) -> Payment
    Refund(String),           // Maps refund_id (String) -> Refund
    PaymentRefunds(String),   // Maps payment_id (String) -> soroban_sdk::Vec<String>
    RefundCount,              // Tracks total number of refunds to generate unique IDs
}
