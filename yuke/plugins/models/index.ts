import { type ChatView, slashCompletions } from "yuke:chat";
import { FileSystemError, readTextFile, writeTextFile } from "yuke:fs";
import type { PluginContext } from "yuke:plugins";
import type {
  ModelInfo,
  ModelReference,
  ReasoningChoice,
  ReasoningSettings,
  SessionRow,
} from "yuke:protocol";
import {
  fuzzyMatch,
  measure,
  Picker,
  type PickerMatch,
  type Segment,
  strokeOf,
  type TextRow,
  truncate,
  type Tui,
} from "yuke:tui";

const STATE = "preferences.json";
const RECENT_LIMIT = 5;
const STYLES = {
  "models.header": { fg: "strongFg", bg: "surface", bold: true },
  "models.accent": { fg: "accent", bold: true },
  "models.muted": { dim: true },
  "models.provider": { fg: "accent" },
  "models.favorite": { fg: "warn", bold: true },
  "models.recent": { fg: "accent" },
  "models.current": { fg: "strongFg", bg: "diffAddBg", bold: true },
  "models.selected": { inherits: "picker.selected", bold: true },
  "models.match.selected": { underline: true },
} as const;

interface Recent {
  readonly id: string;
  readonly time: number;
}

interface Preferences {
  favorites: string[];
  recent: Recent[];
}

const idOf = (model: ModelReference): string => `${model.provider}/${model.model}`;

async function load(ctx: PluginContext): Promise<Preferences> {
  const empty = { favorites: [], recent: [] };
  try {
    const value: unknown = JSON.parse(
      await readTextFile(STATE, { folder: ctx.dataDir, signal: ctx.signal }),
    );
    if (typeof value !== "object" || value === null) return empty;
    return {
      favorites:
        "favorites" in value && Array.isArray(value.favorites)
          ? value.favorites.filter((id: unknown): id is string => typeof id === "string")
          : [],
      recent:
        "recent" in value && Array.isArray(value.recent)
          ? value.recent.filter(
              (item: unknown): item is Recent =>
                typeof item === "object" &&
                item !== null &&
                "id" in item &&
                typeof item.id === "string" &&
                "time" in item &&
                typeof item.time === "number",
            )
          : [],
    };
  } catch (error) {
    if (!(error instanceof FileSystemError && error.code === "ENOENT") && !ctx.signal.aborted) {
      ctx.notify("warn", `Could not read model preferences: ${String(error)}`);
    }
    return empty;
  }
}

interface Row<T> {
  readonly id: string;
  readonly label: string;
  readonly provider?: string;
  readonly favorite?: boolean;
  readonly badges?: readonly Badge[];
  readonly value: T;
}

interface Badge {
  readonly text: string;
  readonly style: string;
}

const CURRENT_BADGE: Badge = { text: "● current", style: "models.current" };

function renderRow<T>(
  match: PickerMatch<Row<T>>,
  width: number,
  selected: boolean,
  shortcut: string,
): TextRow {
  const row = match.item;
  const segments: Segment[] = [];
  const base = selected ? ["models.selected"] : [];
  let remaining = width;
  const push = (text: string, style?: string): void => {
    const clipped = truncate(text, remaining);
    if (clipped === "") return;
    remaining = clipped === text ? remaining - measure(clipped) : 0;
    segments.push({ text: clipped, style: style === undefined ? base : [...base, style] });
  };
  push(selected ? "▸ " : "  ", selected ? "models.accent" : undefined);
  push(shortcut, "models.accent");

  const providerEnd = row.provider === undefined ? 0 : row.provider.length + 1;
  const plain = (from: number, to: number) => {
    if (from >= to) return;
    const split = Math.max(from, Math.min(providerEnd, to));
    push(row.label.slice(from, split), selected ? undefined : "models.provider");
    push(row.label.slice(split, to));
  };
  let position = 0;
  for (const range of match.ranges ?? []) {
    plain(position, range.from);
    push(
      row.label.slice(range.from, range.to),
      selected ? "models.match.selected" : "picker.match",
    );
    position = range.to;
  }
  plain(position, row.label.length);
  for (const badge of row.badges ?? []) {
    if (measure(badge.text) + 2 > remaining) break;
    push("  ");
    push(badge.text, badge.style);
  }
  if (selected && remaining > 0) push(" ".repeat(remaining));
  return { segments, join: "\n" };
}

