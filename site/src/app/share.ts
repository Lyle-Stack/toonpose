import type { Scene } from "toonpose"
import { readScene } from "toonpose"

// The scene is in the part of the address after #, which a browser does not send to the server.
const MOST = 400_000

export async function toHash(scene: Scene): Promise<string> {
  const packed = new Blob([JSON.stringify(scene)]).stream().pipeThrough(new CompressionStream("deflate-raw"))
  const bytes = new Uint8Array(await new Response(packed).arrayBuffer())
  let text = ""
  for (const b of bytes) text += String.fromCharCode(b)
  return `#${btoa(text).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "")}`
}

/** `null` when it is not one of ours. What is in it is checked like anything that is pasted. */
export async function fromHash(hash: string): Promise<Scene | null> {
  if (hash.length < 2) return null
  try {
    const bytes = Uint8Array.from(atob(hash.slice(1).replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0))
    const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).pipeThrough(new TextDecoderStream()).getReader()
    let text = ""
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      text += value
      // A few letters can unpack to very much.
      if (text.length > MOST) {
        void reader.cancel()
        return null
      }
    }
    return readScene(text).scene
  } catch {
    return null
  }
}
