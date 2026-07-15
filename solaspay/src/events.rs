use soroban_sdk::{Env, Symbol, Address, String};

pub fn emit_refund_created(env: &Env, refund_id: String, payment_id: String, amount: i128, requester: Address) {
    let topics = (Symbol::new(env, "refund_created"), payment_id, refund_id);
    env.events().publish(topics, (amount, requester));
}

pub fn emit_refund_completed(env: &Env, refund_id: String, payment_id: String, amount: i128, fee: i128) {
    let topics = (Symbol::new(env, "refund_completed"), payment_id, refund_id);
    env.events().publish(topics, (amount, fee));
}

pub fn emit_refund_rejected(env: &Env, refund_id: String, payment_id: String, reason: String) {
    let topics = (Symbol::new(env, "refund_rejected"), payment_id, refund_id);
    env.events().publish(topics, reason);
}

pub fn emit_refund_cancelled(env: &Env, refund_id: String, payment_id: String) {
    let topics = (Symbol::new(env, "refund_cancelled"), payment_id, refund_id);
    env.events().publish(topics, ());
}