interface PickerPosition {
  readonly id: string;
  readonly query?: string;
}

type PickerResult<T> =
  | { readonly kind: "selected"; readonly value: T; readonly position: PickerPosition }
  | { readonly kind: "back" };

interface PickerOptions<T> {
  readonly initial?: PickerPosition | undefined;
  readonly back?: boolean;
  readonly toggleFavorite?: (row: Row<T>) => readonly Row<T>[];
}

function choose<T>(
  tui: Tui,
  signal: AbortSignal,
  title: string,
  items: readonly Row<T>[],
  options: PickerOptions<T> = {},
): Promise<PickerResult<T> | undefined> {
  const { promise, resolve } = Promise.withResolvers<PickerResult<T> | undefined>();
  const toggleFavorite = options.toggleFavorite;
  let rows = items;
  let matches: readonly PickerMatch<Row<T>>[] = [];
  let numberRows = true;
  const close = (result?: PickerResult<T>): void => {
    resolve(result);
    dialog.close();
  };
  const finish = (row: Row<T>): void =>
    close({
      kind: "selected",
      value: row.value,
      position: { id: row.id, query: body.query },
    });
  const cancel = () => close(options.back ? { kind: "back" } : undefined);
  const body = new Picker({
    items,
    id: (row) => row.id,
    label: (row) => row.label,
    render: (match, width, selected) => {
      const index = numberRows ? rows.indexOf(match.item) : -1;
      const shortcut = !numberRows ? "" : index >= 0 && index < 9 ? `${index + 1}. ` : "   ";
      return [renderRow(match, width, selected, shortcut)];
    },
    rank: (query, candidates) => {
      numberRows = query === "";
      matches = numberRows
        ? candidates.map((item) => ({ item }))
        : candidates
            .flatMap((item) => {
              const match = fuzzyMatch(query, item.label);
              return match === undefined ? [] : [{ item, ...match }];
            })
            .sort((left, right) => right.score - left.score);
      return matches;
    },
    onChoose: finish,
    onCancel: cancel,
  });
  if (options.initial !== undefined) {
    body.query = options.initial.query ?? "";
    const index = matches.findIndex((match) => match.item.id === options.initial?.id);
    if (index > 0) body.move(index);
  }
  const dialog = tui.dialog({
    body: {
      initialFocus: body.input,
      layout: (size) => [
        {
          view: body,
          rect: { column: 0, row: 1, width: size.width, height: Math.max(0, size.height - 1) },
        },
      ],
      draw: (canvas) => {
        const count = matches.length;
        const shortcuts = count === 1 ? "1" : `1–${Math.min(count, 9)}`;
        const meta = numberRows
          ? `${count} ${count === 1 ? "choice" : "choices"} · ${shortcuts} to pick`
          : `${count} ${count === 1 ? "match" : "matches"}`;
        const metaColumn = canvas.width - measure(meta) - 1;
        const showMeta = metaColumn >= measure(title) + 6;
        canvas.text(0, 0, " ".repeat(canvas.width), "models.header");
        canvas.text(1, 0, "✦", ["models.header", "models.accent"]);
        const end = showMeta ? metaColumn - 1 : canvas.width;
        canvas.text(3, 0, truncate(title, end - 3), "models.header");
        if (showMeta) canvas.text(metaColumn, 0, meta, ["models.header", "models.muted"]);
        if (count === 0) {
          canvas.text(
            2,
            2,
            truncate("No matches. Try a shorter search.", canvas.width - 2),
            "models.muted",
          );
        }
      },
    },
    signal,
    keys: [
      {
        key: "enter",
        label: options.back ? "apply" : "select",
        when: () => body.selectedItem !== undefined,
        run: () => body.choose(),
      },
      ...(toggleFavorite === undefined
        ? []
        : [false, true].map((favorite) => ({
            key: "ctrl+f",
            label: favorite ? "unpin" : "pin",
            when: () => body.selectedItem?.favorite === favorite,
            run: () => {
              if (body.selectedItem === undefined) return;
              rows = toggleFavorite(body.selectedItem);
              body.setItems(rows);
              tui.requestFrame();
            },
          }))),
      { key: "esc", label: options.back ? "back" : "close", run: cancel },
    ],
  });
  if (dialog.signal.aborted) resolve(undefined);
  dialog.signal.addEventListener("abort", () => resolve(undefined), { once: true });
  const input = body.input.extend(dialog.signal);
  input.setAppearance({ prompt: "  › Search: ", promptStyle: "models.accent" });
  input.addKeyHandler((event) => {
    const stroke = strokeOf(event);
    if (body.query !== "" || !/^[1-9]$/.test(stroke)) return false;
    const row = rows[Number(stroke) - 1];
    if (row !== undefined) finish(row);
    return true;
  }, "beforeKeymap");
  return promise;
}

