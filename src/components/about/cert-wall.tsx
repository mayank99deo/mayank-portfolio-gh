// The certificate wall: four framed certificates, straight, with a crisp ink frame and almost no bezel. Each frame is a
// link to the full-size image (that works without JS); the CertViewer island opens it in the dialog rendered here.
import type { CertificateImage } from "@content/schema";

export function CertWall({ lead, certificates }: { lead: string; certificates: CertificateImage[] }) {
  return (
    <div id="wall" className="wall">
      <h3 className="wall-h">Certificates</h3>
      <p className="wall-lead">{lead}</p>
      <ul className="wall-grid">
        {certificates.map((c) => (
          <li key={c.src}>
            <figure className="cert">
              <a
                className="cert-frame"
                href={c.src}
                data-js-cert
                style={{ aspectRatio: `${c.width} / ${c.height}` }}
              >
                <img src={c.src} width={c.width} height={c.height} alt={c.alt} loading="lazy" decoding="async" />
              </a>
              <figcaption>{c.caption}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
      <dialog className="cert-dialog" data-js-cert-dialog aria-label="Certificate">
        <div className="cert-dialog-in">
          <button type="button" className="cert-close" data-js-cert-close>
            Close
          </button>
          <img alt="" />
          <p data-js-cert-caption />
        </div>
      </dialog>
    </div>
  );
}
