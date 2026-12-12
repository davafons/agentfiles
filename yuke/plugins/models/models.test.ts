import { readTextFile, writeTextFile } from "yuke:fs";
import {
  assertEquals,
  createFrame,
  createHost,
  folder,
  type FrameTest,
  test,
  waitForSettled,
} from "yuke:test";

async function setup() {
  const plugin = import.meta.dirname;
  if (plugin === undefined) throw new Error("The model picker test needs a plugin folder");
  const frame = createFrame({ width: 90, height: 24 }, undefined, { folder: folder() });
  try {
    const host = await createHost({
      frame,
      plugins: [
        { bundled: "chat" },
        { folder: `${plugin}/../dashboard` },
        { folder: plugin, dataDir: folder() },
      ],
    });
    frame.start();
    await waitForSettled();
    return {
      frame,
      host,
      async [Symbol.asyncDispose]() {
        try {
          await host.close();
        } finally {
          frame[Symbol.dispose]();
        }
      },
    };
  } catch (error) {
    frame[Symbol.dispose]();
    throw error;
  }
}

function styleAt(frame: FrameTest, text: string) {
  const { column, row } = frame.at(text);
  return frame.draw().cells[row]?.[column]?.style;
}

async function preferences(): Promise<unknown> {
  return JSON.parse(await readTextFile("preferences.json", { folder: folder() }));
}

test("the model shortcut accepts numbered picks for both the model and its reasoning", async () => {
  await writeTextFile(
    "preferences.json",
    JSON.stringify({
      recent: [
        { id: "test/chat", time: 2 },
        { id: "test/messages", time: 1 },
      ],
    }),
    { folder: folder() },
  );
  await using ready = await setup();
  const { frame, host } = ready;
  frame.key("m");
  await waitForSettled();
  frame.at("1. test/chat");
  frame.at("2. test/messages");
  frame.key("2");
  await waitForSettled();
  frame.at("Reasoning · test/messages");
  frame.at("3. high");
  assertEquals(frame.find("▂▃▄▅"), undefined);
  frame.key("9");
  frame.at("3. high");
  frame.key("3");
  await waitForSettled();
  frame.key("ctrl+k m");
  await waitForSettled();
  frame.at("1. test/messages  ↺ recent  ● current");
  frame.key("1");
  await waitForSettled();
  frame.at("▸ 3. high  ● current");
  frame.at("esc: back");
  frame.key("esc");
  await waitForSettled();
  frame.at("✦ Models");
  frame.at("2. test/chat  ↺ recent");
  frame.key("2");
  await waitForSettled();
  frame.at("Reasoning · test/chat");
  frame.key("1");
  await waitForSettled();
  frame.key("ctrl+k m");
  await waitForSettled();
  frame.at("1. test/chat  ↺ recent  ● current");
  frame.key("esc");
  await waitForSettled();
  assertEquals(
    host.notices.filter((notice) => notice.level === "error"),
    [],
  );
});

test("favorites lead recents, and pinning or unpinning survives closing the picker", async () => {
  await writeTextFile(
    "preferences.json",
    JSON.stringify({
      favorites: ["test/responses-small", "missing/model"],
      recent: [
        { id: "test/messages", time: 2 },
        { id: "test/responses", time: 1 },
      ],
    }),
    { folder: folder() },
  );
  await using ready = await setup();
  const { frame } = ready;
  frame.paste("/model");
  frame.at("Choose a model from favorites, recents, or the catalog");
  frame.key("enter");
  await waitForSettled();
  frame.at("1. test/responses-small  ★ favorite");
  frame.at("ctrl+f: unpin");
  frame.at("2. test/messages  ↺ recent");
  frame.at("3. test/responses  ↺ recent");
  assertEquals(styleAt(frame, "✦")?.bold, true);
  assertEquals(styleAt(frame, "▸")?.bg !== undefined, true);
  const favorite = styleAt(frame, "★ favorite")?.fg;
  const recent = styleAt(frame, "↺ recent")?.fg;
  assertEquals(favorite !== undefined && recent !== undefined && favorite !== recent, true);
  assertEquals(frame.find("missing/model"), undefined);
  frame.resize({ width: 39, height: 18 });
  frame.at("✦ Models");
  frame.at("1. test/responses-small");
  frame.resize({ width: 90, height: 24 });
  frame.key("ctrl+f");
  frame.at("ctrl+f: pin");
  frame.key("esc");
  await waitForSettled();
  assertEquals(await preferences(), {
    favorites: ["missing/model"],
    recent: [
      { id: "test/messages", time: 2 },
      { id: "test/responses", time: 1 },
    ],
  });
  frame.key("ctrl+k m");
  await waitForSettled();
  frame.at("1. test/messages  ↺ recent");
  frame.key("ctrl+f esc");
  await waitForSettled();
  frame.key("ctrl+k m");
  await waitForSettled();
  frame.at("1. test/messages  ★ favorite");
  frame.key("esc");
});

test("model-default sets the model for new chats", async () => {
  await using ready = await setup();
  const { frame } = ready;
  frame.paste("/model-default");
  frame.at("Choose the default model for new chats");
  frame.key("enter");
  await waitForSettled();
  assertEquals(frame.find("✦ Models"), undefined);
  frame.paste("test/messages");
  frame.at("test/messages");
  frame.key("enter");
  await waitForSettled();
  frame.paste("high");
  frame.key("enter");
  await waitForSettled();
  frame.paste("/new");
  frame.key("enter");
  await waitForSettled();
  frame.at("messages high");
  frame.paste("/models");
  frame.key("enter");
  await waitForSettled();
  frame.at("✦ Models");
  frame.key("esc");
});

test("digits are search text once a query begins, and escape does not record a pick", async () => {
  await using ready = await setup();
  const { frame } = ready;
  frame.key("ctrl+k m");
  await waitForSettled();
  frame.key("c 6");
  frame.at("› Search: c6");
  assertEquals(frame.find("test/chat"), undefined);
  frame.key("backspace");
  frame.at("test/chat");
  assertEquals(frame.find("1. test/chat"), undefined);
  frame.paste("zzzz-no-matching-model");
  frame.at("0 matches");
  frame.at("No matches. Try a shorter search.");
  frame.key("esc");
  await waitForSettled();
  frame.key("ctrl+k m");
  await waitForSettled();
  assertEquals(frame.find("● current"), undefined);
  frame.key("esc");
});

test("back from reasoning restores the search and its highlighted model", async () => {
  await using ready = await setup();
  const { frame } = ready;
  frame.key("ctrl+k m");
  await waitForSettled();
  frame.paste("test/responses");
  frame.at("▸ test/responses");
  frame.key("down");
  frame.at("▸ test/responses-small");
  frame.key("enter");
  await waitForSettled();
  frame.at("Reasoning · test/responses-small");
  frame.key("esc");
  await waitForSettled();
  frame.at("› Search: test/responses");
  frame.at("▸ test/responses-small");
  frame.key("esc");
  await waitForSettled();
  assertEquals(frame.find("✦ Models"), undefined);
});
