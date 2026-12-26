"use client";

import "@puckeditor/core/no-external.css";
import "./preview.css";
import { createUsePuck, Puck, type Data } from "@puckeditor/core";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { hasLocks, newItem } from "@/builder/content/edit";
import { pagePath, serialize, TEMPLATE_PAGES, templateOf } from "@/builder/content/files";
import { findLockViolations } from "@/builder/content/locks";
import { parseContent } from "@/builder/content/parse";
import { fromPuck, pageAt, toPuck, type RootProps } from "@/builder/content/puck-data";
import type { Content, Locale, Locks } from "@/builder/content/schemas";
import { missingTypes, walkItems } from "@/builder/content/walk";
import { unusedSlots } from "../store/definitions";
import { storeLocales } from "../store/locales";
import { DEVICES, isHiddenEverywhere, VISIBLE_EVERYWHERE, type DeviceId, type Visibility } from "../store/item";
import { localize, storeMetadata, type StoreData } from "../store/store-data";
import { AddPanel } from "./add-panel";
import { makeEditorConfig } from "./config";
import { EditorContext, useEditorContext } from "./editor-context";
import styles from "./editor.module.css";
import { useItemActions } from "./item-actions";
import { EDITOR_LANGUAGES, MARKED } from "./messages/languages";
import { DragTexts } from "./messages/page-language";
import { setEditorLanguage, useDateText, useDefinitions, useEditorLanguage, useEditorText, useLabel } from "./messages/use-editor-text";
import { ChangesScreen } from "./screens/changes";
import { ConflictScreen } from "./screens/conflict";
import { Dialog, ErrorNote } from "./screens/dialog";
import { MenusScreen } from "./screens/menus";
import { PagesScreen } from "./screens/pages";
import { PhotoLibrary } from "./screens/photo-library";
import { ReviewsScreen } from "./screens/reviews";
import { useWaiting } from "./state/waiting";
import { PublishScreen } from "./screens/publish";
import { LaunchScreen } from "./screens/launch";
import { LanguagesScreen } from "./screens/languages";
import { ShopScreen } from "./screens/shop";
import { StoreSettingsScreen } from "./screens/store-settings";
import { TextsScreen } from "./screens/texts";
import { ThemeScreen } from "./screens/theme";
import { TransferScreen } from "./screens/transfer";
import { signOut } from "./screens/sign-in";
import { VersionsScreen } from "./screens/versions";
import { useDraftContent } from "./state/content";
import { liveState, useSiteStatus } from "./state/site-status";
import { storeAt, type Picked } from "./state/shown";
import { titleCount } from "./state/launch";
import { editor, filesOf, getEditorState, openErrors, useEditorState } from "./state/store";

const usePuck = createUsePuck();
type PuckState = Parameters<Parameters<typeof usePuck>[0]>[0];

export function Editor() {
  const t = useEditorText();
  const state = useEditorState();
  // The language is picked in the top bar; the address may name one to start with.
  const [wantedLanguage, setWantedLanguage] = useState<string | null>(() => new URLSearchParams(location.search).get("lang"));
  const { content, store, language } = useDraftContent(wantedLanguage);

  useEffect(() => editor.start(), []);

  if (state.phase === "failed") {
    return (
      <main className={styles.message}>
        <h1>{t("loadFailed")}</h1>
        <ErrorNote error={state.error} />
        <button type="button" onClick={() => void editor.load()}>
          {t("tryAgain")}
        </button>
      </main>
    );
  }
  if (state.phase === "loading" || !content || !store || !language) return <p className={styles.message}>{t("loading")}</p>;
  return (
    <>
      <p className={styles.smallScreen}>{t("smallScreen")}</p>
      <LoadedEditor content={content} store={store} language={language} onLanguage={setWantedLanguage} />
      {state.elsewhere ? (
        <Dialog title={t("elsewhere")}>
          <p>{t("elsewhere.text")}</p>
          <button type="button" onClick={() => editor.hold(true)}>
            {t("elsewhere.take")}
          </button>
        </Dialog>
      ) : null}
    </>
  );
}

