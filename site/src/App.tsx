import { useEffect, useSyncExternalStore } from "react"
import { LinkIcon, Redo2Icon, Undo2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Toggle } from "@/components/ui/toggle"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { JsonPanel } from "@/app/JsonPanel"
import { LookPanel, Outfits } from "@/app/LookPanel"
import { MotionPanel } from "@/app/MotionPanel"
import { PosePanel, toNearest } from "@/app/PosePanel"
import { Stage } from "@/app/Stage"
import { Timeline } from "@/app/Timeline"
import { copy } from "@/app/copy"
import { t } from "@/app/i18n"
import { fromHash, toHash } from "@/app/share"
import { activeKey, edit, get, look, set, undo, useApp } from "@/app/store"

// Fingers cannot hold a joint well, and three columns do not fit.
const wide = window.matchMedia("(min-width: 1024px)")
const useIsWide = () => useSyncExternalStore((on) => (wide.addEventListener("change", on), () => wide.removeEventListener("change", on)), () => wide.matches)

/** The address always has the scene in it, so reloading keeps it. */
function useAddress() {
  const scene = useApp((s) => s.scene)
  useEffect(() => {
    const open = async () => {
      const shared = await fromHash(location.hash)
      if (shared) edit(shared, "address", { isPlaying: true, time: 0 })
    }
    void open()
    window.addEventListener("hashchange", open)
    return () => window.removeEventListener("hashchange", open)
  }, [])
  useEffect(() => {
    if (get().past.length === 0) return
    const wait = setTimeout(async () => {
      const hash = await toHash(scene)
      if (get().scene === scene) history.replaceState(null, "", hash)
    }, 800)
    return () => clearTimeout(wait)
  }, [scene])
}
function useKeys(canEdit: boolean) {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (target.closest("input, textarea, [role=listbox]")) return
      if ((e.ctrlKey || e.metaKey) && canEdit && (e.key === "z" || e.key === "y" || e.key === "Z")) {
        e.preventDefault()
        undo(e.key === "y" || e.shiftKey ? "future" : "past")
      } else if (e.key === " " && !target.closest("button, [role=slider]")) {
        e.preventDefault()
        set({ isPlaying: !get().isPlaying })
      }
    }
    window.addEventListener("keydown", down)
    return () => window.removeEventListener("keydown", down)
  }, [canEdit])
}
const share = async () => {
  const hash = await toHash(get().scene)
  history.replaceState(null, "", hash)
  await copy(location.href, t("已複製連結", "Copied the link"), t("姿勢就寫在網址裡，打開就看得到。", "The poses are in the address itself."))
}

export default function App() {
  const isWide = useIsWide()
  useAddress()
  useKeys(isWide)
  return isWide ? <Editor /> : <Viewer />
}

function Header({ children }: { children?: React.ReactNode }) {
  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b px-3">
      <h1 className="text-sm font-semibold">toonpose</h1>
      <p className="hidden truncate text-xs text-muted-foreground sm:block">{t("用 JSON 做人物姿勢和動作", "Poses and motions of a figure, as JSON")}</p>
      <div className="ml-auto flex items-center gap-2">
        {children}
        <Button variant="outline" onClick={share}><LinkIcon data-icon="inline-start" />{t("複製連結", "Copy link")}</Button>
      </div>
    </header>
  )
}

function Editor() {
  const canUndo = useApp((s) => s.past.length > 0)
  const canRedo = useApp((s) => s.future.length > 0)
  return (
    <div className="flex h-svh flex-col">
      <Header>
        <Button variant="outline" size="icon" aria-label={t("復原", "Undo")} disabled={!canUndo} onClick={() => undo("past")}><Undo2Icon /></Button>
        <Button variant="outline" size="icon" aria-label={t("重做", "Redo")} disabled={!canRedo} onClick={() => undo("future")}><Redo2Icon /></Button>
      </Header>
      <div className="grid min-h-0 flex-1 grid-cols-[18rem_minmax(0,1fr)_21rem]">
        <aside className="flex min-h-0 flex-col border-r"><JsonPanel /></aside>
        <main className="flex min-h-0 flex-col">
          <div className="relative min-h-0 flex-1">
            <Stage canEdit />
            <Views />
          </div>
          <Timeline canEdit />
        </main>
        <aside className="min-h-0 border-l">
          {/* Poses can only be changed at a pose. */}
          <Tabs defaultValue="motion" className="h-full gap-0" onValueChange={(tab) => tab === "pose" && activeKey(get()) < 0 && toNearest()}>
            <TabsList className="m-3 mb-0 w-auto self-stretch">
              <TabsTrigger value="motion">{t("動作", "Motion")}</TabsTrigger>
              <TabsTrigger value="pose">{t("姿勢", "Pose")}</TabsTrigger>
              <TabsTrigger value="look">{t("外觀", "Look")}</TabsTrigger>
            </TabsList>
            <TabsContent value="motion" className="min-h-0 overflow-y-auto p-3"><MotionPanel /></TabsContent>
            <TabsContent value="pose" className="min-h-0 overflow-y-auto p-3"><PosePanel /></TabsContent>
            <TabsContent value="look" className="min-h-0 overflow-y-auto p-3"><LookPanel /></TabsContent>
          </Tabs>
        </aside>
      </div>
    </div>
  )
}

/** On a phone: look, play, share. */
function Viewer() {
  const outfit = useApp((s) => s.scene.outfit)
  return (
    <div className="flex min-h-svh flex-col">
      <Header />
      <div className="relative h-[58svh]">
        <Stage canEdit={false} />
        <div className="absolute top-3 left-3"><Things /></div>
      </div>
      <Timeline canEdit={false} />
      <div className="flex flex-col gap-4 p-3">
        <MotionPanel columns="grid-cols-4" />
        <Outfits outfit={outfit} />
        <p className="text-xs text-muted-foreground">{t("要改姿勢或貼上 JSON，請用電腦打開。", "Open this on a computer to change poses or to paste JSON.")}</p>
      </div>
    </div>
  )
}

/** One switch for all things around the figure. */
export function Things() {
  const isShown = useApp((s) => s.scene.props !== false)
  const hasAny = useApp((s) => !!s.scene.motion.props?.length)
  if (!hasAny) return null
  return <Toggle size="sm" variant="outline" className="h-6 bg-background px-2 text-xs dark:bg-background" pressed={isShown} onPressedChange={(on) => edit({ props: on ? undefined : false }, "props")}>{t("物件", "Things")}</Toggle>
}

function Views() {
  return (
    <div className="absolute top-3 left-3 flex gap-1">
      {([[t("正面", "Front"), 0], [t("側面", "Side"), 90], [t("背面", "Back"), 180]] as const).map(([name, around]) => (
        <Button key={around} variant="outline" size="xs" className="bg-background dark:bg-background" onClick={() => look({ above: 6, around })}>{name}</Button>
      ))}
      <Things />
    </div>
  )
}
