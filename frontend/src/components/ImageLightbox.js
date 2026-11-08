import { useEffect, useState } from "react";

// Butun ilova bo'yicha: istalgan rasm (img) bosilganda katta qilib ochadi.
// Istisno: jonli kamera oynasi va data-nozoom belgilangan rasmlar.
export default function ImageLightbox() {
  const [src, setSrc] = useState(null);

  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = 'img:not([data-nozoom]){cursor:zoom-in} [class*="cam"] img{cursor:default}';
    document.head.appendChild(style);

    const onClick = (e) => {
      const img = e.target && e.target.closest ? e.target.closest("img") : null;
      if (!img) return;
      if (img.closest("[data-lightbox]") || img.closest('[class*="cam"]') || img.hasAttribute("data-nozoom")) return;
      e.preventDefault();
      e.stopPropagation();          // qator/kartaning o'z onClick'i ishlamasin
      setSrc(img.currentSrc || img.src);
    };
    const onKey = (e) => { if (e.key === "Escape") setSrc(null); };

    document.addEventListener("click", onClick, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("keydown", onKey);
      style.remove();
    };
  }, []);

  if (!src) return null;
  return (
    <div
      data-lightbox
      onClick={() => setSrc(null)}
      style={{
        position: "fixed", inset: 0, zIndex: 5000, display: "flex",
        alignItems: "center", justifyContent: "center", padding: 24,
        background: "rgba(5,8,12,.88)", backdropFilter: "blur(4px)", cursor: "zoom-out",
      }}
    >
      <img
        src={src}
        alt=""
        style={{
          maxWidth: "94vw", maxHeight: "92vh", objectFit: "contain",
          borderRadius: 12, boxShadow: "0 20px 60px rgba(0,0,0,.6)",
        }}
      />
      <button
        onClick={() => setSrc(null)}
        aria-label="close"
        style={{
          position: "fixed", top: 18, right: 22, width: 42, height: 42, borderRadius: 21,
          border: "1px solid rgba(255,255,255,.25)", background: "rgba(255,255,255,.1)",
          color: "#fff", fontSize: 24, lineHeight: "38px", cursor: "pointer",
        }}
      >
        ×
      </button>
    </div>
  );
}
