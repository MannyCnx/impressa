import "server-only";

import { connectToDatabase } from "../database/mongoose";
import Transaction from "../database/models/transaction.model";
import { handleError } from "../utils";
import { addCredits } from "./user";

// Called only by the Stripe webhook after Stripe confirms a payment.
export async function createTransaction(transaction: CreateTransactionParams) {
  try {
    await connectToDatabase();

    // Stripe can send the same event more than once: credit each payment once.
    const existing = await Transaction.findOne({
      stripeId: transaction.stripeId,
    });

    if (existing) return JSON.parse(JSON.stringify(existing));

    const newTransaction = await Transaction.create({
      ...transaction,
      buyer: transaction.buyerId,
    });

    await addCredits(transaction.buyerId, transaction.credits);

    return JSON.parse(JSON.stringify(newTransaction));
  } catch (error) {
    handleError(error);
  }
}
