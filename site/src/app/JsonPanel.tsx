import { useMemo, useState } from "react"
import type { Problem } from "toonpose"
import { aiGuide, readScene, writeScene } from "toonpose"
import { BotIcon, CopyIcon, DownloadIcon, TriangleAlertIcon } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { copy } from "./copy"
import { problemText, t } from "./i18n"
import { edit, useApp } from "./store"

export function JsonPanel() {
  const scene = useApp((s) => s.scene)
  const written = useMemo(() => writeScene(scene), [scene])
  /** What is typed or pasted, for as long as it is being worked on. */
  const [draft, setDraft] = useState<{ text: string; problems: Problem[]; isBad: boolean } | null>(null)

  const read = (text: string) => {
    if (!text.trim()) return setDraft({ isBad: false, problems: [], text })
    const { scene: next, problems } = readScene(text)
    setDraft({ isBad: !next, problems, text })
    if (next) edit(next, "json", { isPlaying: true, time: 0 })
  }
  const download = () => {
    const url = URL.createObjectURL(new Blob([written], { type: "application/json" }))
    Object.assign(document.createElement("a"), { download: "toonpose.json", href: url }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const problems = draft?.problems ?? []
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-3">
      <Button onClick={() => copy(aiGuide(), t("已複製給 AI 的說明", "Copied the guide for AI"), t("貼給 AI，在最後寫你要什麼動作，再把它回的 JSON 貼回這裡。", "Paste it to an AI, write what you want at the end, and paste its JSON back here."))}>
        <BotIcon data-icon="inline-start" />
        {t("複製給 AI 的說明", "Copy the guide for AI")}
      </Button>
      <Textarea
        aria-label="JSON"
        aria-invalid={draft?.isBad}
        spellCheck={false}
        className="field-sizing-fixed min-h-40 flex-1 resize-none font-mono text-[11px]/4 whitespace-pre"
        placeholder={t("把 AI 寫的 JSON 貼在這裡", "Paste the JSON of an AI here")}
        value={draft?.text ?? written}
        // Clicking in it takes all of it, so that pasting is one step.
        onFocus={(e) => !draft && e.currentTarget.select()}
        onChange={(e) => read(e.target.value)}
        onBlur={() => draft && !draft.isBad && draft.problems.length === 0 && setDraft(null)}
      />
      {problems.length > 0 && (
        <Alert variant={draft?.isBad ? "destructive" : "default"}>
          <TriangleAlertIcon />
          <AlertTitle>{draft?.isBad ? t("看不懂，畫面沒有變", "Not understood, nothing changed") : t(`有 ${problems.length} 個地方不對，其他的已經套用`, `${problems.length} not right, the rest is used`)}</AlertTitle>
          <AlertDescription className="flex flex-col gap-2">
            <ul className="flex max-h-32 list-disc flex-col gap-1 overflow-auto pl-4 break-words">
              {problems.slice(0, 30).map((p, i) => <li key={i}>{problemText(p)}</li>)}
            </ul>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="xs" onClick={() => copy(problems.map(problemText).join("\n"), t("已複製，可以貼給 AI 請它改", "Copied, an AI can correct it with this"))}>{t("複製問題", "Copy the problems")}</Button>
              <Button variant="outline" size="xs" onClick={() => setDraft(null)}>{t("改用現在畫面的 JSON", "Use what is shown now")}</Button>
            </div>
          </AlertDescription>
        </Alert>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={() => copy(written, t("已複製 JSON", "Copied the JSON"))}><CopyIcon data-icon="inline-start" />{t("複製", "Copy")}</Button>
        <Button variant="outline" onClick={download}><DownloadIcon data-icon="inline-start" />{t("下載", "Download")}</Button>
      </div>
    </div>
  )
}