function LoadedEditor({ content, store, language, onLanguage }: { content: Content; store: StoreData; language: Locale; onLanguage: (language: string) => void }) {
  const { saved, reloads, base, draft, save } = useEditorState();
  const [device, setDevice] = useState<DeviceId>("desktop");
  const [wanted, setWanted] = useState(() => new URLSearchParams(location.search).get("page") ?? "home");
  const [keptConflict, setKeptConflict] = useState<unknown>(null);
  const role = saved!.user.role;
  const pageId = pageAt(content, wanted) ? wanted : "home";
  // Which product or collection a template shows. Not saved.
  const [picked, setPicked] = useState<Picked>({});
  const editorLanguage = useEditorLanguage();
  const definitions = useDefinitions();
  // As text, so that the config is made anew only when the list differs.
  const missing = JSON.stringify(missingTypes([...content.layout.before, ...pageAt(content, pageId)!.modules, ...content.layout.after]));
  const config = useMemo(() => makeEditorConfig(role, definitions, pageId, JSON.parse(missing) as string[]), [role, definitions, pageId, missing]);

  const openPage = (id: string) => {
    setWanted(id);
    window.history.replaceState(null, "", id === "home" ? "/editor" : `/editor?page=${id}`);
  };
  const isOld = Object.keys(draft).length > 0 && base !== saved!.revision;
  const conflict = save.state === "failed" && save.error.code === "content-changed" ? save.error : undefined;
  const isConflictShown = conflict ? keptConflict !== conflict : isOld && keptConflict !== base;

  const languages = storeLocales(content.site).locales;
  const context = useMemo(
    () => ({ device, role, pageId, content, store: storeAt(store, content, pageId, picked), onPick: setPicked, language, languages, onLanguage: (next: Locale) => onLanguage(next) }),
    [device, role, pageId, content, store, picked, language, languages, onLanguage],
  );
  return (
    <EditorContext value={context}>
      {/* Puck keeps the labels it started with, so another editor language makes it anew too. */}
      <PageEditor key={`${pageId} ${reloads} ${editorLanguage}`} config={config} onDevice={setDevice} onOpenPage={openPage} />
      {isConflictShown ? <ConflictScreen error={conflict} onKeep={() => setKeptConflict(conflict ?? base)} /> : null}
    </EditorContext>
  );
}

function PageEditor({ config, onDevice, onOpenPage }: { config: ReturnType<typeof makeEditorConfig>; onDevice: (device: DeviceId) => void; onOpenPage: (id: string) => void }) {
  const { content, store, pageId, role } = useEditorContext();
  // Puck reads its data once, so this component is made anew for another page.
  const [initial] = useState<Data>(() => toPuck(pageAt(content, pageId)!, content.layout));
  const metadata = useMemo(() => storeMetadata(store), [store]);
  const [refused, setRefused] = useState<{ reason: "stray" | "locked" } | null>(null);

  const handleChange = useCallback(
    (data: Data) => {
      if (data.content.length > 0) return setRefused({ reason: "stray" });
      const { page, layout } = fromPuck(data, pageId);
      const files = { [pagePath(pageId)]: serialize(page), "content/layout.json": serialize(layout) };
      if (role === "owner" && breaksLock(files)) return setRefused({ reason: "locked" });
      editor.setFiles(files);
    },
    [pageId, role],
  );

  return (
    <Puck config={config} dictionary={EDITOR_LANGUAGES[useEditorLanguage()]!.puck} data={initial} onChange={handleChange} metadata={metadata}>
      <Workspace onDevice={onDevice} onOpenPage={onOpenPage} refused={refused} />
    </Puck>
  );
}

