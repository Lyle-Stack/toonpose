import { toast } from "@/components/ui/toast"
import { t } from "./i18n"

export async function copy(text: string, title: string, description?: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.add({ description, title, type: "success" })
  } catch {
    toast.add({ description: t("瀏覽器不讓網頁使用剪貼簿。", "The browser does not let this page use the clipboard."), title: t("沒有複製成功", "Not copied"), type: "error" })
  }
}
