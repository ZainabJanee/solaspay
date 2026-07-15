#![no_std]

pub mod contract;
pub mod types;
pub mod events;

#[cfg(test)]
mod tests;

#[cfg(test)]
mod proptests;

pub use crate::contract::SolasPayContract;
