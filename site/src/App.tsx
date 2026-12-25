import { useEffect, useSyncExternalStore } from "react"
import { ArrowLeftIcon, LinkIcon, PenLineIcon, Redo2Icon, Undo2Icon } from "lucide-react"
import { MOTIONS } from "toonpose"
import { Button } from "@/components/ui/button"
import { Toggle } from "@/components/ui/toggle"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { JsonPanel } from "@/app/JsonPanel"
import { LookPanel } from "@/app/LookPanel"
import { PosePanel, toNearest } from "@/app/PosePanel"
import { SceneView, share } from "@/app/SceneView"
import { Stage } from "@/app/Stage"
import { Timeline } from "@/app/Timeline"
import { Wall } from "@/app/Wall"
import { goTo, useAddress } from "@/app/address"
import { loadHead } from "@/app/head"
import { t } from "@/app/i18n"
import { ENTRIES, activeKey, edit, get, look, set, undo, useApp } from "@/app/store"

// Fingers cannot hold a joint well, and three columns do not fit.
const wide = window.matchMedia("(min-width: 1024px)")
const useIsWide = () => useSyncExternalStore((on) => (wide.addEventListener("change", on), () => wide.removeEventListener("change", on)), () => wide.matches)

function useKeys() {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const { page } = get()
      const target = e.target as HTMLElement
      if (page === "wall" || target.closest("input, textarea, [role=listbox]")) return
      if ((e.ctrlKey || e.metaKey) && page === "edit" && (e.key === "z" || e.key === "y" || e.key === "Z")) {
        e.preventDefault()
        undo(e.key === "y" || e.shiftKey ? "future" : "past")
      } else if (e.key === " " && !target.closest("button, a, [role=slider]")) {
        e.preventDefault()
        set({ isPlaying: !get().isPlaying })
      }
    }
    window.addEventListener("keydown", down)
    return () => window.removeEventListener("keydown", down)
  }, [])
}

/** What is for two cannot be changed by hand, so then it begins with a walk. */
function write() {
  const { group, pair, scene } = get()
  void goTo({ page: "edit", ...(pair && { group: group === "pairs" ? "walks" : group, id: "walk", pair: null, scene: { ...scene, camera: { above: 6, around: ENTRIES.walk.around ?? 25 }, motion: MOTIONS.walk }, time: 0 }) })
}

export default function App() {
  const isWide = useIsWide()
  const page = useApp((s) => s.page)
  useAddress()
  useEffect(() => void loadHead(), [])
  useKeys()
  if (page === "wall")
    return (
      <>
        <Header>{isWide && <Button variant="outline" onClick={write}><PenLineIcon data-icon="inline-start" />{t("寫新動作、貼上 JSON", "Write a new one, paste JSON")}</Button>}</Header>
        <Wall />
      </>
    )
  if (page === "edit" && isWide) return <Editor />
  return (
    <div className="flex min-h-svh flex-col lg:h-svh">
      <Header />
      <SceneView canEdit={isWide} />
    </div>
  )
}

function Header({ children }: { children?: React.ReactNode }) {
  return (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b px-3 sm:px-4">
      <h1 className="text-sm font-semibold">toonpose</h1>
      <p className="hidden truncate text-xs text-muted-foreground sm:block">{t("給 AI 和動畫用的人物動作", "Motions of a figure, for AI and for films")}</p>
      <div className="ml-auto flex items-center gap-2">{children}</div>
    </header>
  )
}

/** For the few times something has to be changed by hand. */
function Editor() {
  const canUndo = useApp((s) => s.past.length > 0)
  const canRedo = useApp((s) => s.future.length > 0)
  return (
    <div className="flex h-svh flex-col">
      <Header>
        <Button variant="outline" size="icon" aria-label={t("復原", "Undo")} disabled={!canUndo} onClick={() => undo("past")}><Undo2Icon /></Button>
        <Button variant="outline" size="icon" aria-label={t("重做", "Redo")} disabled={!canRedo} onClick={() => undo("future")}><Redo2Icon /></Button>
        <Button variant="outline" onClick={share}><LinkIcon data-icon="inline-start" />{t("複製連結", "Copy link")}</Button>
        <Button onClick={() => goTo({ isPlaying: true, page: "scene" })}><ArrowLeftIcon data-icon="inline-start" />{t("看場景", "See the scene")}</Button>
      </Header>
      <div className="grid min-h-0 flex-1 grid-cols-[18rem_minmax(0,1fr)_21rem]">
        <aside className="flex min-h-0 flex-col border-r"><JsonPanel /></aside>
        <main className="flex min-h-0 flex-col">
          <div className="relative min-h-0 flex-1">
            <Stage canEdit />
            <Views />
          </div>
          <Timeline />
        </main>
        <aside className="min-h-0 border-l">
          {/* Poses can only be changed at a pose. */}
          <Tabs defaultValue="look" className="h-full gap-0" onValueChange={(tab) => tab === "pose" && activeKey(get()) < 0 && toNearest()}>
            <TabsList className="m-3 mb-0 w-auto self-stretch">
              <TabsTrigger value="look">{t("外觀", "Look")}</TabsTrigger>
              <TabsTrigger value="pose">{t("姿勢", "Pose")}</TabsTrigger>
            </TabsList>
            <TabsContent value="look" className="min-h-0 overflow-y-auto p-3"><LookPanel /></TabsContent>
            <TabsContent value="pose" className="min-h-0 overflow-y-auto p-3"><PosePanel /></TabsContent>
          </Tabs>
        </aside>
      </div>
    </div>
  )
}

function Views() {
  const isShown = useApp((s) => s.scene.props !== false)
  const hasAny = useApp((s) => !!s.scene.motion.props?.length)
  return (
    <div className="absolute top-3 left-3 flex gap-1">
      {([[t("正面", "Front"), 0], [t("側面", "Side"), 90], [t("背面", "Back"), 180]] as const).map(([name, around]) => (
        <Button key={around} variant="outline" size="xs" className="bg-background dark:bg-background" onClick={() => look({ above: 6, around })}>{name}</Button>
      ))}
      {hasAny && <Toggle size="sm" variant="outline" className="h-6 bg-background px-2 text-xs dark:bg-background" pressed={isShown} onPressedChange={(on) => edit({ props: on ? undefined : false }, "props")}>{t("物件", "Things")}</Toggle>}
    </div>
  )
}
