/**
 * Units of one product per order: no business limit (any quantity can be ordered).
 * Only a technical bound against mistyped or malicious numbers; stock-tracked products
 * are also limited to the stock available.
 */
export const MAX_QTY = 9999;