/** The server decides; this only tells an owner at once. */
function breaksLock(files: Record<string, string>): boolean {
  const { saved } = getEditorState();
  const before = saved && parseContent(saved.files).content;
  if (!before || !hasLocks(before)) return false;
  const after = parseContent({ ...filesOf(getEditorState()), ...files }).content;
  return after !== null && findLockViolations(before, after).length > 0;
}

type Screen = "pages" | "photos" | "theme" | "languages" | "texts" | "products" | "collections" | "reviews" | "menus" | "site" | "launch" | "transfer" | "changes" | "versions" | "publish" | null;

function Workspace({ onDevice, onOpenPage, refused }: { onDevice: (device: DeviceId) => void; onOpenPage: (id: string) => void; refused: { reason: "stray" | "locked" } | null }) {
  const t = useEditorText();
  const { device } = useEditorContext();
  const [screen, setScreen] = useState<Screen>(null);
  const [publishes, setPublishes] = useState(0);
  const waiting = useWaiting(screen === "reviews");
  const items = useItemActions();
  const undo = usePuck((state) => state.history.back);
  const { setMessage } = items;

  const handled = useRef(refused);
  useEffect(() => {
    if (!refused || handled.current === refused) return;
    handled.current = refused;
    undo();
    setMessage(t(refused.reason === "stray" ? "stray" : "locked.undone"));
  }, [refused, undo, setMessage, t]);

  const close = () => setScreen(null);
  return (
    <div className={styles.editor}>
      <DragTexts />
      <TopBar onDevice={onDevice} onOpenPage={onOpenPage} onScreen={setScreen} publishes={publishes} waiting={waiting.count} />
      <div className={styles.panel}>
        <StructurePanel onAdd={(type) => items.actions.insert(newItem(type))} />
        <SettingsPanel items={items} />
      </div>
      <DevicePreview device={device} />
      {screen === "pages" ? <PagesScreen onClose={close} onOpen={onOpenPage} /> : null}
      {screen === "photos" ? <PhotoLibrary onClose={close} /> : null}
      {screen === "changes" ? <ChangesScreen onClose={close} /> : null}
      {screen === "versions" ? <VersionsScreen onClose={close} /> : null}
      {screen === "theme" ? <ThemeScreen onClose={close} /> : null}
      {screen === "languages" ? <LanguagesScreen onClose={close} onOpen={(id) => { close(); onOpenPage(id); }} /> : null}
      {screen === "texts" ? <TextsScreen onClose={close} /> : null}
      {screen === "products" || screen === "collections" ? <ShopScreen kind={screen} onClose={close} /> : null}
      {screen === "reviews" ? <ReviewsScreen waiting={waiting} onClose={close} /> : null}
      {screen === "menus" ? <MenusScreen onClose={close} /> : null}
      {screen === "site" ? <StoreSettingsScreen onClose={close} /> : null}
      {screen === "launch" ? <LaunchScreen onClose={close} onOpen={(id) => { close(); onOpenPage(id); }} /> : null}
      {screen === "transfer" ? <TransferScreen onClose={close} onOpen={(id) => { close(); onOpenPage(id); }} /> : null}
      {screen === "publish" ? <PublishScreen onClose={close} onPublished={() => setPublishes((count) => count + 1)} /> : null}
    </div>
  );
}

