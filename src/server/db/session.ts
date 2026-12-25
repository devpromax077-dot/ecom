import "server-only";
import type mongoose from "mongoose";
import { connectDb } from "./connect";

/** Connection used to open transactions; transactions require a replica set or Atlas cluster. */
export async function connectionForTransactions(): Promise<typeof mongoose> {
  return connectDb();
}
