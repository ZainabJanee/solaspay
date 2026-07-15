.PHONY: test build fmt lint clean

test:
	cargo test

build:
	cargo build --release --target wasm32-unknown-unknown

fmt:
	cargo fmt --all

lint:
	cargo clippy --all-targets --all-features -- -D warnings

clean:
	cargo clean
