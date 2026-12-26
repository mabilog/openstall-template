import { finish } from "./release";

export async function main(): Promise<void> {
  await finish({ root: process.cwd() });
  console.log("main is merged back into qa. The saved content on qa is unchanged.");
}
