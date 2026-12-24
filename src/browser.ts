// For a page that loads it with <script src="toonpose.js">: everything is in `toonpose`.
import * as all from "./index";

Object.assign(globalThis, { toonpose: { ...all } });