function compareModelIds(left: string, right: string): number {
  const a = left.match(/\d+|\D+/g) ?? [];
  const b = right.match(/\d+|\D+/g) ?? [];
  for (let index = 0; index < Math.min(a.length, b.length); index += 1) {
    const x = a[index];
    const y = b[index];
    if (x === undefined || y === undefined || x === y) continue;
    if (/^\d/.test(x) && /^\d/.test(y)) {
      const difference = Number(y) - Number(x);
      if (difference !== 0) return difference;
      continue;
    }
    // A minor version sorts before a same-major variant (6.3 before 6-astra).
    if (x === "." || y === ".") return x === "." ? -1 : 1;
    return x.localeCompare(y);
  }
  return b.length - a.length;
}

interface Model {
  readonly ref: ModelReference;
  readonly info: ModelInfo;
}

function modelRows(
  models: readonly Model[],
  preferences: Preferences,
  sessions: readonly SessionRow[],
  current: string | undefined,
): Row<Model>[] {
  const available = new Map(models.map((model) => [idOf(model.ref), model]));
  const favorites = new Set(preferences.favorites.filter((id) => available.has(id)));
  const recent = new Set<string>();
  for (const { id } of [
    ...preferences.recent,
    ...sessions.map((row) => ({ id: idOf(row.model), time: row.updatedAt })),
  ].sort((left, right) => right.time - left.time)) {
    if (available.has(id) && !favorites.has(id)) recent.add(id);
    if (recent.size === RECENT_LIMIT) break;
  }
  const order = new Set([...favorites, ...recent, ...available.keys()]);
  return [...order].flatMap((id) => {
    const value = available.get(id);
    if (value === undefined) return [];
    const favorite = favorites.has(id);
    const badges: Badge[] = [];
    if (favorite) badges.push({ text: "★ favorite", style: "models.favorite" });
    else if (recent.has(id)) badges.push({ text: "↺ recent", style: "models.recent" });
    if (id === current) badges.push(CURRENT_BADGE);
    return [{ id, label: id, provider: value.ref.provider, favorite, badges, value }];
  });
}

function sameReasoning(left: ReasoningSettings, right: ReasoningSettings): boolean {
  const a = left.thinking;
  const b = right.thinking;
  return (
    left.effort === right.effort &&
    a?.kind === b?.kind &&
    (a?.kind !== "adaptive" || (b?.kind === "adaptive" && a.display === b.display)) &&
    (a?.kind !== "budget" || (b?.kind === "budget" && a.tokens === b.tokens))
  );
}

