/* eslint-env es2020 */

// Helpers for safe wei arithmetic using BigInt (Web3 v4 compatible)
export function toBigWei(value) {
  return typeof value === "bigint" ? value : BigInt(String(value));
}

export function weiGt(a, b) {
  return toBigWei(a) > toBigWei(b);
}

export function weiGte(a, b) {
  return toBigWei(a) >= toBigWei(b);
}

export function weiSub(a, b) {
  return toBigWei(a) - toBigWei(b);
}
