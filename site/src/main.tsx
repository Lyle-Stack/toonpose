import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { Toaster } from "@/components/ui/toast"
import { TooltipProvider } from "@/components/ui/tooltip"
import App from "./App"
import "./index.css"

const dark = window.matchMedia("(prefers-color-scheme: dark)")
const paint = () => document.documentElement.classList.toggle("dark", dark.matches)
paint()
dark.addEventListener("change", paint)

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Toaster>
      <TooltipProvider>
        <App />
      </TooltipProvider>
    </Toaster>
  </StrictMode>
)
