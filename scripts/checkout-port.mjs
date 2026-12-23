import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

/**
 * A fixed local port for one checkout. The release coordinator and a development checkout run on the same Mac;
 * on a shared port, one run can test the files the other is serving.
 * @param {URL} root
 */
export const checkoutPort = (root) => 20_000 + createHash("sha256").update(fileURLToPath(root)).digest().readUInt32BE() % 10_000;
