#![no_std]

use soroban_sdk::{contract, contractimpl, contracttype, symbol_short, Address, Env, Symbol};

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Config {
    pub oracle: Address,
    pub step_target: u32,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum DataKey {
    Steps(Address, u32),
    Locked(Address),
}

#[contract]
pub struct StepLock;

fn read_config(env: &Env) -> Config {
    let key: Symbol = symbol_short!("CONFIG");
    env.storage()
        .instance()
        .get(&key)
        .expect("contract not initialized")
}

fn write_config(env: &Env, cfg: &Config) {
    let key: Symbol = symbol_short!("CONFIG");
    env.storage().instance().set(&key, cfg);
}

#[contractimpl]
impl StepLock {
    /// Initialize the contract.
    ///
    /// `oracle` is the only address allowed to publish step counts (simulating Satellite).
    pub fn init(env: Env, oracle: Address, step_target: u32) {
        let key: Symbol = symbol_short!("CONFIG");
        if env.storage().instance().has(&key) {
            panic!("already initialized")
        }
        write_config(
            &env,
            &Config {
                oracle,
                step_target,
            },
        );
    }

    pub fn get_config(env: Env) -> Config {
        read_config(&env)
    }

    /// Set steps for a given user and day.
    ///
    /// Only the configured oracle can call this.
    pub fn set_steps(env: Env, user: Address, day: u32, steps: u32) {
        let cfg = read_config(&env);
        cfg.oracle.require_auth();

        let key = DataKey::Steps(user, day);
        env.storage().persistent().set(&key, &steps);
    }

    pub fn get_steps(env: Env, user: Address, day: u32) -> u32 {
        let key = DataKey::Steps(user, day);
        env.storage().persistent().get(&key).unwrap_or(0u32)
    }

    /// Lock an amount for a user. This demo stores a "locked amount" internally.
    ///
    /// In a production contract you would integrate a token contract transfer.
    pub fn deposit(env: Env, user: Address, amount: i128) {
        if amount <= 0 {
            panic!("amount must be positive")
        }
        user.require_auth();

        let key = DataKey::Locked(user);
        let current: i128 = env
            .storage()
            .persistent()
            .get(&key)
            .unwrap_or(0i128);

        env.storage().persistent().set(&key, &(current + amount));
    }

    pub fn get_locked(env: Env, user: Address) -> i128 {
        let key = DataKey::Locked(user);
        env.storage().persistent().get(&key).unwrap_or(0i128)
    }

    pub fn can_withdraw(env: Env, user: Address, day: u32) -> bool {
        let cfg = read_config(&env);
        let steps = Self::get_steps(env, user, day);
        steps >= cfg.step_target
    }

    /// Withdraw everything the user has locked, but only if the daily step target is met.
    pub fn withdraw(env: Env, user: Address, day: u32) -> i128 {
        user.require_auth();

        if !Self::can_withdraw(env.clone(), user.clone(), day) {
            panic!("step target not met")
        }

        let key = DataKey::Locked(user);
        let current: i128 = env
            .storage()
            .persistent()
            .get(&key)
            .unwrap_or(0i128);

        env.storage().persistent().set(&key, &0i128);
        current
    }
}

#[cfg(test)]
mod test;
