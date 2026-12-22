import { S, render } from "./state";

/** Current toast, read by <ToastHost/>. `undo` is an object the main action handler understands ({type,id,...}). */
export let toastState: { msg: string; undo: any; id: number } | null = null;
let tt: any;
let n = 0;

export function toast(msg: string, undo?: any) {
  toastState = { msg, undo: undo || null, id: ++n };
  S.undo = undo || null;
  clearTimeout(tt);
  tt = setTimeout(() => {
    toastState = null;
    S.undo = null;
    render();
  }, 5000);
  render();
}

export function clearToast() {
  clearTimeout(tt);
  toastState = null;
  S.undo = null;
  render();
}
