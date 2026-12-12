import { assert, assertEquals, createHost, test } from "yuke:test";

const plugin = { folder: decodeURIComponent(new URL(".", import.meta.url).pathname) };

test("model_catalog lists ready models and filters by provider without using the model", async () => {
  await using host = await createHost({ plugins: [plugin] });
  const session = await host.openSession();
  const result = await session.call("model_catalog", { provider: "test" });
  const models: { id: string; reasoning: string[] }[] = JSON.parse(result.text);
  assert(models.length > 0);
  assert(models.every(({ id }) => id.startsWith("test/")));
  assert(models.some(({ id, reasoning }) => id === "test/responses" && reasoning.length > 0));
  assertEquals((await session.call("model_catalog", { provider: "unconfigured" })).text,
    "No ready models match that provider.");
  assertEquals(host.requests.length, 0);
});