function TopBar({ onDevice, onOpenPage, onScreen, publishes, waiting }: { onDevice: (device: DeviceId) => void; onOpenPage: (id: string) => void; onScreen: (screen: Screen) => void; publishes: number; waiting: number }) {
  const t = useEditorText();
  const { device, pageId, store, language, languages, onLanguage } = useEditorContext();
  const state = useEditorState();
  const { saved, draft, save } = state;
  const history = usePuck((puck) => puck.history);
  const count = Object.keys(draft).length;
  const { site, user } = saved!;

  return (
    <header className={styles.topBar}>
      <div className={styles.actions} data-start>
        {site === "qa" ? <strong className={styles.qa}>{t("qa")}</strong> : null}
        <select className={styles.pageName} aria-label={t("page")} value={pageId} onChange={(event) => onOpenPage(event.currentTarget.value)}>
          {store.pages.map(({ id, title }) => (
            <option key={id} value={id}>
              {localize(store, title) || t("untitled")}
            </option>
          ))}
          <optgroup label={t("templates")}>
            {TEMPLATE_PAGES.map((id) => (
              <option key={id} value={id}>
                {t(`file.template-${templateOf(id) as "product"}`)}
              </option>
            ))}
          </optgroup>
        </select>
        <PreviewPicker />
        {languages.length > 1 ? (
          <select className={styles.pageName} aria-label={t("language.menu")} value={language} onChange={(event) => onLanguage(event.currentTarget.value as Locale)}>
            {languages.map((code) => (
              <option key={code} value={code}>
                {t(`language.${code}`)}
              </option>
            ))}
          </select>
        ) : null}
        <button type="button" onClick={() => onScreen("pages")}>
          {t("pages")}
        </button>
        <ShopMenu onScreen={onScreen} waiting={waiting} />
        <button type="button" onClick={() => onScreen("photos")}>
          {t("photo.library")}
        </button>
        <button type="button" onClick={() => onScreen("theme")}>
          {t("theme")}
        </button>
        <button type="button" onClick={() => onScreen("languages")}>
          {t("languages.title")}
        </button>
        <button type="button" onClick={() => onScreen("texts")}>
          {t("texts.title")}
        </button>
        <button type="button" onClick={() => onScreen("versions")}>
          {t("versions")}
        </button>
      </div>
      <div className={styles.devices} role="group" aria-label={t("previewSize")}>
        {DEVICES.map(({ id }) => (
          <button key={id} type="button" aria-pressed={device === id} onClick={() => onDevice(id)}>
            {t(`device.${id}`)}
          </button>
        ))}
        <a href={`/editor/preview?page=${pageId}&lang=${language}${store.current.productId ? `&product=${store.current.productId}` : store.current.collectionId ? `&collection=${store.current.collectionId}` : ""}`} target="_blank" rel="noreferrer">
          {t("fullScreen")}
        </a>
      </div>
      <div className={styles.actions}>
        <button type="button" disabled={!history.hasPast} title={history.hasPast ? undefined : t("undoEmpty")} onClick={history.back}>
          {t("undo")}
        </button>
        <button type="button" disabled={!history.hasFuture} title={history.hasFuture ? undefined : t("redoEmpty")} onClick={history.forward}>
          {t("redo")}
        </button>
        <button type="button" disabled={count === 0} onClick={() => onScreen("changes")}>
          {t("changes", { count })}
        </button>
        <button type="button" className={styles.primary} disabled={(count === 0 && openErrors(state).length === 0) || save.state === "saving"} onClick={() => void editor.save()}>
          {t("save")}
        </button>
        {site !== "local" ? (
          <button type="button" disabled={site !== "live"} title={site === "live" ? undefined : t("publish.off")} onClick={() => onScreen("publish")}>
            {t("publish")}
          </button>
        ) : null}
      </div>
      <StatusLine publishes={publishes} />
      <div className={styles.account}>
        {site !== "local" ? t(`account.${user.role}`, { name: user.name }) : null}
        <label>
          {t("editor.language")}{" "}
          <select value={useEditorLanguage()} onChange={(event) => setEditorLanguage(event.currentTarget.value)}>
            {Object.entries(EDITOR_LANGUAGES).filter(([code]) => code !== MARKED).map(([code, { name }]) => (
              <option key={code} value={code} lang={code}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {site !== "local" ? (
          <button type="button" onClick={() => void signOut()}>
            {t("signOut")}
          </button>
        ) : null}
      </div>
    </header>
  );
}

/** Which product or collection the opened template shows here. */
function PreviewPicker() {
  const t = useEditorText();
  const { pageId, content, store, onPick } = useEditorContext();
  const template = templateOf(pageId);
  if (!template || template === "not-found") return null;
  const { productId, collectionId, lines, query } = store.current;
  const options =
    template === "cart" || template === "search"
      ? ["filled", "empty"].map((id) => ({ id, name: t(`template.${template}.${id as "filled"}`) }))
      : (template === "product" ? content.products : content.collections).map((entry) => ({ id: entry.id, name: localize(store, "name" in entry ? entry.name : entry.title) }));
  if (options.length === 0) return <span>{t(`template.empty.${template as "product"}`)}</span>;
  return (
    <select className={styles.pageName} aria-label={t("template.shows")} value={productId ?? collectionId ?? (lines?.length || (query && query !== "???") ? "filled" : "empty")} onChange={(event) => onPick({ [template]: event.currentTarget.value })}>
      {options.map(({ id, name }) => (
        <option key={id} value={id}>
          {name || t("untitled")}
        </option>
      ))}
    </select>
  );
}

/** The screens about the shop as a whole, behind one button. */
function ShopMenu({ onScreen, waiting }: { onScreen: (screen: Screen) => void; waiting: number }) {
  const t = useEditorText();
  const menu = useRef<HTMLDetailsElement>(null);
  return (
    <details
      ref={menu}
      className={styles.menu}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && (event.currentTarget.open = false)}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.currentTarget.open = false;
        event.currentTarget.querySelector("summary")?.focus();
      }}
    >
      <summary>{waiting > 0 ? t("shopWaiting", { count: waiting }) : t("shop")}</summary>
      {/* Safari does not focus a clicked button. Focus goes here instead, or the menu would close before the click counts. */}
      <div tabIndex={-1}>
        {(["products", "collections", "reviews", "menus", "site", "launch", "transfer"] as const).map((screen) => (
          <button
            key={screen}
            type="button"
            onClick={() => {
              menu.current!.open = false;
              onScreen(screen);
            }}
          >
            {screen === "reviews" && waiting > 0 ? t("reviews.withCount", { count: waiting }) : t(screen)}
          </button>
        ))}
      </div>
    </details>
  );
}

