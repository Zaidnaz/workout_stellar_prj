#![cfg(test)]

extern crate std;

use soroban_sdk::testutils::{Address as _, MockAuth, MockAuthInvoke};
use soroban_sdk::{symbol_short, Address, Env, IntoVal, InvokeError};

use crate::{StepLock, StepLockClient};

#[test]
fn only_oracle_can_set_steps() {
    let env = Env::default();

    let oracle = Address::generate(&env);
    let user = Address::generate(&env);
    let contract_id = env.register(StepLock, ());
    let client = StepLockClient::new(&env, &contract_id);

    client.init(&oracle, &10000u32);

    // Without auth, oracle-gated update should fail.
    let res = env.try_invoke_contract::<(), InvokeError>(
        &contract_id,
        &symbol_short!("set_steps"),
        (user.clone(), 20260501u32, 12345u32).into_val(&env),
    );
    assert!(res.is_err());
    assert_eq!(client.get_steps(&user, &20260501u32), 0u32);

    // Mock oracle auth for this specific invocation.
    client
        .mock_auths(&[MockAuth {
            address: &oracle,
            invoke: &MockAuthInvoke {
                contract: &contract_id,
                fn_name: "set_steps",
                args: (user.clone(), 20260501u32, 12345u32).into_val(&env),
                sub_invokes: &[],
            },
        }])
        .set_steps(&user, &20260501u32, &12345u32);

    assert_eq!(client.get_steps(&user, &20260501u32), 12345u32);
}

#[test]
fn withdraw_requires_target_met() {
    let env = Env::default();
    env.mock_all_auths();

    let oracle = Address::generate(&env);
    let user = Address::generate(&env);
    let contract_id = env.register(StepLock, ());
    let client = StepLockClient::new(&env, &contract_id);

    client.init(&oracle, &10000u32);

    // Deposit from user
    client.deposit(&user, &500i128);
    assert_eq!(client.get_locked(&user), 500i128);

    // Steps below target => cannot withdraw
    client.set_steps(&user, &20260501u32, &9999u32);
    let res = env.try_invoke_contract::<i128, InvokeError>(
        &contract_id,
        &symbol_short!("withdraw"),
        (user.clone(), 20260501u32).into_val(&env),
    );
    assert!(res.is_err());
    assert_eq!(client.get_locked(&user), 500i128);

    // Steps meet target => withdraw ok
    client.set_steps(&user, &20260501u32, &10000u32);
    let withdrawn = client.withdraw(&user, &20260501u32);
    assert_eq!(withdrawn, 500i128);
    assert_eq!(client.get_locked(&user), 0i128);
}
