"use client";
// Opens a certificate in the one <dialog> the wall renders. The frames are plain links to the full-size image (that is
// the no-JS behaviour); this takes over the click, copies the image, alt text, size and caption into the dialog, shows
// it modally and focuses Close. Esc, Close and a click on the backdrop shut it, and focus goes back to the frame.
import { useEffect } from "react";

export function CertViewer() {
  useEffect(() => {
    const dialog = document.querySelector<HTMLDialogElement>("dialog[data-js-cert-dialog]");
    if (!dialog) return;
    const img = dialog.querySelector<HTMLImageElement>("img");
    const caption = dialog.querySelector<HTMLElement>("[data-js-cert-caption]");
    const close = dialog.querySelector<HTMLButtonElement>("[data-js-cert-close]");
    if (!img || !caption || !close) return;
    let opener: HTMLElement | null = null;

    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest<HTMLAnchorElement>("a[data-js-cert]");
      if (!link) return;
      const thumb = link.querySelector("img");
      if (!thumb) return;
      e.preventDefault();
      opener = link;
      img.src = link.getAttribute("href") ?? thumb.src;
      img.alt = thumb.alt;
      img.width = thumb.width;
      img.height = thumb.height;
      caption.textContent = link.closest("figure")?.querySelector("figcaption")?.textContent ?? "";
      dialog.showModal();
      close.focus();
    };
    const onDialogClick = (e: MouseEvent) => {
      if (e.target === dialog) dialog.close();
    };
    const onCloseButton = () => dialog.close();
    const onClose = () => {
      img.removeAttribute("src");
      img.alt = "";
      caption.textContent = "";
      opener?.focus();
      opener = null;
    };

    document.addEventListener("click", onClick);
    dialog.addEventListener("click", onDialogClick);
    close.addEventListener("click", onCloseButton);
    dialog.addEventListener("close", onClose);
    return () => {
      document.removeEventListener("click", onClick);
      dialog.removeEventListener("click", onDialogClick);
      close.removeEventListener("click", onCloseButton);
      dialog.removeEventListener("close", onClose);
    };
  }, []);
  return null;
}