/** Two answers side by side: is my work saved, and is it live. */
function StatusLine({ publishes }: { publishes: number }) {
  const t = useEditorText();
  const state = useEditorState();
  const { saved, draft, save, kept } = state;
  const dateText = useDateText();
  const status = useSiteStatus(`${saved!.revision} ${publishes}`);
  const hasChanges = Object.keys(draft).length > 0;
  const own =
    save.state === "saving" ? (save.photo ? t(save.isPaused ? "status.paused" : "status.photo", { number: save.photo, total: save.photos! }) : t("status.saving"))
    : save.state === "failed" ? t("status.failed")
    : openErrors(state).length > 0 ? t("status.unfinished")
    : hasChanges ? t("status.unsaved")
    : save.state === "saved" ? t("status.saved", { time: dateText(save.at, { hour: "2-digit", minute: "2-digit" }) })
    : t("status.none");

  const live = status?.live;
  // eslint-disable-next-line react-hooks/purity -- each answer from the server is drawn once, with the time it came
  const now = Date.now();
  const liveNow = live && liveState(live, now, publishes > 0);
  const minutes = live?.publishedAt ? Math.max(0, Math.floor((now - Date.parse(live.publishedAt)) / 60_000)) : 0;
  const build = saved!.user.role === "developer" && live && { building: "status.qaBuilding", done: "status.qaDone", failed: "status.qaFailed", unknown: null }[status.saved.build];

  return (
    <div className={styles.statusLine}>
      <span role="status" className={styles.status}>
        {kept ? own : t("status.notKept")}
        {build ? ` · ${t(build as "status.qaDone")}` : ""}
      </span>
      {save.state === "failed" && save.error.code !== "content-changed" ? <ErrorNote error={save.error} /> : null}
      {live && liveNow ? (
        <span role="status" className={styles.status}>
          {t(`live.${liveNow}`, { count: live.changed.length, minutes })}{" "}
          {liveNow === "up-to-date" || liveNow === "live" ? (
            <a href="/" target="_blank" rel="noreferrer">
              {t("preview")}
            </a>
          ) : null}
        </span>
      ) : null}
    </div>
  );
}