export function apply(ctx: PluginContext): void {
  const tui = ctx.get("tui");
  if (tui === undefined) return;
  tui.styles.add(STYLES);
  const chat = ctx.get("chat");
  const sessions = ctx.get("sessions");
  let active: { view: ChatView; signal: AbortSignal } | undefined;
  let open = false;
  chat.addViewWatcher((view, signal) => {
    active = { view, signal };
  });
  tui.commands.add({
    name: "pick",
    slash: "models",
    description: "Choose a model from favorites, recents, or the catalog",
    enabled: () =>
      !open &&
      active !== undefined &&
      !active.signal.aborted &&
      active.view.sessionId === active.view.rootId,
    run: async () => {
      if (active === undefined) return;
      const { view, signal } = active;
      const root = view.rootId;
      const working = () => view.running || view.transcript.pending.size > 0;
      const report = (text: string, error: unknown): void => {
        if (!signal.aborted) ctx.notify("error", `${text}: ${String(error)}`);
      };
      if (working()) {
        ctx.notify("warn", "Wait for the turn and any queued messages before changing models.");
        return;
      }
      open = true;
      try {
        const [catalog, preferences, history] = await Promise.all([
          ctx.get("catalog").list(),
          load(ctx),
          sessions.list({ limit: 50 }),
        ]);
        if (signal.aborted || view.rootId !== root || view.sessionId !== root) return;
        const models = catalog.providers
          .flatMap((provider) =>
            provider.models
              .filter((info) => info.reasoning.length > 0)
              .map((info) => ({ ref: { provider: provider.id, model: info.id }, info })),
          )
          .sort(
            (left, right) =>
              left.ref.provider.localeCompare(right.ref.provider) ||
              compareModelIds(left.ref.model, right.ref.model),
          );
        if (models.length === 0) {
          ctx.notify("info", "No models are ready: run /login.");
          return;
        }
        const current = view.transcript.settings;
        const currentId = current === undefined ? undefined : idOf(current.model);
        const rows = () => modelRows(models, preferences, history.sessions, currentId);
        let saves = Promise.resolve();
        const save = (): void => {
          const text = JSON.stringify(preferences);
          saves = saves
            .then(() =>
              writeTextFile(STATE, text, {
                folder: ctx.dataDir,
                signal: ctx.signal,
                atomic: true,
              }),
            )
            .catch((error: unknown) => report("Could not save model preferences", error));
        };
        let position: PickerPosition | undefined;
        let selection: { model: Model; reasoning: ReasoningChoice } | undefined;
        while (selection === undefined) {
          const picked = await choose(tui, signal, "Models", rows(), {
            initial: position,
            toggleFavorite: (row) => {
              preferences.favorites = row.favorite
                ? preferences.favorites.filter((id) => id !== row.id)
                : [...preferences.favorites, row.id];
              save();
              return rows();
            },
          });
          await saves;
          if (
            picked?.kind !== "selected" ||
            signal.aborted ||
            view.rootId !== root ||
            view.sessionId !== root
          )
            return;

          const model = picked.value;
          const id = idOf(model.ref);
          const reasoningRows = model.info.reasoning.map((choice) => ({
            id: choice.level,
            label: choice.level,
            badges:
              id === currentId &&
              current !== undefined &&
              sameReasoning(current.settings.reasoning, choice.settings)
                ? [CURRENT_BADGE]
                : [],
            value: choice,
          }));
          if (reasoningRows.length === 1 && reasoningRows[0] !== undefined) {
            selection = { model, reasoning: reasoningRows[0].value };
            break;
          }
          const currentReason = reasoningRows.find((row) => row.badges.length > 0);
          const reason = await choose(tui, signal, `Reasoning · ${id}`, reasoningRows, {
            back: true,
            initial: currentReason,
          });
          if (
            reason === undefined ||
            signal.aborted ||
            view.rootId !== root ||
            view.sessionId !== root
          )
            return;
          if (reason.kind === "back") position = picked.position;
          else selection = { model, reasoning: reason.value };
        }
        const { model: selected, reasoning: reason } = selection;
        const id = idOf(selected.ref);
        if (working()) {
          ctx.notify("warn", "Wait for the turn and any queued messages before changing models.");
          return;
        }
        if (root === undefined) {
          const id = await sessions.create({
            model: selected.ref,
            settings: { reasoning: reason.settings, toolChoice: "auto" },
            folder: tui.startup.folder,
          });
          if (signal.aborted || view.rootId !== root) return;
          await chat.show(id);
          if (chat.sessionId() !== id) return;
        } else {
          const settings = view.transcript.settings;
          if (settings === undefined) return;
          using handle = await sessions.open(root, { tail: 0, signal, onEvent: () => {} });
          await handle.setSettings({
            ...settings,
            model: selected.ref,
            settings: { ...settings.settings, reasoning: reason.settings },
          });
        }
        preferences.recent = [
          { id, time: Date.now() },
          ...preferences.recent.filter((row) => row.id !== id),
        ].slice(0, 20);
        save();
        await saves;
      } catch (error) {
        report("Could not change the model", error);
      } finally {
        open = false;
      }
    },
  });
  tui.keys.add("ctrl+k m", "pick", { in: "chat" });

  // The first registered command owns its slash word. Replace it in the chat's command list instead.
  const commands = slashCompletions({
    list: () => {
      const entries = tui.commands.list();
      const picker = entries.find((entry) => entry.name === "models:pick");
      if (picker === undefined) return entries;
      return entries.flatMap((entry) =>
        entry.name === "chat:model"
          ? [
              { ...picker, slash: "model" },
              {
                ...entry,
                slash: "model-default",
                description: "Choose the default model for new chats",
              },
            ]
          : [entry],
      );
    },
    run: (name, args) => tui.commands.run(name, args),
  });
  const remove = chat.addCompletionProvider(commands);
  ctx.signal.addEventListener("abort", remove, { once: true });
}