function StructurePanel({ onAdd }: { onAdd: (type: string) => void }) {
  const t = useEditorText();
  const [tab, setTab] = useState<"structure" | "add">("structure");
  return (
    <section
      className={styles.structure}
      aria-label={t("structure.label")}
      style={{ "--area-every": JSON.stringify(t("area.every")), "--area-page": JSON.stringify(t("area.page")) } as CSSProperties}
    >
      <div className={styles.tabs} role="group" aria-label={t("panel")}>
        <button type="button" aria-pressed={tab === "structure"} onClick={() => setTab("structure")}>
          {t("structure")}
        </button>
        <button type="button" aria-pressed={tab === "add"} onClick={() => setTab("add")}>
          {t("add")}
        </button>
      </div>
      {/* The list stays in the page, because Puck needs it while something is dragged. */}
      <div className={styles.scroll} hidden={tab !== "structure"}>
        <StructureMarks />
        <Puck.Outline />
      </div>
      {tab === "add" ? (
        <div className={styles.scroll}>
          <AddPanel onAdd={onAdd} />
        </div>
      ) : null}
    </section>
  );
}

/**
 * Puck's outline has no way to add content to a row, so the marks are
 * generated text attached to each item's row.
 */
function StructureMarks() {
  const t = useEditorText();
  const props = usePuck((state) => state.appState.data.root.props) as unknown as RootProps;
  const css = useMemo(() => {
    const rules: string[] = [];
    for (const items of [props.before, props.modules, props.after]) {
      walkItems(items, (item) => {
        const row = `[data-puck-layer-tree-id="${CSS.escape(item.props.id)}"]`;
        for (const { fromEnd, isEmpty } of unusedSlots(item)) {
          // Counted from the end, because Puck puts a drop line at the start while something is dragged. A closed module has only its own row, which has a role.
          const slot = `${row} > div:not([role]):nth-last-child(${fromEnd})`;
          rules.push(isEmpty ? `${slot} { display: none; }` : `${slot} > div:first-child::after { content: ${JSON.stringify(t("hidden.slot"))}; }`);
        }
        const visibility: Visibility = item.props.visibility ?? VISIBLE_EVERYWHERE;
        const hidden = DEVICES.filter(({ id }) => !visibility[id]).map(({ id }) => t(`device.${id}`).toLowerCase());
        const marks = [
          ...(isHiddenEverywhere(visibility) ? [t("hidden.all")] : hidden.length > 0 ? [t("hidden.some", { devices: hidden.join(", ") })] : []),
          ...(item.props.locks ? ["🔒"] : []),
        ];
        if (marks.length === 0) return;
        rules.push(`${row} > [role="group"] button[type="button"]:not([title])::after { content: ${JSON.stringify(marks.join(" · "))}; }`);
      });
    }
    return rules.join("\n");
  }, [props, t]);
  return <style>{css}</style>;
}

function SettingsPanel({ items: { selected, actions, message } }: { items: ReturnType<typeof useItemActions> }) {
  const t = useEditorText();
  const labelOf = useLabel();
  const { device, content, pageId } = useEditorContext();
  const titles = titleCount(pageAt(content, pageId)?.modules ?? []);
  const place = usePuck((state) => state.appState.ui.itemSelector);
  const label = usePuck((state) => (selected ? (state.config.components[selected.type]?.label ?? selected.type) : t("page")));
  // One yes or no per selector: Puck builds the permissions object anew on every read.
  const can = (action: "drag" | "duplicate" | "delete") => (state: PuckState) => Boolean(selected && state.getPermissions({ item: selected as never })[action]);
  const permissions = { drag: usePuck(can("drag")), duplicate: usePuck(can("duplicate")), delete: usePuck(can("delete")) };
  const count = usePuck((state) => {
    if (!place?.zone) return 0;
    const [parentId = "", slot = ""] = place.zone.split(":");
    const parent = parentId === "root" ? state.appState.data.root.props : state.getItemById(parentId)?.props;
    const siblings = (parent as Record<string, unknown> | undefined)?.[slot];
    return Array.isArray(siblings) ? siblings.length : 0;
  });
  const unused = selected ? unusedSlots(selected).filter(({ isEmpty }) => !isEmpty) : [];
  const isHidden = selected && !(selected.props.visibility ?? VISIBLE_EVERYWHERE)[device];

  return (
    <section className={styles.settings} aria-label={t("settings")}>
      <div className={styles.settingsHead}>
        <h2>{t("settings.of", { name: label })}</h2>
        {selected && place ? (
          <div className={styles.itemButtons}>
            <button type="button" disabled={place.index === 0 || !permissions.drag} onClick={() => actions.move(-1)}>
              {t("moveUp")}
            </button>
            <button type="button" disabled={place.index >= count - 1 || !permissions.drag} onClick={() => actions.move(1)}>
              {t("moveDown")}
            </button>
            <button type="button" onClick={actions.copy}>
              {t("copy")}
            </button>
            <button type="button" disabled={!permissions.duplicate} onClick={actions.duplicate}>
              {t("duplicate")}
            </button>
            <button type="button" disabled={!permissions.delete} onClick={actions.remove}>
              {t("delete")}
            </button>
          </div>
        ) : null}
        <div className={styles.itemButtons}>
          <button type="button" onClick={actions.paste}>
            {t("paste")}
          </button>
          {selected ? (
            <button type="button" onClick={actions.showPage}>
              {t("page.settings")}
            </button>
          ) : null}
        </div>
      </div>
      <p role="status" className={styles.itemMessage}>
        {message || (isHidden ? t("hidden.note") : (selected?.props.locks as Locks | undefined)?.position && !permissions.drag ? t("locked") : "")}
      </p>
      {!selected && titles !== 1 ? <p className={styles.unused}>{t(titles === 0 ? "launch.noTitle" : "launch.manyTitles")}</p> : null}
      {unused.length > 0 ? (
        <div className={`${styles.itemButtons} ${styles.unused}`}>
          <p>{t("unused.text", { names: unused.map(({ label }) => labelOf(label)).join(", ") })}</p>
          <button type="button" onClick={() => actions.empty(unused.map(({ name }) => name))}>
            {t("unused.delete")}
          </button>
        </div>
      ) : null}
      <div className={styles.scroll}>
        <Puck.Fields />
      </div>
    </section>
  );
}

/**
 * Puck's own device buttons do nothing in a custom layout, so the frame is
 * given the device's real width and scaled down to fit the space.
 */
function DevicePreview({ device }: { device: DeviceId }) {
  const t = useEditorText();
  const area = useRef<HTMLDivElement>(null);
  const [space, setSpace] = useState({ width: 0, height: 0 });
  const width = DEVICES.find(({ id }) => id === device)!.previewWidth;
  const scale = space.width ? Math.min(1, space.width / width) : 1;

  useEffect(() => {
    if (!area.current) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSpace({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(area.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section className={styles.previewArea} aria-label={t("preview")}>
      <div ref={area} className={styles.previewSpace}>
        <div className={styles.frame} style={{ width, height: space.height / scale, transform: `scale(${scale})`, left: (space.width - width * scale) / 2 }}>
          <Puck.Preview />
        </div>
      </div>
      <p className={styles.previewSize}>{scale < 1 ? t("previewScaled", { width, scale: Math.round(scale * 100) }) : t("previewWidth", { width })}</p>
    </section>
  );
}
